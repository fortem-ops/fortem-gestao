-- S2b Fase 2: aposentar colunas legadas em public.alunos e corrigir grants de public.alunos_notas_internas

DROP TRIGGER IF EXISTS trg_alunos_espelhar_notas_insert ON public.alunos;
DROP TRIGGER IF EXISTS trg_alunos_espelhar_notas_update ON public.alunos;

CREATE OR REPLACE FUNCTION public.fn_alunos_capturar_notas_legadas()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_mapa jsonb;
  v_item jsonb := '{}'::jsonb;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.observacoes IS NOT NULL THEN
      v_item := v_item || jsonb_build_object('observacoes', NEW.observacoes);
    END IF;
    IF NEW.motivo_perda IS NOT NULL THEN
      v_item := v_item || jsonb_build_object('motivo_perda', NEW.motivo_perda);
    END IF;
  ELSE
    IF NEW.observacoes IS DISTINCT FROM OLD.observacoes AND NEW.observacoes IS NOT NULL THEN
      v_item := v_item || jsonb_build_object('observacoes', NEW.observacoes);
    END IF;
    IF NEW.motivo_perda IS DISTINCT FROM OLD.motivo_perda AND NEW.motivo_perda IS NOT NULL THEN
      v_item := v_item || jsonb_build_object('motivo_perda', NEW.motivo_perda);
    END IF;
  END IF;

  IF v_item <> '{}'::jsonb THEN
    v_mapa := COALESCE(NULLIF(current_setting('fortem.notas_internas_pendentes', true), '')::jsonb, '{}'::jsonb);
    v_mapa := jsonb_set(v_mapa, ARRAY[NEW.id::text], v_item, true);
    PERFORM set_config('fortem.notas_internas_pendentes', v_mapa::text, true);
  END IF;

  NEW.observacoes := NULL;
  NEW.motivo_perda := NULL;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_alunos_capturar_notas_legadas() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.fn_alunos_gravar_notas_legadas()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_raw text;
  v_mapa jsonb;
  v_item jsonb;
  v_has_obs boolean;
  v_has_mp boolean;
  v_obs text;
  v_mp text;
BEGIN
  v_raw := NULLIF(current_setting('fortem.notas_internas_pendentes', true), '');
  IF v_raw IS NULL THEN
    RETURN NEW;
  END IF;

  v_mapa := v_raw::jsonb;
  IF NOT (v_mapa ? NEW.id::text) THEN
    RETURN NEW;
  END IF;

  v_item := v_mapa -> NEW.id::text;
  v_mapa := v_mapa - NEW.id::text;
  PERFORM set_config('fortem.notas_internas_pendentes', v_mapa::text, true);

  v_has_obs := v_item ? 'observacoes';
  v_has_mp := v_item ? 'motivo_perda';
  v_obs := v_item ->> 'observacoes';
  v_mp := v_item ->> 'motivo_perda';

  INSERT INTO public.alunos_notas_internas (aluno_id, observacoes, motivo_perda, updated_at, updated_by)
  VALUES (
    NEW.id,
    CASE WHEN v_has_obs THEN v_obs ELSE NULL END,
    CASE WHEN v_has_mp THEN v_mp ELSE NULL END,
    now(),
    auth.uid()
  )
  ON CONFLICT (aluno_id) DO UPDATE SET
    observacoes = CASE WHEN v_has_obs THEN v_obs ELSE public.alunos_notas_internas.observacoes END,
    motivo_perda = CASE WHEN v_has_mp THEN v_mp ELSE public.alunos_notas_internas.motivo_perda END,
    updated_at = now(),
    updated_by = COALESCE(auth.uid(), public.alunos_notas_internas.updated_by);

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_alunos_gravar_notas_legadas() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_alunos_capturar_notas_legadas ON public.alunos;
CREATE TRIGGER trg_alunos_capturar_notas_legadas
BEFORE INSERT OR UPDATE OF observacoes, motivo_perda ON public.alunos
FOR EACH ROW
EXECUTE FUNCTION public.fn_alunos_capturar_notas_legadas();

DROP TRIGGER IF EXISTS trg_alunos_gravar_notas_legadas ON public.alunos;
CREATE TRIGGER trg_alunos_gravar_notas_legadas
AFTER INSERT OR UPDATE ON public.alunos
FOR EACH ROW
EXECUTE FUNCTION public.fn_alunos_gravar_notas_legadas();

UPDATE public.alunos
SET observacoes = NULL, motivo_perda = NULL
WHERE observacoes IS NOT NULL OR motivo_perda IS NOT NULL;

COMMENT ON COLUMN public.alunos.observacoes IS 'DEPRECATED: movido para public.alunos_notas_internas';
COMMENT ON COLUMN public.alunos.motivo_perda IS 'DEPRECATED: movido para public.alunos_notas_internas';

REVOKE ALL ON public.alunos_notas_internas FROM anon, PUBLIC;
REVOKE TRUNCATE, REFERENCES, TRIGGER ON public.alunos_notas_internas FROM authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.alunos_notas_internas TO authenticated;
GRANT ALL ON public.alunos_notas_internas TO service_role;