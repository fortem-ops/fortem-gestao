ALTER TABLE public.despesas
  ADD COLUMN IF NOT EXISTS pix_copia_cola text,
  ADD COLUMN IF NOT EXISTS guia_tipo text,
  ADD COLUMN IF NOT EXISTS guia_numero text,
  ADD COLUMN IF NOT EXISTS guia_vencimento date;

ALTER TABLE public.despesas
  ADD CONSTRAINT despesas_guia_tipo_check
  CHECK (guia_tipo IS NULL OR guia_tipo IN ('das','darf_inss','fgts','icms'));

CREATE UNIQUE INDEX IF NOT EXISTS despesas_guia_unica
  ON public.despesas (guia_tipo, guia_numero)
  WHERE guia_numero IS NOT NULL;

COMMENT ON COLUMN public.despesas.pix_copia_cola IS 'Código Pix copia e cola da guia de imposto; quando preenchido, o envio ao Inter usa este código em vez da chave do fornecedor.';
COMMENT ON COLUMN public.despesas.guia_vencimento IS 'Vencimento da guia: o código Pix deixa de valer depois desta data.';