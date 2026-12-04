-- Calendário da Equipe — Fase 3: push de eventos e lembrete das 07:30.
-- Usa a infraestrutura existente: fn_call_edge_function('send-push-equipe', acao 'enviar').

CREATE TABLE public.equipe_evento_avisos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  evento_id uuid,
  serie_id uuid,
  acao text NOT NULL CHECK (acao IN ('criado', 'editado', 'cancelado')),
  autor uuid,
  destinos jsonb NOT NULL DEFAULT '{}'::jsonb,
  urgente boolean NOT NULL DEFAULT false,
  enviado_em timestamptz,
  erro text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.equipe_evento_avisos TO service_role;
ALTER TABLE public.equipe_evento_avisos ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_equipe_evento_avisos_evento ON public.equipe_evento_avisos (evento_id);
CREATE INDEX idx_equipe_evento_avisos_serie ON public.equipe_evento_avisos (serie_id) WHERE serie_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.fn_eq_fmt_dia(p timestamptz)
RETURNS text LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT (ARRAY['dom','seg','ter','qua','qui','sex','sáb'])[extract(dow FROM p AT TIME ZONE 'America/Sao_Paulo')::int + 1]
    || ' ' || to_char(p AT TIME ZONE 'America/Sao_Paulo', 'DD/MM')
$$;
CREATE OR REPLACE FUNCTION public.fn_eq_fmt_hora(p timestamptz)
RETURNS text LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT to_char(p AT TIME ZONE 'America/Sao_Paulo', 'HH24:MI')
$$;
CREATE OR REPLACE FUNCTION public.fn_eq_fmt_serie(p_ini timestamptz, p_regra text, p_ate date, p_a_partir boolean)
RETURNS text LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT CASE p_regra
      WHEN 'mensal' THEN 'todo dia ' || extract(day FROM p_ini AT TIME ZONE 'America/Sao_Paulo')::int
      ELSE (CASE WHEN p_regra = 'quinzenal' THEN 'a cada 2 semanas, ' ELSE '' END)
        || (CASE WHEN extract(dow FROM p_ini AT TIME ZONE 'America/Sao_Paulo')::int IN (0, 6) THEN 'todo ' ELSE 'toda ' END)
        || (ARRAY['domingo','segunda','terça','quarta','quinta','sexta','sábado'])[extract(dow FROM p_ini AT TIME ZONE 'America/Sao_Paulo')::int + 1]
    END
    || CASE WHEN p_a_partir THEN ', a partir de ' || to_char(p_ini AT TIME ZONE 'America/Sao_Paulo', 'DD/MM')
            ELSE ', de ' || to_char(p_ini AT TIME ZONE 'America/Sao_Paulo', 'DD/MM') || ' a ' || to_char(p_ate, 'DD/MM/YYYY') END
$$;

CREATE OR REPLACE FUNCTION public.fn_eq_aviso_texto(p_tipo text, p_nome_tipo text, p_ini timestamptz, p_fim timestamptz,
  p_ini_antes timestamptz, p_regra text, p_ate date)
RETURNS text LANGUAGE plpgsql STABLE SET search_path = public AS $$
DECLARE
  v_quando text;
  v_t text;
BEGIN
  IF p_regra IS NOT NULL THEN
    v_quando := public.fn_eq_fmt_serie(p_ini, p_regra, p_ate, p_tipo IN ('cancelado', 'removido', 'remarcado'));
    v_t := CASE p_tipo
      WHEN 'criado' THEN 'Nova ' || p_nome_tipo || ' — ' || v_quando
      WHEN 'remarcado' THEN p_nome_tipo || ' remarcada — ' || v_quando || ', ' || public.fn_eq_fmt_hora(p_ini)
      WHEN 'cancelado' THEN p_nome_tipo || ' cancelada — ' || v_quando
      ELSE p_nome_tipo || ' cancelada para você — ' || v_quando END;
  ELSE
    v_t := CASE p_tipo
      WHEN 'criado' THEN 'Nova ' || p_nome_tipo || ': ' || public.fn_eq_fmt_dia(p_ini) || ', ' || public.fn_eq_fmt_hora(p_ini) || '–' || public.fn_eq_fmt_hora(p_fim)
      WHEN 'remarcado' THEN p_nome_tipo || ' remarcada: ' || public.fn_eq_fmt_dia(p_ini) || ', ' || public.fn_eq_fmt_hora(p_ini)
      WHEN 'cancelado' THEN p_nome_tipo || ' cancelada: ' || public.fn_eq_fmt_dia(p_ini) || ', ' || public.fn_eq_fmt_hora(p_ini)
      ELSE p_nome_tipo || ' cancelada para você: ' || public.fn_eq_fmt_dia(p_ini) || ', ' || public.fn_eq_fmt_hora(p_ini) END;
  END IF;
  RETURN left(replace(v_t, '!', '.'), 120);
END $$;

CREATE OR REPLACE FUNCTION public.fn_eq_aviso_urgente(p_ini timestamptz, p_fim timestamptz, p_ini_antes timestamptz, p_agora timestamptz)
RETURNS boolean LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT (p_fim >= p_agora AND p_ini <= p_agora + interval '24 hours')
      OR (p_ini_antes IS NOT NULL AND p_ini_antes >= p_agora AND p_ini_antes <= p_agora + interval '24 hours')
$$;

CREATE OR REPLACE FUNCTION public.fn_eq_avisar(p_evento uuid, p_acao text, p_tipo_id uuid, p_avisar boolean,
  p_ini timestamptz, p_fim timestamptz, p_ini_antes timestamptz, p_regra text, p_ate date, p_titulo text, p_local text,
  p_criados uuid[], p_remarcados uuid[], p_cancelados uuid[], p_removidos uuid[])
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_autor uuid := auth.uid();
  v_nome text;
  v_push boolean;
  v_serie uuid;
  v_id uuid;
  v_urg boolean;
  v_gat text;
  v_corpo text;
  v_url text;
  v_grupo record;
  v_lista uuid[];
  v_destinos jsonb := '{}'::jsonb;
BEGIN
  IF NOT coalesce(p_avisar, false) OR p_fim < now() THEN RETURN NULL; END IF;
  SELECT nome, envia_push INTO v_nome, v_push FROM public.equipe_evento_tipos WHERE id = p_tipo_id;
  IF NOT coalesce(v_push, false) THEN RETURN NULL; END IF;

  FOR v_grupo IN SELECT * FROM (VALUES ('criado', p_criados), ('remarcado', p_remarcados), ('cancelado', p_cancelados), ('removido', p_removidos)) g(k, ids) LOOP
    SELECT coalesce(array_agg(DISTINCT x), ARRAY[]::uuid[]) INTO v_lista FROM unnest(coalesce(v_grupo.ids, ARRAY[]::uuid[])) x
     WHERE x IS NOT NULL AND x IS DISTINCT FROM v_autor;
    IF cardinality(v_lista) > 0 THEN v_destinos := v_destinos || jsonb_build_object(v_grupo.k, to_jsonb(v_lista)); END IF;
  END LOOP;
  IF v_destinos = '{}'::jsonb THEN RETURN NULL; END IF;

  SELECT serie_id INTO v_serie FROM public.equipe_eventos WHERE id = p_evento;
  v_urg := public.fn_eq_aviso_urgente(p_ini, p_fim, p_ini_antes, now());
  v_gat := CASE WHEN v_urg THEN 'calendario_evento_urgente' ELSE 'calendario_evento' END;
  INSERT INTO public.equipe_evento_avisos (evento_id, serie_id, acao, autor, destinos, urgente)
  VALUES (p_evento, v_serie, p_acao, v_autor, v_destinos, v_urg) RETURNING id INTO v_id;

  UPDATE public.equipe_push_log l SET status = 'falha', erro = 'substituido'
   WHERE l.status = 'pendente' AND l.referencia LIKE 'evento:%'
     AND split_part(l.referencia, ':', 2) IN (
       SELECT a.id::text FROM public.equipe_evento_avisos a
        WHERE a.id <> v_id AND (a.evento_id = p_evento OR (v_serie IS NOT NULL AND a.serie_id = v_serie)));

  v_corpo := left(replace(concat_ws(' · ', nullif(btrim(p_titulo), ''), nullif(btrim(coalesce(p_local, '')), '')), '!', '.'), 400);
  v_url := '/calendario-equipe?visao=dia&data=' || to_char(p_ini AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD');

  BEGIN
    FOR v_grupo IN SELECT key AS k, value AS ids FROM jsonb_each(v_destinos) LOOP
      PERFORM public.fn_call_edge_function('send-push-equipe', jsonb_build_object(
        'acao', 'enviar', 'gatilho', v_gat, 'referencia', 'evento:' || v_id || ':' || v_grupo.k,
        'titulo', public.fn_eq_aviso_texto(v_grupo.k, v_nome, p_ini, p_fim, p_ini_antes, p_regra, p_ate),
        'corpo', CASE WHEN v_grupo.k = 'remarcado' AND p_ini_antes IS NOT NULL AND p_regra IS NULL
                      THEN left('Antes: ' || public.fn_eq_fmt_dia(p_ini_antes) || ', ' || public.fn_eq_fmt_hora(p_ini_antes) || ' · ' || v_corpo, 400)
                      ELSE v_corpo END,
        'url', v_url, 'user_ids', v_grupo.ids));
    END LOOP;
    UPDATE public.equipe_evento_avisos SET enviado_em = now() WHERE id = v_id;
  EXCEPTION WHEN OTHERS THEN
    UPDATE public.equipe_evento_avisos SET erro = left(SQLERRM, 500) WHERE id = v_id;
  END;
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.fn_eq_evento_criar_interno(
  p_tipo_id uuid, p_titulo text, p_inicio timestamptz, p_fim timestamptz, p_local text, p_pauta text,
  p_participantes uuid[], p_repetir text, p_ate date, p_avisar_push boolean, p_incluir_lembrete boolean)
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

CREATE OR REPLACE FUNCTION public.fn_equipe_evento_criar(
  p_tipo_id uuid, p_titulo text, p_inicio timestamptz, p_fim timestamptz, p_local text, p_pauta text,
  p_participantes uuid[], p_repetir text DEFAULT 'nao', p_ate date DEFAULT NULL,
  p_avisar_push boolean DEFAULT false, p_incluir_lembrete boolean DEFAULT false)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_id uuid;
  e public.equipe_eventos;
BEGIN
  v_id := public.fn_eq_evento_criar_interno(p_tipo_id, p_titulo, p_inicio, p_fim, p_local, p_pauta, p_participantes,
    p_repetir, p_ate, p_avisar_push, p_incluir_lembrete);
  SELECT * INTO e FROM public.equipe_eventos WHERE id = v_id;
  PERFORM public.fn_eq_avisar(e.id, 'criado', e.tipo_id, e.avisar_push, e.inicio, e.fim, NULL, e.serie_regra, e.serie_ate, e.titulo, e.local,
    (SELECT array_agg(user_id) FROM public.equipe_evento_participantes WHERE evento_id = e.id), NULL, NULL, NULL);
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION public.fn_equipe_evento_editar(
  p_id uuid, p_escopo text, p_tipo_id uuid, p_titulo text, p_inicio timestamptz, p_fim timestamptz,
  p_local text, p_pauta text, p_participantes uuid[], p_repetir text DEFAULT NULL, p_ate date DEFAULT NULL,
  p_avisar_push boolean DEFAULT false, p_incluir_lembrete boolean DEFAULT false)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := public.fn_eq_exigir_gestor();
  e public.equipe_eventos;
  n public.equipe_eventos;
  v_part uuid[];
  v_antes uuid[];
  v_delta interval;
  v_dur interval;
  v_regra_nova text;
  v_ids uuid[];
  v_novo uuid;
  v_mudou boolean;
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
  SELECT coalesce(array_agg(user_id), ARRAY[]::uuid[]) INTO v_antes FROM public.equipe_evento_participantes WHERE evento_id = e.id;
  v_delta := p_inicio - e.inicio;
  v_dur := p_fim - p_inicio;

  IF p_escopo = 'este' OR e.serie_id IS NULL THEN
    UPDATE public.equipe_eventos SET tipo_id = p_tipo_id, titulo = btrim(p_titulo), inicio = p_inicio, fim = p_fim,
      local = nullif(btrim(coalesce(p_local, '')), ''), pauta = nullif(btrim(coalesce(p_pauta, '')), ''),
      avisar_push = coalesce(p_avisar_push, false), incluir_lembrete = coalesce(p_incluir_lembrete, false), updated_at = now()
    WHERE id = e.id;
    DELETE FROM public.equipe_evento_participantes WHERE evento_id = e.id AND user_id <> ALL (v_part);
    INSERT INTO public.equipe_evento_participantes SELECT e.id, x FROM unnest(v_part) x ON CONFLICT DO NOTHING;
    IF e.status <> 'cancelado' THEN
      v_mudou := p_inicio <> e.inicio OR p_fim <> e.fim;
      PERFORM public.fn_eq_avisar(e.id, 'editado', p_tipo_id, coalesce(p_avisar_push, false), p_inicio, p_fim,
        CASE WHEN v_mudou THEN e.inicio END, NULL, NULL, btrim(p_titulo), p_local,
        ARRAY(SELECT x FROM unnest(v_part) x WHERE x <> ALL (v_antes)),
        CASE WHEN v_mudou THEN ARRAY(SELECT x FROM unnest(v_part) x WHERE x = ANY (v_antes)) END,
        NULL, ARRAY(SELECT x FROM unnest(v_antes) x WHERE x <> ALL (v_part)));
    END IF;
    RETURN e.id;
  END IF;

  SELECT array_agg(id) INTO v_ids FROM public.equipe_eventos
   WHERE serie_id = e.serie_id AND inicio >= e.inicio AND status <> 'realizado';

  v_regra_nova := nullif(coalesce(p_repetir, e.serie_regra), 'nao');
  IF v_regra_nova IS DISTINCT FROM e.serie_regra OR (v_regra_nova IS NOT NULL AND p_ate IS DISTINCT FROM e.serie_ate AND p_ate IS NOT NULL) THEN
    IF EXISTS (SELECT 1 FROM public.equipe_evento_notas n2 WHERE n2.evento_id = ANY (v_ids) AND btrim(n2.texto) <> '')
       OR EXISTS (SELECT 1 FROM public.equipe_evento_combinados c WHERE c.evento_id = ANY (v_ids)) THEN
      RAISE EXCEPTION 'Esta série já tem notas ou combinados em datas futuras. Para mudar a repetição, encerre esta série e crie uma nova.'
        USING ERRCODE = 'P0001';
    END IF;
    DELETE FROM public.equipe_eventos WHERE id = ANY (v_ids);
    v_novo := public.fn_eq_evento_criar_interno(p_tipo_id, p_titulo, p_inicio, p_fim, p_local, p_pauta, v_part,
      coalesce(v_regra_nova, 'nao'), CASE WHEN v_regra_nova IS NULL THEN NULL ELSE coalesce(p_ate, e.serie_ate) END,
      p_avisar_push, p_incluir_lembrete);
    SELECT * INTO n FROM public.equipe_eventos WHERE id = v_novo;
    PERFORM public.fn_eq_avisar(n.id, 'editado', n.tipo_id, n.avisar_push, n.inicio, n.fim, e.inicio, n.serie_regra, n.serie_ate, n.titulo, n.local,
      ARRAY(SELECT x FROM unnest(v_part) x WHERE x <> ALL (v_antes)),
      ARRAY(SELECT x FROM unnest(v_part) x WHERE x = ANY (v_antes)),
      NULL, ARRAY(SELECT x FROM unnest(v_antes) x WHERE x <> ALL (v_part)));
    RETURN v_novo;
  END IF;

  UPDATE public.equipe_eventos SET tipo_id = p_tipo_id, titulo = btrim(p_titulo), inicio = inicio + v_delta, fim = inicio + v_delta + v_dur,
    local = nullif(btrim(coalesce(p_local, '')), ''), pauta = nullif(btrim(coalesce(p_pauta, '')), ''),
    avisar_push = coalesce(p_avisar_push, false), incluir_lembrete = coalesce(p_incluir_lembrete, false), updated_at = now()
  WHERE id = ANY (v_ids);
  DELETE FROM public.equipe_evento_participantes WHERE evento_id = ANY (v_ids) AND user_id <> ALL (v_part);
  INSERT INTO public.equipe_evento_participantes SELECT i, x FROM unnest(v_ids) i CROSS JOIN unnest(v_part) x ON CONFLICT DO NOTHING;
  v_mudou := p_inicio <> e.inicio OR p_fim <> e.fim;
  PERFORM public.fn_eq_avisar(e.id, 'editado', p_tipo_id, coalesce(p_avisar_push, false), p_inicio, p_fim,
    CASE WHEN v_mudou THEN e.inicio END, e.serie_regra, e.serie_ate, btrim(p_titulo), p_local,
    ARRAY(SELECT x FROM unnest(v_part) x WHERE x <> ALL (v_antes)),
    CASE WHEN v_mudou THEN ARRAY(SELECT x FROM unnest(v_part) x WHERE x = ANY (v_antes)) END,
    NULL, ARRAY(SELECT x FROM unnest(v_antes) x WHERE x <> ALL (v_part)));
  RETURN e.id;
END $$;

CREATE OR REPLACE FUNCTION public.fn_equipe_evento_status(p_id uuid, p_status text, p_escopo text DEFAULT 'este')
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := public.fn_eq_exigir_gestor();
  e public.equipe_eventos;
  v_n integer;
  v_serie boolean;
BEGIN
  IF p_status NOT IN ('agendado', 'realizado', 'cancelado') THEN RAISE EXCEPTION 'Status inválido.' USING ERRCODE = '22023'; END IF;
  SELECT * INTO e FROM public.equipe_eventos WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Evento não encontrado.' USING ERRCODE = 'P0002'; END IF;
  v_serie := p_escopo = 'proximos' AND e.serie_id IS NOT NULL AND p_status = 'cancelado';
  IF v_serie THEN
    UPDATE public.equipe_eventos SET status = 'cancelado', updated_at = now()
     WHERE serie_id = e.serie_id AND inicio >= e.inicio AND status <> 'realizado';
  ELSE
    UPDATE public.equipe_eventos SET status = p_status, updated_at = now() WHERE id = e.id;
  END IF;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  IF p_status = 'cancelado' AND (e.status <> 'cancelado' OR v_serie) THEN
    PERFORM public.fn_eq_avisar(e.id, 'cancelado', e.tipo_id, e.avisar_push, e.inicio, e.fim, NULL,
      CASE WHEN v_serie THEN e.serie_regra END, CASE WHEN v_serie THEN e.serie_ate END, e.titulo, e.local,
      NULL, NULL, (SELECT array_agg(user_id) FROM public.equipe_evento_participantes WHERE evento_id = e.id), NULL);
  END IF;
  RETURN v_n;
END $$;

CREATE OR REPLACE FUNCTION public.fn_equipe_lembrete_dia()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_user uuid;
  v_itens text[];
  v_corpo text;
  v_i int;
  v_n int := 0;
BEGIN
  FOR v_user, v_itens IN
    SELECT p.user_id, array_agg(public.fn_eq_fmt_hora(e.inicio) || ' ' || e.titulo ORDER BY e.inicio, e.titulo)
      FROM public.equipe_eventos e
      JOIN public.equipe_evento_participantes p ON p.evento_id = e.id
      JOIN public.profiles pr ON pr.user_id = p.user_id AND pr.ativo IS TRUE
     WHERE e.incluir_lembrete AND e.status <> 'cancelado'
       AND (e.inicio AT TIME ZONE 'America/Sao_Paulo')::date = v_hoje
       AND public.is_staff(p.user_id)
     GROUP BY p.user_id
  LOOP
    v_corpo := '';
    FOR v_i IN 1 .. cardinality(v_itens) LOOP
      IF length(v_corpo || ' · ' || v_itens[v_i]) > 380 THEN
        v_corpo := v_corpo || ' e mais ' || (cardinality(v_itens) - v_i + 1);
        EXIT;
      END IF;
      v_corpo := CASE WHEN v_corpo = '' THEN v_itens[v_i] ELSE v_corpo || ' · ' || v_itens[v_i] END;
    END LOOP;
    PERFORM public.fn_call_edge_function('send-push-equipe', jsonb_build_object(
      'acao', 'enviar', 'gatilho', 'calendario_lembrete', 'referencia', 'lembrete:' || to_char(v_hoje, 'YYYY-MM-DD'),
      'titulo', 'Sua agenda interna de hoje', 'corpo', left(replace(v_corpo, '!', '.'), 400),
      'url', '/calendario-equipe?visao=dia&data=' || to_char(v_hoje, 'YYYY-MM-DD'),
      'user_ids', jsonb_build_array(v_user)));
    v_n := v_n + 1;
  END LOOP;
  RETURN v_n;
END $$;

REVOKE ALL ON FUNCTION public.fn_eq_avisar(uuid, text, uuid, boolean, timestamptz, timestamptz, timestamptz, text, date, text, text, uuid[], uuid[], uuid[], uuid[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_eq_evento_criar_interno(uuid, text, timestamptz, timestamptz, text, text, uuid[], text, date, boolean, boolean) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_equipe_lembrete_dia() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.fn_eq_aviso_texto(text, text, timestamptz, timestamptz, timestamptz, text, date) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.fn_eq_aviso_urgente(timestamptz, timestamptz, timestamptz, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_equipe_lembrete_dia() TO service_role;

COMMENT ON COLUMN public.equipe_eventos.avisar_push IS 'Fase 3: push de criado/remarcado/cancelado via send-push-equipe (com envia_push do tipo).';
COMMENT ON COLUMN public.equipe_eventos.incluir_lembrete IS 'Fase 3: entra no push "Sua agenda interna de hoje" das 07:30 (seg–sex).';