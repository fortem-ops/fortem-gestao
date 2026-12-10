-- Link de calendário do Portal do Aluno — ETAPA 2 (aprovada pelo dono em 10/12/2026).
-- Some o token em texto: fica só o hash. Links já assinados seguem valendo, porque o feed
-- compara pelo hash desde a etapa 1 (0346). A tabela passa a ser acessada só pelas funções
-- fn_portal_calendario, fn_aluno_calendario_feed e fn_admin_calendario_aluno.

-- 1) fn_portal_calendario deixa de gravar a coluna token (único ponto que ainda a citava).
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
    INSERT INTO public.aluno_calendar_tokens(aluno_id, token_hash)
    VALUES (_aluno, encode(sha256(convert_to(_tok, 'UTF8')), 'hex'))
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

-- 2) Gatilhos e funções do token em texto.
DROP TRIGGER IF EXISTS trg_calendario_token_zhash ON public.aluno_calendar_tokens;
DROP TRIGGER IF EXISTS trg_calendario_token_seguro ON public.aluno_calendar_tokens;
DROP FUNCTION IF EXISTS public.fn_calendario_token_hash_sync();
DROP FUNCTION IF EXISTS public.fn_calendario_token_seguro();
-- Sem uso desde a etapa 1: o registro de acesso é feito por hash dentro de fn_aluno_calendario_feed.
DROP FUNCTION IF EXISTS public.fn_calendario_registrar_acesso(text);

-- 3) Sem acesso direto à tabela: só pelas funções.
DROP POLICY IF EXISTS aluno_insert_own_token ON public.aluno_calendar_tokens;
DROP POLICY IF EXISTS aluno_read_own_token ON public.aluno_calendar_tokens;
REVOKE ALL ON public.aluno_calendar_tokens FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.aluno_calendar_tokens TO service_role;

-- 4) Só o hash fica guardado. O texto dos links é apagado e a coluna token fica vazia e aposentada;
--    a remoção física (DROP COLUMN) vai em migração própria, quando a permissão do projeto permitir.
ALTER TABLE public.aluno_calendar_tokens ALTER COLUMN token_hash SET NOT NULL;
ALTER TABLE public.aluno_calendar_tokens ALTER COLUMN token DROP NOT NULL;
UPDATE public.aluno_calendar_tokens SET token = NULL WHERE token IS NOT NULL;
COMMENT ON COLUMN public.aluno_calendar_tokens.token IS 'DEPRECATED: vazia desde a etapa 2; o link é conferido só por token_hash. Remover a coluna.';
