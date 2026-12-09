import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ARQUIVO_GERADO, conteudoGerado, montarBase } from "../../scripts/gerar-base-suporte";
import { BASE_SUPORTE } from "../../supabase/functions/suporte-equipe-chat/base.gerada";

// A base de conhecimento do Suporte precisa acompanhar os textos e o menu da equipe.
describe("base de conhecimento do Suporte", () => {
  it("o arquivo gerado está em dia com docs/suporte (rodar scripts/gerar-base-suporte.ts)", () => {
    expect(readFileSync(ARQUIVO_GERADO, "utf8")).toBe(conteudoGerado(montarBase()));
    expect(BASE_SUPORTE).toBe(montarBase());
  });

  it("cita todos os itens do menu lateral da equipe", () => {
    const menu = readFileSync("src/components/AppSidebar.tsx", "utf8");
    const titulos = [...new Set([...menu.matchAll(/title: "([^"]+)"/g)].map((m) => m[1]))];
    expect(titulos.length).toBeGreaterThan(40);
    expect(titulos.filter((t) => !BASE_SUPORTE.includes(t))).toEqual([]);
  });

  it("não traz estrutura do banco nem segredos", () => {
    expect(BASE_SUPORTE).not.toMatch(/service_role|SECURITY DEFINER|_API_KEY|fn_[a-z_]+\(|\bRLS\b/);
  });
});
