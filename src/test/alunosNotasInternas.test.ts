import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

function lerMigracaoNotasInternas(): string {
  const dir = join(process.cwd(), "drizzle", "migrations");
  const arquivos = readdirSync(dir)
    .filter((f) => f.endsWith(".sql") && f.includes("alunos_notas_internas"))
    .sort();
  if (arquivos.length === 0) return "";
  return readFileSync(join(dir, arquivos[0]), "utf8");
}

describe("S2b Fase 1 — migração alunos_notas_internas", () => {
  it("cria tabela com GRANT para authenticated, sem anon e sem política para aluno", () => {
    const sql = lerMigracaoNotasInternas();
    expect(sql.length).toBeGreaterThan(0);
    expect(sql).toMatch(/CREATE TABLE\s+IF NOT EXISTS\s+public\.alunos_notas_internas/i);
    expect(sql).toMatch(/GRANT\s+SELECT,\s*INSERT,\s*UPDATE,\s*DELETE\s+ON\s+public\.alunos_notas_internas\s+TO\s+authenticated/i);
    expect(sql).not.toMatch(/GRANT[^;]*ON\s+public\.alunos_notas_internas\s+TO\s+anon/i);
    expect(sql).toMatch(/ENABLE ROW LEVEL SECURITY/i);
    // Nenhuma política na tabela nova pode liberar leitura/escrita ao próprio aluno
    const politicas = sql.match(/CREATE POLICY[\s\S]*?;/gi) ?? [];
    expect(politicas.length).toBeGreaterThanOrEqual(3);
    for (const p of politicas) {
      expect(p).not.toMatch(/user_id\s*=\s*auth\.uid\(\)/i);
      expect(p).not.toMatch(/alunos_self/i);
    }
  });

  it("usa gatilho AFTER INSERT no espelho para não violar FK e atualiza funções SQL", () => {
    const sql = lerMigracaoNotasInternas();
    expect(sql.length).toBeGreaterThan(0);
    expect(sql).toMatch(/AFTER INSERT\s+ON\s+public\.alunos/i);
    expect(sql).not.toMatch(/BEFORE INSERT[^;]*alunos_notas_internas/i);
    expect(sql).toMatch(/AFTER UPDATE OF\s+observacoes,\s*motivo_perda\s+ON\s+public\.alunos/i);
    expect(sql).toMatch(/fn_pipeline_relatorio[\s\S]*alunos_notas_internas/i);
    expect(sql).toMatch(/fn_checkout_2027_ativar[\s\S]*alunos_notas_internas/i);
  });
});