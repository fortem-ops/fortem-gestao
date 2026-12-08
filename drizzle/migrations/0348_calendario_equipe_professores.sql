-- Visão completa para professores; detalhes privados e feed ICS permanecem restritos.
-- Sobrecarga interna sem DEFAULT: chamadas de cinco parâmetros do ICS ficam inalteradas.
CREATE OR REPLACE FUNCTION public.fn_eq_itens_do_usuario(
  p_user uuid, p_inicio timestamptz, p_fim timestamptz,
  p_incluir_grade boolean, p_incluir_cancelados boolean, p_equipe_toda boolean)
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
  v_ver_tudo := public.has_role(v_uid, 'admin') OR public.has_role(v_uid, 'coordenador')
    OR (p_equipe_toda IS TRUE AND public.has_role(v_uid, 'professor'));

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
REVOKE ALL ON FUNCTION public.fn_eq_itens_do_usuario(uuid, timestamptz, timestamptz, boolean, boolean, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_eq_itens_do_usuario(uuid, timestamptz, timestamptz, boolean, boolean, boolean) TO service_role;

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
         i.profissional_id, i.consultor_id, i.participantes, i.cor,
         CASE WHEN i.origem = 'evento' THEN (v_uid = ANY(i.participantes)) IS TRUE ELSE i.meu END, i.grade
  FROM public.fn_eq_itens_do_usuario(v_uid, p_inicio, p_fim, p_incluir_grade, false, true) i
  ORDER BY 5, 2;
END $$;
REVOKE ALL ON FUNCTION public.fn_calendario_equipe(timestamptz, timestamptz, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_calendario_equipe(timestamptz, timestamptz, boolean) TO authenticated, service_role;
