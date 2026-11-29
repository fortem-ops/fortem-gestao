ALTER TABLE public.aluno_calendar_tokens ADD COLUMN integrado_em timestamptz, ADD COLUMN primeiro_acesso_em timestamptz;
REVOKE INSERT, UPDATE, DELETE ON public.aluno_calendar_tokens FROM anon, authenticated;
GRANT SELECT ON public.aluno_calendar_tokens TO authenticated;
GRANT ALL ON public.aluno_calendar_tokens TO service_role;
CREATE OR REPLACE FUNCTION public.fn_portal_calendario(p_acao text DEFAULT 'consultar') RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _aluno uuid; _r public.aluno_calendar_tokens%ROWTYPE;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Não autorizado'; END IF;
 SELECT id INTO _aluno FROM public.alunos WHERE user_id = auth.uid();
 IF _aluno IS NULL THEN RAISE EXCEPTION 'Aluno não encontrado'; END IF;
 IF p_acao NOT IN ('consultar','confirmar','renovar') THEN RAISE EXCEPTION 'Ação inválida'; END IF;
 INSERT INTO public.aluno_calendar_tokens(aluno_id,token) VALUES (_aluno, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')) ON CONFLICT(aluno_id) DO NOTHING;
 SELECT * INTO _r FROM public.aluno_calendar_tokens WHERE aluno_id = _aluno FOR UPDATE;
 IF p_acao = 'confirmar' THEN
 UPDATE public.aluno_calendar_tokens SET integrado_em = COALESCE(integrado_em,now()) WHERE aluno_id = _aluno RETURNING * INTO _r;
 ELSIF p_acao = 'renovar' THEN
 UPDATE public.aluno_calendar_tokens SET token = replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), integrado_em = NULL, primeiro_acesso_em = NULL WHERE aluno_id = _aluno RETURNING * INTO _r;
 END IF;
 RETURN jsonb_build_object('token',_r.token,'integrado_em',_r.integrado_em,'primeiro_acesso_em',_r.primeiro_acesso_em);
END; $$;
REVOKE ALL ON FUNCTION public.fn_portal_calendario(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_portal_calendario(text) TO authenticated;
CREATE OR REPLACE FUNCTION public.fn_calendario_registrar_acesso(p_token text) RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
 UPDATE public.aluno_calendar_tokens SET primeiro_acesso_em = COALESCE(primeiro_acesso_em,now()), integrado_em = COALESCE(integrado_em,now()) WHERE token = p_token AND primeiro_acesso_em IS NULL;
$$;
REVOKE ALL ON FUNCTION public.fn_calendario_registrar_acesso(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_calendario_registrar_acesso(text) TO service_role;
CREATE OR REPLACE FUNCTION public.fn_clube_conceder_badge(p_aluno_id uuid, p_badge_nome text) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _badge public.clube_badges%ROWTYPE; _rows int := 0;
BEGIN
 IF p_aluno_id IS NULL THEN RETURN false; END IF;
 SELECT * INTO _badge FROM public.clube_badges WHERE nome = p_badge_nome AND ativo = true LIMIT 1;
 IF _badge.id IS NULL THEN RETURN false; END IF;
 INSERT INTO public.clube_aluno_badges(aluno_id,badge_id,conquistado_em) VALUES(p_aluno_id,_badge.id,now()) ON CONFLICT(aluno_id,badge_id) DO NOTHING;
 GET DIAGNOSTICS _rows = ROW_COUNT;
 IF _rows > 0 AND current_setting('fortem.clube_backfill', true) IS DISTINCT FROM 'on' THEN
 PERFORM public.fn_call_edge_function('send-push-notification',jsonb_build_object('aluno_id',p_aluno_id,'title','Nova conquista: ' || _badge.nome,'body',CASE WHEN COALESCE(_badge.pontos_bonus,0)>0 THEN 'Você desbloqueou ' || _badge.nome || ' e ganhou ' || _badge.pontos_bonus || ' pontos nos Benefícios FORTEM.' ELSE 'Você desbloqueou ' || _badge.nome || ' nos Benefícios FORTEM.' END,'url','/portal/clube','gatilho','conquista','referencia','conquista:' || _badge.id::text));
 END IF;
 RETURN _rows > 0;
END; $$;