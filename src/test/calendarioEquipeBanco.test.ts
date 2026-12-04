import { PGlite } from "@electric-sql/pglite";
import { existsSync, readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const ARQ = "drizzle/migrations/0339_fn_calendario_equipe.sql";
const U = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const admin = U(1), coord = U(2), prof = U(3), outroProf = U(4), nutri = U(5), fisio = U(6), aluno = U(7), consultor = U(8);
const db = new PGlite();

type Linha = { id: string; tipo: string; meu: boolean; grade: boolean; aluno_nome: string | null; profissional_id: string | null; inicio: Date };

beforeAll(async () => {
  await db.exec(`CREATE ROLE authenticated; CREATE ROLE anon; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
    CREATE TYPE app_role AS ENUM ('admin','coordenador','professor','nutricionista','fisioterapeuta','aluno');
    CREATE TABLE user_roles(user_id uuid, role app_role);
    CREATE TABLE profiles(user_id uuid, ativo boolean DEFAULT true);
    CREATE FUNCTION has_role(_u uuid, _r app_role) RETURNS boolean LANGUAGE sql AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=_u AND role=_r) $$;
    CREATE FUNCTION is_staff(_u uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT EXISTS(SELECT 1 FROM user_roles WHERE user_id=_u AND role IN ('admin','coordenador','professor','nutricionista','fisioterapeuta')) $$;
    CREATE TABLE alunos(id uuid PRIMARY KEY, nome text);
    CREATE TABLE agenda_servicos(id uuid PRIMARY KEY, atividade text, tipo text, dia_semana int, horario_inicio time, horario_fim time,
      data_especifica date, data_inicio date, profissional_id uuid, consultor_id uuid, aluno_id uuid);
    CREATE TABLE agenda_servicos_excecoes(id serial, agenda_id uuid, data_excecao date);
    INSERT INTO user_roles VALUES ('${admin}','admin'),('${coord}','coordenador'),('${prof}','professor'),('${outroProf}','professor'),
      ('${nutri}','nutricionista'),('${fisio}','fisioterapeuta'),('${aluno}','aluno'),('${consultor}','admin');
    INSERT INTO alunos VALUES ('${U(100)}','Ana');
    -- 2026-12-07 é segunda-feira
    INSERT INTO agenda_servicos VALUES
      ('${U(201)}','Treino Experimental','avulso',1,'07:00','08:00','2026-12-07',NULL,'${prof}','${consultor}','${U(100)}'),
      ('${U(202)}','Avaliação Funcional','avulso',1,'09:00','10:00','2026-12-07',NULL,'${outroProf}',NULL,'${U(100)}'),
      ('${U(203)}','Nutrição','avulso',1,'10:00','11:00','2026-12-07',NULL,'${nutri}',NULL,'${U(100)}'),
      ('${U(204)}','Reabilitação','avulso',1,'11:00','12:00','2026-12-07',NULL,'${fisio}',NULL,'${U(100)}'),
      ('${U(205)}','Recovery (Bota de Compressão)','avulso',1,'12:00','13:00','2026-12-07',NULL,'${prof}',NULL,'${U(100)}'),
      ('${U(301)}','Nutrição','fixo',1,'14:00','15:00',NULL,NULL,'${nutri}',NULL,NULL),
      ('${U(302)}','Recovery (Bota de Compressão)','fixo',1,'15:00','16:00',NULL,NULL,'${prof}',NULL,NULL),
      ('${U(303)}','Reabilitação','fixo',1,'16:00','17:00',NULL,'2026-12-14','${fisio}',NULL,NULL),
      ('${U(304)}','Reabilitação','avulso',1,'18:00','19:00','2026-12-07',NULL,'${fisio}',NULL,NULL);
    INSERT INTO agenda_servicos_excecoes(agenda_id,data_excecao) VALUES ('${U(301)}','2026-12-14');`);
  if (existsSync(ARQ)) await db.exec(readFileSync(ARQ, "utf8"));
}, 20_000);
afterAll(async () => { await db.close(); });

async function como(uid: string, inicio = "2026-12-07T00:00:00-03:00", fim = "2026-12-15T00:00:00-03:00", grade = false) {
  await db.query("SELECT set_config('test.uid',$1,false)", [uid]);
  const r = await db.query<Linha>("SELECT * FROM fn_calendario_equipe($1,$2,$3)", [inicio, fim, grade]);
  return r.rows;
}
const ids = (l: Linha[]) => l.map((x) => x.id).sort();

describe.sequential("fn_calendario_equipe", () => {
  it("professor vê só os próprios experimentais/avaliações + Recovery", async () => {
    expect(ids(await como(prof))).toEqual([U(201), U(205)]);
  });
  it("consultor recebe como 'meu' o agendamento em que é consultor", async () => {
    const l = await como(consultor);
    expect(l.find((x) => x.id === U(201))?.meu).toBe(true);
    expect(l.find((x) => x.id === U(202))?.meu).toBe(false);
  });
  it("nutricionista só a própria Nutrição + Recovery", async () => {
    expect(ids(await como(nutri))).toEqual([U(203), U(205)]);
  });
  it("fisioterapeuta só a própria Reabilitação + Recovery", async () => {
    expect(ids(await como(fisio))).toEqual([U(204), U(205)]);
  });
  it("todos veem Recovery com nome do aluno", async () => {
    for (const u of [prof, outroProf, nutri, fisio, admin, coord]) {
      expect((await como(u)).find((x) => x.id === U(205))?.aluno_nome).toBe("Ana");
    }
  });
  it("Recovery nunca é 'meu', nem para o profissional gravado na linha, e sai sem responsável", async () => {
    const r = (await como(prof)).find((x) => x.id === U(205));
    expect(r?.meu).toBe(false);
    expect(r?.profissional_id).toBeNull();
  });
  it("admin e coordenador veem tudo", async () => {
    expect(ids(await como(admin))).toEqual([U(201), U(202), U(203), U(204), U(205)]);
    expect(ids(await como(coord))).toEqual([U(201), U(202), U(203), U(204), U(205)]);
  });
  it("aluno e anônimo são recusados", async () => {
    await expect(como(aluno)).rejects.toThrow(/acesso negado/);
    await expect(como("")).rejects.toThrow(/acesso negado/);
  });
  it("grade: exceção remove o fixo na data, data_inicio futura respeitada, avulso sem aluno vira grade", async () => {
    const l = (await como(admin, undefined, undefined, true)).filter((x) => x.grade);
    const nutriGrade = l.filter((x) => x.id === U(301)).map((x) => x.inicio.toISOString());
    expect(nutriGrade).toEqual(["2026-12-07T17:00:00.000Z"]);
    expect(l.filter((x) => x.id === U(303)).map((x) => x.inicio.toISOString())).toEqual(["2026-12-14T19:00:00.000Z"]);
    expect(l.some((x) => x.id === U(304))).toBe(true);
  });
  it("grade de Recovery visível a todos e sem dono; grade alheia oculta", async () => {
    const l = (await como(nutri, undefined, undefined, true)).filter((x) => x.grade);
    expect(l.filter((x) => x.id === U(302)).every((x) => !x.meu && x.profissional_id === null)).toBe(true);
    expect(l.some((x) => x.id === U(302))).toBe(true);
    expect(l.some((x) => x.id === U(303) || x.id === U(304))).toBe(false);
  });
  it("fuso: 07:00 em Brasília volta como 10:00Z", async () => {
    expect((await como(admin)).find((x) => x.id === U(201))?.inicio.toISOString()).toBe("2026-12-07T10:00:00.000Z");
  });
  it("intervalo inválido é recusado", async () => {
    await expect(como(admin, "2026-12-07T00:00:00Z", "2027-03-01T00:00:00Z")).rejects.toThrow(/intervalo/);
  });
});
