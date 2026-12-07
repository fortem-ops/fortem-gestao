import { PGlite } from "@electric-sql/pglite";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

// Fase 3 do Calendário da Equipe: push de eventos e lembrete das 07:30.
// PGlite local; fn_call_edge_function é substituída e só grava as chamadas (nenhum push real).
const DIR = "drizzle/migrations";
const achar = (re: RegExp) => {
  const f = existsSync(DIR) ? readdirSync(DIR).find((n) => re.test(n)) : undefined;
  return f ? `${DIR}/${f}` : "";
};
const F1 = `${DIR}/0339_fn_calendario_equipe.sql`;
const F2 = achar(/^\d{4}_equipe_eventos\.sql$/);
const F3 = achar(/^\d{4}_fn_calendario_equipe_criador_meu\.sql$/);
const F4 = process.env.EQ_PUSH_SQL ?? achar(/^\d{4}_equipe_eventos_push\.sql$/);

const U = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const admin = U(1), coord = U(2), prof = U(3), outro = U(4), inativo = U(9);
const db = new PGlite();
let tipoTecnica = "", tipoSemPush = "";

/** Data em Brasília daqui a `dias` dias, no horário `hora`. */
function em(dias: number, hora: string): string {
  const d = new Date(Date.now() - 3 * 3600_000 + dias * 86400_000).toISOString().slice(0, 10);
  return `${d}T${hora}:00-03:00`;
}
const maisHoras = (h: number) => new Date(Date.now() + h * 3600_000).toISOString();

beforeAll(async () => {
  await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE ROLE service_role;
    CREATE SCHEMA auth; GRANT USAGE ON SCHEMA auth, public TO authenticated, anon;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
    CREATE TYPE app_role AS ENUM ('admin','coordenador','professor','nutricionista','fisioterapeuta','aluno');
    CREATE TABLE user_roles(user_id uuid, role app_role);
    CREATE TABLE profiles(user_id uuid, full_name text, ativo boolean DEFAULT true);
    CREATE FUNCTION has_role(_u uuid, _r app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=_u AND role=_r) $$;
    CREATE FUNCTION is_staff(_u uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=_u AND role IN ('admin','coordenador','professor','nutricionista','fisioterapeuta')) $$;
    CREATE TABLE alunos(id uuid PRIMARY KEY, nome text);
    CREATE TABLE agenda_servicos(id uuid PRIMARY KEY, atividade text, tipo text, dia_semana int, horario_inicio time, horario_fim time,
      data_especifica date, data_inicio date, profissional_id uuid, consultor_id uuid, aluno_id uuid);
    CREATE TABLE agenda_servicos_excecoes(id serial, agenda_id uuid, data_excecao date);
    CREATE TABLE tarefas(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), titulo text NOT NULL, descricao text, aluno_id uuid,
      responsavel_id uuid NOT NULL, criado_por_id uuid NOT NULL, prioridade text NOT NULL DEFAULT 'media', status text NOT NULL DEFAULT 'pendente',
      data_limite date, tipo_atividade text NOT NULL DEFAULT 'tarefa', origem text NOT NULL DEFAULT 'tecnico',
      CONSTRAINT tarefas_origem_check CHECK (origem = ANY (ARRAY['tecnico','pipeline'])));
    CREATE TABLE equipe_push_log(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL, gatilho text NOT NULL,
      titulo text NOT NULL, corpo text NOT NULL DEFAULT '', url text, referencia text NOT NULL, status text NOT NULL DEFAULT 'pendente',
      erro text, UNIQUE (gatilho, referencia, user_id));
    CREATE TABLE chamadas(n serial, nome text, corpo jsonb);
    GRANT INSERT ON chamadas TO authenticated; GRANT USAGE ON SEQUENCE chamadas_n_seq TO authenticated;
    CREATE FUNCTION fn_call_edge_function(p_name text, p_body jsonb) RETURNS void LANGUAGE sql AS $$ INSERT INTO chamadas(nome, corpo) VALUES (p_name, p_body) $$;
    INSERT INTO user_roles VALUES ('${admin}','admin'),('${coord}','coordenador'),('${prof}','professor'),('${outro}','professor'),('${inativo}','professor');
    INSERT INTO profiles VALUES ('${admin}','Admin',true),('${coord}','Coord',true),('${prof}','Prof',true),('${outro}','Outro',true),('${inativo}','Antigo',true);`);
  for (const f of [F1, F2, F3]) await db.exec(readFileSync(f, "utf8"));
  if (F4 && existsSync(F4)) await db.exec(readFileSync(F4, "utf8"));
  tipoTecnica = (await db.query<{ id: string }>("SELECT id FROM equipe_evento_tipos WHERE nome='Reunião Técnica'")).rows[0].id;
  tipoSemPush = (await db.query<{ id: string }>("SELECT id FROM equipe_evento_tipos WHERE nome='Conversa'")).rows[0].id;
}, 30_000);
afterAll(async () => { await db.close(); });
beforeEach(async () => { await db.exec("DELETE FROM chamadas"); });

async function como<T>(uid: string, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec("RESET ROLE");
  await db.query("SELECT set_config('test.uid',$1,false)", [uid]);
  await db.exec("SET ROLE authenticated");
  try { return (await db.query<T>(sql, params)).rows; } finally { await db.exec("RESET ROLE"); }
}
interface Opc { tipo?: string; ini: string; fim: string; part: string[]; rep?: string; ate?: string | null; push?: boolean; lembrete?: boolean; titulo?: string }
const criar = (uid: string, o: Opc) =>
  como<{ id: string }>(uid, "SELECT fn_equipe_evento_criar($1,$2,$3,$4,NULL,NULL,$5::uuid[],$6,$7,$8,$9) AS id",
    [o.tipo ?? tipoTecnica, o.titulo ?? "Planejamento", o.ini, o.fim, `{${o.part.join(",")}}`, o.rep ?? "nao", o.ate ?? null, o.push ?? true, o.lembrete ?? false])
    .then((r) => r[0].id);
const editar = (uid: string, id: string, escopo: string, o: Opc) =>
  como(uid, "SELECT fn_equipe_evento_editar($1,$2,$3,$4,$5,$6,NULL,NULL,$7::uuid[],$8,$9,$10,$11)",
    [id, escopo, o.tipo ?? tipoTecnica, o.titulo ?? "Planejamento", o.ini, o.fim, `{${o.part.join(",")}}`, o.rep ?? null, o.ate ?? null, o.push ?? true, o.lembrete ?? false]);
const status = (uid: string, id: string, s: string, escopo = "este") => como(uid, "SELECT fn_equipe_evento_status($1,$2,$3)", [id, s, escopo]);

interface Chamada { gatilho: string; referencia: string; titulo: string; corpo: string; url: string; user_ids: string[] }
const chamadas = async () =>
  (await db.query<{ nome: string; corpo: Chamada }>("SELECT nome, corpo FROM chamadas ORDER BY n")).rows.map((r) => {
    expect(r.nome).toBe("send-push-equipe");
    return { ...r.corpo, user_ids: [...r.corpo.user_ids].sort() };
  });
const tipoMsg = (c: Chamada) => c.referencia.split(":")[2];

describe.sequential("Calendário da Equipe — Fase 3 (push)", () => {
  it("a migração da Fase 3 existe", () => { expect(F4 && existsSync(F4)).toBeTruthy(); });

  it("criar avisa os participantes, nunca quem criou", async () => {
    await criar(admin, { ini: em(3, "09:00"), fim: em(3, "10:00"), part: [admin, prof, outro] });
    const c = await chamadas();
    expect(c).toHaveLength(1);
    expect(c[0].user_ids).toEqual([prof, outro].sort());
    expect(c[0].gatilho).toBe("calendario_evento");
    expect(c[0].titulo).toMatch(/^Nova Reunião Técnica: \S{3} \d{2}\/\d{2}, 09:00–10:00$/);
    expect(c[0].url).toBe(`/calendario-equipe?visao=dia&data=${em(3, "09:00").slice(0, 10)}`);
  });

  it("avisar_push=false ou tipo com envia_push=false não avisa", async () => {
    await criar(admin, { ini: em(3, "11:00"), fim: em(3, "12:00"), part: [prof], push: false });
    await db.exec(`UPDATE equipe_evento_tipos SET envia_push=false WHERE id='${tipoSemPush}'`);
    await criar(admin, { tipo: tipoSemPush, ini: em(3, "11:00"), fim: em(3, "12:00"), part: [prof] });
    await db.exec(`UPDATE equipe_evento_tipos SET envia_push=true WHERE id='${tipoSemPush}'`);
    expect(await chamadas()).toHaveLength(0);
  });

  it("edição só de título não avisa; remarcação avisa os mantidos", async () => {
    const id = await criar(admin, { ini: em(4, "09:00"), fim: em(4, "10:00"), part: [prof, outro] });
    await db.exec("DELETE FROM chamadas");
    await editar(admin, id, "este", { titulo: "Outro título", ini: em(4, "09:00"), fim: em(4, "10:00"), part: [prof, outro] });
    expect(await chamadas()).toHaveLength(0);
    await editar(admin, id, "este", { ini: em(5, "15:00"), fim: em(5, "16:00"), part: [prof, outro] });
    const c = await chamadas();
    expect(c).toHaveLength(1);
    expect(tipoMsg(c[0])).toBe("remarcado");
    expect(c[0].titulo).toMatch(/^Reunião Técnica remarcada: \S{3} \d{2}\/\d{2}, 15:00$/);
    expect(c[0].corpo).toMatch(/^Antes: \S{3} \d{2}\/\d{2}, 09:00/);
  });

  it("adicionado recebe criado e removido recebe 'cancelada para você'", async () => {
    const id = await criar(admin, { ini: em(4, "13:00"), fim: em(4, "14:00"), part: [prof] });
    await db.exec("DELETE FROM chamadas");
    await editar(admin, id, "este", { ini: em(4, "13:00"), fim: em(4, "14:00"), part: [outro] });
    const c = await chamadas();
    expect(c.map((x) => [tipoMsg(x), x.user_ids[0]]).sort()).toEqual([["criado", outro], ["removido", prof]].sort());
    expect(c.find((x) => tipoMsg(x) === "removido")!.titulo).toMatch(/^Reunião Técnica cancelada para você: /);
  });

  it("cancelar avisa todos menos quem cancelou; realizado não avisa", async () => {
    const id = await criar(admin, { ini: em(5, "09:00"), fim: em(5, "10:00"), part: [admin, prof] });
    const id2 = await criar(admin, { ini: em(5, "11:00"), fim: em(5, "12:00"), part: [prof] });
    await db.exec("DELETE FROM chamadas");
    await status(coord, id, "cancelado");
    await status(admin, id2, "realizado");
    const c = await chamadas();
    expect(c).toHaveLength(1);
    expect(c[0].user_ids).toEqual([admin, prof].sort());
    expect(c[0].titulo).toMatch(/^Reunião Técnica cancelada: \S{3} \d{2}\/\d{2}, 09:00$/);
  });

  it("série: um aviso ao criar, ao editar 'este e os próximos', ao recriar e ao cancelar os próximos", async () => {
    const ate = em(300, "00:00").slice(0, 10);
    const id = await criar(admin, { ini: em(7, "08:00"), fim: em(7, "09:00"), part: [prof, outro], rep: "semanal", ate });
    let c = await chamadas();
    expect(c).toHaveLength(1);
    expect(c[0].titulo).toMatch(/^Nova Reunião Técnica — (toda|todo) \S+, de \d{2}\/\d{2} a \d{2}\/\d{2}\/\d{4}$/);
    const ids = (await db.query<{ id: string }>("SELECT id FROM equipe_eventos WHERE serie_id=(SELECT serie_id FROM equipe_eventos WHERE id=$1) ORDER BY inicio", [id])).rows;
    await db.exec("DELETE FROM chamadas");
    await editar(admin, ids[1].id, "proximos", { ini: em(14, "10:00"), fim: em(14, "11:00"), part: [prof, outro] });
    expect(await chamadas()).toHaveLength(1);
    await db.exec("DELETE FROM chamadas");
    const novo = await como<{ r: string }>(admin, "SELECT fn_equipe_evento_editar($1,'proximos',$2,'Planejamento',$3,$4,NULL,NULL,$5::uuid[],'quinzenal',$6,true,false) AS r",
      [ids[1].id, tipoTecnica, em(14, "10:00"), em(14, "11:00"), `{${prof},${outro}}`, ate]);
    c = await chamadas();
    expect(c).toHaveLength(1);
    expect(c[0].titulo).toMatch(/remarcada — a cada 2 semanas/);
    await db.exec("DELETE FROM chamadas");
    await status(admin, novo[0].r, "cancelado", "proximos");
    c = await chamadas();
    expect(c).toHaveLength(1);
    expect(c[0].titulo).toMatch(/^Reunião Técnica cancelada — .*a partir de \d{2}\/\d{2}$/);
  });

  it("reprocessar o mesmo aviso não duplica (referência única por ação)", async () => {
    await criar(admin, { ini: em(6, "09:00"), fim: em(6, "10:00"), part: [prof] });
    const [c] = await chamadas();
    const ins = "INSERT INTO equipe_push_log(user_id,gatilho,titulo,referencia) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING id";
    expect((await db.query(ins, [prof, c.gatilho, c.titulo, c.referencia])).rows).toHaveLength(1);
    expect((await db.query(ins, [prof, c.gatilho, c.titulo, c.referencia])).rows).toHaveLength(0);
  });

  it("nova ação substitui o aviso ainda pendente do mesmo evento", async () => {
    const id = await criar(admin, { ini: em(8, "09:00"), fim: em(8, "10:00"), part: [prof] });
    const [c] = await chamadas();
    await db.query("INSERT INTO equipe_push_log(user_id,gatilho,titulo,referencia) VALUES ($1,$2,$3,$4)", [prof, c.gatilho, c.titulo, c.referencia]);
    await editar(admin, id, "este", { ini: em(9, "09:00"), fim: em(9, "10:00"), part: [prof] });
    const r = await db.query<{ status: string; erro: string }>("SELECT status, erro FROM equipe_push_log WHERE referencia=$1", [c.referencia]);
    expect(r.rows[0]).toEqual({ status: "falha", erro: "substituido" });
  });

  it("criar, remarcar ou cancelar com início nas próximas 24 h é urgente; em 3 dias não", async () => {
    const perto = await criar(admin, { ini: maisHoras(3), fim: maisHoras(4), part: [prof] });
    const longe = await criar(admin, { ini: em(3, "16:00"), fim: em(3, "17:00"), part: [prof] });
    let c = await chamadas();
    expect(c.map((x) => x.gatilho)).toEqual(["calendario_evento_urgente", "calendario_evento"]);
    await db.exec("DELETE FROM chamadas");
    await editar(admin, longe, "este", { ini: maisHoras(5), fim: maisHoras(6), part: [prof] });
    await status(admin, perto, "cancelado");
    c = await chamadas();
    expect(c.map((x) => x.gatilho)).toEqual(["calendario_evento_urgente", "calendario_evento_urgente"]);
  });

  it("evento já encerrado não gera aviso", async () => {
    const id = await criar(admin, { ini: em(-2, "09:00"), fim: em(-2, "10:00"), part: [prof] });
    await status(admin, id, "cancelado");
    expect(await chamadas()).toHaveLength(0);
  });

  it("lembrete: só eventos de hoje com incluir_lembrete, não cancelados, para participantes ativos; sem duplicar", async () => {
    await db.exec(`UPDATE profiles SET ativo=false WHERE user_id='${inativo}'`);
    await db.exec("UPDATE equipe_eventos SET incluir_lembrete=false");
    await criar(admin, { titulo: "Alinhamento", ini: em(0, "23:00"), fim: em(0, "23:30"), part: [prof, admin], lembrete: true, push: false });
    const canc = await criar(admin, { titulo: "Cancelada", ini: em(0, "22:00"), fim: em(0, "22:30"), part: [prof], lembrete: true, push: false });
    await status(admin, canc, "cancelado");
    await criar(admin, { titulo: "Sem lembrete", ini: em(0, "21:00"), fim: em(0, "21:30"), part: [prof], push: false });
    await criar(admin, { titulo: "Amanhã", ini: em(1, "08:00"), fim: em(1, "09:00"), part: [prof], lembrete: true, push: false });
    await db.exec(`INSERT INTO equipe_evento_participantes SELECT id, '${inativo}' FROM equipe_eventos WHERE titulo='Alinhamento'`);
    await db.exec("DELETE FROM chamadas");
    const n = (await db.query<{ n: number }>("SELECT fn_equipe_lembrete_dia() AS n")).rows[0].n;
    expect(n).toBe(2);
    const c = await chamadas();
    expect(c.map((x) => x.user_ids[0]).sort()).toEqual([admin, prof].sort());
    for (const x of c) {
      expect(x.gatilho).toBe("calendario_lembrete");
      expect(x.titulo).toBe("Sua agenda interna de hoje");
      expect(x.corpo).toBe("23:00 Alinhamento");
      expect(x.referencia).toBe(`lembrete:${em(0, "00:00").slice(0, 10)}`);
    }
  });

  it("Recovery não gera push do calendário", async () => {
    await db.exec(`INSERT INTO agenda_servicos VALUES ('${U(300)}','Recovery (Bota de Compressão)','avulso',1,'09:00','10:00',current_date,NULL,'${prof}',NULL,NULL);
      UPDATE agenda_servicos SET horario_inicio='10:00' WHERE id='${U(300)}'`);
    expect(await chamadas()).toHaveLength(0);
  });
});
