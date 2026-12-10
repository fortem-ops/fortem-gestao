-- Agenda de Treinos (Etapa A): nome da atividade, forma de cobrança, atividade avulsa
-- (um único dia) e exclusão de horário ("somente neste dia" / "este e os próximos").

ALTER TABLE public.treino_slots
  ADD COLUMN IF NOT EXISTS nome_atividade text,
  ADD COLUMN IF NOT EXISTS cobranca text NOT NULL DEFAULT 'creditos',
  ADD COLUMN IF NOT EXISTS valor_avulso numeric(10,2),
  ADD COLUMN IF NOT EXISTS data_unica date,
  ADD COLUMN IF NOT EXISTS data_fim date;

ALTER TABLE public.treino_slots
  ADD CONSTRAINT treino_slots_cobranca_check
  CHECK (cobranca IN ('creditos', 'livre', 'venda_avulsa'));

COMMENT ON COLUMN public.treino_slots.cobranca IS 'creditos = regra atual; livre = gratuito, sem débito; venda_avulsa = exige pagamento (valor_avulso)';
COMMENT ON COLUMN public.treino_slots.data_unica IS 'Preenchida = atividade avulsa, vale só nesta data; nula = semanal';
COMMENT ON COLUMN public.treino_slots.data_fim IS 'Último dia em que o horário acontece (exclusão "este e os próximos"); nula = sem fim';

ALTER TABLE public.treino_slot_excecoes
  ADD COLUMN IF NOT EXISTS cancelado boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.treino_slot_excecoes.cancelado IS 'true = o horário não acontece nesta data (exclusão "somente neste dia")';

-- A unicidade antiga impedia recriar um horário encerrado e criar atividades avulsas ou com nome próprio.
ALTER TABLE public.treino_slots DROP CONSTRAINT IF EXISTS treino_slots_dia_horario_modalidade_key;

CREATE UNIQUE INDEX IF NOT EXISTS treino_slots_recorrente_uniq
  ON public.treino_slots (dia_semana, horario_inicio, modalidade, (COALESCE(nome_atividade, '')))
  WHERE data_unica IS NULL AND data_fim IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS treino_slots_avulso_uniq
  ON public.treino_slots (data_unica, horario_inicio, modalidade, (COALESCE(nome_atividade, '')))
  WHERE data_unica IS NOT NULL AND data_fim IS NULL;

CREATE OR REPLACE FUNCTION public.fn_treino_slots_validar()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.nome_atividade := NULLIF(btrim(NEW.nome_atividade), '');
  IF length(NEW.nome_atividade) > 60 THEN
    RAISE EXCEPTION 'O nome da atividade pode ter no máximo 60 caracteres.';
  END IF;

  IF NEW.modalidade = 'corrida' AND NEW.cobranca <> 'creditos' THEN
    RAISE EXCEPTION 'Horários de Corrida seguem a regra do plano de Corrida.';
  END IF;

  IF NEW.cobranca = 'venda_avulsa' THEN
    IF COALESCE(NEW.valor_avulso, 0) <= 0 THEN
      RAISE EXCEPTION 'Informe o valor por aluno da venda avulsa.';
    END IF;
  ELSE
    NEW.valor_avulso := NULL;
  END IF;

  IF NEW.data_unica IS NOT NULL AND EXTRACT(DOW FROM NEW.data_unica)::smallint <> NEW.dia_semana THEN
    RAISE EXCEPTION 'A data da atividade avulsa não corresponde ao dia da semana.';
  END IF;

  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_treino_slots_validar ON public.treino_slots;
CREATE TRIGGER trg_treino_slots_validar
  BEFORE INSERT OR UPDATE ON public.treino_slots
  FOR EACH ROW EXECUTE FUNCTION public.fn_treino_slots_validar();

-- Regra única de "este horário acontece nesta data?", usada por todas as marcações.
CREATE OR REPLACE FUNCTION public.fn_treino_slot_vale_em(p_slot_id uuid, p_data date)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
      FROM public.treino_slots s
     WHERE s.id = p_slot_id
       AND s.ativo = true
       AND p_data IS NOT NULL
       AND EXTRACT(DOW FROM p_data)::smallint = s.dia_semana
       AND (s.data_unica IS NULL OR s.data_unica = p_data)
       AND (s.data_fim IS NULL OR p_data <= s.data_fim)
       AND NOT EXISTS (
         SELECT 1
           FROM public.treino_slot_excecoes e
          WHERE e.slot_id = s.id
            AND e.data = p_data
            AND e.cancelado = true
       )
  );
$function$;

REVOKE EXECUTE ON FUNCTION public.fn_treino_slot_vale_em(uuid, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_treino_slot_vale_em(uuid, date) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.fn_agendar_treino(p_slot_id uuid, p_data date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _aluno_id uuid;
  _slot treino_slots%ROWTYPE;
  _exc treino_slot_excecoes%ROWTYPE;
  _horario_inicio time without time zone;
  _horario_fim time without time zone;
  _capacidade smallint;
  _modalidade text;
  _vagas_ocupadas int;
  _ciclo ciclos_credito%ROWTYPE;
  _agendamento_id uuid;
  _eh_livre boolean := false;
BEGIN
  _aluno_id := fn_current_aluno_id();
  IF _aluno_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'nao_autenticado');
  END IF;

  -- E5b: aluno só com Consultoria Online não agenda pelo app (equipe usa fn_agendar_servico_equipe)
  IF public.fn_aluno_somente_online(_aluno_id) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'somente_online');
  END IF;

  SELECT * INTO _slot FROM treino_slots WHERE id = p_slot_id AND ativo = true;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'slot_invalido');
  END IF;

  IF EXTRACT(DOW FROM p_data)::smallint != _slot.dia_semana THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'dia_invalido');
  END IF;

  IF NOT public.fn_treino_slot_vale_em(p_slot_id, p_data) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'horario_indisponivel');
  END IF;

  IF _slot.cobranca = 'venda_avulsa' THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'pagamento_obrigatorio');
  END IF;

  SELECT * INTO _exc FROM treino_slot_excecoes WHERE slot_id = p_slot_id AND data = p_data;
  _horario_inicio := COALESCE(_exc.horario_inicio, _slot.horario_inicio);
  _horario_fim := COALESCE(_exc.horario_fim, _slot.horario_fim);
  _capacidade := COALESCE(_exc.capacidade_maxima, _slot.capacidade_maxima);
  _modalidade := COALESCE(_exc.modalidade, _slot.modalidade);

  IF p_data < CURRENT_DATE THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'data_passada');
  END IF;

  IF p_data = CURRENT_DATE
     AND ((p_data + _horario_inicio) AT TIME ZONE 'America/Sao_Paulo') <= now() THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'horario_passado');
  END IF;

  -- Lock por aluno+dia para evitar corrida entre requisições simultâneas
  PERFORM pg_advisory_xact_lock(hashtext(_aluno_id::text || p_data::text));

  -- Aluno: no máximo 1 agendamento ativo por dia, de QUALQUER modalidade
  IF EXISTS (
    SELECT 1
    FROM treino_agendamentos a
    WHERE a.aluno_id = _aluno_id
      AND a.slot_id = p_slot_id
      AND a.data = p_data
      AND a.status IN ('agendado', 'confirmado')
  ) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'ja_agendado_neste_horario');
  END IF;

  -- Atividade livre (gratuita) não entra no limite de um treino por dia
  IF _slot.cobranca <> 'livre' AND EXISTS (
    SELECT 1
    FROM treino_agendamentos a
    JOIN treino_slots s2 ON s2.id = a.slot_id
    WHERE a.aluno_id = _aluno_id
      AND a.data = p_data
      AND a.status IN ('agendado', 'confirmado')
      AND s2.cobranca <> 'livre'
  ) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'ja_agendado_neste_dia');
  END IF;

  SELECT COUNT(*) INTO _vagas_ocupadas
  FROM treino_agendamentos
  WHERE slot_id = p_slot_id AND data = p_data
  AND status IN ('agendado', 'confirmado');

  IF _vagas_ocupadas >= _capacidade THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'sem_vagas');
  END IF;

  -- Corrida: sem controle de créditos, exige plano de Corrida vigente (contrato ou plano adicional)
  IF _modalidade = 'corrida' THEN
    IF NOT public.fn_tem_plano_corrida(_aluno_id, p_data) THEN
      RETURN jsonb_build_object('ok', false, 'erro', 'sem_plano_corrida');
    END IF;

    INSERT INTO treino_agendamentos (
      aluno_id, slot_id, data, horario_inicio, horario_fim,
      status, ciclo_id, credito_debitado, created_by
    ) VALUES (
      _aluno_id, p_slot_id, p_data, _horario_inicio, _horario_fim,
      'agendado', NULL, false, auth.uid()
    ) RETURNING id INTO _agendamento_id;

    RETURN jsonb_build_object('ok', true, 'agendamento_id', _agendamento_id);
  END IF;

  -- Plano Livre (frequencia_semanal = 5): não exige nem debita crédito
  _eh_livre := _slot.cobranca = 'livre' OR public.fn_aluno_eh_livre(_aluno_id);
  IF _eh_livre THEN
    INSERT INTO treino_agendamentos (
      aluno_id, slot_id, data, horario_inicio, horario_fim,
      status, ciclo_id, credito_debitado, created_by
    ) VALUES (
      _aluno_id, p_slot_id, p_data, _horario_inicio, _horario_fim,
      'agendado', NULL, false, auth.uid()
    ) RETURNING id INTO _agendamento_id;

    RETURN jsonb_build_object('ok', true, 'agendamento_id', _agendamento_id, 'livre', true);
  END IF;

  SELECT cc.* INTO _ciclo
  FROM ciclos_credito cc
  JOIN contratos c ON c.id = cc.contrato_id
  WHERE c.aluno_id = _aluno_id
  AND cc.status = 'ativo'
  AND (cc.data_fim IS NULL OR cc.data_fim >= CURRENT_DATE)
  AND (cc.creditos_liberados - cc.creditos_usados) > 0
  ORDER BY cc.created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'sem_creditos');
  END IF;

  UPDATE ciclos_credito
  SET creditos_usados = creditos_usados + 1
  WHERE id = _ciclo.id;

  INSERT INTO treino_agendamentos (
    aluno_id, slot_id, data, horario_inicio, horario_fim,
    status, ciclo_id, credito_debitado, created_by
  ) VALUES (
    _aluno_id, p_slot_id, p_data, _horario_inicio, _horario_fim,
    'agendado', _ciclo.id, true, auth.uid()
  ) RETURNING id INTO _agendamento_id;

  RETURN jsonb_build_object(
    'ok', true,
    'agendamento_id', _agendamento_id,
    'creditos_restantes', (_ciclo.creditos_liberados - _ciclo.creditos_usados - 1)
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_agendar_treino_equipe(p_slot_id uuid, p_data date, p_aluno_id uuid, p_ignorar_capacidade boolean DEFAULT true, p_agenda_servico_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _aluno_status text;
  _slot public.treino_slots%ROWTYPE;
  _exc public.treino_slot_excecoes%ROWTYPE;
  _plano public.planos%ROWTYPE;
  _ciclo public.ciclos_credito%ROWTYPE;
  _horario_inicio time without time zone;
  _horario_fim time without time zone;
  _capacidade smallint;
  _modalidade text;
  _vagas_ocupadas int;
  _agendamento_id uuid;
  _eh_agregadora boolean := false;
  _eh_livre boolean := false;
  _debitado boolean := false;
  _ciclo_id uuid := NULL;
  _creditos_restantes int := NULL;
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordenador')) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'sem_permissao');
  END IF;

  SELECT a.status INTO _aluno_status
  FROM public.alunos a
  WHERE a.id = p_aluno_id
    AND a.status IN ('ativo', 'prospect')
    AND NOT COALESCE(a.is_equipe, false);

  IF _aluno_status IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'aluno_invalido');
  END IF;

  IF _aluno_status = 'prospect' THEN
    IF p_agenda_servico_id IS NULL OR NOT EXISTS (
      SELECT 1
      FROM public.agenda_servicos s
      WHERE s.id = p_agenda_servico_id
        AND s.aluno_id = p_aluno_id
        AND s.atividade = 'Treino Experimental'
    ) THEN
      RETURN jsonb_build_object('ok', false, 'erro', 'experimental_obrigatorio');
    END IF;
  END IF;

  SELECT * INTO _slot FROM public.treino_slots WHERE id = p_slot_id AND ativo = true;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'slot_invalido');
  END IF;

  IF EXTRACT(DOW FROM p_data)::smallint != _slot.dia_semana THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'dia_invalido');
  END IF;

  IF NOT public.fn_treino_slot_vale_em(p_slot_id, p_data) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'horario_indisponivel');
  END IF;

  IF _slot.cobranca = 'venda_avulsa' THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'pagamento_obrigatorio');
  END IF;

  SELECT * INTO _exc FROM public.treino_slot_excecoes WHERE slot_id = p_slot_id AND data = p_data;
  _horario_inicio := COALESCE(_exc.horario_inicio, _slot.horario_inicio);
  _horario_fim := COALESCE(_exc.horario_fim, _slot.horario_fim);
  _capacidade := COALESCE(_exc.capacidade_maxima, _slot.capacidade_maxima);
  _modalidade := COALESCE(_exc.modalidade, _slot.modalidade);

  PERFORM pg_advisory_xact_lock(hashtext(p_aluno_id::text || p_data::text));

  IF EXISTS (
    SELECT 1
    FROM public.treino_agendamentos a
    WHERE a.aluno_id = p_aluno_id
      AND a.slot_id = p_slot_id
      AND a.data = p_data
      AND a.status IN ('agendado', 'confirmado')
  ) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'ja_agendado_neste_horario');
  END IF;

  SELECT COUNT(*) INTO _vagas_ocupadas
  FROM public.treino_agendamentos
  WHERE slot_id = p_slot_id
    AND data = p_data
    AND status IN ('agendado', 'confirmado');

  IF NOT COALESCE(p_ignorar_capacidade, true) AND _vagas_ocupadas >= _capacidade THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'sem_vagas');
  END IF;

  IF _aluno_status = 'ativo' AND _modalidade <> 'corrida' THEN
    SELECT * INTO _plano FROM public.fn_plano_principal_ativo(p_aluno_id);

    IF lower(COALESCE(_plano.tipo, '')) IN ('gympass', 'wellhub', 'total pass', 'totalpass') THEN
      _eh_agregadora := true;
    ELSIF _plano.id IS NULL THEN
      SELECT EXISTS (
        SELECT 1
        FROM public.contratos c
        WHERE c.aluno_id = p_aluno_id
          AND c.status = 'ativo'
          AND c.plano_tipo IN ('gympass', 'wellhub', 'totalpass')
      ) INTO _eh_agregadora;
    END IF;

    _eh_livre := _slot.cobranca = 'livre' OR public.fn_aluno_eh_livre(p_aluno_id);

    IF NOT _eh_agregadora AND NOT _eh_livre THEN
      SELECT cc.* INTO _ciclo
      FROM public.ciclos_credito cc
      JOIN public.contratos c ON c.id = cc.contrato_id
      WHERE c.aluno_id = p_aluno_id
        AND cc.status = 'ativo'
        AND (cc.data_fim IS NULL OR cc.data_fim >= CURRENT_DATE)
      ORDER BY ((cc.creditos_liberados - cc.creditos_usados) > 0) DESC, cc.created_at DESC
      LIMIT 1;

      IF FOUND THEN
        UPDATE public.ciclos_credito
        SET creditos_usados = creditos_usados + 1
        WHERE id = _ciclo.id;

        _debitado := true;
        _ciclo_id := _ciclo.id;
        _creditos_restantes := (_ciclo.creditos_liberados - _ciclo.creditos_usados - 1);
      END IF;
    END IF;
  END IF;

  INSERT INTO public.treino_agendamentos (
    aluno_id, slot_id, data, horario_inicio, horario_fim,
    status, ciclo_id, credito_debitado, created_by, agenda_servico_id
  ) VALUES (
    p_aluno_id, p_slot_id, p_data, _horario_inicio, _horario_fim,
    'agendado', _ciclo_id, _debitado, auth.uid(), p_agenda_servico_id
  ) RETURNING id INTO _agendamento_id;

  INSERT INTO public.audit_log (user_id, operacao, tabela, registro_id, dados_depois)
  VALUES (
    auth.uid(),
    'insert',
    'treino_agendamentos',
    _agendamento_id::text,
    jsonb_build_object(
      'origem', 'equipe_agenda_treinos',
      'aluno_id', p_aluno_id,
      'slot_id', p_slot_id,
      'data', p_data,
      'credito_debitado', _debitado,
      'acima_capacidade', (_vagas_ocupadas >= _capacidade),
      'agenda_servico_id', p_agenda_servico_id
    )
  );

  RETURN jsonb_build_object(
    'ok', true,
    'agendamento_id', _agendamento_id,
    'credito_debitado', _debitado,
    'creditos_restantes', _creditos_restantes,
    'acima_capacidade', (_vagas_ocupadas >= _capacidade)
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_fila_espera_entrar_treino(p_slot_id uuid, p_data date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _aluno_id uuid;
  _aluno record;
  _slot public.treino_slots%ROWTYPE;
  _exc public.treino_slot_excecoes%ROWTYPE;
  _horario_inicio time without time zone;
  _horario_fim time without time zone;
  _capacidade smallint;
  _modalidade text;
  _atividade text;
  _vagas_ocupadas integer;
  _filas_ativas integer;
  _fila_id uuid;
BEGIN
  _aluno_id := public.fn_current_aluno_id();
  IF _aluno_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'nao_autenticado');
  END IF;

  SELECT id, status, is_equipe INTO _aluno
    FROM public.alunos
   WHERE id = _aluno_id;
  IF _aluno.id IS NULL OR _aluno.status <> 'ativo' OR COALESCE(_aluno.is_equipe, false) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'aluno_inativo');
  END IF;

  IF public.fn_aluno_somente_online(_aluno_id) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'somente_online');
  END IF;

  SELECT * INTO _slot
    FROM public.treino_slots
   WHERE id = p_slot_id AND ativo = true;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'slot_invalido');
  END IF;

  IF EXTRACT(DOW FROM p_data)::smallint <> _slot.dia_semana THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'dia_invalido');
  END IF;

  IF NOT public.fn_treino_slot_vale_em(p_slot_id, p_data) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'horario_indisponivel');
  END IF;

  IF _slot.cobranca = 'venda_avulsa' THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'pagamento_obrigatorio');
  END IF;

  SELECT * INTO _exc
    FROM public.treino_slot_excecoes
   WHERE slot_id = p_slot_id AND data = p_data;

  _horario_inicio := COALESCE(_exc.horario_inicio, _slot.horario_inicio);
  _horario_fim := COALESCE(_exc.horario_fim, _slot.horario_fim);
  _capacidade := COALESCE(_exc.capacidade_maxima, _slot.capacidade_maxima);
  _modalidade := COALESCE(_exc.modalidade, _slot.modalidade, 'treino');
  _atividade := COALESCE(NULLIF(btrim(_slot.nome_atividade), ''), CASE WHEN _modalidade = 'corrida' THEN 'Corrida' ELSE 'Treino' END);

  IF (p_data + _horario_inicio) <= (now() AT TIME ZONE 'America/Sao_Paulo') THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'horario_passado');
  END IF;

  IF _modalidade = 'corrida' AND NOT public.fn_tem_plano_corrida(_aluno_id, p_data) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'sem_plano_corrida');
  END IF;

  IF EXISTS (
    SELECT 1
      FROM public.treino_agendamentos a
     WHERE a.aluno_id = _aluno_id
       AND a.slot_id = p_slot_id
       AND a.data = p_data
       AND a.status IN ('agendado', 'confirmado')
  ) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'ja_agendado');
  END IF;

  SELECT COUNT(*) INTO _vagas_ocupadas
    FROM public.treino_agendamentos
   WHERE slot_id = p_slot_id
     AND data = p_data
     AND status IN ('agendado', 'confirmado', 'realizado', 'faltou');

  IF _vagas_ocupadas < _capacidade THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'horario_com_vaga');
  END IF;

  -- Já está na fila deste horário: idempotente
  SELECT id INTO _fila_id
    FROM public.portal_fila_espera
   WHERE aluno_id = _aluno_id
     AND tipo = 'treino'
     AND slot_id = p_slot_id
     AND data = p_data
     AND status = 'ativo';
  IF _fila_id IS NOT NULL THEN
    RETURN jsonb_build_object('ok', true, 'fila_id', _fila_id, 'ja_na_fila', true);
  END IF;

  PERFORM public.fn_fila_espera_encerrar_expiradas(_aluno_id);

  SELECT COUNT(*) INTO _filas_ativas
    FROM public.portal_fila_espera
   WHERE aluno_id = _aluno_id
     AND status = 'ativo';
  IF _filas_ativas >= 5 THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'limite_filas');
  END IF;

  INSERT INTO public.portal_fila_espera (
    aluno_id, tipo, slot_id, data, horario_inicio, horario_fim, atividade, status
  ) VALUES (
    _aluno_id, 'treino', p_slot_id, p_data, _horario_inicio, _horario_fim, _atividade, 'ativo'
  )
  RETURNING id INTO _fila_id;

  RETURN jsonb_build_object('ok', true, 'fila_id', _fila_id, 'ja_na_fila', false);
END;
$function$;

CREATE OR REPLACE FUNCTION public.fn_processar_horarios_fixos()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _hf RECORD;
  _semana date;
  _data date;
  _vagas_ocupadas integer;
  _slot treino_slots%ROWTYPE;
  _exc treino_slot_excecoes%ROWTYPE;
  _capacidade smallint;
  _h_inicio time without time zone;
  _h_fim time without time zone;
  _plano_fim date;
  _ciclo_id uuid;
  _criados integer := 0;
  _sem_vaga integer := 0;
  _sem_credito integer := 0;
  _notificacoes jsonb := '[]'::jsonb;
BEGIN
  FOR _hf IN
    SELECT hf.*
    FROM treino_horarios_fixos hf
    WHERE hf.ativo = true
      AND (hf.pausado_ate IS NULL OR hf.pausado_ate < CURRENT_DATE)
  LOOP
    SELECT (public.fn_plano_principal_ativo(_hf.aluno_id)).data_fim INTO _plano_fim;

    IF _plano_fim IS NULL THEN CONTINUE; END IF;

    SELECT * INTO _slot FROM treino_slots WHERE id = _hf.slot_id;
    IF NOT FOUND THEN CONTINUE; END IF;

    FOR i IN 0..3 LOOP
      _semana := CURRENT_DATE + (i * 7);
      _data := _semana - EXTRACT(DOW FROM _semana)::integer + _hf.dia_semana;

      IF _data <= CURRENT_DATE OR _data > _plano_fim THEN CONTINUE; END IF;

      -- Horário excluído, encerrado, avulso de outra data ou com venda avulsa não gera marcação fixa
      IF _slot.cobranca = 'venda_avulsa' OR NOT public.fn_treino_slot_vale_em(_hf.slot_id, _data) THEN CONTINUE; END IF;

      IF EXISTS (
        SELECT 1 FROM treino_agendamentos
        WHERE aluno_id = _hf.aluno_id
          AND data = _data
          AND status IN ('agendado','confirmado')
      ) THEN CONTINUE; END IF;

      SELECT * INTO _exc FROM treino_slot_excecoes WHERE slot_id = _hf.slot_id AND data = _data;
      _capacidade := COALESCE(_exc.capacidade_maxima, _slot.capacidade_maxima);
      _h_inicio := COALESCE(_exc.horario_inicio, _hf.horario_inicio);
      _h_fim := COALESCE(_exc.horario_fim, _hf.horario_fim);

      SELECT COUNT(*) INTO _vagas_ocupadas
      FROM treino_agendamentos
      WHERE slot_id = _hf.slot_id
        AND data = _data
        AND status IN ('agendado','confirmado');

      IF _vagas_ocupadas >= _capacidade THEN
        _sem_vaga := _sem_vaga + 1;
        _notificacoes := _notificacoes || jsonb_build_object(
          'aluno_id', _hf.aluno_id,
          'data', _data,
          'horario', _h_inicio,
          'motivo', 'sem_vaga'
        );
        CONTINUE;
      END IF;

      _ciclo_id := NULL;
      IF _slot.cobranca <> 'livre' THEN
      SELECT cc.id INTO _ciclo_id
      FROM ciclos_credito cc
      JOIN contratos c ON c.id = cc.contrato_id
      WHERE c.aluno_id = _hf.aluno_id
        AND cc.status = 'ativo'
        AND (cc.data_fim IS NULL OR cc.data_fim >= CURRENT_DATE)
        AND (cc.creditos_liberados - cc.creditos_usados) > 0
      ORDER BY cc.created_at DESC
      LIMIT 1;

      IF _ciclo_id IS NULL THEN
        _sem_credito := _sem_credito + 1;
        _notificacoes := _notificacoes || jsonb_build_object(
          'aluno_id', _hf.aluno_id,
          'data', _data,
          'horario', _h_inicio,
          'motivo', 'sem_creditos'
        );
        CONTINUE;
      END IF;

      UPDATE ciclos_credito
      SET creditos_usados = creditos_usados + 1
      WHERE id = _ciclo_id;
      END IF;

      -- Verificar antes de inserir (substitui ON CONFLICT DO NOTHING em índice parcial)
      IF NOT EXISTS (
        SELECT 1 FROM treino_agendamentos
        WHERE aluno_id = _hf.aluno_id
          AND data = _data
          AND status IN ('agendado','confirmado')
      ) THEN
        INSERT INTO treino_agendamentos (
          aluno_id, slot_id, data, horario_inicio, horario_fim,
          status, credito_debitado, ciclo_id, observacoes
        ) VALUES (
          _hf.aluno_id, _hf.slot_id, _data, _h_inicio, _h_fim,
          'agendado', (_ciclo_id IS NOT NULL), _ciclo_id, 'horario_fixo'
        );
        _criados := _criados + 1;
      END IF;
    END LOOP;
  END LOOP;

  RETURN jsonb_build_object(
    'ok', true,
    'criados', _criados,
    'sem_vaga', _sem_vaga,
    'sem_creditos', _sem_credito,
    'notificacoes', _notificacoes
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.trg_fila_espera_treino_agendamento()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _capacidade integer;
  _ocupadas integer;
  _horario_inicio time without time zone;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.status IN ('agendado', 'confirmado') THEN
      UPDATE public.portal_fila_espera
         SET status = 'agendou',
             updated_at = now()
       WHERE aluno_id = NEW.aluno_id
         AND tipo = 'treino'
         AND slot_id = NEW.slot_id
         AND data = NEW.data
         AND status = 'ativo';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF NEW.status IN ('agendado', 'confirmado') AND OLD.status NOT IN ('agendado', 'confirmado') THEN
      UPDATE public.portal_fila_espera
         SET status = 'agendou',
             updated_at = now()
       WHERE aluno_id = NEW.aluno_id
         AND tipo = 'treino'
         AND slot_id = NEW.slot_id
         AND data = NEW.data
         AND status = 'ativo';
    END IF;

    IF OLD.status IN ('agendado', 'confirmado') AND NEW.status = 'cancelado' THEN
      SELECT COALESCE(e.capacidade_maxima, s.capacidade_maxima),
             COALESCE(e.horario_inicio, s.horario_inicio)
        INTO _capacidade, _horario_inicio
        FROM public.treino_slots s
        LEFT JOIN public.treino_slot_excecoes e
          ON e.slot_id = s.id AND e.data = OLD.data
       WHERE s.id = OLD.slot_id AND s.ativo = true
         AND public.fn_treino_slot_vale_em(s.id, OLD.data);

      IF _capacidade IS NOT NULL THEN
        SELECT COUNT(*) INTO _ocupadas
          FROM public.treino_agendamentos
         WHERE slot_id = OLD.slot_id
           AND data = OLD.data
           AND status IN ('agendado', 'confirmado', 'realizado', 'faltou');

        IF _ocupadas < _capacidade THEN
          PERFORM public.fn_fila_espera_notificar_vaga(
            'treino', OLD.slot_id, NULL, OLD.data, COALESCE(_horario_inicio, OLD.horario_inicio),
            'cancel:' || OLD.id::text || ':' || gen_random_uuid()::text
          );
        END IF;
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    IF OLD.status IN ('agendado', 'confirmado') THEN
      SELECT COALESCE(e.capacidade_maxima, s.capacidade_maxima),
             COALESCE(e.horario_inicio, s.horario_inicio)
        INTO _capacidade, _horario_inicio
        FROM public.treino_slots s
        LEFT JOIN public.treino_slot_excecoes e
          ON e.slot_id = s.id AND e.data = OLD.data
       WHERE s.id = OLD.slot_id AND s.ativo = true
         AND public.fn_treino_slot_vale_em(s.id, OLD.data);

      IF _capacidade IS NOT NULL THEN
        SELECT COUNT(*) INTO _ocupadas
          FROM public.treino_agendamentos
         WHERE slot_id = OLD.slot_id
           AND data = OLD.data
           AND status IN ('agendado', 'confirmado', 'realizado', 'faltou');

        IF _ocupadas < _capacidade THEN
          PERFORM public.fn_fila_espera_notificar_vaga(
            'treino', OLD.slot_id, NULL, OLD.data, COALESCE(_horario_inicio, OLD.horario_inicio),
            'delete:' || OLD.id::text || ':' || gen_random_uuid()::text
          );
        END IF;
      END IF;
    END IF;
    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$function$;

CREATE OR REPLACE FUNCTION public.trg_fila_espera_treino_slot()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _rec record;
  _ocupadas integer;
  _cap integer;
BEGIN
  -- Horário encerrado a partir de uma data: quem esperava por datas posteriores sai da fila
  IF NEW.data_fim IS NOT NULL AND NEW.data_fim IS DISTINCT FROM OLD.data_fim THEN
    UPDATE public.portal_fila_espera
       SET status = 'encerrado',
           updated_at = now()
     WHERE tipo = 'treino'
       AND slot_id = NEW.id
       AND data > NEW.data_fim
       AND status = 'ativo';
  END IF;

  IF NEW.ativo = false AND OLD.ativo = true THEN
    UPDATE public.portal_fila_espera
       SET status = 'encerrado',
           updated_at = now()
     WHERE tipo = 'treino'
       AND slot_id = NEW.id
       AND status = 'ativo';
    RETURN NEW;
  END IF;

  IF NEW.ativo = true AND NEW.capacidade_maxima > OLD.capacidade_maxima THEN
    FOR _rec IN
      SELECT DISTINCT f.data,
             COALESCE(e.capacidade_maxima, NEW.capacidade_maxima) AS cap,
             COALESCE(e.horario_inicio, NEW.horario_inicio) AS ini
        FROM public.portal_fila_espera f
        LEFT JOIN public.treino_slot_excecoes e
          ON e.slot_id = NEW.id AND e.data = f.data
       WHERE f.tipo = 'treino'
         AND f.slot_id = NEW.id
         AND f.status = 'ativo'
    LOOP
      SELECT COUNT(*) INTO _ocupadas
        FROM public.treino_agendamentos
       WHERE slot_id = NEW.id
         AND data = _rec.data
         AND status IN ('agendado', 'confirmado', 'realizado', 'faltou');
      IF _ocupadas < _rec.cap THEN
        PERFORM public.fn_fila_espera_notificar_vaga(
          'treino', NEW.id, NULL, _rec.data, _rec.ini,
          'cap:' || NEW.id::text || ':' || gen_random_uuid()::text
        );
      END IF;
    END LOOP;
  END IF;

  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.trg_fila_espera_treino_slot_excecao()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _slot_cap integer;
  _slot_ini time without time zone;
  _cap_ant integer;
  _cap_nova integer;
  _ocupadas integer;
BEGIN
  -- Horário excluído somente neste dia: encerra a fila e não avisa vaga
  IF NEW.cancelado THEN
    UPDATE public.portal_fila_espera
       SET status = 'encerrado',
           updated_at = now()
     WHERE tipo = 'treino'
       AND slot_id = NEW.slot_id
       AND data = NEW.data
       AND status = 'ativo';
    RETURN NEW;
  END IF;

  SELECT capacidade_maxima, horario_inicio
    INTO _slot_cap, _slot_ini
    FROM public.treino_slots
   WHERE id = NEW.slot_id AND ativo = true;

  IF _slot_cap IS NULL THEN
    RETURN NEW;
  END IF;

  _cap_ant := CASE WHEN TG_OP = 'INSERT' THEN _slot_cap ELSE COALESCE(OLD.capacidade_maxima, _slot_cap) END;
  _cap_nova := COALESCE(NEW.capacidade_maxima, _slot_cap);

  IF _cap_nova > _cap_ant THEN
    SELECT COUNT(*) INTO _ocupadas
      FROM public.treino_agendamentos
     WHERE slot_id = NEW.slot_id
       AND data = NEW.data
       AND status IN ('agendado', 'confirmado', 'realizado', 'faltou');

    IF _ocupadas < _cap_nova THEN
      PERFORM public.fn_fila_espera_notificar_vaga(
        'treino', NEW.slot_id, NULL, NEW.data, COALESCE(NEW.horario_inicio, _slot_ini),
        'cap_exc:' || NEW.id::text || ':' || gen_random_uuid()::text
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$function$;

-- Exclusão de horário pela equipe (admin/coordenador), com prévia do impacto.
CREATE OR REPLACE FUNCTION public.fn_staff_excluir_horario_treino(
  p_slot_id uuid,
  p_data date,
  p_escopo text,
  p_previa boolean DEFAULT true
)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _slot public.treino_slots%ROWTYPE;
  _hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  _escopo text := lower(COALESCE(p_escopo, ''));
  _data date := p_data;
  _ags integer := 0;
  _alunos integer := 0;
  _com_credito integer := 0;
  _fixos integer := 0;
  _fila integer := 0;
  _devolvidos integer := 0;
  _rec record;
  _res jsonb;
  _nome text;
  _hhmm text;
  _corpo text;
BEGIN
  IF NOT (public.has_role(auth.uid(), 'admin') OR public.has_role(auth.uid(), 'coordenador')) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'sem_permissao');
  END IF;

  IF _escopo NOT IN ('dia', 'proximos') THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'escopo_invalido');
  END IF;

  SELECT * INTO _slot FROM public.treino_slots WHERE id = p_slot_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'slot_invalido');
  END IF;

  -- Atividade avulsa só tem uma data: excluir é sempre excluir a atividade inteira
  IF _slot.data_unica IS NOT NULL THEN
    _data := _slot.data_unica;
    _escopo := 'proximos';
  END IF;

  IF _data IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'data_obrigatoria');
  END IF;

  IF _data < _hoje THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'data_passada');
  END IF;

  IF _escopo = 'dia' AND EXTRACT(DOW FROM _data)::smallint <> _slot.dia_semana THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'dia_invalido');
  END IF;

  SELECT COUNT(*),
         COUNT(DISTINCT a.aluno_id),
         COUNT(*) FILTER (
           WHERE a.credito_debitado AND a.ciclo_id IS NOT NULL AND NOT COALESCE(a.credito_estornado, false)
         )
    INTO _ags, _alunos, _com_credito
    FROM public.treino_agendamentos a
   WHERE a.slot_id = p_slot_id
     AND a.status IN ('agendado', 'confirmado')
     AND CASE WHEN _escopo = 'dia' THEN a.data = _data ELSE a.data >= _data END;

  SELECT COUNT(*) INTO _fila
    FROM public.portal_fila_espera f
   WHERE f.tipo = 'treino'
     AND f.slot_id = p_slot_id
     AND f.status = 'ativo'
     AND CASE WHEN _escopo = 'dia' THEN f.data = _data ELSE f.data >= _data END;

  IF _escopo = 'proximos' THEN
    SELECT COUNT(*) INTO _fixos
      FROM public.treino_horarios_fixos hf
     WHERE hf.slot_id = p_slot_id AND hf.ativo = true;
  END IF;

  IF COALESCE(p_previa, true) THEN
    RETURN jsonb_build_object(
      'ok', true, 'previa', true, 'escopo', _escopo, 'data', _data,
      'agendamentos', _ags, 'alunos', _alunos, 'com_credito', _com_credito,
      'fixos', _fixos, 'fila', _fila
    );
  END IF;

  -- 1) O horário deixa de valer ANTES de cancelar as marcações, para a fila não ser avisada de "vaga"
  IF _escopo = 'dia' THEN
    INSERT INTO public.treino_slot_excecoes (
      slot_id, data, horario_inicio, horario_fim, capacidade_maxima,
      instrutor_id, modalidade, observacoes, cancelado, created_by
    ) VALUES (
      _slot.id, _data, _slot.horario_inicio, _slot.horario_fim, _slot.capacidade_maxima,
      _slot.instrutor_id, _slot.modalidade, _slot.observacoes, true, auth.uid()
    )
    ON CONFLICT (slot_id, data) DO UPDATE SET cancelado = true, updated_at = now();
  ELSE
    UPDATE public.treino_slots SET data_fim = _data - 1 WHERE id = _slot.id;

    UPDATE public.treino_horarios_fixos
       SET ativo = false, updated_at = now()
     WHERE slot_id = _slot.id AND ativo = true;
  END IF;

  UPDATE public.portal_fila_espera f
     SET status = 'encerrado', updated_at = now()
   WHERE f.tipo = 'treino'
     AND f.slot_id = p_slot_id
     AND f.status = 'ativo'
     AND CASE WHEN _escopo = 'dia' THEN f.data = _data ELSE f.data >= _data END;

  -- 2) Cancela as marcações com a mesma regra de devolução de crédito usada pela equipe
  FOR _rec IN
    SELECT a.id
      FROM public.treino_agendamentos a
     WHERE a.slot_id = p_slot_id
       AND a.status IN ('agendado', 'confirmado')
       AND CASE WHEN _escopo = 'dia' THEN a.data = _data ELSE a.data >= _data END
     ORDER BY a.data
  LOOP
    _res := public.fn_staff_excluir_treino_agendamento(_rec.id, true);
    IF COALESCE((_res->>'credito_estornado')::boolean, false) THEN
      _devolvidos := _devolvidos + 1;
    END IF;
  END LOOP;

  -- 3) Um aviso por aluno afetado (falha de envio nunca desfaz a exclusão)
  _nome := COALESCE(NULLIF(btrim(_slot.nome_atividade), ''),
                    CASE WHEN _slot.modalidade = 'corrida' THEN 'Corrida' ELSE 'Treino' END);
  _hhmm := to_char(_slot.horario_inicio, 'HH24:MI');

  FOR _rec IN
    SELECT a.aluno_id,
           COUNT(*) AS n,
           MIN(a.data) AS primeira,
           COUNT(*) FILTER (WHERE a.credito_estornado) AS devolvidos
      FROM public.treino_agendamentos a
     WHERE a.slot_id = p_slot_id
       AND a.status = 'cancelado'
       AND a.cancelado_por = 'staff'
       AND a.cancelado_em = now()
       AND CASE WHEN _escopo = 'dia' THEN a.data = _data ELSE a.data >= _data END
     GROUP BY a.aluno_id
  LOOP
    IF _rec.n = 1 THEN
      _corpo := 'O horário de ' || _nome || ' de ' || to_char(_rec.primeira, 'DD/MM') || ' às ' || _hhmm
        || ' foi cancelado pela equipe.'
        || CASE WHEN _rec.devolvidos > 0 THEN ' Seu crédito foi devolvido.' ELSE '' END
        || ' Escolha outro horário pelo app.';
    ELSE
      _corpo := 'Seus ' || _rec.n || ' horários de ' || _nome || ' às ' || _hhmm || ', a partir de '
        || to_char(_rec.primeira, 'DD/MM') || ', foram cancelados pela equipe.'
        || CASE WHEN _rec.devolvidos > 0 THEN ' Seus créditos foram devolvidos.' ELSE '' END
        || ' Escolha outros horários pelo app.';
    END IF;

    BEGIN
      PERFORM public.fn_call_edge_function(
        'send-push-notification',
        jsonb_build_object(
          'aluno_id', _rec.aluno_id,
          'title', 'Horário cancelado',
          'body', _corpo,
          'url', '/portal/agenda?data=' || to_char(_rec.primeira, 'YYYY-MM-DD') || '&aba=treinos',
          'gatilho', 'horario_excluido',
          'referencia', 'horario_excluido:' || _slot.id::text || ':' || _rec.aluno_id::text || ':'
            || to_char(_data, 'YYYY-MM-DD') || ':' || _escopo
        )
      );
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;
  END LOOP;

  INSERT INTO public.audit_log (user_id, operacao, tabela, registro_id, dados_antes, dados_depois)
  VALUES (
    auth.uid(), 'delete', 'treino_slots', _slot.id::text,
    jsonb_build_object(
      'dia_semana', _slot.dia_semana, 'horario_inicio', _slot.horario_inicio,
      'modalidade', _slot.modalidade, 'nome_atividade', _slot.nome_atividade,
      'data_unica', _slot.data_unica, 'data_fim', _slot.data_fim
    ),
    jsonb_build_object(
      'origem', 'equipe_excluir_horario', 'escopo', _escopo, 'data', _data,
      'agendamentos_cancelados', _ags, 'alunos', _alunos,
      'creditos_devolvidos', _devolvidos, 'fixos_removidos', _fixos, 'fila_encerrada', _fila
    )
  );

  RETURN jsonb_build_object(
    'ok', true, 'previa', false, 'escopo', _escopo, 'data', _data,
    'agendamentos', _ags, 'alunos', _alunos, 'creditos_devolvidos', _devolvidos,
    'fixos', _fixos, 'fila', _fila
  );
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.fn_staff_excluir_horario_treino(uuid, date, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_staff_excluir_horario_treino(uuid, date, text, boolean) TO authenticated, service_role;