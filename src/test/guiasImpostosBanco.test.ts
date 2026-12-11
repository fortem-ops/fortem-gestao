import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const db = new PGlite();
beforeAll(async () => {
  await db.exec("CREATE TABLE public.despesas (id serial PRIMARY KEY, descricao text NOT NULL, valor numeric NOT NULL)");
  await db.exec(readFileSync("drizzle/migrations/0353_despesas_guias_impostos.sql", "utf8"));
}, 20_000);
afterAll(async () => { await db.close(); });

describe("guias de impostos no banco", () => {
  it("despesa comum segue sem campos de guia e sem restrição", async () => {
    await db.exec("INSERT INTO despesas (descricao, valor) VALUES ('Aluguel', 1), ('Luz', 2)");
    const r = await db.query<{ n: number }>("SELECT count(*)::int n FROM despesas WHERE guia_numero IS NULL");
    expect(r.rows[0].n).toBe(2);
  });
  it("a mesma guia não pode ser lançada duas vezes", async () => {
    await db.exec("INSERT INTO despesas (descricao, valor, guia_tipo, guia_numero) VALUES ('DAS 11/2026', 10537.41, 'das', '07.20.26343.3216791-7')");
    await expect(db.exec("INSERT INTO despesas (descricao, valor, guia_tipo, guia_numero) VALUES ('DAS de novo', 10537.41, 'das', '07.20.26343.3216791-7')")).rejects.toThrow(/despesas_guia_unica/);
    await db.exec("INSERT INTO despesas (descricao, valor, guia_tipo, guia_numero) VALUES ('INSS', 1, 'darf_inss', '07.20.26343.3216791-7')");
  });
  it("só aceita os tipos de guia conhecidos", async () => {
    await expect(db.exec("INSERT INTO despesas (descricao, valor, guia_tipo, guia_numero) VALUES ('X', 1, 'iptu', '1')")).rejects.toThrow(/despesas_guia_tipo_check/);
  });
});
