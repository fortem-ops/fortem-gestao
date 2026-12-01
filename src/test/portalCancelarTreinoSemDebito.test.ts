import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const MIGRATIONS_DIR = join(process.cwd(), "drizzle", "migrations");

function lerMigracaoCancelamento(): string {
  const arquivos = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.includes("portal_cancelar_treino_credito_estornado") && f.endsWith(".sql"))
    .sort();
  if (arquivos.length === 0) return "";
  return readFileSync(join(MIGRATIONS_DIR, arquivos[arquivos.length - 1]), "utf-8");
}

describe("Cancelamento de treino sem débito de crédito (Livre/corrida)", () => {
  it("credito_estornado depende de _ag.credito_debitado e UPDATE continua condicionado a ciclo_id IS NOT NULL", () => {
    const sql = lerMigracaoCancelamento();
    expect(sql.length).toBeGreaterThan(0);
    expect(sql).toContain("CREATE OR REPLACE FUNCTION public.fn_cancelar_treino_agendamento");

    // UPDATE de devolução continua condicionado a credito_debitado AND ciclo_id IS NOT NULL
    expect(sql).toContain("IF _dentro_prazo AND _ag.credito_debitado AND _ag.ciclo_id IS NOT NULL THEN");
    expect(sql).toContain("SET creditos_usados = GREATEST(0, creditos_usados - 1)");

    // credito_estornado depende de _dentro_prazo AND _ag.credito_debitado
    expect(sql).toContain("_credito_estornado := _dentro_prazo AND _ag.credito_debitado;");
    expect(sql).toContain("credito_estornado = _credito_estornado");
    expect(sql).toContain("'credito_estornado', _credito_estornado");
    expect(sql).not.toContain("credito_estornado = _dentro_prazo");
    expect(sql).not.toContain("'credito_estornado', _dentro_prazo");
  });
});