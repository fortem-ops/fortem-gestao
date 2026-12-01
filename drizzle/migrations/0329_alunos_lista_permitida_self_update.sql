CREATE OR REPLACE FUNCTION public.alunos_block_self_sensitive_updates()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  -- Sem sessão de usuário (service role / manutenção) -> permitir
  IF auth.uid() IS NULL THEN
    RETURN NEW;
  END IF;

  IF public.is_staff() OR public.is_coordinator_or_admin(auth.uid()) THEN
    RETURN NEW;
  END IF;

  -- Vínculo inicial de conta: só de NULL para auth.uid() com e-mail igual ao da conta
  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    IF NOT (
      OLD.user_id IS NULL
      AND NEW.user_id = auth.uid()
      AND lower(trim(NEW.email)) = lower((SELECT email FROM auth.users WHERE id = auth.uid()))
    ) THEN
      RAISE EXCEPTION 'Alunos não podem alterar campos sensíveis do próprio cadastro';
    END IF;
  END IF;

  -- Lista permitida: qualquer coluna fora dela (inclusive novas no futuro) é bloqueada
  IF (to_jsonb(NEW) - ARRAY['nome', 'telefone', 'email', 'updated_at', 'user_id'])
     IS DISTINCT FROM
     (to_jsonb(OLD) - ARRAY['nome', 'telefone', 'email', 'updated_at', 'user_id'])
  THEN
    RAISE EXCEPTION 'Alunos não podem alterar campos sensíveis do próprio cadastro';
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.alunos_block_self_sensitive_updates() FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS "alunos_self_update" ON public.alunos;
CREATE POLICY "alunos_self_update"
ON public.alunos
FOR UPDATE
TO authenticated
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());