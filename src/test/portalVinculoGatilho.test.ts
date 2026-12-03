import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

function lerMigracoes(): string {
  const dir = join(process.cwd(), "drizzle", "migrations");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((f) => readFileSync(join(dir, f), "utf8"))
    .join("\n");
}

describe("Gatilho de vínculo automático do aluno em auth.users", () => {
  it("cria fn_portal_vincular_por_email e gatilho AFTER INSERT/UPDATE OF email_confirmed_at em auth.users", () => {
    const sql = lerMigracoes();
    expect(sql).toMatch(/CREATE OR REPLACE FUNCTION public\.fn_portal_vincular_por_email\(/i);
    expect(sql).toMatch(/CREATE TRIGGER trg_auth_users_vincular_aluno/i);
    expect(sql).toMatch(/AFTER INSERT OR UPDATE OF email_confirmed_at\s+ON auth\.users/i);
    expect(sql).toMatch(/email_confirmed_at IS NULL/i);
    expect(sql).toMatch(/lower\(trim\(/i);
    expect(sql).toMatch(/is_equipe/i);
    expect(sql).toMatch(/EXCEPTION WHEN OTHERS/i);
  });
});