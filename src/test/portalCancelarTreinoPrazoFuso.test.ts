import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const MIGRATIONS_DIR = join(process.cwd(), "drizzle", "migrations");

function lerMigracaoPrazoFuso(): string {
  const arquivos = readdirSync(MIGRATIONS_DIR)
    .filter((f) => f.includes("portal_cancelar_treino_prazo_fuso") && f.endsWith(".sql"))
    .sort();
  if (arquivos.length === 0) return "";
  return readFileSync(join(MIGRATIONS_DIR, arquivos[arquivos.length - 1]), "utf-8");
}

describe("Cancelamento de treino: prazo de 1h em America/Sao_Paulo", () => {
  it("calcula _deadline com AT TIME ZONE 'America/Sao_Paulo' e mantém devolução e credito_estornado", () => {
    const sql = lerMigracaoPrazoFuso();
    expect(sql.length).toBeGreaterThan(0);
    expect(sql).toContain("CREATE OR REPLACE FUNCTION public.fn_cancelar_treino_agendamento");

    // Cálculo do prazo usa America/Sao_Paulo e não faz cast direto ::timestamptz em UTC
    expect(sql).toContain(
      "_deadline := ((_ag.data + _ag.horario_inicio) AT TIME ZONE 'America/Sao_Paulo') - interval '1 hour';",
    );
    expect(sql).not.toContain("horario_inicio)::timestamptz");

    // Condição de devolução e credito_estornado continuam iguais à 0327
    expect(sql).toContain("_credito_estornado := _dentro_prazo AND _ag.credito_debitado;");
    expect(sql).toContain("IF _dentro_prazo AND _ag.credito_debitado AND _ag.ciclo_id IS NOT NULL THEN");
    expect(sql).toContain("SET creditos_usados = GREATEST(0, creditos_usados - 1)");
    expect(sql).toContain("credito_estornado = _credito_estornado");
    expect(sql).toContain("'credito_estornado', _credito_estornado");
  });
});