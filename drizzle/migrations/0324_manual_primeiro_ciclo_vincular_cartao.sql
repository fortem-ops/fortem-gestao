CREATE OR REPLACE FUNCTION public.fn_manual_primeiro_ciclo_liquidar(p_venda_id uuid, p_pagamento_id uuid, p_resultado jsonb DEFAULT NULL::jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v public.vendas;
  c public.cobrancas;
  pr public.pagamentos_rede;
  k public.contratos;
  n int;
  pago_em date;
  ja boolean;
  v_cartao_id uuid;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended('manual_primeiro_ciclo:'||p_venda_id::text,0));
 SELECT * INTO v FROM public.vendas WHERE id=p_venda_id FOR UPDATE;
 IF v.id IS NULL OR NOT COALESCE(public.fn_venda_balcao_recorrente(v.origem, v.catalogo_id), false) OR v.tipo_cobranca IS DISTINCT FROM 'recorrencia' OR v.status_pagamento IN ('cancelado','estornado') THEN RAISE EXCEPTION 'Venda manual recorrente inválida'; END IF;
 SELECT count(*) INTO n FROM public.contratos WHERE plano_id=v.plano_id AND aluno_id=v.aluno_id AND forma_pagamento='cartao_recorrencia';
 IF n<>1 THEN RAISE EXCEPTION 'Contrato do primeiro ciclo ausente ou ambíguo'; END IF;
 SELECT * INTO k FROM public.contratos WHERE plano_id=v.plano_id AND aluno_id=v.aluno_id AND forma_pagamento='cartao_recorrencia';
 SELECT count(*) INTO n FROM public.cobrancas WHERE contrato_id=k.id AND numero_ciclo=1 AND aluno_id=v.aluno_id;
 IF n<>1 THEN RAISE EXCEPTION 'Cobrança do primeiro ciclo ausente ou ambígua'; END IF;
 SELECT * INTO c FROM public.cobrancas WHERE contrato_id=k.id AND numero_ciclo=1 AND aluno_id=v.aluno_id FOR UPDATE;
 PERFORM pg_advisory_xact_lock(hashtextextended('manual_cobranca:'||c.id::text,0));
 SELECT * INTO pr FROM public.pagamentos_rede WHERE id=p_pagamento_id FOR UPDATE;
 IF pr.id IS NULL OR pr.venda_id IS DISTINCT FROM v.id OR pr.amount IS DISTINCT FROM round(c.valor*100)::integer OR pr.amount<=0
   OR (pr.cobranca_id IS NOT NULL AND pr.cobranca_id<>c.id) OR (v.cobranca_id IS NOT NULL AND v.cobranca_id<>c.id)
   OR c.status NOT IN ('pendente','atrasado','pago') OR k.status IS DISTINCT FROM 'ativo'
 THEN RAISE EXCEPTION 'Pagamento, aluno, contrato ou valor divergente'; END IF;
 IF EXISTS (SELECT 1 FROM public.pagamentos_rede WHERE id<>pr.id AND status IN ('approved','pending') AND (cobranca_id=c.id OR venda_id=v.id)) THEN RAISE EXCEPTION 'Outro pagamento aprovado ou pendente para o ciclo'; END IF;
 SELECT count(*) INTO n FROM public.ciclos_credito WHERE contrato_id=k.id;
 IF n<>1 OR EXISTS(SELECT 1 FROM public.ciclos_credito WHERE contrato_id=k.id AND cobranca_id IS NOT NULL AND cobranca_id<>c.id) THEN RAISE EXCEPTION 'Ciclo de créditos ausente ou ambíguo'; END IF;
 IF p_resultado IS NOT NULL AND pr.status<>'approved' THEN
  IF pr.status<>'pending' OR p_resultado->>'return_code' IS DISTINCT FROM '00' OR NULLIF(p_resultado->>'tid','') IS NULL THEN RAISE EXCEPTION 'Resultado aprovado inválido'; END IF;
  UPDATE public.pagamentos_rede SET status='approved',tid=p_resultado->>'tid',nsu=p_resultado->>'nsu',authorization_code=p_resultado->>'authorization_code',return_code='00',return_message=p_resultado->>'return_message',raw_response=p_resultado->'raw_response' WHERE id=pr.id RETURNING * INTO pr;
 END IF;
 IF pr.status IS DISTINCT FROM 'approved' OR pr.return_code IS DISTINCT FROM '00' OR NULLIF(pr.tid,'') IS NULL THEN RAISE EXCEPTION 'Pagamento não aprovado'; END IF;
 IF p_resultado IS NOT NULL AND pr.tid IS DISTINCT FROM p_resultado->>'tid' THEN RAISE EXCEPTION 'TID divergente'; END IF;
 IF c.status='pago' AND c.tid IS NOT NULL AND c.tid<>pr.tid THEN RAISE EXCEPTION 'Cobrança paga com outro TID'; END IF;
 pago_em:=(pr.created_at AT TIME ZONE 'America/Sao_Paulo')::date;
 ja:=c.status='pago' AND c.tid=pr.tid AND pr.cobranca_id=c.id AND v.cobranca_id=c.id AND EXISTS(SELECT 1 FROM public.ciclos_credito WHERE contrato_id=k.id AND cobranca_id=c.id);
 IF NOT ja THEN
  UPDATE public.pagamentos_rede SET cobranca_id=c.id WHERE id=pr.id;
  UPDATE public.cobrancas SET status='pago',data_pagamento=pago_em,gateway='Rede',tid=pr.tid WHERE id=c.id;
  UPDATE public.vendas SET cobranca_id=c.id,status_pagamento='pago' WHERE id=v.id;
  UPDATE public.ciclos_credito SET cobranca_id=c.id WHERE contrato_id=k.id;
  UPDATE public.pagamento_parcelas pp SET status='pago',data_pagamento=pago_em FROM public.pagamentos pg WHERE pp.pagamento_id=pg.id AND pg.venda_id=v.id AND pp.status='pendente';
  INSERT INTO public.system_logs(modulo,acao,mensagem,payload) VALUES ('cobrancas','manual_primeiro_ciclo_liquidado','Primeiro ciclo manual conciliado atomicamente; sem novos créditos',jsonb_build_object('venda_id',v.id,'cobranca_id',c.id,'pagamento_id',pr.id,'tid',pr.tid,'nsu',pr.nsu,'valor_centavos',pr.amount));
 END IF;
 IF k.cartao_token_id IS NULL AND p_resultado IS NOT NULL AND NULLIF(p_resultado->>'cartao_id', '') IS NOT NULL THEN
  BEGIN
   v_cartao_id := (p_resultado->>'cartao_id')::uuid;
   IF EXISTS (SELECT 1 FROM public.cartoes_salvos WHERE id = v_cartao_id AND aluno_id = v.aluno_id AND ativo) THEN
    UPDATE public.contratos SET cartao_token_id = v_cartao_id, updated_at = now() WHERE id = k.id AND cartao_token_id IS NULL;
   END IF;
  EXCEPTION WHEN invalid_text_representation THEN
   NULL;
  END;
 END IF;
 BEGIN
  PERFORM public.fn_mensalidade_manual_gerar(v.id);
 EXCEPTION WHEN OTHERS THEN
  INSERT INTO public.system_logs(modulo,acao,mensagem,payload) VALUES ('planos-recorrencia','manual_mensalidades_falha',left(SQLERRM,300),jsonb_build_object('venda_id',v.id));
 END;
 RETURN jsonb_build_object('handled',true,'success',true,'idempotente',ja,'tid',pr.tid,'pagamento_id',pr.id,'cobranca_id',c.id,'valor_centavos',pr.amount);
END;
$function$;

REVOKE ALL ON FUNCTION public.fn_manual_primeiro_ciclo_liquidar(uuid, uuid, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_manual_primeiro_ciclo_liquidar(uuid, uuid, jsonb) TO service_role;