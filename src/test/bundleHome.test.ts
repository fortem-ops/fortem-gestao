import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import path from "node:path";

/**
 * Limite do JS que a home (/) baixa: entrada + chunk de SitePaginas e seus imports estáticos.
 * Lê o manifest do build. Rodar: `bun run check:bundle` (faz o build e roda este teste).
 * Na suíte comum o teste só roda se houver build (BUNDLE_DIR ou dist/).
 */
const LIMITE_GZIP = 180 * 1024;
const DIR = path.resolve(__dirname, "../..", process.env.BUNDLE_DIR ?? "dist");
const MANIFEST = path.join(DIR, ".vite/manifest.json");
type Entrada = { file: string; isEntry?: boolean; imports?: string[] };

export function jsDaHome(manifest: Record<string, Entrada>, dir: string) {
  const chaves = new Set<string>();
  const visitar = (k: string) => {
    if (chaves.has(k) || !manifest[k]) return;
    chaves.add(k);
    for (const i of manifest[k].imports ?? []) visitar(i);
  };
  const entrada = Object.keys(manifest).find((k) => manifest[k].isEntry);
  if (!entrada) throw new Error("manifest sem entrada");
  visitar(entrada);
  const home = Object.keys(manifest).find((k) => k.endsWith("src/site/pages/SitePaginas.tsx"));
  if (!home) throw new Error("chunk de SitePaginas não encontrado");
  const entradaGzip = [...chaves].reduce((s, k) => s + gzipSync(readFileSync(path.join(dir, manifest[k].file))).length, 0);
  visitar(home);
  const total = [...chaves].reduce((s, k) => s + gzipSync(readFileSync(path.join(dir, manifest[k].file))).length, 0);
  return { entradaGzip, total };
}

describe.skipIf(!existsSync(MANIFEST))("tamanho do JS da home", () => {
  it(`entrada + rota / ≤ ${LIMITE_GZIP / 1024} KB gzip`, () => {
    const manifest = JSON.parse(readFileSync(MANIFEST, "utf8")) as Record<string, Entrada>;
    const { entradaGzip, total } = jsDaHome(manifest, DIR);
    console.log(`entrada gzip: ${(entradaGzip / 1024).toFixed(1)} KB; entrada + / gzip: ${(total / 1024).toFixed(1)} KB`);
    expect(total).toBeLessThanOrEqual(LIMITE_GZIP);
  });
});
