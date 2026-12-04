import { PGlite } from "@electric-sql/pglite";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Fase 4 do Calendário da Equipe: link ICS pessoal. Só PGlite local; nada vai ao banco da nuvem.
const DIR = "drizzle/migrations";
const acha = (re: RegExp) => {
  const f = existsSync(DIR) ? readdirSync(DIR).find((n) => re.test(n)) : undefined;
  return f ? `${DIR}/${f}` : "";
};
const F1 = acha(/^0339_fn_calendario_equipe\.sql$/);
const F2 = acha(/^\d{4}_equipe_eventos\.sql$/);
const F3 = acha(/^\d{4}_fn_calendario_equipe_criador_meu\.sql$/);
const F4 = process.env.EQ_ICS_SQL ?? acha(/^\d{4}_equipe_calendario_ics_link\.sql$/);

const U = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const admin = U(1), coord = U(2), prof = U(3), outro = U(4), nutri = U(5), aluno = U(7);
const db = new PGlite();

// Dia útil daqui a 3 dias, no calendário de Brasília.
const dia = (desloc: number) => new Date(Date.now() - 3 * 3600_000 + desloc * 86400_000).toISOString().slice(0, 10);
const D = dia(3);
const dow = new Date(`${D}T12:00:00Z`).getUTCDay();
const S = { treino: U(201), avalOutro: U(202), recovery: U(203), grade: U(204), nutri: U(205), longe: U(206) };
let evProf = "", evOutro = "", evCancelado = "", tipoReuniao = "";
type Lin = Record<string, unknown>;
const antes: Record<string, Lin[]> = {};

async function como<T>(uid: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec("RESET ROLE");
  await db.query("SELECT set_config('test.uid',$1,false)", [uid ?? ""]);
  await db.exec(uid ? "SET ROLE authenticated" : "SET ROLE anon");
  try { return (await db.query<T>(sql, params)).rows; } finally { await db.exec("RESET ROLE"); }
}
const cal = (uid: string, grade: boolean) => como<Lin>(uid,
  "SELECT * FROM fn_calendario_equipe($1::timestamptz, $2::timestamptz, $3)", [`${dia(-2)}T03:00:00Z`, `${dia(12)}T03:00:00Z`, grade]);
const link = (uid: string, acao: string) => como<{ r: { ativo: boolean; token: string | null } }>(uid,
  "SELECT fn_equipe_calendario_link($1) AS r", [acao]).then((x) => x[0].r);
interface Feed { status: string; retry_after?: number; itens?: Array<Record<string, unknown>> }
const feed = async (token: string): Promise<Feed> => {
  await db.exec("RESET ROLE");
  return (await db.query<{ r: Feed }>("SELECT fn_equipe_calendario_feed($1) AS r", [token])).rows[0].r;
};
const ids = (f: Feed) => (f.itens ?? []).map((i) => i.id);
const PAPEIS = [admin, coord, prof, outro, nutri];

beforeAll(async () => {
  await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE ROLE service_role;
    CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth, public TO authenticated, anon;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
    CREATE TYPE app_role AS ENUM ('admin','coordenador','professor','nutricionista','fisioterapeuta','aluno');
    CREATE TABLE user_roles(user_id uuid, role app_role);
    CREATE TABLE profiles(user_id uuid, full_name text, ativo boolean DEFAULT true);
    CREATE FUNCTION has_role(_u uuid, _r app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=_u AND role=_r) $$;
    CREATE FUNCTION is_staff(_u uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=_u AND role IN ('admin','coordenador','professor','nutricionista','fisioterapeuta')) $$;
    CREATE TABLE alunos(id uuid PRIMARY KEY, nome text, telefone text, email text);
    CREATE TABLE agenda_servicos(id uuid PRIMARY KEY, atividade text, tipo text, dia_semana int, horario_inicio time, horario_fim time,
      data_especifica date, data_inicio date, profissional_id uuid, consultor_id uuid, aluno_id uuid, local text,
      observacoes text, updated_at timestamptz DEFAULT now());
    CREATE TABLE agenda_servicos_excecoes(id serial, agenda_id uuid, data_excecao date);
    CREATE TABLE tarefas(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), titulo text NOT NULL, descricao text, aluno_id uuid,
      responsavel_id uuid NOT NULL, criado_por_id uuid NOT NULL, prioridade text NOT NULL DEFAULT 'media', status text NOT NULL DEFAULT 'pendente',
      data_limite date, tipo_atividade text NOT NULL DEFAULT 'tarefa', origem text NOT NULL DEFAULT 'tecnico',
      CONSTRAINT tarefas_origem_check CHECK (origem = ANY (ARRAY['tecnico','pipeline'])));
    INSERT INTO user_roles VALUES ('${admin}','admin'),('${coord}','coordenador'),('${prof}','professor'),('${outro}','professor'),
      ('${nutri}','nutricionista'),('${aluno}','aluno');
    INSERT INTO profiles VALUES ('${admin}','Admin',true),('${coord}','Coord',true),('${prof}','Prof',true),('${outro}','Outro',true),('${nutri}','Nutri',true);
    INSERT INTO alunos VALUES ('${U(100)}','Ana Souza','51999990000','ana@x.com'),('${U(101)}','Bia Lima','51988880000','bia@x.com');
    INSERT INTO agenda_servicos(id,atividade,tipo,dia_semana,horario_inicio,horario_fim,data_especifica,profissional_id,consultor_id,aluno_id,local,observacoes) VALUES
      ('${S.treino}','Treino Experimental','avulso',${dow},'07:00','08:00','${D}','${prof}','${admin}','${U(100)}','FORTEM Matriz','nota secreta'),
      ('${S.avalOutro}','Avaliação Funcional','avulso',${dow},'09:00','10:00','${D}','${outro}',NULL,'${U(101)}',NULL,NULL),
      ('${S.recovery}','Recovery (Bota de Compressão)','avulso',${dow},'11:00','12:00','${D}','${prof}',NULL,'${U(100)}',NULL,NULL),
      ('${S.grade}','Treino Experimental','fixo',${dow},'13:00','14:00',NULL,'${prof}',NULL,NULL,NULL,NULL),
      ('${S.nutri}','Nutrição','avulso',${dow},'15:00','16:00','${D}','${nutri}',NULL,'${U(101)}',NULL,NULL),
      ('${S.longe}','Treino Experimental','avulso',0,'07:00','08:00','${dia(200)}','${prof}',NULL,'${U(100)}',NULL,NULL);`);
  for (const f of [F1, F2, F3]) await db.exec(readFileSync(f, "utf8"));
  tipoReuniao = (await db.query<{ id: string }>("SELECT id FROM equipe_evento_tipos WHERE nome='Reunião'")).rows[0].id;
  const criar = (titulo: string, h: string, part: string[]) => como<{ id: string }>(admin,
    "SELECT fn_equipe_evento_criar($1,$2,$3,$4,NULL,NULL,$5::uuid[],'nao',NULL) AS id",
    [tipoReuniao, titulo, `${D}T${h}:00-03:00`, `${D}T${h.replace(/^(\d\d)/, (x) => String(Number(x) + 1).padStart(2, "0"))}:00-03:00`, `{${part.join(",")}}`]).then((r) => r[0].id);
  evProf = await criar("Reunião Técnica", "17", [prof]);
  evOutro = await criar("Conversa reservada", "18", [outro]);
  evCancelado = await criar("Reunião cancelada", "19", [prof]);
  await db.exec(`UPDATE equipe_eventos SET status='cancelado' WHERE id='${evCancelado}'`);
  for (const u of PAPEIS) for (const g of [false, true]) antes[`${u}:${g}`] = await cal(u, g);
  if (F4) await db.exec(readFileSync(F4, "utf8"));
}, 60_000);
afterAll(async () => { await db.close(); });

describe("fn_calendario_equipe após a extração", () => {
  it("existe a migração da Fase 4", () => { expect(F4 && existsSync(F4)).toBeTruthy(); });
  it("devolve exatamente o mesmo para todos os papéis, com e sem grade", async () => {
    for (const u of PAPEIS) for (const g of [false, true]) expect(await cal(u, g)).toEqual(antes[`${u}:${g}`]);
    expect(antes[`${admin}:false`].length).toBeGreaterThan(3);
  });
});

describe("feed ICS pessoal", () => {
  it("professor: só os seus (profissional e participante), sem Recovery, grade, outros ou fora da janela", async () => {
    const t = (await link(prof, "gerar")).token as string;
    expect(t).toMatch(/^[0-9a-f]{64}$/);
    const f = await feed(t);
    expect(f.status).toBe("ok");
    expect(ids(f).sort()).toEqual([S.treino, evProf, evCancelado].sort());
    const cancelado = f.itens!.find((i) => i.id === evCancelado)!;
    expect(cancelado.status).toBe("cancelado");
  });
  it("admin recebe só o que é seu (consultor e criador), não a equipe toda", async () => {
    const f = await feed((await link(admin, "gerar")).token as string);
    expect(ids(f)).toContain(S.treino);
    expect(ids(f)).toContain(evProf);
    expect(ids(f)).toContain(evOutro);
    expect(ids(f)).not.toContain(S.avalOutro);
    expect(ids(f)).not.toContain(S.nutri);
    expect(ids(f)).not.toContain(S.recovery);
  });
  it("leva o nome do aluno e nada de notas, telefone ou e-mail", async () => {
    const f = await feed((await link(prof, "gerar")).token as string);
    const s = f.itens!.find((i) => i.id === S.treino)!;
    expect(s.aluno_nome).toBe("Ana Souza");
    expect(s.local).toBe("FORTEM Matriz");
    expect(Object.keys(s).sort()).toEqual(["aluno_nome", "atualizado_em", "fim", "id", "inicio", "local", "origem", "status", "tipo", "titulo"]);
    const txt = JSON.stringify(f);
    for (const proibido of ["nota secreta", "51999990000", "ana@x.com"]) expect(txt).not.toContain(proibido);
  });
  it("07:00 de Brasília sai como 10:00 UTC", async () => {
    const f = await feed((await link(prof, "gerar")).token as string);
    const s = f.itens!.find((i) => i.id === S.treino)!;
    expect(new Date(String(s.inicio)).toISOString()).toBe(`${D}T10:00:00.000Z`);
  });
});

describe("revogação e segurança", () => {
  const INVALIDO = { status: "invalido" };
  it("gerar de novo mata o link antigo na hora", async () => {
    const velho = (await link(nutri, "gerar")).token as string;
    const novo = (await link(nutri, "gerar")).token as string;
    expect(await feed(velho)).toEqual(INVALIDO);
    expect((await feed(novo)).status).toBe("ok");
  });
  it("desativar, token inexistente e formato inválido respondem igual", async () => {
    const t = (await link(coord, "gerar")).token as string;
    expect((await link(coord, "desativar")).ativo).toBe(false);
    expect(await feed(t)).toEqual(INVALIDO);
    expect(await feed("f".repeat(64))).toEqual(INVALIDO);
    expect(await feed("abc")).toEqual(INVALIDO);
  });
  it("funcionário desligado ou sem papel de equipe perde o link", async () => {
    const tNutri = (await link(nutri, "gerar")).token as string;
    await db.exec(`DELETE FROM user_roles WHERE user_id='${nutri}'`);
    expect(await feed(tNutri)).toEqual(INVALIDO);
    expect((await db.query(`SELECT 1 FROM equipe_calendar_tokens WHERE user_id='${nutri}' AND revogado_em IS NULL`)).rows).toHaveLength(0);
    const tOutro = (await link(outro, "gerar")).token as string;
    await db.exec(`UPDATE profiles SET ativo=false WHERE user_id='${outro}'`);
    expect(await feed(tOutro)).toEqual(INVALIDO);
    await db.exec(`UPDATE profiles SET ativo=true WHERE user_id='${outro}'`);
    expect(await feed(tOutro)).toEqual(INVALIDO);
  });
  it("aluno não gera link; anon e authenticated não leem tokens nem chamam o feed", async () => {
    await expect(link(aluno, "gerar")).rejects.toThrow(/acesso negado/);
    await expect(como(prof, "SELECT * FROM equipe_calendar_tokens")).rejects.toThrow(/permission denied/);
    await expect(como(prof, "SELECT fn_equipe_calendario_feed('x')")).rejects.toThrow(/permission denied/);
    await expect(como(null, "SELECT fn_equipe_calendario_feed('x')")).rejects.toThrow(/permission denied/);
    await expect(como(prof, "SELECT fn_eq_itens_do_usuario($1,now(),now()+interval '1 day',true,true)", [admin])).rejects.toThrow(/permission denied/);
  });
  it("guarda só o hash", async () => {
    const t = (await link(prof, "gerar")).token as string;
    const linha = JSON.stringify((await db.query(`SELECT * FROM equipe_calendar_tokens WHERE user_id='${prof}'`)).rows);
    expect(linha).not.toContain(t);
    expect((await db.query<{ ok: boolean }>(`SELECT token_hash = encode(sha256(convert_to($1,'UTF8')),'hex') AS ok FROM equipe_calendar_tokens WHERE user_id='${prof}'`, [t])).rows[0].ok).toBe(true);
  });
  it("limite de 60 acessos por hora; 61º é recusado com tempo de espera", async () => {
    const t = (await link(prof, "gerar")).token as string;
    for (let i = 0; i < 60; i++) expect((await feed(t)).status).toBe("ok");
    const f = await feed(t);
    expect(f.status).toBe("limitado");
    expect(f.retry_after).toBeGreaterThan(0);
    await db.exec(`UPDATE equipe_calendar_tokens SET rl_janela = rl_janela - interval '1 hour' WHERE user_id='${prof}'`);
    expect((await feed(t)).status).toBe("ok");
  });
  it("admin lista e revoga o link de qualquer um; outros papéis não", async () => {
    const t = (await link(prof, "gerar")).token as string;
    const lista = (await como<{ r: Array<{ user_id: string }> }>(admin, "SELECT fn_equipe_calendario_admin('listar') AS r"))[0].r;
    expect(lista.map((x) => x.user_id)).toContain(prof);
    await como(admin, "SELECT fn_equipe_calendario_admin('revogar',$1)", [prof]);
    expect(await feed(t)).toEqual(INVALIDO);
    await expect(como(coord, "SELECT fn_equipe_calendario_admin('listar')")).rejects.toThrow(/acesso negado/);
  });
});
