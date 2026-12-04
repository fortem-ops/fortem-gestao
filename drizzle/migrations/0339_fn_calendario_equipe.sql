CREATE INDEX IF NOT EXISTS idx_agenda_servicos_avulso_data
  ON public.agenda_servicos (data_especifica) WHERE tipo = 'avulso';
CREATE INDEX IF NOT EXISTS idx_agenda_excecoes_agenda_data
  ON public.agenda_servicos_excecoes (agenda_id, data_excecao);

-- Calendário da Equipe (Fase 1): visão somente leitura que agrega agenda_servicos.
-- Recovery (Bota de Compressão) não tem responsável: visível a todos, nunca "meu".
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
  )
  SELECT 'servico'::text, r.sid, r.ativ, r.ativ,
    ((r.dia + r.hi) AT TIME ZONE 'America/Sao_Paulo'),
    ((r.dia + r.hf) AT TIME ZONE 'America/Sao_Paulo'),
    al.nome::text,
    CASE WHEN r.recovery THEN NULL ELSE r.pid END,
    CASE WHEN r.recovery THEN NULL ELSE r.cid END,
    CASE WHEN r.recovery THEN ARRAY[]::uuid[] ELSE array_remove(ARRAY[r.pid, r.cid], NULL) END,
    (CASE r.ativ WHEN 'Treino Experimental' THEN '#2563EB'
      WHEN 'Avaliação Funcional' THEN '#EA580C' WHEN 'Nutrição' THEN '#16A34A'
      WHEN 'Reabilitação' THEN '#0D9488'
      WHEN 'Recovery (Bota de Compressão)' THEN '#DB2777' ELSE '#64748B' END)::text,
    (NOT r.recovery AND v_uid IN (r.pid, r.cid)) IS TRUE,
    r.eh_grade
  FROM rotulada r LEFT JOIN public.alunos al ON al.id = r.aid
  WHERE v_ver_tudo
     OR r.recovery
     OR (r.ativ IN ('Treino Experimental', 'Avaliação Funcional') AND v_uid IN (r.pid, r.cid))
     OR (r.ativ IN ('Nutrição', 'Reabilitação') AND r.pid = v_uid)
     OR (r.eh_grade AND r.pid = v_uid)
  ORDER BY 5, 2;
END $$;

REVOKE ALL ON FUNCTION public.fn_calendario_equipe(timestamptz, timestamptz, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_calendario_equipe(timestamptz, timestamptz, boolean) TO authenticated, service_role;