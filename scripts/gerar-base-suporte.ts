// Junta docs/suporte/*.md em supabase/functions/suporte-equipe-chat/base.gerada.ts.
// Rodar depois de editar qualquer texto: bunx tsx scripts/gerar-base-suporte.ts
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

export const PASTA_BASE = "docs/suporte";
export const ARQUIVO_GERADO = "supabase/functions/suporte-equipe-chat/base.gerada.ts";

export function montarBase(pasta = PASTA_BASE): string {
  return readdirSync(pasta)
    .filter((n) => n.endsWith(".md"))
    .sort()
    .map((n) => readFileSync(`${pasta}/${n}`, "utf8").trim())
    .join("\n\n");
}

export function conteudoGerado(base: string): string {
  return `// GERADO por scripts/gerar-base-suporte.ts a partir de docs/suporte/*.md. Não editar à mão.\nexport const BASE_SUPORTE = ${JSON.stringify(base)};\n`;
}

if (process.argv[1]?.endsWith("gerar-base-suporte.ts")) {
  writeFileSync(ARQUIVO_GERADO, conteudoGerado(montarBase()));
  console.log(`Base do Suporte gerada: ${ARQUIVO_GERADO}`);
}
