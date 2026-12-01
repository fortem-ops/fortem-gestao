import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const MIGRATIONS_DIR = join(process.cwd(), "drizzle", "migrations");

function lerMigracaoLivre(): string {
  const arquivos = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.includes("portal_agendar_treino_livre") && f.endsWith(".sql"))
    .sort();
  if (arquivos.length === 0) return "";
  return readFileSync(join(MIGRATIONS_DIR, arquivos[arquivos.length - 1]), "utf-8");
}

function extrairFuncao(sql: string, nome: string): string {
  const rx = new RegExp(
    `CREATE OR REPLACE FUNCTION public\\.${nome}\\b[\\s\\S]*?\\$(?:function|f)\\$;`,
    "i",
  );
  const m = sql.match(rx);
  return m ? m[0] : "";
}

describe("Agendamento de treino Livre no portal (migração)", () => {
  it("define helper fn_aluno_eh_livre com o critério exato e grants restritos", () => {
    const sql = lerMigracaoLivre();
    expect(sql.length).toBeGreaterThan(0);

    const helper = extrairFuncao(sql, "fn_aluno_eh_livre");
    expect(helper).toContain("c.status = 'ativo'");
    expect(helper).toContain("c.frequencia_semanal = 5");
    expect(helper).toContain("c.data_fim IS NULL OR c.data_fim >= CURRENT_DATE");

    expect(sql).toContain(
      "REVOKE ALL ON FUNCTION public.fn_aluno_eh_livre(uuid) FROM PUBLIC, anon, authenticated;",
    );
    expect(sql).toContain(
      "GRANT EXECUTE ON FUNCTION public.fn_aluno_eh_livre(uuid) TO service_role;",
    );

    const portalRpc = extrairFuncao(sql, "fn_portal_treino_livre");
    expect(portalRpc).toContain("fn_aluno_eh_livre(public.fn_current_aluno_id())");
    expect(sql).toContain(
      "REVOKE ALL ON FUNCTION public.fn_portal_treino_livre() FROM PUBLIC, anon;",
    );
    expect(sql).toContain(
      "GRANT EXECUTE ON FUNCTION public.fn_portal_treino_livre() TO authenticated, service_role;",
    );
  });

  it("fn_agendar_treino trata Livre após validações e antes do ciclo, sem debitar", () => {
    const sql = lerMigracaoLivre();
    const fn = extrairFuncao(sql, "fn_agendar_treino");
    expect(fn.length).toBeGreaterThan(0);

    const posSomenteOnline = fn.indexOf("'somente_online'");
    const posUmPorDia = fn.indexOf("'ja_agendado_neste_dia'");
    const posSemVagas = fn.indexOf("'sem_vagas'");
    const posLivre = fn.indexOf("public.fn_aluno_eh_livre(_aluno_id)");
    const posCiclo = fn.indexOf("FROM ciclos_credito cc");
    const posSemCreditos = fn.indexOf("'sem_creditos'");
    const posDebito = fn.indexOf("SET creditos_usados = creditos_usados + 1");

    expect(posSomenteOnline).toBeGreaterThan(-1);
    expect(posUmPorDia).toBeGreaterThan(posSomenteOnline);
    expect(posSemVagas).toBeGreaterThan(posUmPorDia);
    expect(posLivre).toBeGreaterThan(posSemVagas);
    expect(posCiclo).toBeGreaterThan(posLivre);
    expect(posSemCreditos).toBeGreaterThan(posCiclo);
    expect(posDebito).toBeGreaterThan(posSemCreditos);

    const blocoLivre = fn.slice(posLivre, posCiclo);
    expect(blocoLivre).toContain("'agendado', NULL, false, auth.uid()");
    expect(blocoLivre).toContain("'livre', true");
    expect(blocoLivre).not.toContain("UPDATE ciclos_credito");
    expect(fn).toContain("'creditos_restantes'");
  });

  it("fn_agendar_treino_equipe e fn_saldo_creditos_treino_aluno reutilizam fn_aluno_eh_livre", () => {
    const sql = lerMigracaoLivre();
    const equipe = extrairFuncao(sql, "fn_agendar_treino_equipe");
    const saldo = extrairFuncao(sql, "fn_saldo_creditos_treino_aluno");

    expect(equipe).toContain("_eh_livre := public.fn_aluno_eh_livre(p_aluno_id);");
    expect(saldo).toContain("_eh_livre := public.fn_aluno_eh_livre(p_aluno_id);");
  });
});