CREATE OR REPLACE FUNCTION public.fn_calendario_token_seguro() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 NEW.token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
 RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.fn_calendario_token_seguro() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER trg_calendario_token_seguro BEFORE INSERT ON public.aluno_calendar_tokens FOR EACH ROW EXECUTE FUNCTION public.fn_calendario_token_seguro();
GRANT INSERT ON public.aluno_calendar_tokens TO authenticated;