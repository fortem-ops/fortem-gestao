import { PGlite } from "@electric-sql/pglite";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Fase 2 do Calendário da Equipe: eventos internos, notas, combinados, recorrência e conflitos.
// Roda só em PGlite local, nada é escrito no banco da nuvem.
const DIR = "drizzle/migrations";
const F1 = `${DIR}/0339_fn_calendario_equipe.sql`;
const F2 = process.env.EQ_SQL ?? (() => {
  const f = existsSync(DIR) ? readdirSync(DIR).find((n) => /^\d{4}_equipe_eventos\.sql$/.test(n)) : undefined;
  return f ? `${DIR}/${f}` : "";
})();
const F3 = (() => {
  const f = existsSync(DIR) ? readdirSync(DIR).find((n) => /^\d{4}_fn_calendario_equipe_criador_meu\.sql$/.test(n)) : undefined;
  return f ? `${DIR}/${f}` : "";
})();

const U = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const admin = U(1), coord = U(2), prof = U(3), outroProf = U(4), nutri = U(5), fisio = U(6), aluno = U(7), inativo = U(9);
const db = new PGlite();
let tipoReuniao = "", tipoConversa = "";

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
    INSERT INTO user_roles VALUES ('${admin}','admin'),('${coord}','coordenador'),('${prof}','professor'),('${outroProf}','professor'),
      ('${nutri}','nutricionista'),('${fisio}','fisioterapeuta'),('${aluno}','aluno'),('${inativo}','professor');
    INSERT INTO profiles VALUES ('${admin}','Admin',true),('${coord}','Coord',true),('${prof}','Prof',true),('${outroProf}','Outro',true),
      ('${nutri}','Nutri',true),('${fisio}','Fisio',true),('${inativo}','Antigo',false);
    INSERT INTO alunos VALUES ('${U(100)}','Ana');
    -- 2026-12-07 é segunda-feira
    INSERT INTO agenda_servicos VALUES
      ('${U(201)}','Treino Experimental','avulso',1,'09:00','10:00','2026-12-07',NULL,'${prof}','${admin}','${U(100)}'),
      ('${U(205)}','Recovery (Bota de Compressão)','avulso',1,'09:00','10:00','2026-12-07',NULL,'${outroProf}',NULL,'${U(100)}');`);
  await db.exec(readFileSync(F1, "utf8"));
  if (F2 && existsSync(F2)) {
    await db.exec(readFileSync(F2, "utf8"));
    if (F3 && existsSync(F3)) await db.exec(readFileSync(F3, "utf8"));
    tipoReuniao = (await db.query<{ id: string }>("SELECT id FROM equipe_evento_tipos WHERE nome='Reunião'")).rows[0].id;
    tipoConversa = (await db.query<{ id: string }>("SELECT id FROM equipe_evento_tipos WHERE nome='Conversa'")).rows[0].id;
  }
}, 30_000);
afterAll(async () => { await db.close(); });

/** Executa como usuário autenticado (RLS valendo). uid null = anônimo. */
async function como<T>(uid: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec("RESET ROLE");
  await db.query("SELECT set_config('test.uid',$1,false)", [uid ?? ""]);
  await db.exec(uid ? "SET ROLE authenticated" : "SET ROLE anon");
  try { return (await db.query<T>(sql, params)).rows; } finally { await db.exec("RESET ROLE"); }
}
const criar = (uid: string | null, o: { tipo?: string; titulo?: string; ini: string; fim: string; part: string[]; rep?: string; ate?: string | null }) =>
  como<{ id: string }>(uid, "SELECT fn_equipe_evento_criar($1,$2,$3,$4,NULL,NULL,$5::uuid[],$6,$7) AS id",
    [o.tipo ?? tipoReuniao, o.titulo ?? "Reunião", o.ini, o.fim, `{${o.part.join(",")}}`, o.rep ?? "nao", o.ate ?? null]).then((r) => r[0].id);
const editar = (uid: string, id: string, escopo: string, o: { ini: string; fim: string; part: string[]; rep?: string | null; ate?: string | null; titulo?: string }) =>
  como(uid, "SELECT fn_equipe_evento_editar($1,$2,$3,$4,$5,$6,NULL,NULL,$7::uuid[],$8,$9)",
    [id, escopo, tipoReuniao, o.titulo ?? "Reunião", o.ini, o.fim, `{${o.part.join(",")}}`, o.rep ?? null, o.ate ?? null]);
const serieDe = async (id: string) => (await db.query<{ serie_id: string }>("SELECT serie_id FROM equipe_eventos WHERE id=$1", [id])).rows[0].serie_id;
const datasSerie = async (serie: string) =>
  (await db.query<{ d: string }>("SELECT to_char(inicio AT TIME ZONE 'America/Sao_Paulo','YYYY-MM-DD HH24:MI') d FROM equipe_eventos WHERE serie_id=$1 ORDER BY inicio", [serie])).rows.map((r) => r.d);

describe.sequential("equipe_eventos (Fase 2)", () => {
  it("a migração da Fase 2 existe e cria os 4 tipos padrão", async () => {
    expect(F2 && existsSync(F2)).toBeTruthy();
    const r = await db.query<{ nome: string; cor: string; duracao_padrao_min: number }>("SELECT nome, cor, duracao_padrao_min FROM equipe_evento_tipos ORDER BY nome");
    expect(r.rows).toEqual([
      { nome: "Conversa", cor: "#9333EA", duracao_padrao_min: 30 },
      { nome: "Reunião", cor: "#64748B", duracao_padrao_min: 60 },
      { nome: "Reunião Administrativa/Comercial", cor: "#92400E", duracao_padrao_min: 60 },
      { nome: "Reunião Técnica", cor: "#4F46E5", duracao_padrao_min: 60 },
    ]);
  });

  it("professor, nutricionista e fisioterapeuta não criam evento; aluno e anônimo recusados", async () => {
    for (const u of [prof, nutri, fisio, aluno]) {
      await expect(criar(u, { ini: "2026-12-08T10:00:00-03:00", fim: "2026-12-08T11:00:00-03:00", part: [prof] })).rejects.toThrow(/Somente admin/);
    }
    await expect(criar(null, { ini: "2026-12-08T10:00:00-03:00", fim: "2026-12-08T11:00:00-03:00", part: [prof] })).rejects.toThrow(/permission denied/);
  });

  it("admin e coordenador criam; exige ao menos 1 participante ativo da equipe", async () => {
    expect(await criar(admin, { ini: "2026-12-08T10:00:00-03:00", fim: "2026-12-08T11:00:00-03:00", part: [prof] })).toBeTruthy();
    expect(await criar(coord, { ini: "2026-12-08T14:00:00-03:00", fim: "2026-12-08T15:00:00-03:00", part: [nutri] })).toBeTruthy();
    await expect(criar(admin, { ini: "2026-12-08T10:00:00-03:00", fim: "2026-12-08T11:00:00-03:00", part: [] })).rejects.toThrow(/ao menos 1/);
    await expect(criar(admin, { ini: "2026-12-08T10:00:00-03:00", fim: "2026-12-08T11:00:00-03:00", part: [inativo] })).rejects.toThrow(/equipe ativa/);
    await expect(criar(admin, { ini: "2026-12-08T10:00:00-03:00", fim: "2026-12-08T11:00:00-03:00", part: [aluno] })).rejects.toThrow(/equipe ativa/);
  });

  it("conversa aceita 2 ou mais pessoas", async () => {
    const id = await criar(admin, { tipo: tipoConversa, titulo: "Conversa", ini: "2026-12-09T10:00:00-03:00", fim: "2026-12-09T10:30:00-03:00", part: [prof, outroProf, nutri] });
    const n = await db.query("SELECT 1 FROM equipe_evento_participantes WHERE evento_id=$1", [id]);
    expect(n.rows).toHaveLength(3);
  });

  it("professor não edita, remarca nem cancela", async () => {
    const id = await criar(admin, { ini: "2026-12-10T10:00:00-03:00", fim: "2026-12-10T11:00:00-03:00", part: [prof] });
    await expect(editar(prof, id, "este", { ini: "2026-12-10T12:00:00-03:00", fim: "2026-12-10T13:00:00-03:00", part: [prof] })).rejects.toThrow(/Somente admin/);
    await expect(como(prof, "SELECT fn_equipe_evento_status($1,'cancelado')", [id])).rejects.toThrow(/Somente admin/);
    await expect(como(prof, "UPDATE equipe_eventos SET titulo='x' WHERE id=$1", [id])).rejects.toThrow(/permission denied/);
    await expect(como(prof, "INSERT INTO equipe_evento_tipos(nome) VALUES ('Gravação')")).rejects.toThrow(/row-level security/);
  });

  it("professor só vê eventos de que participa; não-participante não vê evento, notas nem combinados", async () => {
    const id = await criar(admin, { ini: "2026-12-11T10:00:00-03:00", fim: "2026-12-11T11:00:00-03:00", part: [outroProf] });
    await como(outroProf, "INSERT INTO equipe_evento_notas(evento_id, texto) VALUES ($1,'pauta ok')", [id]);
    await como(outroProf, "INSERT INTO equipe_evento_combinados(evento_id, texto, responsavel_id) VALUES ($1,'enviar planilha',$2)", [id, outroProf]);
    expect(await como(prof, "SELECT id FROM equipe_eventos WHERE id=$1", [id])).toHaveLength(0);
    expect(await como(prof, "SELECT 1 FROM equipe_evento_participantes WHERE evento_id=$1", [id])).toHaveLength(0);
    expect(await como(prof, "SELECT 1 FROM equipe_evento_notas WHERE evento_id=$1", [id])).toHaveLength(0);
    expect(await como(prof, "SELECT 1 FROM equipe_evento_combinados WHERE evento_id=$1", [id])).toHaveLength(0);
    await expect(como(prof, "INSERT INTO equipe_evento_notas(evento_id, texto) VALUES ($1,'x')", [id])).rejects.toThrow(/row-level security/);
    expect(await como(outroProf, "SELECT id FROM equipe_eventos WHERE id=$1", [id])).toHaveLength(1);
    expect(await como(coord, "SELECT 1 FROM equipe_evento_notas WHERE evento_id=$1", [id])).toHaveLength(1);
    expect(await como(aluno, "SELECT id FROM equipe_eventos WHERE id=$1", [id])).toHaveLength(0);
    await expect(como(null, "SELECT id FROM equipe_eventos")).rejects.toThrow(/permission denied/);
  });

  it("participante escreve nota (autor e hora gravados) e marca combinado como feito", async () => {
    const id = await criar(admin, { ini: "2026-12-14T10:00:00-03:00", fim: "2026-12-14T11:00:00-03:00", part: [prof] });
    await como(prof, "INSERT INTO equipe_evento_notas(evento_id, texto, editado_por) VALUES ($1,'combinamos X',$2)", [id, admin]);
    const n = await db.query<{ editado_por: string }>("SELECT editado_por FROM equipe_evento_notas WHERE evento_id=$1", [id]);
    expect(n.rows[0].editado_por).toBe(prof);
    const [c] = await como<{ id: string }>(prof, "INSERT INTO equipe_evento_combinados(evento_id, texto) VALUES ($1,'ligar') RETURNING id", [id]);
    await como(prof, "UPDATE equipe_evento_combinados SET feito=true WHERE id=$1", [c.id]);
    expect((await db.query<{ feito: boolean }>("SELECT feito FROM equipe_evento_combinados WHERE id=$1", [c.id])).rows[0].feito).toBe(true);
  });

  it("notas de evento cancelado ficam só leitura; realizado continua editável", async () => {
    const id = await criar(admin, { ini: "2026-12-15T10:00:00-03:00", fim: "2026-12-15T11:00:00-03:00", part: [prof] });
    await como(prof, "INSERT INTO equipe_evento_notas(evento_id, texto) VALUES ($1,'a')", [id]);
    await como(admin, "SELECT fn_equipe_evento_status($1,'realizado')", [id]);
    await como(prof, "UPDATE equipe_evento_notas SET texto='b' WHERE evento_id=$1", [id]);
    await como(admin, "SELECT fn_equipe_evento_status($1,'cancelado')", [id]);
    await como(prof, "UPDATE equipe_evento_notas SET texto='c' WHERE evento_id=$1", [id]);
    expect((await db.query<{ texto: string }>("SELECT texto FROM equipe_evento_notas WHERE evento_id=$1", [id])).rows[0].texto).toBe("b");
  });

  it("recorrência semanal, quinzenal e mensal geram as datas certas no horário de Brasília", async () => {
    const s = await serieDe(await criar(admin, { ini: "2026-12-07T08:00:00-03:00", fim: "2026-12-07T09:00:00-03:00", part: [prof], rep: "semanal", ate: "2026-12-28" }));
    expect(await datasSerie(s)).toEqual(["2026-12-07 08:00", "2026-12-14 08:00", "2026-12-21 08:00", "2026-12-28 08:00"]);
    const q = await serieDe(await criar(admin, { ini: "2026-12-07T07:00:00-03:00", fim: "2026-12-07T07:30:00-03:00", part: [prof], rep: "quinzenal", ate: "2027-01-05" }));
    expect(await datasSerie(q)).toEqual(["2026-12-07 07:00", "2026-12-21 07:00", "2027-01-04 07:00"]);
    const m = await serieDe(await criar(admin, { ini: "2027-01-31T18:00:00-03:00", fim: "2027-01-31T19:00:00-03:00", part: [prof], rep: "mensal", ate: "2027-05-31" }));
    expect(await datasSerie(m)).toEqual(["2027-01-31 18:00", "2027-03-31 18:00", "2027-05-31 18:00"]);
  });

  it("limite: até 52 ocorrências e 1 ano; data final obrigatória", async () => {
    const s = await serieDe(await criar(admin, { ini: "2027-01-04T06:00:00-03:00", fim: "2027-01-04T06:30:00-03:00", part: [fisio], rep: "semanal", ate: "2027-12-27" }));
    expect(await datasSerie(s)).toHaveLength(52);
    await expect(criar(admin, { ini: "2027-01-04T06:00:00-03:00", fim: "2027-01-04T06:30:00-03:00", part: [fisio], rep: "semanal", ate: "2028-01-03" })).rejects.toThrow(/52 ocorrências/);
    await expect(criar(admin, { ini: "2027-01-04T06:00:00-03:00", fim: "2027-01-04T06:30:00-03:00", part: [fisio], rep: "mensal", ate: "2028-02-01" })).rejects.toThrow(/1 ano/);
    await expect(criar(admin, { ini: "2027-01-04T06:00:00-03:00", fim: "2027-01-04T06:30:00-03:00", part: [fisio], rep: "semanal", ate: null })).rejects.toThrow(/data final/);
  });

  it("'Somente este' altera só a ocorrência; 'Este e os próximos' desloca as seguintes e preserva as anteriores", async () => {
    const primeiro = await criar(admin, { titulo: "Semanal", ini: "2027-02-01T10:00:00-03:00", fim: "2027-02-01T11:00:00-03:00", part: [prof], rep: "semanal", ate: "2027-02-22" });
    const s = await serieDe(primeiro);
    const ids = (await db.query<{ id: string }>("SELECT id FROM equipe_eventos WHERE serie_id=$1 ORDER BY inicio", [s])).rows.map((r) => r.id);
    await editar(admin, ids[1], "este", { ini: "2027-02-08T15:00:00-03:00", fim: "2027-02-08T16:00:00-03:00", part: [prof] });
    expect(await datasSerie(s)).toEqual(["2027-02-01 10:00", "2027-02-08 15:00", "2027-02-15 10:00", "2027-02-22 10:00"]);
    await editar(admin, ids[2], "proximos", { ini: "2027-02-15T11:00:00-03:00", fim: "2027-02-15T12:00:00-03:00", part: [prof, nutri], rep: "semanal", ate: "2027-02-22" });
    expect(await datasSerie(s)).toEqual(["2027-02-01 10:00", "2027-02-08 15:00", "2027-02-15 11:00", "2027-02-22 11:00"]);
    expect((await db.query("SELECT 1 FROM equipe_evento_participantes WHERE evento_id=$1", [ids[3]])).rows).toHaveLength(2);
    expect((await db.query("SELECT 1 FROM equipe_evento_participantes WHERE evento_id=$1", [ids[0]])).rows).toHaveLength(1);
    await como(admin, "SELECT fn_equipe_evento_status($1,'cancelado','proximos')", [ids[2]]);
    const st = await db.query<{ status: string }>("SELECT status FROM equipe_eventos WHERE serie_id=$1 ORDER BY inicio", [s]);
    expect(st.rows.map((r) => r.status)).toEqual(["agendado", "agendado", "cancelado", "cancelado"]);
  });

  it("mudar a repetição em 'Este e os próximos' recria sem notas e é bloqueado com notas/combinados futuros", async () => {
    const a = await criar(admin, { titulo: "Muda regra", ini: "2027-03-01T10:00:00-03:00", fim: "2027-03-01T11:00:00-03:00", part: [prof], rep: "semanal", ate: "2027-03-29" });
    await editar(admin, a, "proximos", { titulo: "Muda regra", ini: "2027-03-01T10:00:00-03:00", fim: "2027-03-01T11:00:00-03:00", part: [prof], rep: "quinzenal", ate: "2027-03-29" });
    const novoSerie = (await db.query<{ serie_id: string; serie_regra: string }>(
      "SELECT serie_id, serie_regra FROM equipe_eventos WHERE titulo = 'Muda regra' ORDER BY inicio")).rows;
    expect(novoSerie.map((r) => r.serie_regra)).toEqual(["quinzenal", "quinzenal", "quinzenal"]);

    const b = await criar(admin, { ini: "2027-04-05T10:00:00-03:00", fim: "2027-04-05T11:00:00-03:00", part: [prof], rep: "semanal", ate: "2027-04-26" });
    const sb = await serieDe(b);
    const futura = (await db.query<{ id: string }>("SELECT id FROM equipe_eventos WHERE serie_id=$1 ORDER BY inicio OFFSET 2 LIMIT 1", [sb])).rows[0].id;
    await como(prof, "INSERT INTO equipe_evento_combinados(evento_id, texto) VALUES ($1,'levar material')", [futura]);
    await expect(editar(admin, b, "proximos", { ini: "2027-04-05T10:00:00-03:00", fim: "2027-04-05T11:00:00-03:00", part: [prof], rep: "mensal", ate: "2027-06-30" }))
      .rejects.toThrow("Esta série já tem notas ou combinados em datas futuras. Para mudar a repetição, encerre esta série e crie uma nova.");
    expect(await datasSerie(sb)).toHaveLength(4);
  });

  it("conflito: avisa serviço (profissional e consultor) e evento; ignora Recovery e cancelados; não bloqueia salvar", async () => {
    const ev = await criar(admin, { titulo: "Alinhamento", ini: "2026-12-07T09:30:00-03:00", fim: "2026-12-07T10:30:00-03:00", part: [nutri] });
    const cancelado = await criar(admin, { titulo: "Cancelada", ini: "2026-12-07T09:00:00-03:00", fim: "2026-12-07T10:00:00-03:00", part: [fisio] });
    await como(admin, "SELECT fn_equipe_evento_status($1,'cancelado')", [cancelado]);
    const r = await como<{ user_id: string; origem: string; titulo: string }>(admin,
      "SELECT user_id, origem, titulo FROM fn_equipe_evento_conflitos($1,$2,$3::uuid[])",
      ["2026-12-07T09:00:00-03:00", "2026-12-07T10:00:00-03:00", `{${[prof, admin, nutri, outroProf, fisio].join(",")}}`]);
    const chave = r.map((x) => `${x.user_id}|${x.origem}|${x.titulo}`).sort();
    expect(chave).toEqual([
      `${admin}|servico|Treino Experimental · Ana`,
      `${prof}|servico|Treino Experimental · Ana`,
      `${nutri}|evento|Alinhamento`,
    ].sort());
    expect(await criar(admin, { ini: "2026-12-07T09:00:00-03:00", fim: "2026-12-07T10:00:00-03:00", part: [prof, nutri] })).toBeTruthy();
    expect(ev).toBeTruthy();
    await expect(como(prof, "SELECT * FROM fn_equipe_evento_conflitos($1,$2,$3::uuid[])", ["2026-12-07T09:00:00-03:00", "2026-12-07T10:00:00-03:00", `{${prof}}`])).rejects.toThrow(/Somente admin/);
  });

  it("combinado → tarefa: cria uma vez, com os campos certos", async () => {
    const id = await criar(admin, { titulo: "Reunião de dezembro", ini: "2026-12-16T10:00:00-03:00", fim: "2026-12-16T11:00:00-03:00", part: [prof] });
    const [c] = await como<{ id: string }>(prof, "INSERT INTO equipe_evento_combinados(evento_id, texto, responsavel_id, prazo, tarefa_id) VALUES ($1,'revisar fichas',$2,'2026-12-20',gen_random_uuid()) RETURNING id", [id, prof]);
    expect((await db.query<{ tarefa_id: string | null }>("SELECT tarefa_id FROM equipe_evento_combinados WHERE id=$1", [c.id])).rows[0].tarefa_id).toBeNull();
    const t1 = (await como<{ t: string }>(prof, "SELECT fn_equipe_combinado_criar_tarefa($1) AS t", [c.id]))[0].t;
    const t2 = (await como<{ t: string }>(admin, "SELECT fn_equipe_combinado_criar_tarefa($1) AS t", [c.id]))[0].t;
    expect(t2).toBe(t1);
    const t = await db.query<Record<string, string>>("SELECT titulo, responsavel_id, criado_por_id, to_char(data_limite,'YYYY-MM-DD') data_limite, origem, tipo_atividade, descricao FROM tarefas WHERE id=$1", [t1]);
    expect(t.rows).toHaveLength(1);
    expect(t.rows[0]).toMatchObject({ titulo: "revisar fichas", responsavel_id: prof, criado_por_id: prof, data_limite: "2026-12-20", origem: "calendario", tipo_atividade: "reuniao" });
    expect(t.rows[0].descricao).toContain("Reunião de dezembro");
    expect((await db.query("SELECT 1 FROM tarefas WHERE titulo='revisar fichas'")).rows).toHaveLength(1);
    await como(prof, "UPDATE equipe_evento_combinados SET tarefa_id=NULL WHERE id=$1", [c.id]);
    expect((await db.query<{ tarefa_id: string }>("SELECT tarefa_id FROM equipe_evento_combinados WHERE id=$1", [c.id])).rows[0].tarefa_id).toBe(t1);
    const [semResp] = await como<{ id: string }>(admin, "INSERT INTO equipe_evento_combinados(evento_id, texto) VALUES ($1,'sem dono') RETURNING id", [id]);
    await expect(como(admin, "SELECT fn_equipe_combinado_criar_tarefa($1)", [semResp.id])).rejects.toThrow(/responsável/);
    await expect(como(outroProf, "SELECT fn_equipe_combinado_criar_tarefa($1)", [c.id])).rejects.toThrow(/acesso negado/);
  });

  it("fn_calendario_equipe devolve eventos só a participantes e gestores, com 'meu' e sem cancelados", async () => {
    const id = await criar(admin, { titulo: "Só nutri", ini: "2026-12-17T10:00:00-03:00", fim: "2026-12-17T11:00:00-03:00", part: [nutri] });
    const cancel = await criar(admin, { titulo: "Cancelado", ini: "2026-12-17T12:00:00-03:00", fim: "2026-12-17T13:00:00-03:00", part: [nutri] });
    await como(admin, "SELECT fn_equipe_evento_status($1,'cancelado')", [cancel]);
    type L = { id: string; origem: string; meu: boolean; tipo: string; cor: string; participantes: string[] };
    const sel = (u: string) => como<L>(u, "SELECT * FROM fn_calendario_equipe('2026-12-17T00:00:00-03:00','2026-12-18T00:00:00-03:00') WHERE origem='evento'");
    const n = await sel(nutri);
    expect(n.map((x) => x.id)).toEqual([id]);
    expect(n[0]).toMatchObject({ meu: true, tipo: "Reunião", cor: "#64748B", participantes: [nutri] });
    expect(await sel(prof)).toHaveLength(0);
    const a = await sel(admin);
    expect(a.map((x) => x.id)).toEqual([id]);
    expect(a[0].meu).toBe(true);
    const c = await sel(coord);
    expect(c.map((x) => x.id)).toEqual([id]);
    expect(c[0].meu).toBe(false);
  });

  it("fn_calendario_equipe lê a cor do serviço da tabela de cores e mantém Recovery sem dono", async () => {
    await db.exec("UPDATE equipe_servico_cores SET cor='#111111' WHERE atividade='Treino Experimental'");
    type L = { id: string; cor: string; meu: boolean; profissional_id: string | null };
    const r = await como<L>(outroProf, "SELECT * FROM fn_calendario_equipe('2026-12-07T00:00:00-03:00','2026-12-08T00:00:00-03:00')");
    expect(r.find((x) => x.id === U(205))).toMatchObject({ meu: false, profissional_id: null, cor: "#DB2777" });
    const p = await como<L>(prof, "SELECT * FROM fn_calendario_equipe('2026-12-07T00:00:00-03:00','2026-12-08T00:00:00-03:00')");
    expect(p.find((x) => x.id === U(201))?.cor).toBe("#111111");
  });

  it("conversas anteriores: mesmo conjunto exato de pessoas, sem cancelados", async () => {
    const velha = await criar(admin, { tipo: tipoConversa, titulo: "Conversa 1", ini: "2026-11-02T10:00:00-03:00", fim: "2026-11-02T10:30:00-03:00", part: [prof, fisio] });
    await criar(admin, { tipo: tipoConversa, titulo: "Com mais gente", ini: "2026-11-03T10:00:00-03:00", fim: "2026-11-03T10:30:00-03:00", part: [prof, fisio, nutri] });
    const canc = await criar(admin, { tipo: tipoConversa, titulo: "Cancelada", ini: "2026-11-04T10:00:00-03:00", fim: "2026-11-04T10:30:00-03:00", part: [prof, fisio] });
    await como(admin, "SELECT fn_equipe_evento_status($1,'cancelado')", [canc]);
    const atual = await criar(admin, { tipo: tipoConversa, titulo: "Conversa 2", ini: "2026-11-20T10:00:00-03:00", fim: "2026-11-20T10:30:00-03:00", part: [fisio, prof] });
    const r = await como<{ id: string }>(prof, "SELECT id FROM fn_equipe_conversas_anteriores($1)", [atual]);
    expect(r.map((x) => x.id)).toEqual([velha]);
    await expect(como(nutri, "SELECT * FROM fn_equipe_conversas_anteriores($1)", [atual])).rejects.toThrow(/acesso negado/);
  });

  it("tarefas aceitam a origem 'calendario' sem perder as anteriores", async () => {
    await db.exec(`INSERT INTO tarefas(titulo, responsavel_id, criado_por_id, origem) VALUES ('t1','${prof}','${admin}','tecnico'),('t2','${prof}','${admin}','pipeline')`);
    await expect(db.exec(`INSERT INTO tarefas(titulo, responsavel_id, criado_por_id, origem) VALUES ('t3','${prof}','${admin}','outra')`)).rejects.toThrow(/tarefas_origem_check/);
  });
});
