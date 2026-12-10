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

  it("mantém a base inteira dentro do orçamento de 180 mil caracteres", () => {
    expect(BASE_SUPORTE.length).toBeLessThanOrEqual(180_000);
  });

  it("documenta finalidade e acesso de cada tela, incluindo os itens especiais", () => {
    const menu = readFileSync("src/components/AppSidebar.tsx", "utf8");
    const titulos = [...new Set([
      ...[...menu.matchAll(/title: "([^"]+)"/g)].map((m) => m[1]),
      "Tarefas", "Auditoria",
    ])];
    const secoes = BASE_SUPORTE.split(/^## /m).slice(1);
    const semDocumentacao = titulos.filter((titulo) => !secoes.some((secao) =>
      secao.split("\n")[0].startsWith(`${titulo} (`)
      && ["Para que serve", "Quem acessa", "Como fazer", "Regras e validações", "Erros comuns", "Perguntas frequentes"].every((subtitulo) =>
        new RegExp(`^### ${subtitulo}$`, "m").test(secao),
      ),
    ));
    expect(semDocumentacao).toEqual([]);
    const relatorios = secoes.filter((s) => s.split("\n")[0].startsWith("Relatórios ("));
    expect(relatorios.some((s) => s.split("\n")[0].includes("Técnico"))).toBe(true);
    expect(relatorios.some((s) => s.split("\n")[0].includes("Análise"))).toBe(true);
  });

  it("mantém entre três e cinco perguntas frequentes em cada tela documentada", () => {
    const secoes = BASE_SUPORTE.split(/^## /m).slice(1);
    const foraDaFaixa = secoes.filter((secao) => {
      const faq = secao.split("### Perguntas frequentes\n")[1]?.split(/^### /m)[0] ?? "";
      const quantidade = faq.split("\n").filter((linha) => /^(?:- |\d+\. ).*\?/.test(linha)).length;
      return quantidade < 3 || quantidade > 5;
    }).map((secao) => secao.split("\n")[0]);
    expect(foraDaFaixa).toEqual([]);
  });
});
