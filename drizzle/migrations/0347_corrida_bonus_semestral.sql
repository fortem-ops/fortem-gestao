ALTER TABLE public.corrida_campanha_itens DROP CONSTRAINT corrida_campanha_itens_tipo_chk;
ALTER TABLE public.corrida_campanha_itens ADD CONSTRAINT corrida_campanha_itens_tipo_chk
  CHECK (tipo = ANY (ARRAY['kit_fortem'::text, 'mipoa'::text, 'cortesia_nb'::text, 'avaliacao_funcional'::text, 'prova_avulsa'::text, 'bonus_semestral'::text]));

CREATE UNIQUE INDEX IF NOT EXISTS corrida_campanha_itens_bonus_semestral_unico
  ON public.corrida_campanha_itens (tipo) WHERE tipo = 'bonus_semestral';

CREATE TABLE public.corrida_bonus_semestral_usos (
  venda_id uuid PRIMARY KEY,
  dentro_do_limite boolean NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.corrida_bonus_semestral_usos TO authenticated;
GRANT ALL ON public.corrida_bonus_semestral_usos TO service_role;
ALTER TABLE public.corrida_bonus_semestral_usos ENABLE ROW LEVEL SECURITY;
CREATE POLICY corrida_bonus_semestral_usos_staff_select ON public.corrida_bonus_semestral_usos
  FOR SELECT TO authenticated USING (public.is_staff());

-- Conta a vaga do bônus semestral uma única vez por venda paga.
-- O bônus já foi concedido no pedido (contrato aceito): aqui só se registra o uso.
-- dentro_do_limite = false sinaliza à equipe que a venda passou do limite de vagas.
CREATE OR REPLACE FUNCTION public.fn_corrida_bonus_semestral_consumir(p_venda_id uuid)
RETURNS TABLE(registrado boolean, dentro_do_limite boolean, vagas_utilizadas integer, vagas_totais integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $fn$
DECLARE
  _u int;
  _t int;
  _dentro boolean;
  _novo boolean := false;
BEGIN
  IF p_venda_id IS NULL THEN
    RAISE EXCEPTION 'venda obrigatoria';
  END IF;

  SELECT c.vagas_utilizadas, c.vagas_totais INTO _u, _t
    FROM public.corrida_campanha_itens c
   WHERE c.tipo = 'bonus_semestral'
   FOR UPDATE;
  IF NOT FOUND THEN
    RETURN QUERY SELECT false, false, NULL::int, NULL::int;
    RETURN;
  END IF;

  _dentro := (_t IS NULL OR _u < _t);

  INSERT INTO public.corrida_bonus_semestral_usos (venda_id, dentro_do_limite)
  VALUES (p_venda_id, _dentro)
  ON CONFLICT (venda_id) DO NOTHING;
  GET DIAGNOSTICS _novo = ROW_COUNT;

  IF _novo THEN
    UPDATE public.corrida_campanha_itens c
       SET vagas_utilizadas = c.vagas_utilizadas + 1, updated_at = now()
     WHERE c.tipo = 'bonus_semestral'
    RETURNING c.vagas_utilizadas INTO _u;
    RETURN QUERY SELECT true, _dentro, _u, _t;
  ELSE
    RETURN QUERY
      SELECT false, u.dentro_do_limite, _u, _t
        FROM public.corrida_bonus_semestral_usos u WHERE u.venda_id = p_venda_id;
  END IF;
END;
$fn$;
REVOKE ALL ON FUNCTION public.fn_corrida_bonus_semestral_consumir(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_corrida_bonus_semestral_consumir(uuid) TO service_role;