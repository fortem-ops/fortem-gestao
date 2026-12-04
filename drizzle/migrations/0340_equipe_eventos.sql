-- Calendário da Equipe — Fase 2: eventos internos (reuniões, conversas), notas e combinados.

-- 1. Tarefas criadas a partir de combinados do calendário
ALTER TABLE public.tarefas DROP CONSTRAINT IF EXISTS tarefas_origem_check;
ALTER TABLE public.tarefas ADD CONSTRAINT tarefas_origem_check
  CHECK (origem = ANY (ARRAY['tecnico'::text, 'pipeline'::text, 'calendario'::text]));

-- 2. Tabelas
CREATE TABLE public.equipe_evento_tipos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL UNIQUE CHECK (length(btrim(nome)) BETWEEN 2 AND 60),
  cor text NOT NULL DEFAULT '#64748B' CHECK (cor ~ '^#[0-9A-Fa-f]{6}$'),
  duracao_padrao_min integer NOT NULL DEFAULT 60 CHECK (duracao_padrao_min BETWEEN 5 AND 480),
  permite_notas boolean NOT NULL DEFAULT true,
  envia_push boolean NOT NULL DEFAULT true,
  ativo boolean NOT NULL DEFAULT true,
  sistema boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.equipe_evento_tipos TO authenticated;
GRANT ALL ON public.equipe_evento_tipos TO service_role;
ALTER TABLE public.equipe_evento_tipos ENABLE ROW LEVEL SECURITY;

INSERT INTO public.equipe_evento_tipos (nome, cor, duracao_padrao_min, permite_notas, envia_push, ativo, sistema) VALUES
  ('Reunião', '#64748B', 60, true, true, true, true),
  ('Reunião Técnica', '#4F46E5', 60, true, true, true, true),
  ('Reunião Administrativa/Comercial', '#92400E', 60, true, true, true, true),
  ('Conversa', '#9333EA', 30, true, true, true, true);

CREATE TABLE public.equipe_eventos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo_id uuid NOT NULL REFERENCES public.equipe_evento_tipos(id) ON DELETE RESTRICT,
  titulo text NOT NULL CHECK (length(btrim(titulo)) BETWEEN 1 AND 120),
  inicio timestamptz NOT NULL,
  fim timestamptz NOT NULL,
  local text,
  pauta text,
  status text NOT NULL DEFAULT 'agendado' CHECK (status IN ('agendado', 'realizado', 'cancelado')),
  criado_por uuid NOT NULL,
  serie_id uuid,
  serie_regra text CHECK (serie_regra IN ('semanal', 'quinzenal', 'mensal')),
  serie_ate date,
  avisar_push boolean NOT NULL DEFAULT false,
  incluir_lembrete boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (fim > inicio)
);
CREATE INDEX idx_equipe_eventos_inicio ON public.equipe_eventos (inicio);
CREATE INDEX idx_equipe_eventos_serie ON public.equipe_eventos (serie_id, inicio) WHERE serie_id IS NOT NULL;
GRANT SELECT ON public.equipe_eventos TO authenticated;
GRANT ALL ON public.equipe_eventos TO service_role;
ALTER TABLE public.equipe_eventos ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.equipe_evento_participantes (
  evento_id uuid NOT NULL REFERENCES public.equipe_eventos(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  PRIMARY KEY (evento_id, user_id)
);
CREATE INDEX idx_equipe_evento_part_user ON public.equipe_evento_participantes (user_id, evento_id);
GRANT SELECT ON public.equipe_evento_participantes TO authenticated;
GRANT ALL ON public.equipe_evento_participantes TO service_role;
ALTER TABLE public.equipe_evento_participantes ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.equipe_evento_notas (
  evento_id uuid PRIMARY KEY REFERENCES public.equipe_eventos(id) ON DELETE CASCADE,
  texto text NOT NULL DEFAULT '',
  editado_por uuid,
  editado_em timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.equipe_evento_notas TO authenticated;
GRANT ALL ON public.equipe_evento_notas TO service_role;
ALTER TABLE public.equipe_evento_notas ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.equipe_evento_combinados (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  evento_id uuid NOT NULL REFERENCES public.equipe_eventos(id) ON DELETE CASCADE,
  texto text NOT NULL CHECK (length(btrim(texto)) BETWEEN 1 AND 300),
  responsavel_id uuid,
  prazo date,
  feito boolean NOT NULL DEFAULT false,
  tarefa_id uuid REFERENCES public.tarefas(id) ON DELETE SET NULL,
  criado_por uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_equipe_combinados_evento ON public.equipe_evento_combinados (evento_id);
CREATE UNIQUE INDEX uq_equipe_combinados_tarefa ON public.equipe_evento_combinados (tarefa_id) WHERE tarefa_id IS NOT NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.equipe_evento_combinados TO authenticated;
GRANT ALL ON public.equipe_evento_combinados TO service_role;
ALTER TABLE public.equipe_evento_combinados ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.equipe_servico_cores (
  atividade text PRIMARY KEY,
  cor text NOT NULL CHECK (cor ~ '^#[0-9A-Fa-f]{6}$'),
  updated_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.equipe_servico_cores (atividade, cor) VALUES
  ('Treino Experimental', '#2563EB'), ('Avaliação Funcional', '#EA580C'), ('Nutrição', '#16A34A'),
  ('Reabilitação', '#0D9488'), ('Recovery (Bota de Compressão)', '#DB2777');
GRANT SELECT, UPDATE ON public.equipe_servico_cores TO authenticated;
GRANT ALL ON public.equipe_servico_cores TO service_role;
ALTER TABLE public.equipe_servico_cores ENABLE ROW LEVEL SECURITY;

-- 3. Funções auxiliares (antes das políticas)
CREATE OR REPLACE FUNCTION public.fn_eq_gestor(p_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p_uid IS NOT NULL AND (public.has_role(p_uid, 'admin') OR public.has_role(p_uid, 'coordenador'))
$$;
CREATE OR REPLACE FUNCTION public.fn_eq_participa(p_evento uuid, p_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.equipe_evento_participantes WHERE evento_id = p_evento AND user_id = p_uid)
$$;
CREATE OR REPLACE FUNCTION public.fn_eq_pode_ver(p_evento uuid, p_uid uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p_uid IS NOT NULL AND public.is_staff(p_uid)
     AND (public.fn_eq_gestor(p_uid) OR public.fn_eq_participa(p_evento, p_uid))
$$;
CREATE OR REPLACE FUNCTION public.fn_eq_notas_abertas(p_evento uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.equipe_eventos e JOIN public.equipe_evento_tipos t ON t.id = e.tipo_id
                 WHERE e.id = p_evento AND e.status <> 'cancelado' AND t.permite_notas)
$$;
REVOKE ALL ON FUNCTION public.fn_eq_gestor(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_eq_participa(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_eq_pode_ver(uuid, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_eq_notas_abertas(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_eq_gestor(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.fn_eq_participa(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.fn_eq_pode_ver(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.fn_eq_notas_abertas(uuid) TO authenticated, service_role;

-- 4. Políticas
CREATE POLICY eq_tipos_select ON public.equipe_evento_tipos FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY eq_tipos_insert ON public.equipe_evento_tipos FOR INSERT TO authenticated WITH CHECK (public.fn_eq_gestor(auth.uid()) AND NOT sistema);
CREATE POLICY eq_tipos_update ON public.equipe_evento_tipos FOR UPDATE TO authenticated
  USING (public.fn_eq_gestor(auth.uid())) WITH CHECK (public.fn_eq_gestor(auth.uid()));

CREATE POLICY eq_eventos_select ON public.equipe_eventos FOR SELECT TO authenticated USING (public.fn_eq_pode_ver(id, auth.uid()));
CREATE POLICY eq_part_select ON public.equipe_evento_participantes FOR SELECT TO authenticated USING (public.fn_eq_pode_ver(evento_id, auth.uid()));

CREATE POLICY eq_notas_select ON public.equipe_evento_notas FOR SELECT TO authenticated USING (public.fn_eq_pode_ver(evento_id, auth.uid()));
CREATE POLICY eq_notas_insert ON public.equipe_evento_notas FOR INSERT TO authenticated
  WITH CHECK (public.fn_eq_pode_ver(evento_id, auth.uid()) AND public.fn_eq_notas_abertas(evento_id));
CREATE POLICY eq_notas_update ON public.equipe_evento_notas FOR UPDATE TO authenticated
  USING (public.fn_eq_pode_ver(evento_id, auth.uid()) AND public.fn_eq_notas_abertas(evento_id))
  WITH CHECK (public.fn_eq_pode_ver(evento_id, auth.uid()) AND public.fn_eq_notas_abertas(evento_id));

CREATE POLICY eq_comb_select ON public.equipe_evento_combinados FOR SELECT TO authenticated USING (public.fn_eq_pode_ver(evento_id, auth.uid()));
CREATE POLICY eq_comb_insert ON public.equipe_evento_combinados FOR INSERT TO authenticated WITH CHECK (public.fn_eq_pode_ver(evento_id, auth.uid()));
CREATE POLICY eq_comb_update ON public.equipe_evento_combinados FOR UPDATE TO authenticated
  USING (public.fn_eq_pode_ver(evento_id, auth.uid())) WITH CHECK (public.fn_eq_pode_ver(evento_id, auth.uid()));
CREATE POLICY eq_comb_delete ON public.equipe_evento_combinados FOR DELETE TO authenticated USING (public.fn_eq_gestor(auth.uid()));

CREATE POLICY eq_cores_select ON public.equipe_servico_cores FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY eq_cores_update ON public.equipe_servico_cores FOR UPDATE TO authenticated
  USING (public.fn_eq_gestor(auth.uid())) WITH CHECK (public.fn_eq_gestor(auth.uid()));

-- 5. Gatilhos de proteção
CREATE OR REPLACE FUNCTION public.fn_eq_tipos_proteger()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.sistema AND (NEW.nome IS DISTINCT FROM OLD.nome OR NOT NEW.sistema) THEN
    RAISE EXCEPTION 'Tipos padrão não podem ser renomeados.' USING ERRCODE = '42501';
  END IF;
  NEW.sistema := OLD.sistema;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER trg_eq_tipos_proteger BEFORE UPDATE ON public.equipe_evento_tipos
  FOR EACH ROW EXECUTE FUNCTION public.fn_eq_tipos_proteger();

CREATE OR REPLACE FUNCTION public.fn_eq_notas_autor()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.editado_por := coalesce(auth.uid(), NEW.editado_por);
  NEW.editado_em := now();
  RETURN NEW;
END $$;
CREATE TRIGGER trg_eq_notas_autor BEFORE INSERT OR UPDATE ON public.equipe_evento_notas
  FOR EACH ROW EXECUTE FUNCTION public.fn_eq_notas_autor();

CREATE OR REPLACE FUNCTION public.fn_eq_combinados_proteger()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF coalesce(current_setting('fortem.eq_tarefa', true), '') <> '1' THEN
    IF TG_OP = 'INSERT' THEN
      NEW.tarefa_id := NULL;
      NEW.criado_por := auth.uid();
    ELSE
      NEW.tarefa_id := OLD.tarefa_id;
      NEW.evento_id := OLD.evento_id;
      NEW.criado_por := OLD.criado_por;
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
CREATE TRIGGER trg_eq_combinados_proteger BEFORE INSERT OR UPDATE ON public.equipe_evento_combinados
  FOR EACH ROW EXECUTE FUNCTION public.fn_eq_combinados_proteger();

-- 6. Recorrência: ocorrências no horário de Brasília (máx. 52 e 1 ano)
CREATE OR REPLACE FUNCTION public.fn_eq_ocorrencias(p_inicio timestamptz, p_repetir text, p_ate date)
RETURNS SETOF timestamptz LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE
  v_local timestamp := p_inicio AT TIME ZONE 'America/Sao_Paulo';
  v_dia int := extract(day FROM v_local)::int;
  v_n int := 0;
  v_cont int := 0;
  v_cand timestamp;
  v_mes date;
BEGIN
  IF coalesce(p_repetir, 'nao') = 'nao' THEN
    RETURN NEXT p_inicio; RETURN;
  END IF;
  IF p_repetir NOT IN ('semanal', 'quinzenal', 'mensal') THEN
    RAISE EXCEPTION 'Repetição inválida.' USING ERRCODE = '22023';
  END IF;
  IF p_ate IS NULL THEN
    RAISE EXCEPTION 'Informe a data final da repetição.' USING ERRCODE = '22023';
  END IF;
  IF p_ate < v_local::date THEN
    RAISE EXCEPTION 'A data final da repetição deve ser depois do início.' USING ERRCODE = '22023';
  END IF;
  IF p_ate > (v_local::date + interval '1 year')::date THEN
    RAISE EXCEPTION 'A repetição pode durar no máximo 1 ano.' USING ERRCODE = '22023';
  END IF;
  LOOP
    IF p_repetir = 'mensal' THEN
      v_mes := (date_trunc('month', v_local) + make_interval(months => v_n))::date;
      IF v_dia <= extract(day FROM (v_mes + interval '1 month' - interval '1 day'))::int THEN
        v_cand := v_mes + (v_dia - 1) + v_local::time;
      ELSE
        v_cand := NULL;
      END IF;
      EXIT WHEN v_mes > p_ate;
    ELSE
      v_cand := v_local + make_interval(days => v_n * CASE p_repetir WHEN 'semanal' THEN 7 ELSE 14 END);
      EXIT WHEN v_cand::date > p_ate;
    END IF;
    IF v_cand IS NOT NULL AND v_cand::date <= p_ate THEN
      v_cont := v_cont + 1;
      IF v_cont > 52 THEN
        RAISE EXCEPTION 'A repetição pode ter no máximo 52 ocorrências.' USING ERRCODE = '22023';
      END IF;
      RETURN NEXT (v_cand AT TIME ZONE 'America/Sao_Paulo');
    END IF;
    v_n := v_n + 1;
  END LOOP;
END $$;

-- Valida participantes: ao menos 1, todos da equipe e ativos.
CREATE OR REPLACE FUNCTION public.fn_eq_validar_participantes(p_participantes uuid[])
RETURNS uuid[] LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v uuid[];
BEGIN
  SELECT coalesce(array_agg(DISTINCT x ORDER BY x), ARRAY[]::uuid[]) INTO v FROM unnest(coalesce(p_participantes, ARRAY[]::uuid[])) x WHERE x IS NOT NULL;
  IF cardinality(v) < 1 THEN
    RAISE EXCEPTION 'Escolha ao menos 1 participante.' USING ERRCODE = '22023';
  END IF;
  IF EXISTS (SELECT 1 FROM unnest(v) x WHERE NOT public.is_staff(x)
             OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = x AND p.ativo IS FALSE)) THEN
    RAISE EXCEPTION 'Participante fora da equipe ativa.' USING ERRCODE = '22023';
  END IF;
  RETURN v;
END $$;

CREATE OR REPLACE FUNCTION public.fn_eq_exigir_gestor()
RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v uuid := auth.uid();
BEGIN
  IF v IS NULL OR NOT public.fn_eq_gestor(v) THEN
    RAISE EXCEPTION 'Somente admin e coordenação podem alterar eventos.' USING ERRCODE = '42501';
  END IF;
  RETURN v;
END $$;

-- 7. Criar evento (com série materializada)
CREATE OR REPLACE FUNCTION public.fn_equipe_evento_criar(
  p_tipo_id uuid, p_titulo text, p_inicio timestamptz, p_fim timestamptz, p_local text, p_pauta text,
  p_participantes uuid[], p_repetir text DEFAULT 'nao', p_ate date DEFAULT NULL,
  p_avisar_push boolean DEFAULT false, p_incluir_lembrete boolean DEFAULT false)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := public.fn_eq_exigir_gestor();
  v_part uuid[];
  v_dur interval;
  v_serie uuid;
  v_regra text := nullif(coalesce(p_repetir, 'nao'), 'nao');
  v_ini timestamptz;
  v_id uuid;
  v_primeiro uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.equipe_evento_tipos WHERE id = p_tipo_id AND ativo) THEN
    RAISE EXCEPTION 'Tipo de evento inválido ou desativado.' USING ERRCODE = '22023';
  END IF;
  IF p_inicio IS NULL OR p_fim IS NULL OR p_fim <= p_inicio THEN
    RAISE EXCEPTION 'O fim deve ser depois do início.' USING ERRCODE = '22023';
  END IF;
  v_part := public.fn_eq_validar_participantes(p_participantes);
  v_dur := p_fim - p_inicio;
  IF v_regra IS NOT NULL THEN v_serie := gen_random_uuid(); END IF;
  FOR v_ini IN SELECT * FROM public.fn_eq_ocorrencias(p_inicio, coalesce(p_repetir, 'nao'), p_ate) LOOP
    INSERT INTO public.equipe_eventos (tipo_id, titulo, inicio, fim, local, pauta, criado_por, serie_id, serie_regra, serie_ate, avisar_push, incluir_lembrete)
    VALUES (p_tipo_id, btrim(p_titulo), v_ini, v_ini + v_dur, nullif(btrim(coalesce(p_local, '')), ''), nullif(btrim(coalesce(p_pauta, '')), ''),
            v_uid, v_serie, v_regra, CASE WHEN v_regra IS NULL THEN NULL ELSE p_ate END, coalesce(p_avisar_push, false), coalesce(p_incluir_lembrete, false))
    RETURNING id INTO v_id;
    INSERT INTO public.equipe_evento_participantes (evento_id, user_id) SELECT v_id, x FROM unnest(v_part) x;
    v_primeiro := coalesce(v_primeiro, v_id);
  END LOOP;
  RETURN v_primeiro;
END $$;

-- 8. Editar / remarcar: escopo 'este' ou 'proximos'
CREATE OR REPLACE FUNCTION public.fn_equipe_evento_editar(
  p_id uuid, p_escopo text, p_tipo_id uuid, p_titulo text, p_inicio timestamptz, p_fim timestamptz,
  p_local text, p_pauta text, p_participantes uuid[], p_repetir text DEFAULT NULL, p_ate date DEFAULT NULL,
  p_avisar_push boolean DEFAULT false, p_incluir_lembrete boolean DEFAULT false)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := public.fn_eq_exigir_gestor();
  e public.equipe_eventos;
  v_part uuid[];
  v_delta interval;
  v_dur interval;
  v_regra_nova text;
  v_ids uuid[];
BEGIN
  SELECT * INTO e FROM public.equipe_eventos WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Evento não encontrado.' USING ERRCODE = 'P0002'; END IF;
  IF p_escopo NOT IN ('este', 'proximos') THEN RAISE EXCEPTION 'Escopo inválido.' USING ERRCODE = '22023'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.equipe_evento_tipos WHERE id = p_tipo_id AND (ativo OR id = e.tipo_id)) THEN
    RAISE EXCEPTION 'Tipo de evento inválido ou desativado.' USING ERRCODE = '22023';
  END IF;
  IF p_inicio IS NULL OR p_fim IS NULL OR p_fim <= p_inicio THEN
    RAISE EXCEPTION 'O fim deve ser depois do início.' USING ERRCODE = '22023';
  END IF;
  v_part := public.fn_eq_validar_participantes(p_participantes);
  v_delta := p_inicio - e.inicio;
  v_dur := p_fim - p_inicio;

  IF p_escopo = 'este' OR e.serie_id IS NULL THEN
    UPDATE public.equipe_eventos SET tipo_id = p_tipo_id, titulo = btrim(p_titulo), inicio = p_inicio, fim = p_fim,
      local = nullif(btrim(coalesce(p_local, '')), ''), pauta = nullif(btrim(coalesce(p_pauta, '')), ''),
      avisar_push = coalesce(p_avisar_push, false), incluir_lembrete = coalesce(p_incluir_lembrete, false), updated_at = now()
    WHERE id = e.id;
    DELETE FROM public.equipe_evento_participantes WHERE evento_id = e.id AND user_id <> ALL (v_part);
    INSERT INTO public.equipe_evento_participantes SELECT e.id, x FROM unnest(v_part) x ON CONFLICT DO NOTHING;
    RETURN e.id;
  END IF;

  SELECT array_agg(id) INTO v_ids FROM public.equipe_eventos
   WHERE serie_id = e.serie_id AND inicio >= e.inicio AND status <> 'realizado';

  v_regra_nova := nullif(coalesce(p_repetir, e.serie_regra), 'nao');
  IF v_regra_nova IS DISTINCT FROM e.serie_regra OR (v_regra_nova IS NOT NULL AND p_ate IS DISTINCT FROM e.serie_ate AND p_ate IS NOT NULL) THEN
    IF EXISTS (SELECT 1 FROM public.equipe_evento_notas n WHERE n.evento_id = ANY (v_ids) AND btrim(n.texto) <> '')
       OR EXISTS (SELECT 1 FROM public.equipe_evento_combinados c WHERE c.evento_id = ANY (v_ids)) THEN
      RAISE EXCEPTION 'Esta série já tem notas ou combinados em datas futuras. Para mudar a repetição, encerre esta série e crie uma nova.'
        USING ERRCODE = 'P0001';
    END IF;
    DELETE FROM public.equipe_eventos WHERE id = ANY (v_ids);
    RETURN public.fn_equipe_evento_criar(p_tipo_id, p_titulo, p_inicio, p_fim, p_local, p_pauta, v_part,
      coalesce(v_regra_nova, 'nao'), CASE WHEN v_regra_nova IS NULL THEN NULL ELSE coalesce(p_ate, e.serie_ate) END,
      p_avisar_push, p_incluir_lembrete);
  END IF;

  UPDATE public.equipe_eventos SET tipo_id = p_tipo_id, titulo = btrim(p_titulo), inicio = inicio + v_delta, fim = inicio + v_delta + v_dur,
    local = nullif(btrim(coalesce(p_local, '')), ''), pauta = nullif(btrim(coalesce(p_pauta, '')), ''),
    avisar_push = coalesce(p_avisar_push, false), incluir_lembrete = coalesce(p_incluir_lembrete, false), updated_at = now()
  WHERE id = ANY (v_ids);
  DELETE FROM public.equipe_evento_participantes WHERE evento_id = ANY (v_ids) AND user_id <> ALL (v_part);
  INSERT INTO public.equipe_evento_participantes SELECT i, x FROM unnest(v_ids) i CROSS JOIN unnest(v_part) x ON CONFLICT DO NOTHING;
  RETURN e.id;
END $$;

-- 9. Status: realizado / cancelado (cancelar aceita escopo)
CREATE OR REPLACE FUNCTION public.fn_equipe_evento_status(p_id uuid, p_status text, p_escopo text DEFAULT 'este')
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := public.fn_eq_exigir_gestor();
  e public.equipe_eventos;
  v_n integer;
BEGIN
  IF p_status NOT IN ('agendado', 'realizado', 'cancelado') THEN RAISE EXCEPTION 'Status inválido.' USING ERRCODE = '22023'; END IF;
  SELECT * INTO e FROM public.equipe_eventos WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Evento não encontrado.' USING ERRCODE = 'P0002'; END IF;
  IF p_escopo = 'proximos' AND e.serie_id IS NOT NULL AND p_status = 'cancelado' THEN
    UPDATE public.equipe_eventos SET status = 'cancelado', updated_at = now()
     WHERE serie_id = e.serie_id AND inicio >= e.inicio AND status <> 'realizado';
  ELSE
    UPDATE public.equipe_eventos SET status = p_status, updated_at = now() WHERE id = e.id;
  END IF;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END $$;

-- 10. Conflitos de horário (só avisa). Recovery e cancelados não contam.
CREATE OR REPLACE FUNCTION public.fn_equipe_evento_conflitos(
  p_inicio timestamptz, p_fim timestamptz, p_participantes uuid[], p_ignorar_evento uuid DEFAULT NULL)
RETURNS TABLE (user_id uuid, origem text, titulo text, inicio timestamptz, fim timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE
  v_uid uuid := public.fn_eq_exigir_gestor();
  d_ini date := (p_inicio AT TIME ZONE 'America/Sao_Paulo')::date;
  d_fim date := (p_fim AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  IF p_inicio IS NULL OR p_fim IS NULL OR p_fim <= p_inicio THEN RETURN; END IF;
  RETURN QUERY
  WITH s AS (
    SELECT u AS uid, a.atividade, al.nome AS aluno,
           ((a.data_especifica + a.horario_inicio) AT TIME ZONE 'America/Sao_Paulo') AS ini,
           ((a.data_especifica + a.horario_fim) AT TIME ZONE 'America/Sao_Paulo') AS fi
    FROM public.agenda_servicos a
    JOIN public.alunos al ON al.id = a.aluno_id
    CROSS JOIN LATERAL unnest(array_remove(ARRAY[a.profissional_id, a.consultor_id], NULL)) u
    WHERE a.tipo = 'avulso' AND a.aluno_id IS NOT NULL
      AND a.atividade <> 'Recovery (Bota de Compressão)'
      AND a.data_especifica BETWEEN d_ini AND d_fim
      AND u = ANY (p_participantes)
  )
  SELECT DISTINCT s.uid, 'servico'::text, (s.atividade || ' · ' || s.aluno)::text, s.ini, s.fi
  FROM s WHERE s.ini < p_fim AND s.fi > p_inicio
  UNION ALL
  SELECT p.user_id, 'evento'::text, e.titulo, e.inicio, e.fim
  FROM public.equipe_eventos e
  JOIN public.equipe_evento_participantes p ON p.evento_id = e.id
  WHERE e.status <> 'cancelado' AND e.inicio < p_fim AND e.fim > p_inicio
    AND p.user_id = ANY (p_participantes)
    AND (p_ignorar_evento IS NULL OR e.id <> p_ignorar_evento)
  ORDER BY 4, 1;
END $$;

-- 11. Combinado → tarefa (uma só vez)
CREATE OR REPLACE FUNCTION public.fn_equipe_combinado_criar_tarefa(p_combinado uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  c public.equipe_evento_combinados;
  e public.equipe_eventos;
  v_tarefa uuid;
BEGIN
  SELECT * INTO c FROM public.equipe_evento_combinados WHERE id = p_combinado FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Combinado não encontrado.' USING ERRCODE = 'P0002'; END IF;
  IF NOT public.fn_eq_pode_ver(c.evento_id, v_uid) THEN
    RAISE EXCEPTION 'acesso negado' USING ERRCODE = '42501';
  END IF;
  IF c.tarefa_id IS NOT NULL THEN RETURN c.tarefa_id; END IF;
  IF c.responsavel_id IS NULL THEN
    RAISE EXCEPTION 'Escolha o responsável do combinado antes de criar a tarefa.' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO e FROM public.equipe_eventos WHERE id = c.evento_id;
  INSERT INTO public.tarefas (titulo, descricao, responsavel_id, criado_por_id, data_limite, tipo_atividade, origem, prioridade, status)
  VALUES (c.texto,
          'Combinado do evento «' || e.titulo || '» de ' || to_char(e.inicio AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY') || ' (Calendário da Equipe).',
          c.responsavel_id, v_uid, c.prazo, 'reuniao', 'calendario', 'media', 'pendente')
  RETURNING id INTO v_tarefa;
  PERFORM set_config('fortem.eq_tarefa', '1', true);
  UPDATE public.equipe_evento_combinados SET tarefa_id = v_tarefa WHERE id = c.id;
  PERFORM set_config('fortem.eq_tarefa', '', true);
  RETURN v_tarefa;
END $$;

-- 12. Conversas anteriores entre as mesmas pessoas (conjunto exato)
CREATE OR REPLACE FUNCTION public.fn_equipe_conversas_anteriores(p_evento uuid)
RETURNS TABLE (id uuid, titulo text, tipo text, inicio timestamptz, status text, tem_notas boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE
  v_uid uuid := auth.uid();
  v_conj uuid[];
  v_ini timestamptz;
BEGIN
  IF NOT public.fn_eq_pode_ver(p_evento, v_uid) THEN
    RAISE EXCEPTION 'acesso negado' USING ERRCODE = '42501';
  END IF;
  SELECT array_agg(p.user_id ORDER BY p.user_id) INTO v_conj FROM public.equipe_evento_participantes p WHERE p.evento_id = p_evento;
  SELECT e.inicio INTO v_ini FROM public.equipe_eventos e WHERE e.id = p_evento;
  RETURN QUERY
  SELECT e.id, e.titulo, t.nome, e.inicio, e.status,
         EXISTS (SELECT 1 FROM public.equipe_evento_notas n WHERE n.evento_id = e.id AND btrim(n.texto) <> '')
  FROM public.equipe_eventos e
  JOIN public.equipe_evento_tipos t ON t.id = e.tipo_id
  WHERE e.id <> p_evento AND e.inicio < v_ini AND e.status <> 'cancelado'
    AND (SELECT array_agg(p.user_id ORDER BY p.user_id) FROM public.equipe_evento_participantes p WHERE p.evento_id = e.id) = v_conj
    AND public.fn_eq_pode_ver(e.id, v_uid)
  ORDER BY e.inicio DESC
  LIMIT 20;
END $$;

-- 13. Pessoas ativas da equipe (para participantes e atalhos)
CREATE OR REPLACE FUNCTION public.fn_equipe_pessoas_ativas()
RETURNS TABLE (user_id uuid, full_name text, papeis text[])
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.user_id, p.full_name, array_agg(DISTINCT ur.role::text ORDER BY ur.role::text)
  FROM public.profiles p
  JOIN public.user_roles ur ON ur.user_id = p.user_id
  WHERE public.is_staff(auth.uid()) AND p.ativo IS NOT FALSE
    AND ur.role IN ('professor', 'nutricionista', 'fisioterapeuta', 'coordenador', 'admin')
  GROUP BY p.user_id, p.full_name
  ORDER BY p.full_name
$$;

-- 14. fn_calendario_equipe: acrescenta a origem 'evento' e lê as cores dos serviços
CREATE OR REPLACE FUNCTION public.fn_calendario_equipe(
  p_inicio timestamptz, p_fim timestamptz, p_incluir_grade boolean DEFAULT false)
RETURNS TABLE (origem text, id uuid, tipo text, titulo text,
  inicio timestamptz, fim timestamptz, aluno_nome text,
  profissional_id uuid, consultor_id uuid, participantes uuid[],
  cor text, meu boolean, grade boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_uid uuid := auth.uid();
  v_ver_tudo boolean;
  d_ini date := (p_inicio AT TIME ZONE 'America/Sao_Paulo')::date;
  d_fim date := (p_fim AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  IF v_uid IS NULL OR NOT public.is_staff(v_uid) THEN
    RAISE EXCEPTION 'acesso negado' USING ERRCODE = '42501';
  END IF;
  IF p_inicio IS NULL OR p_fim IS NULL OR p_fim <= p_inicio OR p_fim - p_inicio > interval '62 days' THEN
    RAISE EXCEPTION 'intervalo inválido' USING ERRCODE = '22023';
  END IF;
  v_ver_tudo := public.has_role(v_uid, 'admin') OR public.has_role(v_uid, 'coordenador');

  RETURN QUERY
  WITH base AS (
    SELECT a.id AS sid, a.atividade AS ativ, a.horario_inicio AS hi, a.horario_fim AS hf,
           a.profissional_id AS pid, a.consultor_id AS cid, a.aluno_id AS aid,
           a.data_especifica AS dia, false AS eh_grade
    FROM public.agenda_servicos a
    WHERE a.tipo = 'avulso' AND a.aluno_id IS NOT NULL
      AND a.data_especifica BETWEEN d_ini AND d_fim
    UNION ALL
    SELECT a.id, a.atividade, a.horario_inicio, a.horario_fim, a.profissional_id, a.consultor_id,
           NULL::uuid, g::date, true
    FROM public.agenda_servicos a
    CROSS JOIN generate_series(d_ini::timestamp, d_fim::timestamp, interval '1 day') g
    WHERE p_incluir_grade AND a.tipo = 'fixo'
      AND extract(dow FROM g)::int = a.dia_semana
      AND (a.data_inicio IS NULL OR g::date >= a.data_inicio)
      AND NOT EXISTS (SELECT 1 FROM public.agenda_servicos_excecoes e
                      WHERE e.agenda_id = a.id AND e.data_excecao = g::date)
    UNION ALL
    SELECT a.id, a.atividade, a.horario_inicio, a.horario_fim, a.profissional_id, a.consultor_id,
           NULL::uuid, a.data_especifica, true
    FROM public.agenda_servicos a
    WHERE p_incluir_grade AND a.tipo = 'avulso' AND a.aluno_id IS NULL
      AND a.data_especifica BETWEEN d_ini AND d_fim
  ), rotulada AS (
    SELECT b.*, (b.ativ = 'Recovery (Bota de Compressão)') AS recovery FROM base b
  ), eventos AS (
    SELECT e.id AS eid, t.nome AS tnome, t.cor AS tcor, e.titulo AS etit, e.inicio AS eini, e.fim AS efim,
           coalesce((SELECT array_agg(p.user_id ORDER BY p.user_id) FROM public.equipe_evento_participantes p WHERE p.evento_id = e.id), ARRAY[]::uuid[]) AS parts
    FROM public.equipe_eventos e
    JOIN public.equipe_evento_tipos t ON t.id = e.tipo_id
    WHERE e.status <> 'cancelado' AND e.inicio < p_fim AND e.fim > p_inicio
  )
  SELECT 'servico'::text, r.sid, r.ativ, r.ativ,
    ((r.dia + r.hi) AT TIME ZONE 'America/Sao_Paulo'),
    ((r.dia + r.hf) AT TIME ZONE 'America/Sao_Paulo'),
    al.nome::text,
    CASE WHEN r.recovery THEN NULL ELSE r.pid END,
    CASE WHEN r.recovery THEN NULL ELSE r.cid END,
    CASE WHEN r.recovery THEN ARRAY[]::uuid[] ELSE array_remove(ARRAY[r.pid, r.cid], NULL) END,
    coalesce(sc.cor, CASE r.ativ WHEN 'Treino Experimental' THEN '#2563EB'
      WHEN 'Avaliação Funcional' THEN '#EA580C' WHEN 'Nutrição' THEN '#16A34A'
      WHEN 'Reabilitação' THEN '#0D9488'
      WHEN 'Recovery (Bota de Compressão)' THEN '#DB2777' ELSE '#64748B' END)::text,
    (NOT r.recovery AND v_uid IN (r.pid, r.cid)) IS TRUE,
    r.eh_grade
  FROM rotulada r
  LEFT JOIN public.alunos al ON al.id = r.aid
  LEFT JOIN public.equipe_servico_cores sc ON sc.atividade = r.ativ
  WHERE v_ver_tudo
     OR r.recovery
     OR (r.ativ IN ('Treino Experimental', 'Avaliação Funcional') AND v_uid IN (r.pid, r.cid))
     OR (r.ativ IN ('Nutrição', 'Reabilitação') AND r.pid = v_uid)
     OR (r.eh_grade AND r.pid = v_uid)
  UNION ALL
  SELECT 'evento'::text, ev.eid, ev.tnome, ev.etit, ev.eini, ev.efim, NULL::text, NULL::uuid, NULL::uuid,
    ev.parts, ev.tcor, (v_uid = ANY (ev.parts)), false
  FROM eventos ev
  WHERE v_ver_tudo OR v_uid = ANY (ev.parts)
  ORDER BY 5, 2;
END $$;

-- 15. Permissões das funções
REVOKE ALL ON FUNCTION public.fn_calendario_equipe(timestamptz, timestamptz, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_calendario_equipe(timestamptz, timestamptz, boolean) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.fn_eq_ocorrencias(timestamptz, text, date) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_eq_validar_participantes(uuid[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_eq_exigir_gestor() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_equipe_evento_criar(uuid, text, timestamptz, timestamptz, text, text, uuid[], text, date, boolean, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_equipe_evento_editar(uuid, text, uuid, text, timestamptz, timestamptz, text, text, uuid[], text, date, boolean, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_equipe_evento_status(uuid, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_equipe_evento_conflitos(timestamptz, timestamptz, uuid[], uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_equipe_combinado_criar_tarefa(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_equipe_conversas_anteriores(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_equipe_pessoas_ativas() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_eq_ocorrencias(timestamptz, text, date) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.fn_equipe_evento_criar(uuid, text, timestamptz, timestamptz, text, text, uuid[], text, date, boolean, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.fn_equipe_evento_editar(uuid, text, uuid, text, timestamptz, timestamptz, text, text, uuid[], text, date, boolean, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.fn_equipe_evento_status(uuid, text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.fn_equipe_evento_conflitos(timestamptz, timestamptz, uuid[], uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.fn_equipe_combinado_criar_tarefa(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.fn_equipe_conversas_anteriores(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.fn_equipe_pessoas_ativas() TO authenticated, service_role;