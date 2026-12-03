import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const aluno = "00000000-0000-0000-0000-000000000001";
const user = "00000000-0000-0000-0000-000000000010";
const prof = "00000000-0000-0000-0000-000000000099";
const migration = readFileSync("drizzle/migrations/0332_portal_acessos_app.sql", "utf8");
const migrationAgregadoras = readFileSync("drizzle/migrations/0335_portal_acessos_app_agregadoras.sql", "utf8");
const db = new PGlite();
beforeAll(async () => {
  await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
    CREATE FUNCTION public.is_staff() RETURNS boolean LANGUAGE sql AS $$ SELECT coalesce(current_setting('test.staff',true),'false')='true' $$;
    CREATE TABLE alunos(id uuid PRIMARY KEY, user_id uuid, nome text, email text, telefone text, status text, is_equipe boolean, responsavel_id uuid);
    CREATE TABLE planos(aluno_id uuid, tipo text, ativo boolean, created_at timestamptz);
    INSERT INTO alunos VALUES ('${aluno}','${user}','Ana','ana@exemplo.com','51999999999','ativo',false,'${prof}'),
    ('00000000-0000-0000-0000-000000000002',NULL,'Equipe','eq@exemplo.com',NULL,'ativo',true,NULL),
    ('00000000-0000-0000-0000-000000000003',NULL,'Inativo','in@exemplo.com',NULL,'encerrado',false,NULL),
    ('00000000-0000-0000-0000-000000000004',NULL,'Sem plano','sp@exemplo.com',NULL,'ativo',false,NULL),
    ('00000000-0000-0000-0000-000000000005',NULL,'VIP','vip@exemplo.com',NULL,'ativo',false,NULL),
    ('00000000-0000-0000-0000-000000000006',NULL,'TotalPass Aluno','tp@exemplo.com',NULL,'ativo',false,NULL),
    ('00000000-0000-0000-0000-000000000007',NULL,'Wellhub Aluno','wh@exemplo.com',NULL,'ativo',false,'${prof}'),
    ('00000000-0000-0000-0000-000000000008',NULL,'Duplo','duplo@exemplo.com',NULL,'ativo',false,NULL),
    ('00000000-0000-0000-0000-000000000009',NULL,'ALUNO TESTE','teste.pro@fortem.app',NULL,'ativo',false,NULL);
    INSERT INTO planos SELECT id,CASE nome WHEN 'VIP' THEN 'vip especial' WHEN 'TotalPass Aluno' THEN 'Total Pass' WHEN 'Wellhub Aluno' THEN 'Gympass/Wellhub' ELSE 'Pro' END,true,now() FROM alunos WHERE nome<>'Sem plano';
    INSERT INTO planos VALUES ('00000000-0000-0000-0000-000000000008','Gympass/Wellhub',true,now() + interval '1 minute');
    SELECT set_config('test.uid','${user}',false),set_config('test.staff','false',false);`);
  await db.exec(migration);
  // The live platform can provision wider default table grants; harden them explicitly.
  await db.exec("GRANT ALL ON portal_acessos_app TO anon, authenticated");
  await db.exec(readFileSync("drizzle/migrations/0333_portal_acessos_app_grants_leitura.sql", "utf8"));
  await db.exec(migrationAgregadoras);
}, 20_000);
afterAll(async () => { await db.close(); });
async function registrar(modo: string, plataforma: string) {
  const result = await db.query<{ gravou: boolean }>("SELECT fn_portal_registrar_acesso_app($1,$2) AS gravou", [modo, plataforma]);
  return result.rows[0]?.gravou;
}
describe.sequential("registro real do portal", () => {
  it("registra navegador e app separadamente, preservando a instalação", async () => {
    expect(await registrar("navegador", "desktop")).toBe(true);
    const antes = await db.query<{ app_instalado: boolean; ultimo_acesso_navegador_em: string }>("SELECT * FROM portal_acessos_app");
    expect(antes.rows[0]?.app_instalado).toBe(false);
    expect(antes.rows[0]?.ultimo_acesso_navegador_em).toBeTruthy();
    expect(await registrar("app", "iPhone")).toBe(true);
    const depois = await db.query<{ app_instalado: boolean; plataforma_app: string; primeiro_acesso_app_em: string; ultimo_acesso_app_em: string }>("SELECT * FROM portal_acessos_app");
    expect(depois.rows[0]?.app_instalado).toBe(true);
    expect(depois.rows[0]?.plataforma_app).toBe("iPhone");
    expect(depois.rows[0]?.primeiro_acesso_app_em).toEqual(depois.rows[0]?.ultimo_acesso_app_em);
  });
  it("recusa os dois modos antes de seis horas e aceita depois sem apagar primeiro acesso", async () => {
    expect(await registrar("app", "Android")).toBe(false);
    expect(await registrar("navegador", "desktop")).toBe(false);
    const primeiro = await db.query<{ primeiro_acesso_app_em: string }>("SELECT primeiro_acesso_app_em FROM portal_acessos_app");
    await db.exec("UPDATE portal_acessos_app SET ultimo_acesso_app_em=now()-interval '5 hours 59 minutes', ultimo_acesso_navegador_em=now()-interval '5 hours 59 minutes'");
    expect(await registrar("app", "Android")).toBe(false);
    expect(await registrar("navegador", "desktop")).toBe(false);
    await db.exec("UPDATE portal_acessos_app SET ultimo_acesso_app_em=now()-interval '6 hours', ultimo_acesso_navegador_em=now()-interval '6 hours'");
    expect(await registrar("app", "Android")).toBe(true);
    expect(await registrar("navegador", "desktop")).toBe(true);
    const row = await db.query<{ app_instalado: boolean; primeiro_acesso_app_em: string }>("SELECT * FROM portal_acessos_app");
    expect(row.rows[0]?.app_instalado).toBe(true);
    expect(row.rows[0]?.primeiro_acesso_app_em).toEqual(primeiro.rows[0]?.primeiro_acesso_app_em);
  });
  it("aluno não lê nem altera diretamente; equipe só lê e não registra acessos", async () => {
    await db.exec("SET ROLE authenticated");
    expect((await db.query("SELECT * FROM portal_acessos_app")).rows).toHaveLength(0);
    await expect(db.exec("UPDATE portal_acessos_app SET app_instalado=false")).rejects.toThrow(/permission denied/);
    await db.exec("RESET ROLE; SELECT set_config('test.staff','true',false); SET ROLE authenticated");
    expect((await db.query("SELECT * FROM portal_acessos_app")).rows).toHaveLength(1);
    expect(await registrar("app", "desktop")).toBe(false);
    await db.exec("RESET ROLE; SELECT set_config('test.staff','false',false)");
  });
  it("soma inclui Wellhub e TotalPass sem duplicar plano+agregadora, exclui equipe, VIP e teste, e respeita professor", async () => {
    await expect(db.query("SELECT * FROM fn_equipe_adesao_app_aluno(NULL)")).rejects.toThrow(/restrito/);
    await db.exec("SELECT set_config('test.staff','true',false)");
    const res = await db.query<{ nome: string; origem: string; app_instalado: boolean }>("SELECT nome, origem, app_instalado FROM fn_equipe_adesao_app_aluno(NULL) ORDER BY nome");
    expect(res.rows).toEqual([
      { nome: "Ana", origem: "Plano FORTEM", app_instalado: true },
      { nome: "Duplo", origem: "Plano FORTEM", app_instalado: false },
      { nome: "TotalPass Aluno", origem: "TotalPass", app_instalado: false },
      { nome: "Wellhub Aluno", origem: "Wellhub", app_instalado: false },
    ]);
    const porProf = await db.query<{ nome: string; origem: string }>("SELECT nome, origem FROM fn_equipe_adesao_app_aluno($1) ORDER BY nome", [prof]);
    expect(porProf.rows).toEqual([
      { nome: "Ana", origem: "Plano FORTEM" },
      { nome: "Wellhub Aluno", origem: "Wellhub" },
    ]);
    await db.exec("SELECT set_config('test.staff','false',false); UPDATE alunos SET is_equipe=true WHERE nome='Ana'");
    expect(await registrar("app", "iPhone")).toBe(false);
  });
});