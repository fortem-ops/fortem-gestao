import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const MIGRATIONS_DIR = join(process.cwd(), "drizzle", "migrations");

function lerUltimaMigracaoAlunosListaPermitida(): string | null {
  const arquivos = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  for (let i = arquivos.length - 1; i >= 0; i -= 1) {
    const nome = arquivos[i];
    if (!nome) continue;
    const sql = readFileSync(join(MIGRATIONS_DIR, nome), "utf8");
    if (/CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.alunos_block_self_sensitive_updates/i.test(sql)) {
      return sql;
    }
  }
  return null;
}

describe("S2a — lista permitida no cadastro do aluno (alunos)", () => {
  it("redefine alunos_block_self_sensitive_updates com lista permitida (to_jsonb) em vez de lista de bloqueio", () => {
    const sql = lerUltimaMigracaoAlunosListaPermitida();
    expect(sql, "migração com alunos_block_self_sensitive_updates não encontrada").not.toBeNull();

    expect(sql).toMatch(/to_jsonb\(NEW\)/i);
    expect(sql).toMatch(/to_jsonb\(OLD\)/i);
    expect(sql).toContain("'nome'");
    expect(sql).toContain("'telefone'");
    expect(sql).toContain("'email'");
    expect(sql).toContain("'updated_at'");
    expect(sql).toContain("'user_id'");
    expect(sql).toMatch(/OLD\.user_id\s+IS\s+NULL/i);
    expect(sql).toMatch(/NEW\.user_id\s*=\s*auth\.uid\(\)/i);
    expect(sql).not.toMatch(/NEW\.cpf_hash\s+IS\s+DISTINCT\s+FROM\s+OLD\.cpf_hash/i);
  });

  it("simplifica alunos_self_update sem subconsultas e mantém alunos_self_select intocada", () => {
    const sql = lerUltimaMigracaoAlunosListaPermitida();
    expect(sql).not.toBeNull();

    expect(sql).toMatch(/DROP\s+POLICY\s+IF\s+EXISTS\s+"?alunos_self_update"?\s+ON\s+public\.alunos/i);
    expect(sql).toMatch(/CREATE\s+POLICY\s+"?alunos_self_update"?\s+ON\s+public\.alunos/i);
    expect(sql).not.toMatch(/DROP\s+POLICY.*alunos_self_select/i);
    expect(sql).not.toMatch(/FROM\s+alunos\s+a\s+WHERE/i);
  });
});