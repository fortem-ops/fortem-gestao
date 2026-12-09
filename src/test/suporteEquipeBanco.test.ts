import { PGlite } from "@electric-sql/pglite";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

// Chat "Suporte" da equipe: leitura por RLS, gravação só pelo servidor e limite diário. Só PGlite local.
const DIR = "drizzle/migrations";
const arquivo = process.env.SUPORTE_SQL
  ?? (existsSync(DIR) ? `${DIR}/${readdirSync(DIR).find((n) => /^\d{4}_suporte_equipe_chat\.sql$/.test(n))}` : "");

const U = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const admin = U(1), prof = U(2), nutri = U(3), aluno = U(4), inativo = U(5);
const LIMITE = 40;
const db = new PGlite();

async function como<T>(uid: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec("RESET ROLE");
  await db.query("SELECT set_config('test.uid',$1,false)", [uid ?? ""]);
  await db.exec(uid ? "SET ROLE authenticated" : "SET ROLE anon");
  try { return (await db.query<T>(sql, params)).rows; } finally { await db.exec("RESET ROLE"); }
}
interface Resp { erro?: string; conversa_id?: string; mensagem_id?: string; titulo?: string; usadas?: number }
async function perguntar(uid: string, conversa: string | null, texto: string, limite = LIMITE): Promise<Resp> {
  await db.exec("RESET ROLE");
  const r = await db.query<{ r: Resp }>("SELECT fn_suporte_registrar_pergunta($1,$2,$3,$4) AS r", [uid, conversa, texto, limite]);
  return r.rows[0].r;
}
const responder = (uid: string, conversa: string, texto: string) =>
  db.query("INSERT INTO suporte_mensagens(conversa_id,usuario_id,autor,conteudo) VALUES ($1,$2,'claude',$3)", [conversa, uid, texto]);
const nega = async (p: Promise<unknown>) => { await expect(p).rejects.toThrow(); await db.exec("RESET ROLE"); };

let convProf = "", convNutri = "";

beforeAll(async () => {
  await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE ROLE service_role;
    CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth, public TO authenticated, anon;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
    CREATE TABLE user_roles(user_id uuid, role text);
    CREATE TABLE profiles(user_id uuid, ativo boolean DEFAULT true);
    CREATE FUNCTION is_staff(_u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$
      SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=_u AND role IN ('admin','coordenador','professor','nutricionista','fisioterapeuta'))
        AND NOT EXISTS(SELECT 1 FROM profiles WHERE user_id=_u AND ativo=false) $$;
    CREATE FUNCTION is_staff() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT is_staff(auth.uid()) $$;
    CREATE FUNCTION is_admin(_u uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$
      SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=_u AND role='admin')
        AND NOT EXISTS(SELECT 1 FROM profiles WHERE user_id=_u AND ativo=false) $$;
    INSERT INTO user_roles VALUES ('${admin}','admin'),('${prof}','professor'),('${nutri}','nutricionista'),('${aluno}','aluno'),('${inativo}','professor');
    INSERT INTO profiles VALUES ('${admin}',true),('${prof}',true),('${nutri}',true),('${inativo}',false);`);
  await db.exec(readFileSync(arquivo, "utf8"));
  const a = await perguntar(prof, null, "  Como   cadastro um aluno novo?  ");
  convProf = a.conversa_id!;
  await responder(prof, convProf, "Vá em Cadastros › Alunos Ativos.");
  const b = await perguntar(nutri, null, "Onde vejo minha agenda?");
  convNutri = b.conversa_id!;
}, 60_000);

describe("suporte da equipe — banco", () => {
  it("gera o título a partir da primeira mensagem", async () => {
    const r = await como<{ titulo: string; status: string }>(prof, "SELECT titulo, status FROM suporte_conversas");
    expect(r).toEqual([{ titulo: "Como cadastro um aluno novo?", status: "aberta" }]);
  });

  it("cada profissional lê só as próprias conversas e mensagens", async () => {
    expect((await como<{ id: string }>(prof, "SELECT id FROM suporte_conversas")).map((x) => x.id)).toEqual([convProf]);
    expect((await como<{ id: string }>(nutri, "SELECT id FROM suporte_conversas")).map((x) => x.id)).toEqual([convNutri]);
    expect(await como(prof, "SELECT 1 FROM suporte_mensagens WHERE conversa_id=$1", [convNutri])).toHaveLength(0);
    expect(await como(prof, "SELECT 1 FROM suporte_mensagens")).toHaveLength(2);
  });

  it("admin lê as conversas de todos", async () => {
    expect(await como(admin, "SELECT 1 FROM suporte_conversas")).toHaveLength(2);
    expect(await como(admin, "SELECT 1 FROM suporte_mensagens")).toHaveLength(3);
  });

  it("aluno, equipe inativa e anônimo não leem nada", async () => {
    expect(await como(aluno, "SELECT 1 FROM suporte_conversas")).toHaveLength(0);
    expect(await como(aluno, "SELECT 1 FROM suporte_mensagens")).toHaveLength(0);
    expect(await como(inativo, "SELECT 1 FROM suporte_conversas")).toHaveLength(0);
    await nega(como(null, "SELECT 1 FROM suporte_conversas"));
    await nega(como(null, "SELECT 1 FROM suporte_mensagens"));
  });

  it("o navegador não grava direto nem chama a função do servidor", async () => {
    await nega(como(prof, "INSERT INTO suporte_conversas(usuario_id,titulo) VALUES ($1,'x')", [prof]));
    await nega(como(prof, "INSERT INTO suporte_mensagens(conversa_id,usuario_id,autor,conteudo) VALUES ($1,$2,'claude','forjada')", [convProf, prof]));
    await nega(como(prof, "UPDATE suporte_conversas SET titulo='x' WHERE id=$1", [convProf]));
    await nega(como(admin, "DELETE FROM suporte_mensagens"));
    await nega(como(prof, "SELECT fn_suporte_registrar_pergunta($1,NULL,'oi',40)", [prof]));
    await nega(como(null, "SELECT fn_suporte_registrar_pergunta($1,NULL,'oi',40)", [prof]));
  });

  it("ninguém altera nem apaga mensagem, nem apaga conversa (nem o servidor)", async () => {
    await nega(db.query("UPDATE suporte_mensagens SET conteudo='x'"));
    await nega(db.query("DELETE FROM suporte_mensagens"));
    await nega(db.query("DELETE FROM suporte_conversas"));
  });

  it("recusa quem não é da equipe, tamanho inválido e conversa de outra pessoa", async () => {
    expect((await perguntar(aluno, null, "oi")).erro).toBe("nao_equipe");
    expect((await perguntar(inativo, null, "oi")).erro).toBe("nao_equipe");
    expect((await perguntar(prof, null, "   ")).erro).toBe("tamanho");
    expect((await perguntar(prof, null, "a".repeat(2001))).erro).toBe("tamanho");
    expect((await perguntar(prof, convNutri, "oi")).erro).toBe("conversa_invalida");
    expect(await como(admin, "SELECT 1 FROM suporte_mensagens WHERE conversa_id=$1", [convNutri])).toHaveLength(1);
  });

  it("conversa encerrada não recebe mensagem até ser reaberta", async () => {
    await db.query("UPDATE suporte_conversas SET status='encerrada', encerrada_em=now() WHERE id=$1", [convNutri]);
    expect((await perguntar(nutri, convNutri, "mais uma")).erro).toBe("conversa_encerrada");
    await db.query("UPDATE suporte_conversas SET status='aberta', encerrada_em=NULL WHERE id=$1", [convNutri]);
    expect((await perguntar(nutri, convNutri, "mais uma")).usadas).toBe(2);
  });

  it("barra a 41ª mensagem do dia e não conta as de ontem nem as de colegas", async () => {
    // 40 perguntas de ontem (Brasília) não entram na conta de hoje.
    await db.query(`INSERT INTO suporte_mensagens(conversa_id,usuario_id,autor,conteudo,criada_em)
      SELECT $1,$2,'usuario','antiga', now() - interval '1 day' FROM generate_series(1,40)`, [convProf, prof]);
    let ultima: Resp = {};
    for (let i = 2; i <= LIMITE; i++) ultima = await perguntar(prof, convProf, `pergunta ${i}`);
    expect(ultima.usadas).toBe(LIMITE);
    const barrada = await perguntar(prof, convProf, "a 41ª");
    expect(barrada).toMatchObject({ erro: "limite_diario", usadas: LIMITE });
    expect(await como(prof, "SELECT 1 FROM suporte_mensagens WHERE conteudo='a 41ª'")).toHaveLength(0);
    // Respostas do Claude não consomem o limite e o colega segue livre.
    expect((await perguntar(nutri, convNutri, "sigo podendo")).erro).toBeUndefined();
  });
});
