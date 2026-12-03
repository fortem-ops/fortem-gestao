DROP FUNCTION IF EXISTS public.fn_equipe_adesao_app_aluno(uuid);

CREATE FUNCTION public.fn_equipe_adesao_app_aluno(p_professor_id uuid DEFAULT NULL)
RETURNS TABLE (
  aluno_id uuid,
  nome text,
  telefone text,
  origem text,
  app_instalado boolean,
  plataforma_app text,
  primeiro_acesso_app_em timestamptz,
  ultimo_acesso_app_em timestamptz,
  ultimo_acesso_navegador_em timestamptz
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Acesso restrito à equipe' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    a.id,
    a.nome,
    a.telefone,
    CASE
      WHEN pf.tem_fortem THEN 'Plano FORTEM'
      WHEN pa.tipo = 'Gympass/Wellhub' THEN 'Wellhub'
      WHEN pa.tipo = 'Total Pass' THEN 'TotalPass'
    END AS origem,
    COALESCE(r.app_instalado, false),
    r.plataforma_app,
    r.primeiro_acesso_app_em,
    r.ultimo_acesso_app_em,
    r.ultimo_acesso_navegador_em
  FROM public.alunos a
  LEFT JOIN public.portal_acessos_app r ON r.aluno_id = a.id
  LEFT JOIN LATERAL (
    SELECT true AS tem_fortem
    FROM public.planos p
    WHERE p.aluno_id = a.id
      AND p.ativo = true
      AND p.tipo NOT IN ('Gympass/Wellhub', 'Total Pass')
      AND p.tipo NOT ILIKE 'vip%'
    LIMIT 1
  ) pf ON true
  LEFT JOIN LATERAL (
    SELECT p.tipo
    FROM public.planos p
    WHERE p.aluno_id = a.id
      AND p.ativo = true
      AND p.tipo IN ('Gympass/Wellhub', 'Total Pass')
    ORDER BY p.created_at DESC
    LIMIT 1
  ) pa ON true
  WHERE a.status = 'ativo'
    AND a.is_equipe IS NOT TRUE
    AND a.nome NOT ILIKE '%ALUNO TESTE%'
    AND COALESCE(a.email, '') NOT ILIKE '%@fortem.app'
    AND COALESCE(a.email, '') NOT ILIKE 'teste.%'
    AND (pf.tem_fortem IS TRUE OR pa.tipo IS NOT NULL)
    AND (p_professor_id IS NULL OR a.responsavel_id = p_professor_id);
END;
$$;

REVOKE ALL ON FUNCTION public.fn_equipe_adesao_app_aluno(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_equipe_adesao_app_aluno(uuid) TO authenticated, service_role;