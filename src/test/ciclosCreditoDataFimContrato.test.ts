import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();

describe("Ciclos de crédito acompanham a data final do contrato", () => {
  it("migração corrige fn_criar_contrato_tradicional e retroativa para usar v_data_validade", () => {
    const sql = readFileSync(
      resolve(root, "drizzle/migrations/0325_ciclos_credito_data_fim_contrato.sql"),
      "utf8",
    );

    const idxTrad = sql.indexOf("CREATE OR REPLACE FUNCTION public.fn_criar_contrato_tradicional(");
    const idxRetro = sql.indexOf("CREATE OR REPLACE FUNCTION public.fn_criar_contrato_tradicional_retroativa(");
    const idxTrg = sql.indexOf("CREATE OR REPLACE FUNCTION public.fn_contratos_ciclo_acompanha_data_fim()");

    expect(idxTrad).toBeGreaterThanOrEqual(0);
    expect(idxRetro).toBeGreaterThan(idxTrad);
    expect(idxTrg).toBeGreaterThan(idxRetro);

    const corpoTrad = sql.slice(idxTrad, idxRetro);
    const corpoRetro = sql.slice(idxRetro, idxTrg);

    for (const corpo of [corpoTrad, corpoRetro]) {
      const insertCiclo = corpo.match(/INSERT INTO public\.ciclos_credito[\s\S]*?;/);
      expect(insertCiclo).not.toBeNull();
      expect(insertCiclo?.[0]).not.toContain("INTERVAL '1 month'");
      expect(insertCiclo?.[0]).toContain("v_data_validade");
    }
  });

  it("migração cria gatilho AFTER UPDATE OF data_fim com proteções e REVOKE", () => {
    const sql = readFileSync(
      resolve(root, "drizzle/migrations/0325_ciclos_credito_data_fim_contrato.sql"),
      "utf8",
    );

    expect(sql).toContain("CREATE OR REPLACE FUNCTION public.fn_contratos_ciclo_acompanha_data_fim()");
    expect(sql).toContain("SET search_path = public");
    expect(sql).toContain("NEW.plano_tipo LIKE '%\\_2027'");
    expect(sql).toContain("NEW.plano_tipo IN ('gympass','totalpass')");
    expect(sql).toContain("AND data_fim = OLD.data_fim");
    expect(sql).toContain("AND status IN ('ativo','suspenso')");
    expect(sql).toContain("IF OLD.status = 'encerrado' AND NEW.status = 'ativo' THEN");
    expect(sql).toContain(
      "REVOKE ALL ON FUNCTION public.fn_contratos_ciclo_acompanha_data_fim() FROM PUBLIC, anon, authenticated",
    );
    expect(sql).toContain("CREATE TRIGGER trg_contratos_ciclo_acompanha_data_fim");
    expect(sql).toContain("AFTER UPDATE OF data_fim ON public.contratos");
    expect(sql).toContain("OLD.data_fim IS DISTINCT FROM NEW.data_fim");
  });
});