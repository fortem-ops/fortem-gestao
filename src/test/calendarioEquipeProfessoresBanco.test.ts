import { PGlite } from "@electric-sql/pglite";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Visibilidade da tela e isolamento do ICS. Fixtures apenas em PGlite local.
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
const antesFeed: Record<string, Feed> = {};
const tokens: Record<string, string> = {};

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
  await como(admin, "INSERT INTO equipe_evento_notas(evento_id,texto) VALUES ($1,'Nota restrita')", [evOutro]);
  await como(admin, "INSERT INTO equipe_evento_combinados(evento_id,texto) VALUES ($1,'Combinado restrito')", [evOutro]);
  evCancelado = await criar("Reunião cancelada", "19", [prof]);
  await db.exec(`UPDATE equipe_eventos SET status='cancelado' WHERE id='${evCancelado}'`);
  if (F4) await db.exec(readFileSync(F4, "utf8"));
  for (const u of PAPEIS) {
    const t = (await link(u, "gerar")).token;
    if (!t) throw new Error("Token ausente");
    tokens[u] = t;
    antesFeed[u] = await feed(t);
  }
  const nova = process.env.EQ_EQUIPE_SQL ?? acha(/^\d{4}_calendario_equipe_professores\.sql$/);
  if (nova) await db.exec(readFileSync(nova, "utf8"));
}, 60_000);
afterAll(async () => { await db.close(); });

describe.sequential("Calendário completo para professores, participação e privacidade", () => {
  it("professor recebe atendimentos e eventos de toda a equipe", async () => {
    const linhas = await cal(prof, false);
    expect(linhas.map((l) => l.id).sort()).toEqual([S.treino, S.avalOutro, S.recovery, S.nutri, evProf, evOutro].sort());
    expect(linhas.find((l) => l.id === evOutro)?.meu).toBe(false);
  });
  it("criador não participante não é meu, mesmo sendo admin", async () => {
    const linhas = await cal(admin, false);
    expect(linhas.find((l) => l.id === evProf)?.meu).toBe(false);
    expect(linhas.find((l) => l.id === evOutro)?.meu).toBe(false);
  });
  it("participante e consultor continuam meus; Recovery não tem dono", async () => {
    const linhas = await cal(prof, false);
    expect(linhas.find((l) => l.id === evProf)?.meu).toBe(true);
    expect(linhas.find((l) => l.id === S.recovery)?.meu).toBe(false);
    expect((await cal(admin, false)).find((l) => l.id === S.treino)?.meu).toBe(true);
  });
  it("criador participante permanece meu", async () => {
    await db.exec(`INSERT INTO equipe_evento_participantes(evento_id,user_id) VALUES ('${evProf}','${admin}')`);
    expect((await cal(admin, false)).find((l) => l.id === evProf)?.meu).toBe(true);
    await db.exec(`DELETE FROM equipe_evento_participantes WHERE evento_id='${evProf}' AND user_id='${admin}'`);
  });
  it("grade continua opcional e cancelados não entram na tela", async () => {
    expect((await cal(prof, false)).some((l) => l.grade || l.id === evCancelado)).toBe(false);
    expect((await cal(prof, true)).some((l) => l.id === S.grade && l.grade)).toBe(true);
  });
  it("nutricionista sem papel professor mantém visibilidade limitada", async () => {
    expect((await cal(nutri, false)).map((l) => l.id).sort()).toEqual([S.nutri, S.recovery].sort());
    await db.exec(`INSERT INTO user_roles VALUES ('${nutri}','professor')`);
    expect((await cal(nutri, false)).some((l) => l.id === evOutro)).toBe(true);
    await db.exec(`DELETE FROM user_roles WHERE user_id='${nutri}' AND role='professor'`);
  });
  it("eventos, pauta, participantes, notas e combinados alheios continuam protegidos", async () => {
    for (const tabela of ["equipe_eventos", "equipe_evento_participantes", "equipe_evento_notas", "equipe_evento_combinados"]) {
      const coluna = tabela === "equipe_eventos" ? "id" : "evento_id";
      expect(await como<Lin>(outro, `SELECT * FROM ${tabela} WHERE ${coluna}=$1`, [evOutro])).toHaveLength(1);
      expect(await como<Lin>(prof, `SELECT * FROM ${tabela} WHERE ${coluna}=$1`, [evOutro])).toEqual([]);
    }
    expect(await como<{ ok: boolean }>(prof, "SELECT fn_eq_pode_ver($1,$2) AS ok", [evOutro,prof])).toEqual([{ok:false}]);
  });
  it("sincronização ICS preserva exatamente o conteúdo pessoal anterior", async () => {
    for (const u of PAPEIS) expect(await feed(tokens[u])).toEqual(antesFeed[u]);
  });
  it("aluno, anônimo e chamada interna pelo navegador continuam recusados", async () => {
    await expect(cal(aluno, false)).rejects.toThrow(/acesso negado/);
    await expect(como(null, "SELECT * FROM fn_calendario_equipe(now(),now()+interval '1 day',false)")).rejects.toThrow(/permission denied/);
    await expect(como(prof, "SELECT * FROM fn_eq_itens_do_usuario($1,now(),now()+interval '1 day',false,false,true)", [admin])).rejects.toThrow(/permission denied/);
  });
});
