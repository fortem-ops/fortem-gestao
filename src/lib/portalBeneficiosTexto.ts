// Normalize historical notification copy at display time; keep records intact.
export function textoBeneficiosPortal(texto: string): string {
  return texto.replace(/no Clube FORTEM\b/gi, "nos Benefícios FORTEM").replace(/no Clube(?=[.!?]|$)/g, "nos Benefícios FORTEM").replace(/Clube FORTEM/gi, "Benefícios FORTEM");
}