-- 1. Configuração editável de preços da Avaliação Funcional no portal
INSERT INTO public.sistema_config (chave, valor, descricao)
VALUES (
  'avaliacao_funcional_precos',
  '{"agregador":250,"start":200,"start_plus":200,"power":180,"pro":150,"vip":150,"max":150,"outros":250,"a_partir_de":150}'::jsonb,
  'Preços da compra avulsa de Avaliação Funcional no portal do aluno por plano'
)
ON CONFLICT (chave) DO NOTHING;

-- 2. Item próprio do portal no catálogo de serviços (crédito só após pagamento)
INSERT INTO public.servicos_catalogo (
  nome, atividade, quantidade_sessoes, valor, ativo, codigo, liberar_apos_pagamento
)
SELECT
  'Avaliação Funcional',
  'Avaliação Funcional',
  1,
  250.00,
  true,
  'avaliacao_funcional_portal',
  true
WHERE NOT EXISTS (
  SELECT 1 FROM public.servicos_catalogo WHERE codigo = 'avaliacao_funcional_portal'
);

-- 3. Tabela de reservas temporárias de horário durante o pagamento (2 horas)
CREATE TABLE public.portal_avaliacao_reservas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  aluno_id uuid NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  agenda_modelo_id uuid NOT NULL REFERENCES public.agenda_servicos(id) ON DELETE CASCADE,
  profissional_id uuid NOT NULL,
  data_especifica date NOT NULL,
  horario_inicio time without time zone NOT NULL,
  horario_fim time without time zone NOT NULL,
  local text,
  venda_id uuid NOT NULL REFERENCES public.vendas(id) ON DELETE CASCADE,
  agenda_confirmada_id uuid REFERENCES public.agenda_servicos(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'confirmada', 'liberada')),
  expira_em timestamp with time zone NOT NULL,
  confirmada_em timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT ON public.portal_avaliacao_reservas TO authenticated;
GRANT ALL ON public.portal_avaliacao_reservas TO service_role;

ALTER TABLE public.portal_avaliacao_reservas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Equipe le reservas de avaliacao do portal"
ON public.portal_avaliacao_reservas
FOR SELECT
TO authenticated
USING ((SELECT public.is_staff((SELECT auth.uid()))));

CREATE UNIQUE INDEX uq_portal_aval_reserva_slot_pendente
  ON public.portal_avaliacao_reservas (profissional_id, data_especifica, horario_inicio)
  WHERE status = 'pendente';

CREATE UNIQUE INDEX uq_portal_aval_reserva_venda
  ON public.portal_avaliacao_reservas (venda_id);

CREATE INDEX idx_portal_aval_reserva_aluno
  ON public.portal_avaliacao_reservas (aluno_id, created_at DESC);

CREATE INDEX idx_portal_aval_reserva_modelo
  ON public.portal_avaliacao_reservas (agenda_modelo_id);

-- 4. Classificação do plano principal do aluno para preço da Avaliação Funcional
CREATE OR REPLACE FUNCTION public.fn_portal_avaliacao_categoria_plano(
  p_tipo text,
  p_atividade text DEFAULT NULL,
  p_plano_codigo text DEFAULT NULL
)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO 'public'
AS $$
DECLARE
  v_tipo text := lower(btrim(coalesce(p_tipo, '')));
  v_ativ text := lower(btrim(coalesce(p_atividade, '')));
  v_cod  text := lower(btrim(coalesce(p_plano_codigo, '')));
BEGIN
  IF v_tipo = '' THEN
    RETURN 'outros';
  END IF;
  IF public.fn_is_agregadora(p_tipo) THEN
    RETURN 'agregador';
  END IF;
  IF v_ativ = 'corrida' OR v_tipo ~ '(^|[^a-z])corrida([^a-z]|$)' OR v_tipo ~ 'consultoria' OR v_cod ~ 'consultoria' THEN
    RETURN 'outros';
  END IF;
  IF v_tipo ~ '(^|[^a-z])start\+' THEN
    RETURN 'start_plus';
  END IF;
  IF v_tipo ~ '(^|[^a-z])start([^a-z+]|$)' OR v_cod ~ '^start_' THEN
    RETURN 'start';
  END IF;
  IF v_tipo ~ '(^|[^a-z])power([^a-z]|$)' OR v_cod ~ '^power_' THEN
    RETURN 'power';
  END IF;
  IF v_tipo ~ '(^|[^a-z])pro([^a-z]|$)' OR v_cod ~ '^pro_' THEN
    RETURN 'pro';
  END IF;
  IF v_tipo ~ '(^|[^a-z])vip([^a-z]|$)' THEN
    RETURN 'vip';
  END IF;
  IF v_tipo ~ '(^|[^a-z])max([^a-z]|$)' THEN
    RETURN 'max';
  END IF;
  RETURN 'outros';
END;
$$;

REVOKE ALL ON FUNCTION public.fn_portal_avaliacao_categoria_plano(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_portal_avaliacao_categoria_plano(text, text, text) TO authenticated, service_role;

-- 5. Leitura da tabela de preços em sistema_config
CREATE OR REPLACE FUNCTION public.fn_portal_avaliacao_precos()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_cfg jsonb;
BEGIN
  SELECT valor INTO v_cfg
  FROM public.sistema_config
  WHERE chave = 'avaliacao_funcional_precos'
  LIMIT 1;

  RETURN jsonb_build_object(
    'agregador',   COALESCE((v_cfg->>'agregador')::numeric, 250),
    'start',       COALESCE((v_cfg->>'start')::numeric, 200),
    'start_plus',  COALESCE((v_cfg->>'start_plus')::numeric, 200),
    'power',       COALESCE((v_cfg->>'power')::numeric, 180),
    'pro',         COALESCE((v_cfg->>'pro')::numeric, 150),
    'vip',         COALESCE((v_cfg->>'vip')::numeric, 150),
    'max',         COALESCE((v_cfg->>'max')::numeric, 150),
    'outros',      COALESCE((v_cfg->>'outros')::numeric, 250),
    'a_partir_de', COALESCE((v_cfg->>'a_partir_de')::numeric, 150)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.fn_portal_avaliacao_precos() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_portal_avaliacao_precos() TO authenticated, service_role;

-- 6. Resumo do card "Avaliação Funcional" na Home do portal
CREATE OR REPLACE FUNCTION public.fn_portal_avaliacao_resumo()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _aluno_id uuid;
  _aluno record;
  _resp_nome text;
  _plano record;
  _cat text := 'outros';
  _precos jsonb;
  _preco numeric;
  _a_partir numeric;
  _base int := 0;
  _comprado int := 0;
  _usado int := 0;
  _plano_restante int := 0;
  _cred_disp int := 0;
  _prox record;
  _res record;
  _token text;
  _agora_br timestamp := (now() AT TIME ZONE 'America/Sao_Paulo');
BEGIN
  _aluno_id := public.fn_current_aluno_id();
  IF _aluno_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'aluno_nao_encontrado');
  END IF;

  SELECT a.id, a.responsavel_id INTO _aluno
  FROM public.alunos a
  WHERE a.id = _aluno_id;

  IF _aluno.responsavel_id IS NOT NULL THEN
    SELECT p.full_name INTO _resp_nome
    FROM public.profiles p
    WHERE p.user_id = _aluno.responsavel_id
    LIMIT 1;
  END IF;

  SELECT * INTO _plano FROM public.fn_plano_principal_ativo(_aluno_id);

  IF _plano.id IS NOT NULL THEN
    _cat := public.fn_portal_avaliacao_categoria_plano(_plano.tipo, _plano.atividade, _plano.plano_codigo);

    SELECT COALESCE(MAX((regexp_match(s, '^(\d+)\s+(.+)$'))[1]::int), 0)
      INTO _base
    FROM unnest(_plano.servicos) AS s
    WHERE (regexp_match(s, '^(\d+)\s+(.+)$'))[2] = 'Avaliação Funcional';

    SELECT COALESCE(SUM(quantidade), 0) INTO _comprado
    FROM public.consumo_servicos
    WHERE aluno_id = _aluno_id AND plano_id = _plano.id
      AND tipo_servico = 'Avaliação Funcional' AND tipo_registro = 'compra';

    SELECT COUNT(*) INTO _usado
    FROM public.consumo_servicos
    WHERE aluno_id = _aluno_id AND plano_id = _plano.id
      AND tipo_servico = 'Avaliação Funcional'
      AND (agenda_id IS NOT NULL OR tipo_registro = 'uso_manual');

    _plano_restante := GREATEST((_base + _comprado) - _usado, 0);
  END IF;

  SELECT COALESCE(SUM(
    CASE WHEN ilimitado THEN 999999
         ELSE GREATEST(quantidade_inicial - quantidade_usada, 0) END), 0)
    INTO _cred_disp
  FROM public.creditos_aluno
  WHERE aluno_id = _aluno_id
    AND atividade = 'Avaliação Funcional'
    AND ativo = true
    AND (data_validade IS NULL OR data_validade >= CURRENT_DATE);

  _precos := public.fn_portal_avaliacao_precos();
  _preco := COALESCE((_precos->>_cat)::numeric, (_precos->>'outros')::numeric, 250);
  _a_partir := COALESCE((_precos->>'a_partir_de')::numeric, 150);

  SELECT s.id, s.data_especifica, s.horario_inicio, s.horario_fim, s.local
    INTO _prox
  FROM public.agenda_servicos s
  WHERE s.aluno_id = _aluno_id
    AND s.atividade = 'Avaliação Funcional'
    AND s.data_especifica IS NOT NULL
    AND (s.data_especifica + s.horario_inicio) > _agora_br
  ORDER BY s.data_especifica ASC, s.horario_inicio ASC
  LIMIT 1;

  SELECT r.id, r.data_especifica, r.horario_inicio, r.horario_fim, r.expira_em, r.venda_id
    INTO _res
  FROM public.portal_avaliacao_reservas r
  WHERE r.aluno_id = _aluno_id
    AND r.status = 'pendente'
    AND r.expira_em > now()
  ORDER BY r.created_at DESC
  LIMIT 1;

  IF _res.id IS NOT NULL THEN
    SELECT l.token INTO _token
    FROM public.links_pagamento l
    WHERE l.venda_id = _res.venda_id
      AND l.usado_em IS NULL
      AND l.expira_em > now()
    ORDER BY l.criado_em DESC
    LIMIT 1;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'tem_responsavel', _aluno.responsavel_id IS NOT NULL,
    'responsavel_nome', _resp_nome,
    'categoria_plano', _cat,
    'plano_tipo', _plano.tipo,
    'eh_agregador', _cat = 'agregador',
    'creditos_disponiveis', _plano_restante + _cred_disp,
    'creditos_plano', _plano_restante,
    'creditos_avulso', _cred_disp,
    'preco', _preco,
    'a_partir_de', _a_partir,
    'proxima_avaliacao', CASE WHEN _prox.id IS NOT NULL THEN jsonb_build_object(
      'id', _prox.id,
      'data_especifica', _prox.data_especifica,
      'horario_inicio', to_char(_prox.horario_inicio, 'HH24:MI'),
      'horario_fim', to_char(_prox.horario_fim, 'HH24:MI'),
      'local', _prox.local
    ) ELSE NULL END,
    'reserva_pendente', CASE WHEN _res.id IS NOT NULL AND _token IS NOT NULL THEN jsonb_build_object(
      'id', _res.id,
      'data_especifica', _res.data_especifica,
      'horario_inicio', to_char(_res.horario_inicio, 'HH24:MI'),
      'horario_fim', to_char(_res.horario_fim, 'HH24:MI'),
      'expira_em', _res.expira_em,
      'token', _token
    ) ELSE NULL END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.fn_portal_avaliacao_resumo() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_portal_avaliacao_resumo() TO authenticated, service_role;

-- 7. Horários livres de Avaliação Funcional do professor responsável nos próximos 21 dias
CREATE OR REPLACE FUNCTION public.fn_portal_avaliacao_horarios()
RETURNS TABLE(
  agenda_id uuid,
  data_especifica date,
  horario_inicio time without time zone,
  horario_fim time without time zone,
  local text,
  profissional_id uuid
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _aluno_id uuid;
  _resp_id uuid;
  _agora_br timestamp := (now() AT TIME ZONE 'America/Sao_Paulo');
  _hoje date := (_agora_br)::date;
  _fim date := _hoje + 20;
BEGIN
  _aluno_id := public.fn_current_aluno_id();
  IF _aluno_id IS NULL THEN RETURN; END IF;

  SELECT a.responsavel_id INTO _resp_id
  FROM public.alunos a
  WHERE a.id = _aluno_id;

  IF _resp_id IS NULL THEN RETURN; END IF;

  RETURN QUERY
  WITH dias AS (
    SELECT gs::date AS dia
    FROM generate_series(_hoje::timestamp, _fim::timestamp, interval '1 day') AS gs
  ),
  candidatos AS (
    -- Horários fixos da grade do responsável
    SELECT
      s.id AS agenda_id,
      d.dia AS data_especifica,
      s.horario_inicio,
      s.horario_fim,
      s.local,
      s.profissional_id
    FROM public.agenda_servicos s
    JOIN dias d ON EXTRACT(DOW FROM d.dia)::int = s.dia_semana
    WHERE s.atividade = 'Avaliação Funcional'
      AND s.aluno_id IS NULL
      AND s.visivel_portal = true
      AND s.tipo = 'fixo'
      AND s.profissional_id = _resp_id
      AND (s.data_inicio IS NULL OR d.dia >= s.data_inicio)
      AND NOT EXISTS (
        SELECT 1 FROM public.agenda_servicos_excecoes e
        WHERE e.agenda_id = s.id AND e.data_excecao = d.dia
      )

    UNION ALL

    -- Horários avulsos livres do responsável
    SELECT
      s.id AS agenda_id,
      s.data_especifica,
      s.horario_inicio,
      s.horario_fim,
      s.local,
      s.profissional_id
    FROM public.agenda_servicos s
    WHERE s.atividade = 'Avaliação Funcional'
      AND s.aluno_id IS NULL
      AND s.visivel_portal = true
      AND s.tipo = 'avulso'
      AND s.profissional_id = _resp_id
      AND s.data_especifica BETWEEN _hoje AND _fim
  )
  SELECT
    c.agenda_id,
    c.data_especifica,
    c.horario_inicio,
    c.horario_fim,
    c.local,
    c.profissional_id
  FROM candidatos c
  WHERE (c.data_especifica + c.horario_inicio) > _agora_br
    AND NOT EXISTS (
      SELECT 1 FROM public.agenda_servicos oc
      WHERE oc.profissional_id = c.profissional_id
        AND oc.data_especifica = c.data_especifica
        AND oc.horario_inicio = c.horario_inicio
        AND oc.aluno_id IS NOT NULL
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.portal_avaliacao_reservas r
      WHERE r.profissional_id = c.profissional_id
        AND r.data_especifica = c.data_especifica
        AND r.horario_inicio = c.horario_inicio
        AND r.status = 'pendente'
        AND r.expira_em > now()
    )
  ORDER BY c.data_especifica ASC, c.horario_inicio ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_portal_avaliacao_horarios() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_portal_avaliacao_horarios() TO authenticated, service_role;

-- 8. Agendamento com crédito (restrito ao professor responsável; delega para fn_agendar_servico)
CREATE OR REPLACE FUNCTION public.fn_portal_avaliacao_agendar(
  p_agenda_servico_id uuid,
  p_data date
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $$
DECLARE
  _aluno_id uuid;
  _resp_id uuid;
  _tpl record;
  _hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  _aluno_id := public.fn_current_aluno_id();
  IF _aluno_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'aluno_nao_encontrado');
  END IF;

  SELECT a.responsavel_id INTO _resp_id FROM public.alunos a WHERE a.id = _aluno_id;
  IF _resp_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'sem_responsavel');
  END IF;

  IF p_data < _hoje OR p_data > _hoje + 20 THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'horario_invalido');
  END IF;

  SELECT * INTO _tpl
  FROM public.agenda_servicos
  WHERE id = p_agenda_servico_id
    AND aluno_id IS NULL
    AND atividade = 'Avaliação Funcional'
    AND visivel_portal = true
    AND profissional_id = _resp_id;

  IF _tpl.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'horario_invalido');
  END IF;

  IF _tpl.tipo = 'fixo' AND (
    EXTRACT(DOW FROM p_data)::int <> _tpl.dia_semana
    OR EXISTS (SELECT 1 FROM public.agenda_servicos_excecoes e WHERE e.agenda_id = _tpl.id AND e.data_excecao = p_data)
  ) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'horario_invalido');
  END IF;

  IF _tpl.tipo = 'avulso' AND _tpl.data_especifica IS DISTINCT FROM p_data THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'horario_invalido');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.portal_avaliacao_reservas r
    WHERE r.profissional_id = _tpl.profissional_id
      AND r.data_especifica = p_data
      AND r.horario_inicio = _tpl.horario_inicio
      AND r.status = 'pendente'
      AND r.expira_em > now()
      AND r.aluno_id <> _aluno_id
  ) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'sem_vaga');
  END IF;

  RETURN public.fn_agendar_servico(p_agenda_servico_id, p_data);
END;
$$;

REVOKE ALL ON FUNCTION public.fn_portal_avaliacao_agendar(uuid, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_portal_avaliacao_agendar(uuid, date) TO authenticated, service_role;

-- 9. Compra avulsa com reserva de horário por 2 horas (Pix ou cartão 1x/2x)
CREATE OR REPLACE FUNCTION public.fn_portal_avaliacao_comprar(
  p_agenda_servico_id uuid,
  p_data date,
  p_parcelas integer DEFAULT 1
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $$
DECLARE
  _aluno_id uuid;
  _resp_id uuid;
  _tpl record;
  _cat record;
  _plano record;
  _categoria text := 'outros';
  _precos jsonb;
  _preco numeric;
  _venda_id uuid;
  _token text;
  _reserva_id uuid;
  _expira_em timestamptz := now() + interval '2 hours';
  _agora_br timestamp := (now() AT TIME ZONE 'America/Sao_Paulo');
  _hoje date := _agora_br::date;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'nao_autenticado');
  END IF;

  _aluno_id := public.fn_current_aluno_id();
  IF _aluno_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'aluno_nao_encontrado');
  END IF;

  IF public.fn_aluno_somente_online(_aluno_id) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'somente_online');
  END IF;

  IF p_parcelas IS NULL OR p_parcelas NOT IN (1, 2) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'parcelas_invalidas');
  END IF;

  SELECT a.responsavel_id INTO _resp_id FROM public.alunos a WHERE a.id = _aluno_id;
  IF _resp_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'sem_responsavel');
  END IF;

  IF p_data < _hoje OR p_data > _hoje + 20 THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'horario_invalido');
  END IF;

  SELECT * INTO _tpl
  FROM public.agenda_servicos
  WHERE id = p_agenda_servico_id
    AND aluno_id IS NULL
    AND atividade = 'Avaliação Funcional'
    AND visivel_portal = true
    AND profissional_id = _resp_id;

  IF _tpl.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'horario_invalido');
  END IF;

  IF _tpl.tipo = 'fixo' AND (
    (_tpl.data_inicio IS NOT NULL AND p_data < _tpl.data_inicio)
    OR EXTRACT(DOW FROM p_data)::int <> _tpl.dia_semana
    OR EXISTS (SELECT 1 FROM public.agenda_servicos_excecoes e WHERE e.agenda_id = _tpl.id AND e.data_excecao = p_data)
  ) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'horario_invalido');
  END IF;

  IF _tpl.tipo = 'avulso' AND _tpl.data_especifica IS DISTINCT FROM p_data THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'horario_invalido');
  END IF;

  IF (p_data + _tpl.horario_inicio) <= _agora_br THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'horario_passado');
  END IF;

  SELECT * INTO _cat
  FROM public.servicos_catalogo
  WHERE codigo = 'avaliacao_funcional_portal' AND ativo AND liberar_apos_pagamento
  LIMIT 1;

  IF _cat IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'item_indisponivel');
  END IF;

  -- Trava por horário para impedir duas reservas simultâneas no mesmo slot
  PERFORM pg_advisory_xact_lock(
    hashtext('portal_aval_slot:' || _tpl.profissional_id::text || ':' || p_data::text || ':' || _tpl.horario_inicio::text)
  );

  -- Libera reservas vencidas desse slot e eventuais reservas pendentes anteriores do mesmo aluno
  UPDATE public.portal_avaliacao_reservas
  SET status = 'liberada', updated_at = now()
  WHERE status = 'pendente'
    AND (
      (profissional_id = _tpl.profissional_id AND data_especifica = p_data AND horario_inicio = _tpl.horario_inicio AND expira_em <= now())
      OR aluno_id = _aluno_id
    );

  IF EXISTS (
    SELECT 1 FROM public.agenda_servicos
    WHERE profissional_id = _tpl.profissional_id
      AND data_especifica = p_data
      AND horario_inicio = _tpl.horario_inicio
      AND aluno_id IS NOT NULL
  ) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'sem_vaga');
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.portal_avaliacao_reservas
    WHERE profissional_id = _tpl.profissional_id
      AND data_especifica = p_data
      AND horario_inicio = _tpl.horario_inicio
      AND status = 'pendente'
      AND expira_em > now()
  ) THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'sem_vaga');
  END IF;

  -- Preço sempre calculado no servidor pela configuração vigente
  SELECT * INTO _plano FROM public.fn_plano_principal_ativo(_aluno_id);
  IF _plano.id IS NOT NULL THEN
    _categoria := public.fn_portal_avaliacao_categoria_plano(_plano.tipo, _plano.atividade, _plano.plano_codigo);
  END IF;
  _precos := public.fn_portal_avaliacao_precos();
  _preco := COALESCE((_precos->>_categoria)::numeric, (_precos->>'outros')::numeric, 250);
  IF _preco <= 0 THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'preco_invalido');
  END IF;

  INSERT INTO public.vendas (
    aluno_id, tipo, catalogo_id, nome_snapshot, valor, desconto, valor_final,
    status_pagamento, origem, parcelas, canal_pagamento
  )
  VALUES (
    _aluno_id, 'servico', _cat.id, 'Avaliação Funcional', _preco, 0, _preco,
    'pendente', 'portal_avulso', p_parcelas, 'online'
  )
  RETURNING id INTO _venda_id;

  _token := encode(extensions.gen_random_bytes(24), 'hex');
  INSERT INTO public.links_pagamento (venda_id, token, criado_por, expira_em)
  VALUES (_venda_id, _token, auth.uid(), _expira_em);

  INSERT INTO public.portal_avaliacao_reservas (
    aluno_id, agenda_modelo_id, profissional_id, data_especifica,
    horario_inicio, horario_fim, local, venda_id, status, expira_em
  )
  VALUES (
    _aluno_id, _tpl.id, _tpl.profissional_id, p_data,
    _tpl.horario_inicio, _tpl.horario_fim, _tpl.local, _venda_id, 'pendente', _expira_em
  )
  RETURNING id INTO _reserva_id;

  RETURN jsonb_build_object(
    'ok', true,
    'token', _token,
    'venda_id', _venda_id,
    'reserva_id', _reserva_id,
    'valor', _preco,
    'parcelas', p_parcelas,
    'expira_em', _expira_em
  );
END;
$$;

REVOKE ALL ON FUNCTION public.fn_portal_avaliacao_comprar(uuid, date, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_portal_avaliacao_comprar(uuid, date, integer) TO authenticated, service_role;

-- 10. Aviso à equipe quando não há horários de Avaliação Funcional (máx. 1 por aluno a cada 7 dias)
CREATE OR REPLACE FUNCTION public.fn_portal_avaliacao_sem_horario()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _aluno_id uuid;
  _aluno record;
  _notif_id uuid;
  _titulo text := 'Avaliação Funcional sem horário no portal';
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'nao_autenticado');
  END IF;

  _aluno_id := public.fn_current_aluno_id();
  IF _aluno_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'erro', 'aluno_nao_encontrado');
  END IF;

  SELECT a.id, a.nome, a.responsavel_id INTO _aluno
  FROM public.alunos a
  WHERE a.id = _aluno_id;

  IF EXISTS (
    SELECT 1 FROM public.notificacoes n
    WHERE n.aluno_id = _aluno_id
      AND n.titulo = _titulo
      AND n.created_at > now() - interval '7 days'
  ) THEN
    RETURN jsonb_build_object('ok', true, 'avisado', false);
  END IF;

  INSERT INTO public.notificacoes (titulo, descricao, categoria, prioridade, tipo, criado_por, aluno_id)
  VALUES (
    _titulo,
    CASE
      WHEN _aluno.responsavel_id IS NULL THEN
        COALESCE(_aluno.nome, 'Aluno') || ' tentou agendar Avaliação Funcional pelo portal, mas não tem professor responsável vinculado.'
      ELSE
        COALESCE(_aluno.nome, 'Aluno') || ' tentou agendar Avaliação Funcional pelo portal, mas o professor responsável não tinha horários livres nos próximos 21 dias.'
    END,
    'aluno',
    'media',
    'simples',
    auth.uid(),
    _aluno_id
  )
  RETURNING id INTO _notif_id;

  INSERT INTO public.notificacao_destinatarios (notificacao_id, usuario_id)
  SELECT DISTINCT _notif_id, dest.user_id
  FROM (
    SELECT ur.user_id
    FROM public.user_roles ur
    WHERE ur.role IN ('admin', 'coordenador')
    UNION
    SELECT _aluno.responsavel_id AS user_id
    WHERE _aluno.responsavel_id IS NOT NULL
  ) AS dest
  WHERE dest.user_id IS NOT NULL;

  RETURN jsonb_build_object('ok', true, 'avisado', true, 'notificacao_id', _notif_id);
END;
$$;

REVOKE ALL ON FUNCTION public.fn_portal_avaliacao_sem_horario() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_portal_avaliacao_sem_horario() TO authenticated, service_role;

-- 11. Gatilho após pagamento: confirma a avaliação reservada e consome o crédito recém-criado
CREATE OR REPLACE FUNCTION public.fn_vendas_confirmar_avaliacao_portal()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $$
DECLARE
  _res record;
  _tpl record;
  _ocupado boolean;
  _novo_id uuid;
  _agora_br timestamp := (now() AT TIME ZONE 'America/Sao_Paulo');
BEGIN
  IF NEW.status_pagamento IS DISTINCT FROM 'pago'
     OR (TG_OP = 'UPDATE' AND OLD.status_pagamento = 'pago') THEN
    RETURN NEW;
  END IF;

  SELECT * INTO _res
  FROM public.portal_avaliacao_reservas
  WHERE venda_id = NEW.id
    AND status = 'pendente'
  FOR UPDATE;

  IF _res IS NULL THEN
    RETURN NEW;
  END IF;

  BEGIN
    PERFORM pg_advisory_xact_lock(
      hashtext('portal_aval_slot:' || _res.profissional_id::text || ':' || _res.data_especifica::text || ':' || _res.horario_inicio::text)
    );

    SELECT EXISTS (
      SELECT 1 FROM public.agenda_servicos
      WHERE profissional_id = _res.profissional_id
        AND data_especifica = _res.data_especifica
        AND horario_inicio = _res.horario_inicio
        AND aluno_id IS NOT NULL
    ) INTO _ocupado;

    IF _ocupado OR (_res.data_especifica + _res.horario_inicio) <= _agora_br THEN
      UPDATE public.portal_avaliacao_reservas
      SET status = 'liberada', updated_at = now()
      WHERE id = _res.id;

      INSERT INTO public.system_logs (modulo, acao, mensagem, payload)
      VALUES (
        'portal_avaliacao',
        'horario_indisponivel_pos_pagamento',
        'Horário reservado não estava mais livre ao confirmar pagamento; crédito mantido para o aluno.',
        jsonb_build_object('venda_id', NEW.id, 'reserva_id', _res.id, 'aluno_id', _res.aluno_id)
      );
      RETURN NEW;
    END IF;

    INSERT INTO public.agenda_servicos (
      atividade, local, dia_semana, horario_inicio, horario_fim, tipo,
      data_especifica, profissional_id, aluno_id, observacoes, credito_origem
    )
    VALUES (
      'Avaliação Funcional',
      _res.local,
      EXTRACT(DOW FROM _res.data_especifica)::int,
      _res.horario_inicio,
      _res.horario_fim,
      'avulso',
      _res.data_especifica,
      _res.profissional_id,
      _res.aluno_id,
      'Agendado pelo app do aluno (compra avulsa)',
      'servico'
    )
    RETURNING id INTO _novo_id;

    SELECT tipo INTO _tpl FROM public.agenda_servicos WHERE id = _res.agenda_modelo_id;
    IF _tpl.tipo = 'fixo' THEN
      BEGIN
        INSERT INTO public.agenda_servicos_excecoes (agenda_id, data_excecao)
        VALUES (_res.agenda_modelo_id, _res.data_especifica);
      EXCEPTION WHEN OTHERS THEN
        NULL;
      END;
    END IF;

    UPDATE public.portal_avaliacao_reservas
    SET status = 'confirmada',
        agenda_confirmada_id = _novo_id,
        confirmada_em = now(),
        updated_at = now()
    WHERE id = _res.id;

    PERFORM public.fn_call_edge_function(
      'whatsapp-disparo-agenda',
      jsonb_build_object('evento', 'agendamento_criado', 'agenda_id', _novo_id)
    );
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO public.system_logs (modulo, acao, mensagem, payload)
    VALUES (
      'portal_avaliacao',
      'erro_confirmacao_pos_pagamento',
      'Falha ao confirmar Avaliação Funcional após pagamento: ' || SQLERRM,
      jsonb_build_object('venda_id', NEW.id, 'reserva_id', _res.id, 'aluno_id', _res.aluno_id)
    );
  END;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_vendas_confirmar_avaliacao_portal() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_vendas_confirmar_avaliacao_portal() TO service_role;

CREATE TRIGGER trg_vendas_z_confirmar_avaliacao_portal
AFTER INSERT OR UPDATE OF status_pagamento ON public.vendas
FOR EACH ROW
EXECUTE FUNCTION public.fn_vendas_confirmar_avaliacao_portal();
