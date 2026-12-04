-- Link de calendário do Portal do Aluno — ETAPA 1 (aditiva). Links já assinados continuam valendo:
-- o feed passa a comparar pelo hash. A coluna token em texto puro, o gatilho antigo e as políticas
-- diretas saem só na etapa 2, após conferência.
ALTER TABLE public.aluno_calendar_tokens
  ADD COLUMN IF NOT EXISTS token_hash text,
  ADD COLUMN IF NOT EXISTS revogado_em timestamptz,
  ADD COLUMN IF NOT EXISTS revogado_por uuid,
  ADD COLUMN IF NOT EXISTS rl_janela timestamptz,
  ADD COLUMN IF NOT EXISTS rl_contagem integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS ultimo_acesso_em timestamptz,
  ADD COLUMN IF NOT EXISTS acessos_total integer NOT NULL DEFAULT 0;

UPDATE public.aluno_calendar_tokens
SET token_hash = encode(sha256(convert_to(token, 'UTF8')), 'hex')
WHERE token_hash IS NULL AND token NOT LIKE 'h:%';

CREATE UNIQUE INDEX IF NOT EXISTS aluno_calendar_tokens_token_hash_key ON public.aluno_calendar_tokens(token_hash);

CREATE OR REPLACE FUNCTION public.fn_calendario_token_hash_sync() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.token_hash IS NOT NULL AND (TG_OP = 'INSERT' OR NEW.token_hash IS DISTINCT FROM OLD.token_hash) THEN
    NEW.token := 'h:' || NEW.token_hash;
  ELSIF NEW.token IS NOT NULL AND NEW.token NOT LIKE 'h:%'
        AND (TG_OP = 'INSERT' OR NEW.token IS DISTINCT FROM OLD.token) THEN
    NEW.token_hash := encode(sha256(convert_to(NEW.token, 'UTF8')), 'hex');
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.fn_calendario_token_hash_sync() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS trg_calendario_token_zhash ON public.aluno_calendar_tokens;
CREATE TRIGGER trg_calendario_token_zhash BEFORE INSERT OR UPDATE ON public.aluno_calendar_tokens
  FOR EACH ROW EXECUTE FUNCTION public.fn_calendario_token_hash_sync();

CREATE OR REPLACE FUNCTION public.fn_aluno_calendario_feed(p_token text, p_registrar boolean DEFAULT false)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  r public.aluno_calendar_tokens%ROWTYPE;
  v_nome text; v_status text;
  v_janela timestamptz := date_trunc('hour', now());
  v_cont integer;
BEGIN
  IF p_token IS NULL OR p_token !~ '^[0-9a-f]{64}$' THEN RETURN jsonb_build_object('status', 'invalido'); END IF;
  SELECT * INTO r FROM public.aluno_calendar_tokens
  WHERE token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex') AND revogado_em IS NULL;
  IF NOT FOUND THEN RETURN jsonb_build_object('status', 'invalido'); END IF;
  SELECT nome, status INTO v_nome, v_status FROM public.alunos WHERE id = r.aluno_id;
  IF v_status IS NULL OR v_status NOT IN ('ativo', 'avulso') THEN RETURN jsonb_build_object('status', 'invalido'); END IF;
  UPDATE public.aluno_calendar_tokens SET
    rl_contagem = CASE WHEN rl_janela = v_janela THEN rl_contagem + 1 ELSE 1 END,
    rl_janela = v_janela, ultimo_acesso_em = now(), acessos_total = acessos_total + 1,
    primeiro_acesso_em = CASE WHEN p_registrar THEN COALESCE(primeiro_acesso_em, now()) ELSE primeiro_acesso_em END,
    integrado_em = CASE WHEN p_registrar THEN COALESCE(integrado_em, now()) ELSE integrado_em END
  WHERE id = r.id RETURNING rl_contagem INTO v_cont;
  IF v_cont > 60 THEN
    RETURN jsonb_build_object('status', 'limitado',
      'retry_after', greatest(1, ceil(extract(epoch FROM (v_janela + interval '1 hour' - now()))))::int);
  END IF;
  RETURN jsonb_build_object('status', 'ok', 'aluno_id', r.aluno_id, 'nome', v_nome);
END $$;
REVOKE ALL ON FUNCTION public.fn_aluno_calendario_feed(text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_aluno_calendario_feed(text, boolean) TO service_role;

CREATE OR REPLACE FUNCTION public.fn_portal_calendario(p_acao text DEFAULT 'consultar')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _aluno uuid; _r public.aluno_calendar_tokens%ROWTYPE; _tok text; _st text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Não autorizado'; END IF;
  SELECT id, status INTO _aluno, _st FROM public.alunos WHERE user_id = auth.uid();
  IF _aluno IS NULL THEN RAISE EXCEPTION 'Aluno não encontrado'; END IF;
  IF p_acao NOT IN ('consultar','confirmar','renovar','desativar') THEN RAISE EXCEPTION 'Ação inválida'; END IF;
  SELECT * INTO _r FROM public.aluno_calendar_tokens WHERE aluno_id = _aluno FOR UPDATE;
  IF p_acao = 'renovar' THEN
    _tok := encode(extensions.gen_random_bytes(32), 'hex');
    INSERT INTO public.aluno_calendar_tokens(aluno_id, token, token_hash)
    VALUES (_aluno, 'h:pendente', encode(sha256(convert_to(_tok, 'UTF8')), 'hex'))
    ON CONFLICT (aluno_id) DO UPDATE SET token_hash = EXCLUDED.token_hash, created_at = now(),
      integrado_em = NULL, primeiro_acesso_em = NULL, revogado_em = NULL, revogado_por = NULL,
      rl_janela = NULL, rl_contagem = 0, ultimo_acesso_em = NULL, acessos_total = 0
    RETURNING * INTO _r;
  ELSIF p_acao = 'confirmar' AND FOUND THEN
    UPDATE public.aluno_calendar_tokens SET integrado_em = COALESCE(integrado_em, now()) WHERE id = _r.id RETURNING * INTO _r;
  ELSIF p_acao = 'desativar' AND FOUND AND _r.revogado_em IS NULL THEN
    UPDATE public.aluno_calendar_tokens SET revogado_em = now(), revogado_por = auth.uid() WHERE id = _r.id RETURNING * INTO _r;
  END IF;
  RETURN jsonb_build_object(
    'conectado', _r.id IS NOT NULL AND _r.token_hash IS NOT NULL AND _r.revogado_em IS NULL,
    'criado_em', _r.created_at, 'integrado_em', _r.integrado_em, 'primeiro_acesso_em', _r.primeiro_acesso_em,
    'revogado_em', _r.revogado_em, 'revogado_pela_equipe', _r.revogado_em IS NOT NULL AND _r.revogado_por IS DISTINCT FROM auth.uid(),
    'aluno_ativo', _st IN ('ativo','avulso'),
    'token', _tok);
END $$;
REVOKE ALL ON FUNCTION public.fn_portal_calendario(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_portal_calendario(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.fn_admin_calendario_aluno(p_acao text, p_aluno_id uuid DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Não autorizado'; END IF;
  IF p_acao = 'revogar' THEN
    IF p_aluno_id IS NULL THEN RAISE EXCEPTION 'Aluno obrigatório'; END IF;
    UPDATE public.aluno_calendar_tokens SET revogado_em = now(), revogado_por = auth.uid()
    WHERE aluno_id = p_aluno_id AND revogado_em IS NULL;
  ELSIF p_acao <> 'listar' THEN RAISE EXCEPTION 'Ação inválida';
  END IF;
  RETURN coalesce((SELECT jsonb_agg(jsonb_build_object(
      'aluno_id', t.aluno_id, 'nome', a.nome, 'status_aluno', a.status, 'criado_em', t.created_at,
      'integrado_em', t.integrado_em, 'ultimo_acesso_em', t.ultimo_acesso_em, 'revogado_em', t.revogado_em,
      'ativo', t.revogado_em IS NULL AND t.token_hash IS NOT NULL) ORDER BY a.nome)
    FROM public.aluno_calendar_tokens t JOIN public.alunos a ON a.id = t.aluno_id
    WHERE p_aluno_id IS NULL OR t.aluno_id = p_aluno_id), '[]'::jsonb);
END $$;
REVOKE ALL ON FUNCTION public.fn_admin_calendario_aluno(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_admin_calendario_aluno(text, uuid) TO authenticated;