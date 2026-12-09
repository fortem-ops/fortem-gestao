-- Chat "Suporte" da equipe (Fase 1): conversas e mensagens, leitura por RLS, gravação só pelo servidor.
CREATE TABLE public.suporte_conversas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL,
  titulo text NOT NULL CHECK (char_length(titulo) BETWEEN 1 AND 80),
  status text NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta','encerrada')),
  criada_em timestamptz NOT NULL DEFAULT now(),
  atualizada_em timestamptz NOT NULL DEFAULT now(),
  encerrada_em timestamptz
);
CREATE INDEX suporte_conversas_usuario_idx
  ON public.suporte_conversas (usuario_id, atualizada_em DESC);

CREATE TABLE public.suporte_mensagens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversa_id uuid NOT NULL REFERENCES public.suporte_conversas(id) ON DELETE RESTRICT,
  usuario_id uuid NOT NULL,
  autor text NOT NULL CHECK (autor IN ('usuario','claude')),
  conteudo text NOT NULL CHECK (char_length(conteudo) BETWEEN 1 AND 8000),
  criada_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX suporte_mensagens_conversa_idx
  ON public.suporte_mensagens (conversa_id, criada_em);
CREATE INDEX suporte_mensagens_usuario_dia_idx
  ON public.suporte_mensagens (usuario_id, criada_em DESC) WHERE autor = 'usuario';

REVOKE ALL ON public.suporte_conversas, public.suporte_mensagens FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.suporte_conversas, public.suporte_mensagens TO authenticated;
GRANT ALL ON public.suporte_conversas, public.suporte_mensagens TO service_role;
ALTER TABLE public.suporte_conversas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suporte_mensagens ENABLE ROW LEVEL SECURITY;

CREATE POLICY suporte_conversas_select ON public.suporte_conversas
  FOR SELECT TO authenticated USING (
    (usuario_id = (SELECT auth.uid()) AND (SELECT public.is_staff()))
    OR (SELECT public.is_admin((SELECT auth.uid())))
  );
CREATE POLICY suporte_mensagens_select ON public.suporte_mensagens
  FOR SELECT TO authenticated USING (
    (usuario_id = (SELECT auth.uid()) AND (SELECT public.is_staff()))
    OR (SELECT public.is_admin((SELECT auth.uid())))
  );
-- Sem políticas de INSERT/UPDATE/DELETE: o navegador não grava direto.

CREATE FUNCTION public.fn_suporte_imutavel() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  RAISE EXCEPTION 'suporte: registro não pode ser alterado nem apagado';
END $$;
CREATE TRIGGER trg_suporte_mensagens_imutavel
  BEFORE UPDATE OR DELETE ON public.suporte_mensagens
  FOR EACH ROW EXECUTE FUNCTION public.fn_suporte_imutavel();
CREATE TRIGGER trg_suporte_conversas_sem_delete
  BEFORE DELETE ON public.suporte_conversas
  FOR EACH ROW EXECUTE FUNCTION public.fn_suporte_imutavel();

-- Só o servidor chama. Grava a pergunta com o limite diário de forma atômica.
CREATE FUNCTION public.fn_suporte_registrar_pergunta(
  p_usuario uuid, p_conversa uuid, p_conteudo text, p_limite int
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_texto text := btrim(coalesce(p_conteudo, ''));
  v_hoje int;
  v_conv public.suporte_conversas;
  v_msg uuid;
BEGIN
  IF p_usuario IS NULL OR NOT public.is_staff(p_usuario) THEN
    RETURN jsonb_build_object('erro', 'nao_equipe');
  END IF;
  IF char_length(v_texto) NOT BETWEEN 1 AND 2000 THEN
    RETURN jsonb_build_object('erro', 'tamanho');
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('suporte:' || p_usuario::text, 0));
  SELECT count(*) INTO v_hoje FROM public.suporte_mensagens
   WHERE usuario_id = p_usuario AND autor = 'usuario'
     AND (criada_em AT TIME ZONE 'America/Sao_Paulo')::date
         = (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  IF v_hoje >= p_limite THEN
    RETURN jsonb_build_object('erro', 'limite_diario', 'usadas', v_hoje);
  END IF;
  IF p_conversa IS NULL THEN
    INSERT INTO public.suporte_conversas (usuario_id, titulo)
    VALUES (p_usuario, left(regexp_replace(v_texto, '\s+', ' ', 'g'), 60))
    RETURNING * INTO v_conv;
  ELSE
    SELECT * INTO v_conv FROM public.suporte_conversas
     WHERE id = p_conversa AND usuario_id = p_usuario FOR UPDATE;
    IF NOT FOUND THEN
      RETURN jsonb_build_object('erro', 'conversa_invalida');
    END IF;
    IF v_conv.status <> 'aberta' THEN
      RETURN jsonb_build_object('erro', 'conversa_encerrada');
    END IF;
    UPDATE public.suporte_conversas SET atualizada_em = now() WHERE id = v_conv.id;
  END IF;
  INSERT INTO public.suporte_mensagens (conversa_id, usuario_id, autor, conteudo)
  VALUES (v_conv.id, p_usuario, 'usuario', v_texto) RETURNING id INTO v_msg;
  RETURN jsonb_build_object('conversa_id', v_conv.id, 'mensagem_id', v_msg,
                            'titulo', v_conv.titulo, 'usadas', v_hoje + 1);
END $$;
REVOKE ALL ON FUNCTION public.fn_suporte_registrar_pergunta(uuid, uuid, text, int)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_suporte_registrar_pergunta(uuid, uuid, text, int) TO service_role;
