import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const aluno = "00000000-0000-0000-0000-000000000001";
const user = "00000000-0000-0000-0000-000000000010";
const migration = readFileSync("drizzle/migrations/0332_portal_acessos_app.sql", "utf8");
const db = new PGlite();
beforeAll(async () => {
  await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
    CREATE FUNCTION public.is_staff() RETURNS boolean LANGUAGE sql AS $$ SELECT coalesce(current_setting('test.staff',true),'false')='true' $$;
    CREATE TABLE alunos(id uuid PRIMARY KEY, user_id uuid, nome text, telefone text, status text, is_equipe boolean, responsavel_id uuid);
    CREATE TABLE planos(aluno_id uuid, tipo text, ativo boolean, created_at timestamptz);
    INSERT INTO alunos VALUES ('${aluno}','${user}','Ana','51999999999','ativo',false,NULL),
    ('00000000-0000-0000-0000-000000000002',NULL,'Equipe',NULL,'ativo',true,NULL),
    ('00000000-0000-0000-0000-000000000003',NULL,'Inativo',NULL,'encerrado',false,NULL),
    ('00000000-0000-0000-0000-000000000004',NULL,'Sem plano',NULL,'ativo',false,NULL),
    ('00000000-0000-0000-0000-000000000005',NULL,'VIP',NULL,'ativo',false,NULL),
    ('00000000-0000-0000-0000-000000000006',NULL,'Agregadora',NULL,'ativo',false,NULL);
    INSERT INTO planos SELECT id,CASE nome WHEN 'VIP' THEN 'vip especial' WHEN 'Agregadora' THEN 'Total Pass' ELSE 'Pro' END,true,now() FROM alunos WHERE nome<>'Sem plano';
    SELECT set_config('test.uid','${user}',false),set_config('test.staff','false',false);`);
  await db.exec(migration);
  // The live platform can provision wider default table grants; harden them explicitly.
  await db.exec("GRANT ALL ON portal_acessos_app TO anon, authenticated");
  await db.exec(readFileSync("drizzle/migrations/0333_portal_acessos_app_grants_leitura.sql", "utf8"));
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
  it("percentual exclui equipe, inativos, sem plano, VIP e agregadoras como Alunos Ativos do Dashboard", async () => {
    await expect(db.query("SELECT * FROM fn_equipe_adesao_app_aluno(NULL)")).rejects.toThrow(/restrito/);
    await db.exec("SELECT set_config('test.staff','true',false)");
    const res = await db.query<{ nome: string; app_instalado: boolean }>("SELECT * FROM fn_equipe_adesao_app_aluno(NULL)");
    expect(res.rows).toEqual([expect.objectContaining({ nome: "Ana", app_instalado: true })]);
    await db.exec("SELECT set_config('test.staff','false',false); UPDATE alunos SET is_equipe=true WHERE nome='Ana'");
    expect(await registrar("app", "iPhone")).toBe(false);
  });
});