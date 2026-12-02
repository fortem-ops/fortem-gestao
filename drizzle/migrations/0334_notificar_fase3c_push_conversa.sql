CREATE OR REPLACE FUNCTION public.fn_push_texto_seguro(p_texto text, p_max int)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path TO 'public'
AS $function$
DECLARE
  v_limpo text;
  v_norm text;
BEGIN
  v_limpo := trim(replace(COALESCE(p_texto, ''), '!', '.'));
  IF v_limpo = '' THEN
    RETURN '';
  END IF;

  v_norm := translate(
    lower(v_limpo),
    'áàâãäéèêëíìîïóòôõöúùûüçñ',
    'aaaaaeeeeiiiiooooouuuucn'
  );
  IF position('comissionamento' in v_norm) > 0 THEN
    RETURN '';
  END IF;

  RETURN left(v_limpo, GREATEST(COALESCE(p_max, 0), 0));
END;
$function$;

REVOKE ALL ON FUNCTION public.fn_push_texto_seguro(text, int) FROM PUBLIC, anon;

CREATE OR REPLACE FUNCTION public.fn_notificacao_destinatario_push()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_notif_titulo text;
  v_prioridade public.notif_prioridade;
  v_criado_por uuid;
  v_nome text;
  v_gatilho text;
  v_titulo text;
  v_corpo text;
BEGIN
  SELECT n.titulo, n.prioridade, n.criado_por
    INTO v_notif_titulo, v_prioridade, v_criado_por
    FROM public.notificacoes n
   WHERE n.id = NEW.notificacao_id;

  IF NOT FOUND OR NEW.usuario_id = v_criado_por THEN
    RETURN NEW;
  END IF;

  SELECT NULLIF(trim(p.full_name), '')
    INTO v_nome
    FROM public.profiles p
   WHERE p.user_id = v_criado_por;

  v_nome := COALESCE(v_nome, 'Alguém');
  v_gatilho := CASE
    WHEN v_prioridade = 'urgente' THEN 'notificacao_nova_urgente'
    ELSE 'notificacao_nova'
  END;

  v_titulo := public.fn_push_texto_seguro(v_nome || ' disse', 120);
  IF v_titulo = '' THEN
    RETURN NEW;
  END IF;

  v_corpo := public.fn_push_texto_seguro(COALESCE(v_notif_titulo, ''), 140);

  PERFORM public.fn_call_edge_function(
    'send-push-equipe',
    jsonb_build_object(
      'acao', 'enviar',
      'gatilho', v_gatilho,
      'referencia', 'notif:' || NEW.notificacao_id::text,
      'titulo', v_titulo,
      'corpo', v_corpo,
      'url', '/notificar?id=' || NEW.notificacao_id::text,
      'user_ids', jsonb_build_array(NEW.usuario_id)
    )
  );

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'fn_notificacao_destinatario_push erro: %', SQLERRM;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.fn_notificacao_destinatario_push() FROM PUBLIC, anon;

CREATE OR REPLACE FUNCTION public.fn_notificacao_comentario_push()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
  v_notif_titulo text;
  v_prioridade public.notif_prioridade;
  v_criado_por uuid;
  v_user_ids uuid[];
  v_nome text;
  v_gatilho text;
  v_titulo text;
  v_corpo text;
BEGIN
  SELECT n.titulo, n.prioridade, n.criado_por
    INTO v_notif_titulo, v_prioridade, v_criado_por
    FROM public.notificacoes n
   WHERE n.id = NEW.notificacao_id;

  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  SELECT ARRAY(
    SELECT DISTINCT uid
      FROM (
        SELECT v_criado_por AS uid
        UNION
        SELECT d.usuario_id AS uid
          FROM public.notificacao_destinatarios d
         WHERE d.notificacao_id = NEW.notificacao_id
      ) u
     WHERE uid IS NOT NULL
       AND uid <> NEW.usuario_id
  ) INTO v_user_ids;

  IF COALESCE(array_length(v_user_ids, 1), 0) = 0 THEN
    RETURN NEW;
  END IF;

  SELECT NULLIF(trim(p.full_name), '')
    INTO v_nome
    FROM public.profiles p
   WHERE p.user_id = NEW.usuario_id;

  v_nome := COALESCE(v_nome, 'Alguém');
  v_gatilho := CASE
    WHEN v_prioridade = 'urgente' THEN 'notificacao_resposta_urgente'
    ELSE 'notificacao_resposta'
  END;

  v_titulo := public.fn_push_texto_seguro(v_nome || ' respondeu', 120);
  IF v_titulo = '' THEN
    RETURN NEW;
  END IF;

  IF (NULLIF(trim(COALESCE(NEW.comentario, '')), '') IS NULL OR trim(NEW.comentario) = '(anexo)')
     AND NEW.anexo_url IS NOT NULL THEN
    v_corpo := 'Enviou um anexo';
  ELSE
    v_corpo := public.fn_push_texto_seguro(NEW.comentario, 110);
    IF v_corpo = '' THEN
      v_corpo := public.fn_push_texto_seguro(COALESCE(v_notif_titulo, ''), 110);
    END IF;
  END IF;

  PERFORM public.fn_call_edge_function(
    'send-push-equipe',
    jsonb_build_object(
      'acao', 'enviar',
      'gatilho', v_gatilho,
      'referencia', 'notif-resp:' || NEW.id::text,
      'titulo', v_titulo,
      'corpo', v_corpo,
      'url', '/notificar?id=' || NEW.notificacao_id::text,
      'user_ids', to_jsonb(v_user_ids)
    )
  );

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'fn_notificacao_comentario_push erro: %', SQLERRM;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.fn_notificacao_comentario_push() FROM PUBLIC, anon;

DROP TRIGGER IF EXISTS trg_notificacao_comentario_push ON public.notificacao_comentarios;
CREATE TRIGGER trg_notificacao_comentario_push
  AFTER INSERT ON public.notificacao_comentarios
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_notificacao_comentario_push();