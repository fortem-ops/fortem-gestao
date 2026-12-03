CREATE OR REPLACE FUNCTION public.fn_portal_vincular_por_email(_uid uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _email text;
  _confirmed_at timestamptz;
  _aluno_id uuid;
  _qtd integer;
  _eh_equipe boolean;
BEGIN
  IF _uid IS NULL THEN
    RETURN jsonb_build_object('linked', false, 'reason', 'not_authenticated');
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _uid
      AND role IN ('admin', 'coordenador', 'professor', 'nutricionista', 'fisioterapeuta')
  ) INTO _eh_equipe;

  IF _eh_equipe THEN
    RETURN jsonb_build_object('linked', false, 'reason', 'is_staff');
  END IF;

  SELECT id INTO _aluno_id FROM public.alunos WHERE user_id = _uid LIMIT 1;
  IF _aluno_id IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (_uid, 'aluno'::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
    RETURN jsonb_build_object('linked', true, 'aluno_id', _aluno_id, 'already', true);
  END IF;

  SELECT email, email_confirmed_at INTO _email, _confirmed_at
  FROM auth.users
  WHERE id = _uid;

  IF _email IS NULL OR btrim(_email) = '' THEN
    RETURN jsonb_build_object('linked', false, 'reason', 'no_email');
  END IF;

  IF _confirmed_at IS NULL THEN
    RETURN jsonb_build_object('linked', false, 'reason', 'email_not_confirmed');
  END IF;

  SELECT count(*)::integer INTO _qtd
  FROM public.alunos
  WHERE lower(trim(email)) = lower(trim(_email))
    AND user_id IS NULL
    AND coalesce(is_equipe, false) = false;

  IF _qtd = 0 THEN
    RETURN jsonb_build_object('linked', false, 'reason', 'no_match');
  END IF;

  IF _qtd > 1 THEN
    INSERT INTO public.system_logs (modulo, acao, mensagem, user_id, payload)
    VALUES (
      'portal-link-aluno',
      'duplicado_email',
      'Mais de uma ficha de aluno sem vínculo com o mesmo e-mail',
      _uid,
      jsonb_build_object('email', _email, 'quantidade', _qtd)
    );
    RETURN jsonb_build_object('linked', false, 'reason', 'duplicado_email', 'quantidade', _qtd);
  END IF;

  BEGIN
    UPDATE public.alunos
       SET user_id = _uid, updated_at = now()
     WHERE lower(trim(email)) = lower(trim(_email))
       AND user_id IS NULL
       AND coalesce(is_equipe, false) = false
     RETURNING id INTO _aluno_id;
  EXCEPTION WHEN OTHERS THEN
    INSERT INTO public.system_logs (modulo, acao, mensagem, user_id, payload)
    VALUES (
      'portal-link-aluno',
      'erro_vinculo_gatilho',
      SQLERRM,
      _uid,
      jsonb_build_object('email', _email, 'sqlstate', SQLSTATE)
    );
    RETURN jsonb_build_object('linked', false, 'reason', 'erro_vinculo', 'detalhe', SQLERRM);
  END;

  IF _aluno_id IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (_uid, 'aluno'::public.app_role)
    ON CONFLICT (user_id, role) DO NOTHING;
    RETURN jsonb_build_object('linked', true, 'aluno_id', _aluno_id);
  END IF;

  RETURN jsonb_build_object('linked', false, 'reason', 'no_match');
END;
$function$;

REVOKE ALL ON FUNCTION public.fn_portal_vincular_por_email(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_portal_vincular_por_email(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.fn_trg_auth_users_vincular_aluno()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.email_confirmed_at IS NULL THEN
    RETURN NEW;
  END IF;

  BEGIN
    PERFORM public.fn_portal_vincular_por_email(NEW.id);
  EXCEPTION WHEN OTHERS THEN
    BEGIN
      INSERT INTO public.system_logs (modulo, acao, mensagem, user_id, payload)
      VALUES (
        'portal-link-aluno',
        'erro_gatilho_auth_users',
        SQLERRM,
        NEW.id,
        jsonb_build_object('sqlstate', SQLSTATE)
      );
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;
  END;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.fn_trg_auth_users_vincular_aluno() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_auth_users_vincular_aluno ON auth.users;
CREATE TRIGGER trg_auth_users_vincular_aluno
  AFTER INSERT OR UPDATE OF email_confirmed_at
  ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_trg_auth_users_vincular_aluno();