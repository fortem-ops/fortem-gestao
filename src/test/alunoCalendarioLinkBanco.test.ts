import { PGlite } from "@electric-sql/pglite";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Segurança do link de calendário do Portal do Aluno (etapas 1 e 2). Só PGlite local; nada vai à nuvem.
const DIR = "drizzle/migrations";
const MIG = process.env.ALUNO_ICS_SQL
  ?? (existsSync(DIR) ? `${DIR}/${readdirSync(DIR).find((n) => /^\d{4}_aluno_calendario_link_seguro\.sql$/.test(n)) ?? ""}` : "");

const MIG2 = process.env.ALUNO_ICS_SQL2
  ?? (existsSync(DIR) ? `${DIR}/${readdirSync(DIR).find((n) => /^\d{4}_aluno_calendario_link_etapa2\.sql$/.test(n)) ?? ""}` : "");

const U = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const admin = U(1), prof = U(2), uAna = U(10), uBia = U(11), uCai = U(12);
const ana = U(100), bia = U(101), cai = U(102);
const LEGADO = "0123456789abcdef".repeat(4);
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const db = new PGlite();
type Estado = { conectado: boolean; token: string | null; revogado_em: string | null; revogado_pela_equipe: boolean; aluno_ativo: boolean };
interface Feed { status: string; retry_after?: number; aluno_id?: string; nome?: string }

async function como<T>(uid: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec("RESET ROLE");
  await db.query("SELECT set_config('test.uid',$1,false)", [uid ?? ""]);
  await db.exec(uid ? "SET ROLE authenticated" : "SET ROLE anon");
  try { return (await db.query<T>(sql, params)).rows; } finally { await db.exec("RESET ROLE"); }
}
const portal = (uid: string, acao: string) => como<{ r: Estado }>(uid, "SELECT fn_portal_calendario($1) AS r", [acao]).then((x) => x[0].r);
const adminFn = (uid: string, acao: string, aluno: string | null) => como<{ r: unknown }>(uid, "SELECT fn_admin_calendario_aluno($1,$2::uuid) AS r", [acao, aluno]).then((x) => x[0].r);
const feed = async (t: string, registrar = false): Promise<Feed> => {
  await db.exec("RESET ROLE; SET ROLE service_role");
  try { return (await db.query<{ r: Feed }>("SELECT fn_aluno_calendario_feed($1,$2) AS r", [t, registrar])).rows[0].r; }
  finally { await db.exec("RESET ROLE"); }
};
const status = (id: string, s: string) => db.query("UPDATE alunos SET status=$2 WHERE id=$1", [id, s]);

beforeAll(async () => {
  await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE ROLE service_role;
    CREATE SCHEMA auth; CREATE SCHEMA extensions;
    GRANT USAGE ON SCHEMA auth, public, extensions TO authenticated, anon, service_role;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
    CREATE FUNCTION extensions.gen_random_bytes(n int) RETURNS bytea LANGUAGE sql AS
      $$ SELECT substring(decode(md5(random()::text)||md5(random()::text),'hex') FROM 1 FOR n) $$;
    CREATE TYPE app_role AS ENUM ('admin','coordenador','professor','nutricionista','fisioterapeuta','aluno');
    CREATE TABLE user_roles(user_id uuid, role app_role);
    CREATE FUNCTION has_role(_u uuid, _r app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=_u AND role=_r) $$;
    CREATE TABLE alunos(id uuid PRIMARY KEY, nome text, status text, user_id uuid);
    CREATE FUNCTION aluno_user_id(_a uuid) RETURNS uuid LANGUAGE sql SECURITY DEFINER AS $$ SELECT user_id FROM alunos WHERE id=_a $$;
    CREATE TABLE aluno_calendar_tokens(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), aluno_id uuid NOT NULL REFERENCES alunos(id),
      token text NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now(), integrado_em timestamptz, primeiro_acesso_em timestamptz);
    CREATE UNIQUE INDEX aluno_calendar_tokens_aluno_id_key ON aluno_calendar_tokens(aluno_id);
    GRANT SELECT, INSERT ON aluno_calendar_tokens TO authenticated; GRANT ALL ON aluno_calendar_tokens TO service_role;
    ALTER TABLE aluno_calendar_tokens ENABLE ROW LEVEL SECURITY;
    CREATE POLICY aluno_read_own_token ON aluno_calendar_tokens FOR SELECT TO authenticated USING (aluno_user_id(aluno_id) = auth.uid());
    CREATE POLICY aluno_insert_own_token ON aluno_calendar_tokens FOR INSERT TO authenticated WITH CHECK (aluno_user_id(aluno_id) = auth.uid());
    CREATE FUNCTION fn_calendario_token_seguro() RETURNS trigger LANGUAGE plpgsql AS $$
      BEGIN NEW.token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''); RETURN NEW; END $$;
    CREATE TRIGGER trg_calendario_token_seguro BEFORE INSERT ON aluno_calendar_tokens FOR EACH ROW EXECUTE FUNCTION fn_calendario_token_seguro();
    INSERT INTO user_roles VALUES ('${admin}','admin'),('${prof}','professor');
    INSERT INTO alunos VALUES ('${ana}','Ana','ativo','${uAna}'),('${bia}','Bia','avulso','${uBia}'),('${cai}','Cai','ativo','${uCai}');
    INSERT INTO aluno_calendar_tokens(aluno_id, token) VALUES ('${ana}','x');
    ALTER TABLE aluno_calendar_tokens DISABLE TRIGGER trg_calendario_token_seguro;
    UPDATE aluno_calendar_tokens SET token='${LEGADO}' WHERE aluno_id='${ana}';
    ALTER TABLE aluno_calendar_tokens ENABLE TRIGGER trg_calendario_token_seguro;`);
  await db.exec(readFileSync(MIG, "utf8"));
}, 60_000);
afterAll(async () => { await db.close(); });

describe("link de calendário do aluno — etapa 1", () => {
  it("token legado (texto puro) continua válido pelo hash após a migração", async () => {
    const h = (await db.query<{ token_hash: string }>(`SELECT token_hash FROM aluno_calendar_tokens WHERE aluno_id='${ana}'`)).rows[0];
    expect(h.token_hash).toBe(sha(LEGADO));
    expect(await feed(LEGADO)).toMatchObject({ status: "ok", aluno_id: ana, nome: "Ana" });
  });
  it("antes da etapa 2 o dono ainda lia a própria linha direto na tabela", async () => {
    expect(await como(uAna, "SELECT id FROM aluno_calendar_tokens")).toHaveLength(1);
  });
});

describe("link de calendário do aluno — etapa 2 (estado final)", () => {
  beforeAll(async () => { await db.exec(readFileSync(MIG2, "utf8")); }, 60_000);

  it("nenhum link fica guardado em texto e o hash é obrigatório", async () => {
    const cols = (await db.query<{ column_name: string; is_nullable: string }>(
      "SELECT column_name, is_nullable FROM information_schema.columns WHERE table_name='aluno_calendar_tokens'")).rows;
    expect(cols.find((c) => c.column_name === "token_hash")?.is_nullable).toBe("NO");
    const linhas = (await db.query<Record<string, unknown>>("SELECT * FROM aluno_calendar_tokens")).rows;
    expect(linhas.length).toBeGreaterThan(0);
    expect(JSON.stringify(linhas)).not.toContain(LEGADO);
    // A coluna antiga, enquanto existir, fica sempre vazia (a remoção física é uma migração à parte).
    for (const l of linhas) expect(l.token ?? null).toBeNull();
    await expect(db.query(`INSERT INTO aluno_calendar_tokens(aluno_id) VALUES ('${bia}')`)).rejects.toThrow(/null value/);
  });
  it("gatilhos, funções antigas e políticas foram removidos", async () => {
    const n = async (sql: string) => Number((await db.query<{ n: string }>(sql)).rows[0].n);
    expect(await n("SELECT count(*) n FROM pg_trigger WHERE tgrelid='aluno_calendar_tokens'::regclass AND NOT tgisinternal")).toBe(0);
    expect(await n("SELECT count(*) n FROM pg_policies WHERE tablename='aluno_calendar_tokens'")).toBe(0);
    expect(await n("SELECT count(*) n FROM pg_proc WHERE proname IN ('fn_calendario_token_seguro','fn_calendario_token_hash_sync','fn_calendario_registrar_acesso')")).toBe(0);
  });
  it("aluno e visitante não leem nem gravam a tabela direto", async () => {
    for (const uid of [uAna, null]) {
      await expect(como(uid, "SELECT * FROM aluno_calendar_tokens")).rejects.toThrow(/permission denied/);
      await expect(como(uid, `INSERT INTO aluno_calendar_tokens(aluno_id, token_hash) VALUES ('${bia}','x')`)).rejects.toThrow(/permission denied/);
      await expect(como(uid, "UPDATE aluno_calendar_tokens SET revogado_em = NULL")).rejects.toThrow(/permission denied/);
      await expect(como(uid, "DELETE FROM aluno_calendar_tokens")).rejects.toThrow(/permission denied/);
    }
  });
  it("link assinado antes das duas etapas continua valendo", async () => {
    expect(await feed(LEGADO)).toMatchObject({ status: "ok", aluno_id: ana, nome: "Ana" });
  });
  it("consultar nunca devolve o token salvo", async () => {
    const e = await portal(uAna, "consultar");
    expect(e.conectado).toBe(true);
    expect(e.token).toBeNull();
    expect(JSON.stringify(e)).not.toContain(LEGADO);
  });
  it("renovar: novo token de 64 hex só na resposta, gravado só como hash; antigo falha", async () => {
    const e = await portal(uAna, "renovar");
    expect(e.token).toMatch(/^[0-9a-f]{64}$/);
    const linha = (await db.query<Record<string, unknown>>(`SELECT * FROM aluno_calendar_tokens WHERE aluno_id='${ana}'`)).rows[0];
    expect(linha.token_hash).toBe(sha(e.token!));
    expect(JSON.stringify(linha)).not.toContain(e.token!);
    expect(linha.token ?? null).toBeNull();
    expect((await feed(LEGADO)).status).toBe("invalido");
    expect((await feed(e.token!)).status).toBe("ok");
    expect((await portal(uAna, "consultar")).token).toBeNull();
  });
  it("primeiro link do aluno: cria só com hash", async () => {
    const e = await portal(uCai, "renovar");
    const linha = (await db.query<Record<string, unknown>>(`SELECT * FROM aluno_calendar_tokens WHERE aluno_id='${cai}'`)).rows[0];
    expect(linha.token_hash).toBe(sha(e.token!));
    expect(JSON.stringify(linha)).not.toContain(e.token!);
    expect((await feed(e.token!)).status).toBe("ok");
  });
  it("aluno não ativo perde o feed e recupera ao voltar a ativo; avulso vale", async () => {
    const t = (await portal(uAna, "renovar")).token!;
    for (const s of ["inativo", "prospect", "lead", "cancelado"]) { await status(ana, s); expect((await feed(t)).status).toBe("invalido"); }
    await status(ana, "ativo");
    expect((await feed(t)).status).toBe("ok");
    const tb = (await portal(uBia, "renovar")).token!;
    expect((await feed(tb)).status).toBe("ok");
    expect((await portal(uBia, "consultar")).aluno_ativo).toBe(true);
  });
  it("desativar pelo aluno mata o link até gerar outro", async () => {
    const t = (await portal(uAna, "renovar")).token!;
    const e = await portal(uAna, "desativar");
    expect(e.conectado).toBe(false);
    expect(e.revogado_pela_equipe).toBe(false);
    expect((await feed(t)).status).toBe("invalido");
    await status(ana, "ativo");
    expect((await feed(t)).status).toBe("invalido");
    const novo = (await portal(uAna, "renovar")).token!;
    expect((await feed(novo)).status).toBe("ok");
  });
  it("admin revoga; professor e aluno não conseguem", async () => {
    const t = (await portal(uAna, "renovar")).token!;
    await expect(adminFn(prof, "revogar", ana)).rejects.toThrow(/autorizado/);
    await expect(adminFn(uBia, "revogar", ana)).rejects.toThrow(/autorizado/);
    await expect(adminFn(uBia, "listar", null)).rejects.toThrow(/autorizado/);
    expect((await feed(t)).status).toBe("ok");
    await adminFn(admin, "revogar", ana);
    expect((await feed(t)).status).toBe("invalido");
    const e = await portal(uAna, "consultar");
    expect(e.revogado_pela_equipe).toBe(true);
    const lista = await adminFn(admin, "listar", null) as Array<Record<string, unknown>>;
    expect(lista.length).toBe(3);
    expect(JSON.stringify(lista)).not.toMatch(/token/);
  });
  it("aluno só age sobre o próprio link", async () => {
    const tb = (await portal(uBia, "renovar")).token!;
    await portal(uAna, "desativar");
    expect((await feed(tb)).status).toBe("ok");
  });
  it("feed não pode ser chamado por aluno nem visitante", async () => {
    await expect(como(uAna, "SELECT fn_aluno_calendario_feed($1)", [LEGADO])).rejects.toThrow();
    await expect(como(null, "SELECT fn_aluno_calendario_feed($1)", [LEGADO])).rejects.toThrow();
  });
  it("limite de 60 acessos por hora por link", async () => {
    const t = (await portal(uCai, "renovar")).token!;
    for (let i = 0; i < 60; i++) expect((await feed(t)).status).toBe("ok");
    const r = await feed(t);
    expect(r.status).toBe("limitado");
    expect(r.retry_after).toBeGreaterThan(0);
    await db.query(`UPDATE aluno_calendar_tokens SET rl_janela = rl_janela - interval '1 hour' WHERE aluno_id='${cai}'`);
    expect((await feed(t)).status).toBe("ok");
  });
  it("registra o primeiro acesso só quando o app de calendário é reconhecido", async () => {
    const t = (await portal(uCai, "renovar")).token!;
    await feed(t, false);
    expect((await portal(uCai, "consultar") as unknown as { primeiro_acesso_em: string | null }).primeiro_acesso_em).toBeNull();
    await feed(t, true);
    expect((await portal(uCai, "consultar") as unknown as { primeiro_acesso_em: string | null }).primeiro_acesso_em).not.toBeNull();
  });
  it("formato inválido é recusado sem consulta", async () => {
    expect((await feed("abc")).status).toBe("invalido");
    expect((await feed(LEGADO.toUpperCase())).status).toBe("invalido");
  });
});

describe("link de calendário do aluno — remoção física da coluna token (migração futura)", () => {
  beforeAll(async () => { await db.exec("ALTER TABLE aluno_calendar_tokens DROP COLUMN token"); });

  it("feed, renovar, desativar e revogar seguem funcionando sem a coluna", async () => {
    const cols = (await db.query<{ column_name: string }>(
      "SELECT column_name FROM information_schema.columns WHERE table_name='aluno_calendar_tokens'")).rows;
    expect(cols.map((c) => c.column_name)).not.toContain("token");
    const t = (await portal(uBia, "renovar")).token!;
    expect(t).toMatch(/^[0-9a-f]{64}$/);
    expect(await feed(t)).toMatchObject({ status: "ok", aluno_id: bia });
    expect((await portal(uBia, "desativar")).conectado).toBe(false);
    expect((await feed(t)).status).toBe("invalido");
    const t2 = (await portal(uBia, "renovar")).token!;
    await adminFn(admin, "revogar", bia);
    expect((await feed(t2)).status).toBe("invalido");
    expect((await portal(uBia, "consultar")).revogado_pela_equipe).toBe(true);
  });
});
