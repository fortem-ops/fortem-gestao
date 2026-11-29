-- Fixtures confined to a rollback transaction; never change catalog prices or deadlines.
BEGIN;
DO $$
DECLARE
 u uuid := current_setting('fortem.test_user_id', true)::uuid; a uuid; p uuid;
 r jsonb; venda uuid; c uuid;
BEGIN
 SELECT id INTO a FROM public.alunos WHERE user_id=u AND nome='PORTAL SEMESTRAL TESTE';
 SELECT id INTO p FROM public.planos WHERE aluno_id=a AND tipo='Gympass/Wellhub';
 IF a IS NULL OR p IS NULL THEN RAISE EXCEPTION 'Create a temporary authenticated Wellhub fixture and set fortem.test_user_id first'; END IF;
 r := public.fn_promo10_portal(u);
 IF (SELECT array_agg((e->>'valor_mensal')::numeric ORDER BY e->>'codigo') FROM jsonb_array_elements(r->'opcoes') e)
 IS DISTINCT FROM ARRAY[429,469,409,439]::numeric[] THEN RAISE EXCEPTION 'Wellhub prices/segmentation failed'; END IF;
 IF EXISTS(SELECT 1 FROM jsonb_array_elements(r->'opcoes') e WHERE e->>'agregadora'<>'wellhub') THEN RAISE EXCEPTION 'Other aggregator exposed'; END IF;
 r := public.fn_promo10_portal(u,'pro_semestral_totalpass_2x');
 IF r->>'ok'<>'false' THEN RAISE EXCEPTION 'Other aggregator submission accepted'; END IF;
 r := public.fn_promo10_portal(u,'pro_semestral_wellhub_2x');
 IF r->>'ok'<>'true' OR r->'detalhes'->>'origem'<>'portal_home' OR r->'detalhes'->>'frequencia'<>'2x' OR r->>'oferta'<>'pro_semestral_wellhub_2x' THEN RAISE EXCEPTION 'Interest snapshot failed'; END IF;
 IF EXISTS(SELECT 1 FROM public.promo10_sessoes WHERE aluno_id=a) THEN RAISE EXCEPTION 'Temporary session leaked'; END IF;
 r := public.fn_promo10_portal(u);
 IF r->'interesse'->>'codigo'<>'pro_semestral_wellhub_2x' OR jsonb_array_length(r->'opcoes')<>4 THEN RAISE EXCEPTION 'Interest hides card or loses choice'; END IF;
 UPDATE public.planos SET tipo='Total Pass' WHERE id=p;
 r := public.fn_promo10_portal(u);
 IF (SELECT array_agg((e->>'valor_mensal')::numeric ORDER BY e->>'codigo') FROM jsonb_array_elements(r->'opcoes') e)
 IS DISTINCT FROM ARRAY[419,439,399,409]::numeric[] THEN RAISE EXCEPTION 'TotalPass prices failed'; END IF;
 INSERT INTO public.planos(aluno_id,tipo,data_inicio,data_fim,ativo) VALUES(a,'Gympass/Wellhub','2026-01-01','2027-12-31',true);
 IF jsonb_array_length(public.fn_promo10_portal(u)->'opcoes')<>0 THEN RAISE EXCEPTION 'Both aggregators allowed'; END IF;
 UPDATE public.planos SET ativo=false WHERE aluno_id=a;
 IF jsonb_array_length(public.fn_promo10_portal(u)->'opcoes')<>0 THEN RAISE EXCEPTION 'No aggregator allowed'; END IF;
 UPDATE public.planos SET ativo=true WHERE id=p;
 IF jsonb_array_length(public.fn_promo10_ofertas(a,DATE '2027-01-01')->'principal')<>0 THEN RAISE EXCEPTION 'Expired offers exposed'; END IF;
 SELECT id INTO c FROM public.planos_catalogo WHERE codigo='pro_semestral_totalpass_2x';
 INSERT INTO public.vendas(aluno_id,tipo,catalogo_id,nome_snapshot,valor,valor_final,status_pagamento) VALUES(a,'plano',c,'Pro Semestral',419,419,'pendente') RETURNING id INTO venda;
 IF jsonb_array_length(public.fn_promo10_portal(u)->'opcoes')<>4 THEN RAISE EXCEPTION 'Unpaid sale blocks CPF'; END IF;
 UPDATE public.vendas SET status_pagamento='pago' WHERE id=venda;
 IF jsonb_array_length(public.fn_promo10_portal(u)->'opcoes')<>0 THEN RAISE EXCEPTION 'Paid sale did not block CPF'; END IF;
 IF has_function_privilege('anon','public.fn_promo10_portal(uuid,text)','execute') OR has_function_privilege('authenticated','public.fn_promo10_portal(uuid,text)','execute') THEN RAISE EXCEPTION 'Service-only resolver exposed'; END IF;
 RAISE NOTICE 'Portal semestral: all database assertions passed';
END $$;
ROLLBACK;