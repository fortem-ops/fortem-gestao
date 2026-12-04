-- Calendário da Equipe — Fase 4: assinatura ICS pessoal (só leitura).
-- Token aleatório guardado só como hash sha256; feed servido pela edge function equipe-agenda-ics.

CREATE TABLE public.equipe_calendar_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  token_hash text NOT NULL UNIQUE,
  criado_em timestamptz NOT NULL DEFAULT now(),
  revogado_em timestamptz,
  revogado_por uuid,
  ultimo_acesso_em timestamptz,
  acessos_total integer NOT NULL DEFAULT 0,
  rl_janela timestamptz,
  rl_contagem integer NOT NULL DEFAULT 0
);
REVOKE ALL ON public.equipe_calendar_tokens FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.equipe_calendar_tokens TO service_role;
ALTER TABLE public.equipe_calendar_tokens ENABLE ROW LEVEL SECURITY;
-- Sem políticas: acesso só pelas funções abaixo.

-- Lógica de itens extraída de fn_calendario_equipe, parametrizada pelo usuário.
CREATE OR REPLACE FUNCTION public.fn_eq_itens_do_usuario(
  p_user uuid, p_inicio timestamptz, p_fim timestamptz,
  p_incluir_grade boolean, p_incluir_cancelados boolean)
RETURNS TABLE (origem text, id uuid, tipo text, titulo text,
  inicio timestamptz, fim timestamptz, aluno_nome text,
  profissional_id uuid, consultor_id uuid, participantes uuid[],
  cor text, meu boolean, grade boolean,
  recovery boolean, local text, status text, atualizado_em timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_uid uuid := p_user;
  v_ver_tudo boolean;
  d_ini date := (p_inicio AT TIME ZONE 'America/Sao_Paulo')::date;
  d_fim date := (p_fim AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  v_ver_tudo := public.has_role(v_uid, 'admin') OR public.has_role(v_uid, 'coordenador');

  RETURN QUERY
  WITH base AS (
    SELECT a.id AS sid, a.atividade AS ativ, a.horario_inicio AS hi, a.horario_fim AS hf,
           a.profissional_id AS pid, a.consultor_id AS cid, a.aluno_id AS aid,
           a.data_especifica AS dia, false AS eh_grade, a.local AS loc, a.updated_at AS upd
    FROM public.agenda_servicos a
    WHERE a.tipo = 'avulso' AND a.aluno_id IS NOT NULL
      AND a.data_especifica BETWEEN d_ini AND d_fim
    UNION ALL
    SELECT a.id, a.atividade, a.horario_inicio, a.horario_fim, a.profissional_id, a.consultor_id,
           NULL::uuid, g::date, true, a.local, a.updated_at
    FROM public.agenda_servicos a
    CROSS JOIN generate_series(d_ini::timestamp, d_fim::timestamp, interval '1 day') g
    WHERE p_incluir_grade AND a.tipo = 'fixo'
      AND extract(dow FROM g)::int = a.dia_semana
      AND (a.data_inicio IS NULL OR g::date >= a.data_inicio)
      AND NOT EXISTS (SELECT 1 FROM public.agenda_servicos_excecoes e
                      WHERE e.agenda_id = a.id AND e.data_excecao = g::date)
    UNION ALL
    SELECT a.id, a.atividade, a.horario_inicio, a.horario_fim, a.profissional_id, a.consultor_id,
           NULL::uuid, a.data_especifica, true, a.local, a.updated_at
    FROM public.agenda_servicos a
    WHERE p_incluir_grade AND a.tipo = 'avulso' AND a.aluno_id IS NULL
      AND a.data_especifica BETWEEN d_ini AND d_fim
  ), rotulada AS (
    SELECT b.*, (b.ativ = 'Recovery (Bota de Compressão)') AS recov FROM base b
  ), eventos AS (
    SELECT e.id AS eid, t.nome AS tnome, t.cor AS tcor, e.titulo AS etit, e.inicio AS eini, e.fim AS efim,
           e.criado_por AS ecriador, e.local AS eloc, e.status AS est, e.updated_at AS eupd,
           coalesce((SELECT array_agg(p.user_id ORDER BY p.user_id) FROM public.equipe_evento_participantes p WHERE p.evento_id = e.id), ARRAY[]::uuid[]) AS parts
    FROM public.equipe_eventos e
    JOIN public.equipe_evento_tipos t ON t.id = e.tipo_id
    WHERE (e.status <> 'cancelado' OR p_incluir_cancelados) AND e.inicio < p_fim AND e.fim > p_inicio
  )
  SELECT 'servico'::text, r.sid, r.ativ, r.ativ,
    ((r.dia + r.hi) AT TIME ZONE 'America/Sao_Paulo'),
    ((r.dia + r.hf) AT TIME ZONE 'America/Sao_Paulo'),
    al.nome::text,
    CASE WHEN r.recov THEN NULL ELSE r.pid END,
    CASE WHEN r.recov THEN NULL ELSE r.cid END,
    CASE WHEN r.recov THEN ARRAY[]::uuid[] ELSE array_remove(ARRAY[r.pid, r.cid], NULL) END,
    coalesce(sc.cor, CASE r.ativ WHEN 'Treino Experimental' THEN '#2563EB'
      WHEN 'Avaliação Funcional' THEN '#EA580C' WHEN 'Nutrição' THEN '#16A34A'
      WHEN 'Reabilitação' THEN '#0D9488'
      WHEN 'Recovery (Bota de Compressão)' THEN '#DB2777' ELSE '#64748B' END)::text,
    (NOT r.recov AND v_uid IN (r.pid, r.cid)) IS TRUE,
    r.eh_grade,
    r.recov, r.loc::text, 'agendado'::text, r.upd
  FROM rotulada r
  LEFT JOIN public.alunos al ON al.id = r.aid
  LEFT JOIN public.equipe_servico_cores sc ON sc.atividade = r.ativ
  WHERE v_ver_tudo
     OR r.recov
     OR (r.ativ IN ('Treino Experimental', 'Avaliação Funcional') AND v_uid IN (r.pid, r.cid))
     OR (r.ativ IN ('Nutrição', 'Reabilitação') AND r.pid = v_uid)
     OR (r.eh_grade AND r.pid = v_uid)
  UNION ALL
  SELECT 'evento'::text, ev.eid, ev.tnome, ev.etit, ev.eini, ev.efim, NULL::text, NULL::uuid, NULL::uuid,
    ev.parts, ev.tcor, (v_uid = ANY (ev.parts) OR ev.ecriador = v_uid), false,
    false, ev.eloc::text, ev.est::text, ev.eupd
  FROM eventos ev
  WHERE v_ver_tudo OR v_uid = ANY (ev.parts)
  ORDER BY 5, 2;
END $$;
REVOKE ALL ON FUNCTION public.fn_eq_itens_do_usuario(uuid, timestamptz, timestamptz, boolean, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_eq_itens_do_usuario(uuid, timestamptz, timestamptz, boolean, boolean) TO service_role;

-- Mesma assinatura e mesmo resultado; agora delega à função extraída.
CREATE OR REPLACE FUNCTION public.fn_calendario_equipe(
  p_inicio timestamptz, p_fim timestamptz, p_incluir_grade boolean DEFAULT false)
RETURNS TABLE (origem text, id uuid, tipo text, titulo text,
  inicio timestamptz, fim timestamptz, aluno_nome text,
  profissional_id uuid, consultor_id uuid, participantes uuid[],
  cor text, meu boolean, grade boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT public.is_staff(v_uid) THEN
    RAISE EXCEPTION 'acesso negado' USING ERRCODE = '42501';
  END IF;
  IF p_inicio IS NULL OR p_fim IS NULL OR p_fim <= p_inicio OR p_fim - p_inicio > interval '62 days' THEN
    RAISE EXCEPTION 'intervalo inválido' USING ERRCODE = '22023';
  END IF;
  RETURN QUERY
  SELECT i.origem, i.id, i.tipo, i.titulo, i.inicio, i.fim, i.aluno_nome,
         i.profissional_id, i.consultor_id, i.participantes, i.cor, i.meu, i.grade
  FROM public.fn_eq_itens_do_usuario(v_uid, p_inicio, p_fim, p_incluir_grade, false) i
  ORDER BY 5, 2;
END $$;
REVOKE ALL ON FUNCTION public.fn_calendario_equipe(timestamptz, timestamptz, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_calendario_equipe(timestamptz, timestamptz, boolean) TO authenticated, service_role;

-- Autoatendimento do funcionário: consultar / gerar (devolve o token uma única vez) / desativar.
CREATE OR REPLACE FUNCTION public.fn_equipe_calendario_link(p_acao text DEFAULT 'consultar')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_tok text;
  r public.equipe_calendar_tokens%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT public.is_staff(v_uid)
     OR EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = v_uid AND p.ativo IS FALSE) THEN
    RAISE EXCEPTION 'acesso negado' USING ERRCODE = '42501';
  END IF;
  IF p_acao NOT IN ('consultar', 'gerar', 'desativar') THEN
    RAISE EXCEPTION 'ação inválida' USING ERRCODE = '22023';
  END IF;
  IF p_acao = 'gerar' THEN
    v_tok := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    INSERT INTO public.equipe_calendar_tokens (user_id, token_hash)
    VALUES (v_uid, encode(sha256(convert_to(v_tok, 'UTF8')), 'hex'))
    ON CONFLICT (user_id) DO UPDATE SET token_hash = EXCLUDED.token_hash, criado_em = now(),
      revogado_em = NULL, revogado_por = NULL, ultimo_acesso_em = NULL, acessos_total = 0,
      rl_janela = NULL, rl_contagem = 0;
  ELSIF p_acao = 'desativar' THEN
    UPDATE public.equipe_calendar_tokens SET revogado_em = now(), revogado_por = v_uid
    WHERE user_id = v_uid AND revogado_em IS NULL;
  END IF;
  SELECT * INTO r FROM public.equipe_calendar_tokens WHERE user_id = v_uid;
  RETURN jsonb_build_object(
    'ativo', FOUND AND r.revogado_em IS NULL,
    'criado_em', CASE WHEN r.revogado_em IS NULL THEN r.criado_em END,
    'ultimo_acesso_em', CASE WHEN r.revogado_em IS NULL THEN r.ultimo_acesso_em END,
    'token', v_tok);
END $$;
REVOKE ALL ON FUNCTION public.fn_equipe_calendario_link(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_equipe_calendario_link(text) TO authenticated;

-- Feed: confere token, dono ativo e com papel de equipe, limite de 60 acessos/hora; devolve só os itens "meus".
CREATE OR REPLACE FUNCTION public.fn_equipe_calendario_feed(p_token text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  r public.equipe_calendar_tokens%ROWTYPE;
  v_janela timestamptz := date_trunc('hour', now());
  v_cont integer;
  v_itens jsonb;
BEGIN
  IF p_token IS NULL OR p_token !~ '^[0-9a-f]{64}$' THEN
    RETURN jsonb_build_object('status', 'invalido');
  END IF;
  SELECT * INTO r FROM public.equipe_calendar_tokens
  WHERE token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') AND revogado_em IS NULL;
  IF NOT FOUND OR NOT public.is_staff(r.user_id)
     OR NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = r.user_id AND p.ativo IS NOT FALSE) THEN
    RETURN jsonb_build_object('status', 'invalido');
  END IF;
  UPDATE public.equipe_calendar_tokens SET
    rl_contagem = CASE WHEN rl_janela = v_janela THEN rl_contagem + 1 ELSE 1 END,
    rl_janela = v_janela, ultimo_acesso_em = now(), acessos_total = acessos_total + 1
  WHERE id = r.id RETURNING rl_contagem INTO v_cont;
  IF v_cont > 60 THEN
    RETURN jsonb_build_object('status', 'limitado',
      'retry_after', greatest(1, ceil(extract(epoch FROM (v_janela + interval '1 hour' - now()))))::int);
  END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'origem', i.origem, 'id', i.id, 'tipo', i.tipo, 'titulo', i.titulo, 'aluno_nome', i.aluno_nome,
      'inicio', i.inicio, 'fim', i.fim, 'local', i.local, 'status', i.status, 'atualizado_em', i.atualizado_em)
      ORDER BY i.inicio, i.id), '[]'::jsonb)
  INTO v_itens
  FROM public.fn_eq_itens_do_usuario(r.user_id, now() - interval '30 days', now() + interval '180 days', false, true) i
  WHERE i.meu AND NOT i.recovery AND NOT i.grade
    AND (i.status IS DISTINCT FROM 'cancelado' OR i.atualizado_em >= now() - interval '30 days');
  RETURN jsonb_build_object('status', 'ok', 'itens', v_itens);
END $$;
REVOKE ALL ON FUNCTION public.fn_equipe_calendario_feed(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_equipe_calendario_feed(text) TO service_role;

-- Admin: listar links ativos e revogar o de qualquer funcionário.
CREATE OR REPLACE FUNCTION public.fn_equipe_calendario_admin(p_acao text, p_user uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL OR NOT public.has_role(v_uid, 'admin') THEN
    RAISE EXCEPTION 'acesso negado' USING ERRCODE = '42501';
  END IF;
  IF p_acao = 'revogar' THEN
    UPDATE public.equipe_calendar_tokens SET revogado_em = now(), revogado_por = v_uid
    WHERE user_id = p_user AND revogado_em IS NULL;
  ELSIF p_acao <> 'listar' THEN
    RAISE EXCEPTION 'ação inválida' USING ERRCODE = '22023';
  END IF;
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object('user_id', t.user_id, 'nome', coalesce(p.full_name, '—'),
      'criado_em', t.criado_em, 'ultimo_acesso_em', t.ultimo_acesso_em) ORDER BY p.full_name)
    FROM public.equipe_calendar_tokens t LEFT JOIN public.profiles p ON p.user_id = t.user_id
    WHERE t.revogado_em IS NULL), '[]'::jsonb);
END $$;
REVOKE ALL ON FUNCTION public.fn_equipe_calendario_admin(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_equipe_calendario_admin(text, uuid) TO authenticated;

-- Revogação automática ao desligar o funcionário ou tirar o último papel de equipe.
CREATE OR REPLACE FUNCTION public.fn_eq_cal_revogar_inativo() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.ativo IS FALSE THEN
    UPDATE public.equipe_calendar_tokens SET revogado_em = now() WHERE user_id = NEW.user_id AND revogado_em IS NULL;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.fn_eq_cal_revogar_inativo() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER trg_eq_cal_revogar_inativo AFTER UPDATE OF ativo ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.fn_eq_cal_revogar_inativo();

CREATE OR REPLACE FUNCTION public.fn_eq_cal_revogar_sem_papel() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff(OLD.user_id) THEN
    UPDATE public.equipe_calendar_tokens SET revogado_em = now() WHERE user_id = OLD.user_id AND revogado_em IS NULL;
  END IF;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION public.fn_eq_cal_revogar_sem_papel() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER trg_eq_cal_revogar_sem_papel AFTER DELETE OR UPDATE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.fn_eq_cal_revogar_sem_papel();