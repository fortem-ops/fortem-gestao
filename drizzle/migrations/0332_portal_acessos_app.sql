CREATE TABLE public.portal_acessos_app (
 aluno_id uuid PRIMARY KEY REFERENCES public.alunos(id) ON DELETE CASCADE,
 app_instalado boolean NOT NULL DEFAULT false,
 plataforma_app text,
 primeiro_acesso_app_em timestamptz,
 ultimo_acesso_app_em timestamptz,
 ultimo_acesso_navegador_em timestamptz
);
GRANT SELECT ON public.portal_acessos_app TO authenticated;
GRANT ALL ON public.portal_acessos_app TO service_role;
ALTER TABLE public.portal_acessos_app ENABLE ROW LEVEL SECURITY;
CREATE POLICY portal_acessos_app_staff_select ON public.portal_acessos_app FOR SELECT TO authenticated USING (public.is_staff());
CREATE OR REPLACE FUNCTION public.fn_portal_registrar_acesso_app(p_modo text, p_plataforma text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_aluno uuid; v_agora timestamptz := now(); v_gravou boolean;
BEGIN
 IF auth.uid() IS NULL OR public.is_staff() THEN RETURN false; END IF;
 IF p_modo NOT IN ('app','navegador') OR p_modo IS NULL OR p_plataforma NOT IN ('iPhone','Android','desktop') OR p_plataforma IS NULL THEN RAISE EXCEPTION 'Acesso inválido'; END IF;
 SELECT id INTO v_aluno FROM public.alunos WHERE user_id = auth.uid() AND is_equipe IS NOT TRUE;
 IF v_aluno IS NULL THEN RETURN false; END IF;
 INSERT INTO public.portal_acessos_app AS a (aluno_id, app_instalado, plataforma_app, primeiro_acesso_app_em, ultimo_acesso_app_em, ultimo_acesso_navegador_em)
 VALUES (v_aluno, p_modo = 'app', CASE WHEN p_modo = 'app' THEN p_plataforma END, CASE WHEN p_modo = 'app' THEN v_agora END, CASE WHEN p_modo = 'app' THEN v_agora END, CASE WHEN p_modo = 'navegador' THEN v_agora END)
 ON CONFLICT (aluno_id) DO UPDATE SET
 app_instalado = a.app_instalado OR EXCLUDED.app_instalado,
 plataforma_app = CASE WHEN p_modo = 'app' THEN p_plataforma ELSE a.plataforma_app END,
 primeiro_acesso_app_em = COALESCE(a.primeiro_acesso_app_em, EXCLUDED.primeiro_acesso_app_em),
 ultimo_acesso_app_em = CASE WHEN p_modo = 'app' THEN v_agora ELSE a.ultimo_acesso_app_em END,
 ultimo_acesso_navegador_em = CASE WHEN p_modo = 'navegador' THEN v_agora ELSE a.ultimo_acesso_navegador_em END
 WHERE CASE WHEN p_modo = 'app' THEN a.ultimo_acesso_app_em ELSE a.ultimo_acesso_navegador_em END IS NULL
 OR CASE WHEN p_modo = 'app' THEN a.ultimo_acesso_app_em ELSE a.ultimo_acesso_navegador_em END <= v_agora - interval '6 hours';
 v_gravou := FOUND;
 RETURN v_gravou;
END;
$$;
REVOKE ALL ON FUNCTION public.fn_portal_registrar_acesso_app(text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_portal_registrar_acesso_app(text,text) TO authenticated, service_role;
CREATE OR REPLACE FUNCTION public.fn_equipe_adesao_app_aluno(p_professor_id uuid DEFAULT NULL)
RETURNS TABLE (aluno_id uuid, nome text, telefone text, app_instalado boolean, plataforma_app text, primeiro_acesso_app_em timestamptz, ultimo_acesso_app_em timestamptz, ultimo_acesso_navegador_em timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NOT public.is_staff() THEN RAISE EXCEPTION 'Acesso restrito à equipe' USING ERRCODE='42501'; END IF;
 RETURN QUERY
 SELECT a.id, a.nome, a.telefone, COALESCE(r.app_instalado,false), r.plataforma_app, r.primeiro_acesso_app_em, r.ultimo_acesso_app_em, r.ultimo_acesso_navegador_em
 FROM public.alunos a LEFT JOIN public.portal_acessos_app r ON r.aluno_id=a.id
 JOIN LATERAL (SELECT p.tipo FROM public.planos p WHERE p.aluno_id=a.id AND p.ativo=true ORDER BY p.created_at DESC LIMIT 1) p ON true
 WHERE a.status='ativo' AND a.is_equipe IS NOT TRUE
 AND p.tipo NOT IN ('Gympass/Wellhub','Total Pass') AND p.tipo NOT ILIKE 'vip%'
 AND (p_professor_id IS NULL OR a.responsavel_id=p_professor_id);
END;
$$;
REVOKE ALL ON FUNCTION public.fn_equipe_adesao_app_aluno(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_equipe_adesao_app_aluno(uuid) TO authenticated, service_role;