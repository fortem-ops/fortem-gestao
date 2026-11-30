import { describe, it, expect } from "vitest";
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

/**
 * A home pública (/) não pode carregar código do sistema da equipe nem do portal
 * no pacote inicial. Percorre só imports ESTÁTICOS (import() dinâmico vira chunk separado).
 */
const RAIZ = path.resolve(__dirname, "../..");
const SRC = path.join(RAIZ, "src");
const PROIBIDOS: { nome: string; testa: (alvo: string) => boolean }[] = [
  { nome: "src/pages/portal", testa: (a) => a.startsWith(path.join(SRC, "pages/portal") + path.sep) },
  { nome: "src/components/portal", testa: (a) => a.startsWith(path.join(SRC, "components/portal") + path.sep) },
  { nome: "src/components/AppLayout", testa: (a) => /src[\\/]components[\\/]AppLayout\.tsx?$/.test(a) },
  { nome: "src/pages/Login", testa: (a) => /src[\\/]pages[\\/]Login\.tsx?$/.test(a) },
  { nome: "framer-motion", testa: (a) => a === "pkg:framer-motion" || a.startsWith("pkg:framer-motion/") },
];

const EXT = [".ts", ".tsx", "/index.ts", "/index.tsx"];
function resolver(de: string, esp: string): string | null {
  let base: string;
  if (esp.startsWith("@/")) base = path.join(SRC, esp.slice(2));
  else if (esp.startsWith(".")) base = path.resolve(path.dirname(de), esp);
  else return `pkg:${esp}`;
  if (/\.(css|json|svg|png|webp|jpg)$/.test(base) || esp.includes("?")) return null;
  if (existsSync(base) && statSync(base).isFile()) return base;
  for (const e of EXT) if (existsSync(base + e)) return base + e;
  return null;
}

function importsEstaticos(arquivo: string): string[] {
  const src = readFileSync(arquivo, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  const out: string[] = [];
  const re = /(?:^|[;\n])\s*(?:import|export)\s+(?!type\b)(?:[^'";]*?\sfrom\s+)?["']([^"']+)["']/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) out.push(m[1]);
  return out;
}

function caminhoAte(inicios: string[]): { proibido: string; cadeia: string[] }[] {
  const visto = new Map<string, string | null>();
  const fila: string[] = [];
  for (const i of inicios) { visto.set(i, null); fila.push(i); }
  const achados: { proibido: string; cadeia: string[] }[] = [];
  while (fila.length) {
    const atual = fila.shift() as string;
    const p = PROIBIDOS.find((x) => x.testa(atual));
    if (p) {
      const cadeia: string[] = [];
      let c: string | null | undefined = atual;
      while (c) { cadeia.unshift(path.relative(RAIZ, c)); c = visto.get(c); }
      achados.push({ proibido: p.nome, cadeia });
      continue;
    }
    if (atual.startsWith("pkg:")) continue;
    for (const esp of importsEstaticos(atual)) {
      const alvo = resolver(atual, esp);
      if (alvo && !visto.has(alvo)) { visto.set(alvo, atual); fila.push(alvo); }
    }
  }
  return achados;
}

function arquivosDe(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    if (statSync(p).isDirectory()) return arquivosDe(p);
    return /\.tsx?$/.test(n) && !/\.test\.tsx?$/.test(n) ? [p] : [];
  });
}

describe("home pública sem código do sistema", () => {
  it("parte síncrona do App.tsx não alcança equipe/portal/Login/framer-motion", () => {
    expect(caminhoAte([path.join(SRC, "App.tsx")])).toEqual([]);
  });
  it("arquivos de src/site/ não alcançam equipe/portal/Login/framer-motion", () => {
    expect(caminhoAte(arquivosDe(path.join(SRC, "site")))).toEqual([]);
  });
});
