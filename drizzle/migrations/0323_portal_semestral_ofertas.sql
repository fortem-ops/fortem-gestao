CREATE OR REPLACE FUNCTION public.fn_promo10_portal(p_user_id uuid, p_codigo text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
 v_aluno uuid; v_base jsonb; v_itens jsonb; v_interesse jsonb; v_hash text; v_res jsonb;
 v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
 SELECT id INTO v_aluno FROM public.alunos WHERE user_id = p_user_id AND NOT COALESCE(is_equipe,false);
 IF v_aluno IS NULL OR (SELECT count(*) FROM public.alunos WHERE user_id=p_user_id) <> 1 THEN
  RETURN jsonb_build_object('ok',false,'motivo','aluno_nao_encontrado');
 END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended('promo10:' || v_aluno::text,0));
 v_base := public.fn_promo10_ofertas(v_aluno);
 SELECT COALESCE(jsonb_agg(e.value || jsonb_build_object('vendavel_ate',c.vendavel_ate) ORDER BY c.nome,c.frequencia),'[]'::jsonb)
 INTO v_itens FROM jsonb_array_elements(v_base->'principal') e
 JOIN public.planos_catalogo c ON c.codigo=e.value->>'codigo'
 WHERE e.value->>'tipo'='semestral_agregadora' AND c.familia='semestral_2027'
 AND (c.vendavel_ate IS NULL OR v_hoje<=c.vendavel_ate);
 SELECT jsonb_build_object('codigo',oferta,'detalhes',detalhes,'status',status) INTO v_interesse
 FROM public.promo10_interesses WHERE aluno_id=v_aluno AND detalhes->>'tipo'='semestral_agregadora'
 AND detalhes->>'agregadora'=v_base->>'segmento' AND status IN ('novo','contatado') ORDER BY created_at DESC LIMIT 1;
 IF p_codigo IS NOT NULL THEN
  IF NOT EXISTS(SELECT 1 FROM jsonb_array_elements(v_itens) e WHERE e.value->>'codigo'=p_codigo) THEN
   RETURN jsonb_build_object('ok',false,'motivo','oferta_invalida');
  END IF;
  v_hash := replace(gen_random_uuid()::text,'-','') || replace(gen_random_uuid()::text,'-','');
  INSERT INTO public.promo10_sessoes(token_hash,aluno_id,expira_em) VALUES(v_hash,v_aluno,now()+interval '1 minute');
  v_res := public.fn_promo10_registrar_interesse(v_hash,'principal',p_codigo);
  DELETE FROM public.promo10_sessoes WHERE token_hash=v_hash;
  IF COALESCE((v_res->>'ok')::boolean,false) THEN
   UPDATE public.promo10_interesses SET detalhes=detalhes || jsonb_build_object('origem','portal_home')
   WHERE aluno_id=v_aluno AND codigo_pedido=v_res->>'codigo_pedido';
   v_res := jsonb_set(v_res,'{detalhes}',(v_res->'detalhes') || jsonb_build_object('origem','portal_home'));
  END IF;
  RETURN v_res || jsonb_build_object('aluno_id',v_aluno);
 END IF;
 RETURN jsonb_build_object('ok',true,'segmento',v_base->>'segmento','opcoes',v_itens,'interesse',v_interesse);
END $$;
REVOKE ALL ON FUNCTION public.fn_promo10_portal(uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.fn_promo10_portal(uuid,text) TO service_role;