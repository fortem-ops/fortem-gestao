-- S2b Fase 1: separar anotações internas (observacoes, motivo_perda) de public.alunos

CREATE TABLE IF NOT EXISTS public.alunos_notas_internas (
  aluno_id uuid PRIMARY KEY REFERENCES public.alunos(id) ON DELETE CASCADE,
  observacoes text,
  motivo_perda text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid DEFAULT auth.uid()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.alunos_notas_internas TO authenticated;
GRANT ALL ON public.alunos_notas_internas TO service_role;

ALTER TABLE public.alunos_notas_internas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "alunos_notas_internas_staff_select" ON public.alunos_notas_internas;
CREATE POLICY "alunos_notas_internas_staff_select"
  ON public.alunos_notas_internas
  FOR SELECT
  TO authenticated
  USING (
    public.is_professor_staff()
    OR public.is_coordenador_ou_admin()
    OR public.is_admin_role()
  );

DROP POLICY IF EXISTS "alunos_notas_internas_staff_insert" ON public.alunos_notas_internas;
CREATE POLICY "alunos_notas_internas_staff_insert"
  ON public.alunos_notas_internas
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_coordinator_or_admin(auth.uid())
    OR public.is_admin_role()
    OR EXISTS (
      SELECT 1 FROM public.alunos a
      WHERE a.id = aluno_id AND a.responsavel_id = auth.uid()
    )
    OR (
      (public.has_role(auth.uid(), 'nutricionista'::public.app_role)
       OR public.has_role(auth.uid(), 'fisioterapeuta'::public.app_role))
      AND EXISTS (
        SELECT 1 FROM public.alunos a
        WHERE a.id = aluno_id AND a.status = 'avulso'
      )
    )
  );

DROP POLICY IF EXISTS "alunos_notas_internas_staff_update" ON public.alunos_notas_internas;
CREATE POLICY "alunos_notas_internas_staff_update"
  ON public.alunos_notas_internas
  FOR UPDATE
  TO authenticated
  USING (
    public.is_coordinator_or_admin(auth.uid())
    OR public.is_admin_role()
    OR EXISTS (
      SELECT 1 FROM public.alunos a
      WHERE a.id = aluno_id AND a.responsavel_id = auth.uid()
    )
  )
  WITH CHECK (
    public.is_coordinator_or_admin(auth.uid())
    OR public.is_admin_role()
    OR EXISTS (
      SELECT 1 FROM public.alunos a
      WHERE a.id = aluno_id AND a.responsavel_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "alunos_notas_internas_admin_delete" ON public.alunos_notas_internas;
CREATE POLICY "alunos_notas_internas_admin_delete"
  ON public.alunos_notas_internas
  FOR DELETE
  TO authenticated
  USING (public.is_admin_role());

-- Trigger de auditoria em alunos_notas_internas
CREATE OR REPLACE FUNCTION public.fn_alunos_notas_internas_touch()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  NEW.updated_by := auth.uid();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_alunos_notas_internas_touch() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_alunos_notas_internas_touch ON public.alunos_notas_internas;
CREATE TRIGGER trg_alunos_notas_internas_touch
  BEFORE UPDATE ON public.alunos_notas_internas
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_alunos_notas_internas_touch();

-- Cópia inicial dos dados existentes
INSERT INTO public.alunos_notas_internas (aluno_id, observacoes, motivo_perda)
SELECT id, observacoes, motivo_perda
FROM public.alunos
WHERE coalesce(observacoes, '') <> '' OR motivo_perda IS NOT NULL
ON CONFLICT (aluno_id) DO UPDATE
SET observacoes = EXCLUDED.observacoes,
    motivo_perda = EXCLUDED.motivo_perda;

-- Gatilhos de compatibilidade (AFTER INSERT e AFTER UPDATE para respeitar FK)
CREATE OR REPLACE FUNCTION public.fn_alunos_espelhar_notas_internas()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.alunos_notas_internas (aluno_id, observacoes, motivo_perda, updated_at, updated_by)
  VALUES (NEW.id, NEW.observacoes, NEW.motivo_perda, now(), auth.uid())
  ON CONFLICT (aluno_id) DO UPDATE
  SET observacoes = CASE
        WHEN TG_OP = 'INSERT' OR OLD.observacoes IS DISTINCT FROM NEW.observacoes
          THEN NEW.observacoes
        ELSE public.alunos_notas_internas.observacoes
      END,
      motivo_perda = CASE
        WHEN TG_OP = 'INSERT' OR OLD.motivo_perda IS DISTINCT FROM NEW.motivo_perda
          THEN NEW.motivo_perda
        ELSE public.alunos_notas_internas.motivo_perda
      END,
      updated_at = now(),
      updated_by = auth.uid();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_alunos_espelhar_notas_internas() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_alunos_espelhar_notas_insert ON public.alunos;
CREATE TRIGGER trg_alunos_espelhar_notas_insert
  AFTER INSERT ON public.alunos
  FOR EACH ROW
  WHEN (NEW.observacoes IS NOT NULL OR NEW.motivo_perda IS NOT NULL)
  EXECUTE FUNCTION public.fn_alunos_espelhar_notas_internas();

DROP TRIGGER IF EXISTS trg_alunos_espelhar_notas_update ON public.alunos;
CREATE TRIGGER trg_alunos_espelhar_notas_update
  AFTER UPDATE OF observacoes, motivo_perda ON public.alunos
  FOR EACH ROW
  WHEN (OLD.observacoes IS DISTINCT FROM NEW.observacoes OR OLD.motivo_perda IS DISTINCT FROM NEW.motivo_perda)
  EXECUTE FUNCTION public.fn_alunos_espelhar_notas_internas();

-- Atualizar fn_pipeline_relatorio para ler motivo_perda de alunos_notas_internas
CREATE OR REPLACE FUNCTION public.fn_pipeline_relatorio(p_funnel_id uuid, p_desde date, p_ate date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _result jsonb;
  _funil jsonb;
  _tempo_etapas jsonb;
  _ciclo_dias numeric;
  _motivos jsonb;
  _tendencia jsonb;
  _desde_ts timestamptz := p_desde::timestamptz;
  _ate_ts timestamptz := (p_ate + 1)::timestamptz;
  _primeira_entrada bigint;
  _convertidos_periodo bigint;
  _perdidos_periodo bigint;
  _taxa_ganho_pct numeric;
BEGIN
  IF NOT is_staff() THEN
    RAISE EXCEPTION 'Acesso negado';
  END IF;

  WITH entradas AS (
    SELECT ps.id AS stage_id, ps.name AS stage_name, ps.position,
           count(DISTINCT pm.aluno_id) AS entradas
    FROM pipeline_stages ps
    LEFT JOIN pipeline_movements pm
      ON pm.to_stage_id = ps.id AND pm.moved_at >= _desde_ts AND pm.moved_at < _ate_ts
    WHERE ps.funnel_id = p_funnel_id
    GROUP BY ps.id, ps.name, ps.position
  )
  SELECT (SELECT entradas FROM entradas ORDER BY position LIMIT 1) INTO _primeira_entrada;

  SELECT jsonb_agg(jsonb_build_object(
      'stage_name', stage_name,
      'position', position,
      'entradas', entradas,
      'conversao_pct', CASE WHEN COALESCE(_primeira_entrada,0) = 0 THEN NULL
                            ELSE round(entradas::numeric / _primeira_entrada * 100, 1) END
    ) ORDER BY position)
  INTO _funil
  FROM (
    SELECT ps.id AS stage_id, ps.name AS stage_name, ps.position,
           count(DISTINCT pm.aluno_id) AS entradas
    FROM pipeline_stages ps
    LEFT JOIN pipeline_movements pm
      ON pm.to_stage_id = ps.id AND pm.moved_at >= _desde_ts AND pm.moved_at < _ate_ts
    WHERE ps.funnel_id = p_funnel_id
    GROUP BY ps.id, ps.name, ps.position
  ) t;

  SELECT jsonb_agg(jsonb_build_object('stage_name', stage_name, 'dias_medio', dias_medio) ORDER BY position)
  INTO _tempo_etapas
  FROM (
    SELECT ps.name AS stage_name, ps.position,
           round(avg(EXTRACT(EPOCH FROM pm.time_in_previous_stage)) / 86400, 1) AS dias_medio
    FROM pipeline_movements pm
    JOIN pipeline_stages ps ON ps.id = pm.from_stage_id
    WHERE ps.funnel_id = p_funnel_id
      AND pm.time_in_previous_stage IS NOT NULL
      AND pm.moved_at >= _desde_ts AND pm.moved_at < _ate_ts
    GROUP BY ps.id, ps.name, ps.position
  ) t;

  SELECT count(DISTINCT pm.aluno_id) INTO _convertidos_periodo
  FROM pipeline_movements pm
  JOIN pipeline_stages ps ON ps.id = pm.to_stage_id
  WHERE ps.name = 'Aluno ativo' AND pm.moved_at >= _desde_ts AND pm.moved_at < _ate_ts;

  SELECT count(DISTINCT pm.aluno_id) INTO _perdidos_periodo
  FROM pipeline_movements pm
  JOIN pipeline_stages ps ON ps.id = pm.to_stage_id
  WHERE ps.name IN ('Aluno perdido', 'Aluno inativo') AND pm.moved_at >= _desde_ts AND pm.moved_at < _ate_ts;

  _taxa_ganho_pct := CASE WHEN COALESCE(_convertidos_periodo,0) + COALESCE(_perdidos_periodo,0) = 0 THEN NULL
                          ELSE round(_convertidos_periodo::numeric / (_convertidos_periodo + _perdidos_periodo) * 100, 1) END;

  SELECT round(avg(EXTRACT(EPOCH FROM (primeira_ativo.moved_at - a.created_at))) / 86400, 1)
  INTO _ciclo_dias
  FROM alunos a
  JOIN LATERAL (
    SELECT pm.moved_at
    FROM pipeline_movements pm
    JOIN pipeline_stages ps ON ps.id = pm.to_stage_id
    WHERE pm.aluno_id = a.id AND ps.name = 'Aluno ativo'
    ORDER BY pm.moved_at ASC LIMIT 1
  ) primeira_ativo ON true
  WHERE primeira_ativo.moved_at >= _desde_ts AND primeira_ativo.moved_at < _ate_ts;

  SELECT jsonb_agg(jsonb_build_object('motivo', motivo_perda, 'quantidade', qtd) ORDER BY qtd DESC)
  INTO _motivos
  FROM (
    SELECT ni.motivo_perda, count(*) AS qtd
    FROM alunos a
    JOIN alunos_notas_internas ni ON ni.aluno_id = a.id
    JOIN pipeline_movements pm ON pm.aluno_id = a.id
    JOIN pipeline_stages ps ON ps.id = pm.to_stage_id
    WHERE ni.motivo_perda IS NOT NULL
      AND ps.name IN ('Aluno perdido', 'Aluno inativo')
      AND pm.moved_at >= _desde_ts AND pm.moved_at < _ate_ts
    GROUP BY ni.motivo_perda
  ) t;

  SELECT jsonb_agg(jsonb_build_object(
      'mes', mes, 'prospects', prospects, 'alunos', alunos,
      'alunos_ativos', alunos_ativos, 'perdidos', perdidos, 'inativos', inativos
    ) ORDER BY mes)
  INTO _tendencia
  FROM (
    SELECT mes,
           sum(prospects) AS prospects, sum(alunos) AS alunos,
           sum(alunos_ativos) AS alunos_ativos, sum(perdidos) AS perdidos, sum(inativos) AS inativos
    FROM v_funil_conversao
    WHERE mes >= date_trunc('month', p_desde)::date
    GROUP BY mes
  ) t;

  _result := jsonb_build_object(
    'funil', COALESCE(_funil, '[]'::jsonb),
    'tempo_medio_por_etapa', COALESCE(_tempo_etapas, '[]'::jsonb),
    'ciclo_vendas_dias', _ciclo_dias,
    'motivos_perda', COALESCE(_motivos, '[]'::jsonb),
    'tendencia_mensal', COALESCE(_tendencia, '[]'::jsonb),
    'convertidos_periodo', COALESCE(_convertidos_periodo, 0),
    'perdidos_periodo', COALESCE(_perdidos_periodo, 0),
    'taxa_ganho_pct', _taxa_ganho_pct
  );

  RETURN _result;
END;
$function$;

-- Atualizar fn_checkout_2027_ativar para gravar observação em alunos_notas_internas
CREATE OR REPLACE FUNCTION public.fn_checkout_2027_ativar(p_proposta_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  r public.propostas_planos_2027; c public.planos_catalogo; ac public.propostas_2027_aceites;
  v_teste boolean; v_aluno uuid; v_vinc text; v_cnt int; v_forma text; v_servs jsonb; v_res jsonb;
  v_ini date; v_ct jsonb; v_contrato uuid; v_venda uuid; v_status text;
  v_orig text; v_gw text; v_tid text; v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date; v_encerrados int := 0; v_pl record;
BEGIN
  SELECT * INTO r FROM public.propostas_planos_2027 WHERE id = p_proposta_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Proposta não encontrada'; END IF;
  IF r.ativada_em IS NOT NULL THEN
    RETURN jsonb_build_object('ja_ativada', true, 'venda_id', r.venda_id, 'contrato_id', r.contrato_id, 'aluno_id', r.aluno_ativado_id);
  END IF;
  IF r.pago_em IS NULL THEN RAISE EXCEPTION 'Proposta sem pagamento confirmado'; END IF;
  v_teste := r.teste_admin OR public.fn_checkout_2027_teste(r.id);
  v_ct := coalesce(r.contratante, '{}'::jsonb);

  IF v_teste THEN
    SELECT a.id INTO v_aluno FROM public.alunos a, public.sistema_config sc
     WHERE a.nome = 'NICOLAS TESTE' AND sc.chave = 'vendas_2027_teste_aluno_ids' AND sc.valor ? a.id::text
     ORDER BY a.created_at LIMIT 1;
    IF v_aluno IS NULL THEN RAISE EXCEPTION 'Cadastro de teste não encontrado'; END IF;
    v_vinc := 'teste';
  ELSIF r.aluno_id IS NOT NULL AND r.verificacao_id IS NOT NULL THEN
    v_aluno := r.aluno_id; v_vinc := 'verificado';
  ELSIF r.cpf_hash IS NOT NULL AND EXISTS (SELECT 1 FROM public.alunos WHERE cpf_hash = r.cpf_hash) THEN
    SELECT count(*), min(id::text)::uuid INTO v_cnt, v_aluno FROM public.alunos WHERE cpf_hash = r.cpf_hash;
    IF v_cnt > 1 THEN RAISE EXCEPTION 'CPF em mais de um cadastro: vincular manualmente'; END IF;
    v_vinc := 'cpf';
  ELSE
    IF r.cpf_hash IS NULL THEN RAISE EXCEPTION 'Proposta sem CPF do contratante'; END IF;
    INSERT INTO public.alunos (nome, email, telefone, data_nascimento, status, cep, logradouro, numero, complemento,
      bairro, cidade, uf, rg, cpf_hash, cpf_ultimos3)
    VALUES (coalesce(nullif(v_ct->>'nome',''), r.nome), coalesce(nullif(v_ct->>'email',''), r.email), r.whatsapp,
      nullif(v_ct->>'data_nascimento','')::date, 'ativo', v_ct->>'cep', v_ct->>'logradouro', v_ct->>'numero',
      v_ct->>'complemento', v_ct->>'bairro', v_ct->>'cidade', v_ct->>'uf', nullif(v_ct->>'rg',''),
      r.cpf_hash, r.cpf_ultimos3)
    RETURNING id INTO v_aluno;
    INSERT INTO public.alunos_notas_internas (aluno_id, observacoes)
    VALUES (v_aluno, 'Cadastro criado pela compra no site (/planos)')
    ON CONFLICT (aluno_id) DO UPDATE SET observacoes = EXCLUDED.observacoes;
    v_vinc := 'novo';
  END IF;

  IF NOT v_teste THEN
    SELECT status INTO v_status FROM public.alunos WHERE id = v_aluno;
    IF v_status IS DISTINCT FROM 'ativo' THEN UPDATE public.alunos SET status = 'ativo' WHERE id = v_aluno; END IF;
  END IF;

  SELECT * INTO c FROM public.planos_catalogo WHERE codigo = r.plano_codigo AND versao = 2027;
  IF NOT FOUND THEN RAISE EXCEPTION 'Item 2027 da proposta não encontrado'; END IF;
  SELECT coalesce(jsonb_agg(sc.id ORDER BY x.ord), '[]'::jsonb), count(*) INTO v_servs, v_cnt
    FROM unnest(coalesce(r.servicos_codigos, ARRAY[]::text[])) WITH ORDINALITY x(cod, ord)
    JOIN public.servicos_catalogo sc ON sc.codigo = x.cod AND sc.versao = 2027;
  IF v_cnt <> coalesce(array_length(r.servicos_codigos, 1), 0) THEN RAISE EXCEPTION 'Serviço 2027 da proposta não encontrado'; END IF;

  v_forma := CASE WHEN r.pagamento_tipo = 'pix' THEN 'pix_vista' ELSE r.forma_plano END;
  v_ini := (r.pago_em AT TIME ZONE 'America/Sao_Paulo')::date;

  FOR v_pl IN
    SELECT p.id FROM public.planos p
     WHERE p.aluno_id = v_aluno AND p.ativo AND p.atividade = 'treinamento_funcional'
       AND coalesce((SELECT k.data_fim FROM public.contratos k WHERE k.plano_id = p.id ORDER BY k.created_at DESC LIMIT 1), p.data_fim) <= v_hoje
  LOOP
    UPDATE public.contratos SET status = 'encerrado',
      observacoes = coalesce(observacoes || ' | ', '') || 'Encerrado: fim do contrato, nova compra no site em ' || v_hoje
     WHERE plano_id = v_pl.id AND status IN ('ativo', 'suspenso');
    UPDATE public.planos SET ativo = false WHERE id = v_pl.id;
    v_encerrados := v_encerrados + 1;
  END LOOP;

  v_res := public.fn_venda_2027_gravar(jsonb_build_object(
      'aluno_id', v_aluno, 'catalogo_id', c.id, 'forma', v_forma,
      'parcelas', coalesce(r.pagamento_parcelas, r.parcelas_plano, 1),
      'servicos', CASE WHEN r.forma_plano = 'recorrencia' THEN '[]'::jsonb ELSE v_servs END, 'forma_servicos', coalesce(r.forma_servicos, 'pix_vista'),
      'parcelas_servicos', coalesce(r.parcelas_servicos, 1),
      'data_inicio', v_ini, 'idempotency_key', 'planos:' || r.id,
      'observacoes', 'Venda do site /planos — proposta ' || left(r.id::text, 8)),
    NULL, v_teste, CASE WHEN v_teste THEN 'teste_2027' ELSE 'site_2027' END, 'online', v_forma = 'recorrencia');

  v_venda := (v_res->>'venda_id')::uuid;
  v_contrato := coalesce((v_res->>'contrato_id')::uuid, (SELECT k.id FROM public.contratos k JOIN public.vendas v ON v.plano_id = k.plano_id WHERE v.id = v_venda ORDER BY k.created_at DESC LIMIT 1));

  IF r.aceite_id IS NOT NULL THEN
    SELECT * INTO ac FROM public.propostas_2027_aceites WHERE id = r.aceite_id;
    IF FOUND THEN
      INSERT INTO public.contratos_documentos (contrato_id, aluno_id, template_id, template_versao, regulamento_versao,
        conteudo_gerado, variaveis_utilizadas, aceite, data_aceite, formato_aceite, ip_aceite, hash_texto, user_agent, origem, proposta_id)
      VALUES (v_contrato, v_aluno, ac.template_id, ac.template_versao, ac.regulamento_versao, ac.conteudo_html,
        ac.variaveis, true, ac.aceito_em, 'site', ac.ip, ac.hash_texto, ac.user_agent,
        CASE WHEN v_teste THEN 'teste_2027' ELSE 'site_2027' END, r.id)
      ON CONFLICT (proposta_id) WHERE proposta_id IS NOT NULL DO NOTHING;
    END IF;
  END IF;

  v_orig := CASE WHEN v_teste THEN 'teste_2027' ELSE 'site_2027' END;
  IF v_forma = 'recorrencia' THEN
    UPDATE public.planos_2027_mensalidades SET contrato_id = v_contrato WHERE proposta_id = r.id AND contrato_id IS NULL;
  ELSE
    IF r.pagamento_tipo = 'pix' THEN
      v_gw := 'inter_pix';
      SELECT txid INTO v_tid FROM public.pix_cobrancas WHERE proposta_id = r.id AND liquidado_em IS NOT NULL ORDER BY liquidado_em DESC LIMIT 1;
    ELSE
      v_gw := 'rede';
      SELECT tid INTO v_tid FROM public.pagamentos_rede WHERE proposta_id = r.id AND status = 'approved' AND mensalidade_2027_id IS NULL ORDER BY created_at DESC LIMIT 1;
    END IF;
    IF v_tid IS NULL THEN
      SELECT ref INTO v_tid FROM public.checkout_2027_tentativas WHERE proposta_id = r.id AND status IN ('aprovado', 'pago') ORDER BY updated_at DESC LIMIT 1;
    END IF;
    UPDATE public.cobrancas SET status = 'pago', data_pagamento = v_ini, gateway = v_gw, tid = v_tid,
      meio_registro = 'site_2027', origem = v_orig
     WHERE contrato_id = v_contrato AND status = 'pendente';
    IF r.pagamento_tipo = 'pix' THEN UPDATE public.contratos SET forma_pagamento = 'pix' WHERE id = v_contrato; END IF;
  END IF;
  UPDATE public.vendas SET status_pagamento = 'pago'
   WHERE (id = v_venda OR id IN (SELECT (x #>> '{}')::uuid FROM jsonb_array_elements(coalesce(v_res->'servico_venda_ids', '[]'::jsonb)) x))
     AND status_pagamento = 'pendente';

  UPDATE public.propostas_planos_2027 SET aluno_ativado_id = v_aluno, venda_id = v_venda, contrato_id = v_contrato,
    ativada_em = now(), ativacao_vinculo = v_vinc, ativacao_erro = NULL, ativacao_erro_em = NULL,
    aluno_id = CASE WHEN v_teste THEN aluno_id ELSE coalesce(aluno_id, v_aluno) END
  WHERE id = r.id;

  RETURN jsonb_build_object('ativada', true, 'aluno_id', v_aluno, 'vinculo', v_vinc, 'venda_id', v_venda,
    'contrato_id', v_contrato, 'teste', v_teste, 'planos_antigos_encerrados', v_encerrados, 'corrida_pendente', coalesce(r.corrida, false));
END $function$;