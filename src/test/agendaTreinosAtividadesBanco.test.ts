import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";

const MIGRACAO = "drizzle/migrations/0351_agenda_treinos_atividades_exclusao.sql";
const migracao = readFileSync(MIGRACAO, "utf8");

const ADMIN = "00000000-0000-0000-0000-000000000001";
const PROFESSOR = "00000000-0000-0000-0000-000000000002";
const U_ANA = "00000000-0000-0000-0000-000000000011";
const U_BIA = "00000000-0000-0000-0000-000000000012";
const U_CAIO = "00000000-0000-0000-0000-000000000013";
const ANA = "00000000-0000-0000-0000-000000000101";
const BIA = "00000000-0000-0000-0000-000000000102";
const CAIO = "00000000-0000-0000-0000-000000000103";
const CICLO_ANA = "00000000-0000-0000-0000-000000000201";
const CICLO_BIA = "00000000-0000-0000-0000-000000000202";
const CICLO_CAIO = "00000000-0000-0000-0000-000000000203";

const db = new PGlite();

type Retorno = { ok: boolean; erro?: string; livre?: boolean; [k: string]: unknown };

/** Próxima data (a partir de amanhã) que cai no dia da semana pedido, mais `semanas` semanas. */
function proxima(diaSemana: number, semanas = 0): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + 1);
  while (d.getDay() !== diaSemana) d.setDate(d.getDate() + 1);
  d.setDate(d.getDate() + semanas * 7);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
function diaAnterior(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() - 1);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

async function como(uid: string) {
  await db.query("SELECT set_config('test.uid', $1, false)", [uid]);
}
async function um<T>(sql: string, params: unknown[] = []): Promise<T> {
  const r = await db.query<T>(sql, params);
  return r.rows[0];
}
async function rpc(sql: string, params: unknown[]): Promise<Retorno> {
  const r = await um<{ r: Retorno }>(`SELECT ${sql} AS r`, params);
  return r.r;
}
async function criarSlot(campos: Record<string, unknown>): Promise<string> {
  const base: Record<string, unknown> = {
    dia_semana: 1, horario_inicio: "07:00", horario_fim: "08:00", capacidade_maxima: 8, modalidade: "treino",
    ...campos,
  };
  const cols = Object.keys(base);
  const r = await um<{ id: string }>(
    `INSERT INTO treino_slots (${cols.join(",")}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(",")}) RETURNING id`,
    cols.map((c) => base[c]),
  );
  return r.id;
}
const agendarPortal = (uid: string, slot: string, data: string) =>
  como(uid).then(() => rpc("fn_agendar_treino($1::uuid, $2::date)", [slot, data]));
const agendarEquipe = (slot: string, data: string, aluno: string) =>
  como(ADMIN).then(() => rpc("fn_agendar_treino_equipe($1::uuid, $2::date, $3::uuid, true, NULL)", [slot, data, aluno]));
const excluir = (uid: string, slot: string, data: string | null, escopo: string, previa: boolean) =>
  como(uid).then(() => rpc("fn_staff_excluir_horario_treino($1::uuid, $2::date, $3, $4)", [slot, data, escopo, previa]));
const usados = async (ciclo: string) =>
  (await um<{ creditos_usados: number }>("SELECT creditos_usados FROM ciclos_credito WHERE id = $1", [ciclo])).creditos_usados;

beforeAll(async () => {
  await db.exec(`
    CREATE ROLE authenticated; CREATE ROLE anon; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$
      SELECT nullif(current_setting('test.uid', true), '')::uuid $$;

    CREATE TABLE user_roles (user_id uuid NOT NULL, role text NOT NULL);
    CREATE FUNCTION has_role(_user_id uuid, _role text) RETURNS boolean LANGUAGE sql STABLE AS $$
      SELECT EXISTS (SELECT 1 FROM user_roles WHERE user_id = _user_id AND role = _role) $$;

    CREATE TABLE alunos (id uuid PRIMARY KEY, user_id uuid, nome text, status text DEFAULT 'ativo', is_equipe boolean DEFAULT false);
    CREATE TABLE planos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), aluno_id uuid, tipo text, data_fim date);
    CREATE TABLE contratos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), aluno_id uuid, status text DEFAULT 'ativo', plano_tipo text);
    CREATE TABLE ciclos_credito (
      id uuid PRIMARY KEY, contrato_id uuid, status text DEFAULT 'ativo', data_fim date,
      creditos_liberados int NOT NULL, creditos_usados int NOT NULL DEFAULT 0, created_at timestamptz DEFAULT now());
    CREATE TABLE agenda_servicos (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), aluno_id uuid, atividade text);
    CREATE TABLE audit_log (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), tabela text NOT NULL, registro_id text,
      operacao text NOT NULL, user_id uuid, dados_antes jsonb, dados_depois jsonb, created_at timestamptz DEFAULT now());

    CREATE TABLE treino_slots (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), dia_semana smallint NOT NULL,
      horario_inicio time NOT NULL, horario_fim time NOT NULL, capacidade_maxima smallint NOT NULL DEFAULT 8,
      instrutor_id uuid, ativo boolean NOT NULL DEFAULT true, observacoes text,
      modalidade text NOT NULL DEFAULT 'treino', created_by uuid,
      created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now(),
      CONSTRAINT treino_slots_dia_horario_modalidade_key UNIQUE (dia_semana, horario_inicio, modalidade));
    CREATE TABLE treino_slot_excecoes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slot_id uuid NOT NULL REFERENCES treino_slots(id),
      data date NOT NULL, horario_inicio time NOT NULL, horario_fim time NOT NULL, capacidade_maxima smallint NOT NULL,
      instrutor_id uuid, modalidade text NOT NULL DEFAULT 'treino', observacoes text, created_by uuid,
      created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now(), UNIQUE (slot_id, data));
    CREATE TABLE treino_agendamentos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), aluno_id uuid NOT NULL, slot_id uuid NOT NULL, data date NOT NULL,
      horario_inicio time NOT NULL, horario_fim time NOT NULL, status text NOT NULL DEFAULT 'agendado', ciclo_id uuid,
      credito_debitado boolean NOT NULL DEFAULT false, cancelado_em timestamptz, cancelado_por text,
      credito_estornado boolean NOT NULL DEFAULT false, observacoes text, created_by uuid, agenda_servico_id uuid,
      created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());
    CREATE TABLE treino_horarios_fixos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), aluno_id uuid NOT NULL, slot_id uuid NOT NULL, dia_semana smallint NOT NULL,
      horario_inicio time NOT NULL, horario_fim time NOT NULL, ativo boolean NOT NULL DEFAULT true, pausado_ate date,
      updated_at timestamptz DEFAULT now());
    CREATE TABLE portal_fila_espera (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), aluno_id uuid NOT NULL, tipo text NOT NULL, slot_id uuid,
      data date NOT NULL, horario_inicio time NOT NULL, horario_fim time NOT NULL, atividade text NOT NULL,
      profissional_id uuid, status text NOT NULL DEFAULT 'ativo', created_at timestamptz DEFAULT now(), updated_at timestamptz DEFAULT now());

    CREATE TABLE _edge_calls (nome text, corpo jsonb);
    CREATE TABLE _vagas_avisadas (slot_id uuid, data date);
    CREATE FUNCTION fn_call_edge_function(p_name text, p_body jsonb) RETURNS void LANGUAGE sql AS $$
      INSERT INTO _edge_calls VALUES (p_name, p_body) $$;
    CREATE FUNCTION fn_fila_espera_notificar_vaga(p_tipo text, p_slot_id uuid, p_profissional_id uuid, p_data date, p_horario_inicio time, p_liberacao_id text)
      RETURNS integer LANGUAGE plpgsql AS $$ BEGIN INSERT INTO _vagas_avisadas VALUES (p_slot_id, p_data); RETURN 1; END $$;
    CREATE FUNCTION fn_fila_espera_encerrar_expiradas(p_aluno_id uuid) RETURNS integer LANGUAGE sql AS $$ SELECT 0 $$;
    CREATE FUNCTION fn_current_aluno_id() RETURNS uuid LANGUAGE sql STABLE AS $$
      SELECT id FROM alunos WHERE user_id = auth.uid() LIMIT 1 $$;
    CREATE FUNCTION fn_aluno_somente_online(p_aluno_id uuid) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT false $$;
    CREATE FUNCTION fn_tem_plano_corrida(p_aluno_id uuid, p_data date) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT false $$;
    CREATE FUNCTION fn_aluno_eh_livre(p_aluno_id uuid) RETURNS boolean LANGUAGE sql STABLE AS $$ SELECT false $$;
    CREATE FUNCTION fn_plano_principal_ativo(p_aluno_id uuid) RETURNS planos LANGUAGE sql STABLE AS $$
      SELECT * FROM planos WHERE aluno_id = p_aluno_id LIMIT 1 $$;

    -- Remoção individual já existente em produção (não é alterada pela migração)
    CREATE FUNCTION fn_staff_excluir_treino_agendamento(p_agendamento_id uuid, p_estornar boolean DEFAULT true)
     RETURNS jsonb LANGUAGE plpgsql AS $f$
    DECLARE _ag treino_agendamentos%ROWTYPE; _reposto boolean := false;
    BEGIN
      IF NOT (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'coordenador')) THEN
        RETURN jsonb_build_object('ok', false, 'erro', 'sem_permissao');
      END IF;
      SELECT * INTO _ag FROM treino_agendamentos WHERE id = p_agendamento_id;
      IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'erro', 'nao_encontrado'); END IF;
      IF COALESCE(p_estornar, true) AND _ag.credito_debitado AND _ag.ciclo_id IS NOT NULL
         AND NOT COALESCE(_ag.credito_estornado, false) THEN
        UPDATE ciclos_credito SET creditos_usados = GREATEST(0, creditos_usados - 1) WHERE id = _ag.ciclo_id;
        _reposto := true;
      END IF;
      UPDATE treino_agendamentos SET status = 'cancelado', cancelado_em = now(), cancelado_por = 'staff',
        credito_estornado = COALESCE(_ag.credito_estornado, false) OR _reposto
      WHERE id = p_agendamento_id;
      IF _ag.agenda_servico_id IS NOT NULL THEN DELETE FROM agenda_servicos WHERE id = _ag.agenda_servico_id; END IF;
      RETURN jsonb_build_object('ok', true, 'credito_estornado', _reposto);
    END $f$;
  `);

  await db.exec(migracao);

  await db.exec(`
    CREATE TRIGGER trg_fila_espera_treino_agendamento AFTER INSERT OR DELETE OR UPDATE ON treino_agendamentos
      FOR EACH ROW EXECUTE FUNCTION trg_fila_espera_treino_agendamento();
    CREATE TRIGGER trg_fila_espera_treino_slot AFTER UPDATE ON treino_slots
      FOR EACH ROW EXECUTE FUNCTION trg_fila_espera_treino_slot();
    CREATE TRIGGER trg_fila_espera_treino_slot_excecao AFTER INSERT OR UPDATE ON treino_slot_excecoes
      FOR EACH ROW EXECUTE FUNCTION trg_fila_espera_treino_slot_excecao();

    INSERT INTO user_roles VALUES ('${ADMIN}', 'admin'), ('${PROFESSOR}', 'professor');
    INSERT INTO alunos (id, user_id, nome) VALUES
      ('${ANA}', '${U_ANA}', 'Ana'), ('${BIA}', '${U_BIA}', 'Bia'), ('${CAIO}', '${U_CAIO}', 'Caio');
    INSERT INTO planos (aluno_id, tipo, data_fim) VALUES
      ('${ANA}', 'Power', CURRENT_DATE + 365), ('${BIA}', 'Power', CURRENT_DATE + 365), ('${CAIO}', 'Power', CURRENT_DATE + 365);
    WITH c AS (
      INSERT INTO contratos (aluno_id, plano_tipo) VALUES ('${ANA}', 'power'), ('${BIA}', 'power'), ('${CAIO}', 'power')
      RETURNING id, aluno_id)
    INSERT INTO ciclos_credito (id, contrato_id, creditos_liberados)
    SELECT CASE aluno_id WHEN '${ANA}' THEN '${CICLO_ANA}'::uuid WHEN '${BIA}' THEN '${CICLO_BIA}'::uuid ELSE '${CICLO_CAIO}'::uuid END, id, 50
    FROM c;
  `);
}, 60_000);

describe("Agenda de Treinos — forma de cobrança da atividade", () => {
  it("horários existentes continuam usando crédito de treino", async () => {
    const slot = await criarSlot({ dia_semana: 1, horario_inicio: "06:00", horario_fim: "07:00" });
    const cob = await um<{ cobranca: string }>("SELECT cobranca FROM treino_slots WHERE id = $1", [slot]);
    expect(cob.cobranca).toBe("creditos");

    const antes = await usados(CICLO_ANA);
    const r = await agendarPortal(U_ANA, slot, proxima(1));
    expect(r.ok).toBe(true);
    expect(await usados(CICLO_ANA)).toBe(antes + 1);
  });

  it("atividade livre não desconta crédito e não conta no limite de um treino por dia", async () => {
    const data = proxima(2);
    const livre = await criarSlot({ dia_semana: 2, horario_inicio: "09:00", horario_fim: "10:00", cobranca: "livre", nome_atividade: "Aulão de Mobilidade" });
    const normal = await criarSlot({ dia_semana: 2, horario_inicio: "18:00", horario_fim: "19:00" });
    const outro = await criarSlot({ dia_semana: 2, horario_inicio: "19:00", horario_fim: "20:00" });

    const antes = await usados(CICLO_ANA);
    const r1 = await agendarPortal(U_ANA, livre, data);
    expect(r1).toMatchObject({ ok: true, livre: true });
    expect(await usados(CICLO_ANA)).toBe(antes);

    const r2 = await agendarPortal(U_ANA, normal, data);
    expect(r2.ok).toBe(true);
    expect(await usados(CICLO_ANA)).toBe(antes + 1);

    // O limite de um treino por dia segue valendo entre horários que usam crédito
    expect(await agendarPortal(U_ANA, outro, data)).toMatchObject({ ok: false, erro: "ja_agendado_neste_dia" });
    // E a mesma atividade livre não é marcada duas vezes
    expect(await agendarPortal(U_ANA, livre, data)).toMatchObject({ ok: false, erro: "ja_agendado_neste_horario" });

    // Pela equipe a atividade livre também não desconta crédito
    const antesBia = await usados(CICLO_BIA);
    expect(await agendarEquipe(livre, data, BIA)).toMatchObject({ ok: true, credito_debitado: false });
    expect(await usados(CICLO_BIA)).toBe(antesBia);
  });

  it("venda avulsa recusa marcação direta pelo portal, pela equipe e pela fila", async () => {
    const data = proxima(3);
    const slot = await criarSlot({ dia_semana: 3, horario_inicio: "10:00", horario_fim: "11:00", cobranca: "venda_avulsa", valor_avulso: 40 });
    expect(await agendarPortal(U_ANA, slot, data)).toMatchObject({ ok: false, erro: "pagamento_obrigatorio" });
    expect(await agendarEquipe(slot, data, ANA)).toMatchObject({ ok: false, erro: "pagamento_obrigatorio" });
    await como(U_ANA);
    expect(await rpc("fn_fila_espera_entrar_treino($1::uuid, $2::date)", [slot, data])).toMatchObject({ ok: false, erro: "pagamento_obrigatorio" });
    const n = await um<{ n: number }>("SELECT count(*)::int AS n FROM treino_agendamentos WHERE slot_id = $1", [slot]);
    expect(n.n).toBe(0);
  });

  it("valida os dados da atividade ao salvar", async () => {
    await expect(criarSlot({ dia_semana: 3, horario_inicio: "11:00", horario_fim: "12:00", cobranca: "venda_avulsa" }))
      .rejects.toThrow(/valor por aluno/);
    await expect(criarSlot({ dia_semana: 3, horario_inicio: "11:00", horario_fim: "12:00", cobranca: "venda_avulsa", valor_avulso: 0 }))
      .rejects.toThrow(/valor por aluno/);
    await expect(criarSlot({ dia_semana: 3, horario_inicio: "11:00", horario_fim: "12:00", modalidade: "corrida", cobranca: "livre" }))
      .rejects.toThrow(/Corrida/);
    await expect(criarSlot({ dia_semana: 3, horario_inicio: "11:00", horario_fim: "12:00", data_unica: proxima(4) }))
      .rejects.toThrow(/dia da semana/);
    // Valor é descartado quando a atividade não é venda avulsa
    const slot = await criarSlot({ dia_semana: 3, horario_inicio: "11:00", horario_fim: "12:00", cobranca: "livre", valor_avulso: 30 });
    const v = await um<{ valor_avulso: string | null }>("SELECT valor_avulso FROM treino_slots WHERE id = $1", [slot]);
    expect(v.valor_avulso).toBeNull();
  });
});

describe("Agenda de Treinos — atividade avulsa (um único dia)", () => {
  it("só aceita marcação na própria data", async () => {
    const data = proxima(6, 1);
    const slot = await criarSlot({ dia_semana: 6, horario_inicio: "09:00", horario_fim: "10:30", data_unica: data, cobranca: "livre", nome_atividade: "Treino na Orla" });
    const semanaSeguinte = proxima(6, 2);
    const semanaAnterior = proxima(6, 0);

    expect(await agendarPortal(U_ANA, slot, semanaSeguinte)).toMatchObject({ ok: false, erro: "horario_indisponivel" });
    expect(await agendarPortal(U_ANA, slot, semanaAnterior)).toMatchObject({ ok: false, erro: "horario_indisponivel" });
    expect(await agendarEquipe(slot, semanaSeguinte, BIA)).toMatchObject({ ok: false, erro: "horario_indisponivel" });
    expect(await agendarPortal(U_ANA, slot, data)).toMatchObject({ ok: true });

    // Não impede um horário semanal no mesmo dia e hora
    await expect(criarSlot({ dia_semana: 6, horario_inicio: "09:00", horario_fim: "10:00" })).resolves.toBeTruthy();
  });
});

describe("Agenda de Treinos — excluir horário", () => {
  it("só admin e coordenador excluem; data passada e escopo inválido são recusados", async () => {
    const slot = await criarSlot({ dia_semana: 4, horario_inicio: "06:00", horario_fim: "07:00" });
    const data = proxima(4);
    expect(await excluir(PROFESSOR, slot, data, "dia", false)).toMatchObject({ ok: false, erro: "sem_permissao" });
    expect(await excluir(U_ANA, slot, data, "proximos", false)).toMatchObject({ ok: false, erro: "sem_permissao" });
    expect(await excluir(ADMIN, slot, "2020-01-02", "dia", false)).toMatchObject({ ok: false, erro: "data_passada" });
    expect(await excluir(ADMIN, slot, data, "tudo", false)).toMatchObject({ ok: false, erro: "escopo_invalido" });
    expect(await excluir(ADMIN, slot, proxima(5), "dia", false)).toMatchObject({ ok: false, erro: "dia_invalido" });
    const s = await um<{ data_fim: string | null }>("SELECT data_fim FROM treino_slots WHERE id = $1", [slot]);
    expect(s.data_fim).toBeNull();
  });

  it("'somente neste dia' cancela só aquela data, devolve o crédito, avisa o aluno e fecha a fila", async () => {
    const slot = await criarSlot({ dia_semana: 4, horario_inicio: "07:00", horario_fim: "08:00", capacidade_maxima: 2 });
    const d1 = proxima(4);
    const d2 = proxima(4, 1);
    const antesBia = await usados(CICLO_BIA);
    const antesCaio = await usados(CICLO_CAIO);
    expect((await agendarPortal(U_BIA, slot, d1)).ok).toBe(true);
    expect((await agendarPortal(U_CAIO, slot, d1)).ok).toBe(true);
    expect((await agendarPortal(U_BIA, slot, d2)).ok).toBe(true);
    await como(U_ANA);
    expect((await rpc("fn_fila_espera_entrar_treino($1::uuid, $2::date)", [slot, d1])).ok).toBe(true);
    await db.exec("DELETE FROM _edge_calls; DELETE FROM _vagas_avisadas;");

    // Prévia mostra o impacto e não altera nada
    expect(await excluir(ADMIN, slot, d1, "dia", true)).toMatchObject({
      ok: true, previa: true, agendamentos: 2, alunos: 2, com_credito: 2, fila: 1, fixos: 0,
    });
    const ativos = await um<{ n: number }>(
      "SELECT count(*)::int AS n FROM treino_agendamentos WHERE slot_id = $1 AND status = 'agendado'", [slot]);
    expect(ativos.n).toBe(3);

    expect(await excluir(ADMIN, slot, d1, "dia", false)).toMatchObject({
      ok: true, previa: false, agendamentos: 2, alunos: 2, creditos_devolvidos: 2, fila: 1,
    });

    const porData = await db.query<{ data: string; status: string; credito_estornado: boolean }>(
      "SELECT data::text AS data, status, credito_estornado FROM treino_agendamentos WHERE slot_id = $1 ORDER BY data, aluno_id", [slot]);
    expect(porData.rows.filter((r) => r.data === d1).map((r) => [r.status, r.credito_estornado])).toEqual([
      ["cancelado", true], ["cancelado", true],
    ]);
    expect(porData.rows.filter((r) => r.data === d2).map((r) => r.status)).toEqual(["agendado"]);
    expect(await usados(CICLO_BIA)).toBe(antesBia + 1); // só o da semana seguinte continua debitado
    expect(await usados(CICLO_CAIO)).toBe(antesCaio);

    // Fila encerrada sem aviso de "vaga liberada"
    const fila = await um<{ status: string }>("SELECT status FROM portal_fila_espera WHERE slot_id = $1 AND data = $2", [slot, d1]);
    expect(fila.status).toBe("encerrado");
    expect((await um<{ n: number }>("SELECT count(*)::int AS n FROM _vagas_avisadas")).n).toBe(0);

    // Um aviso por aluno afetado, em "você", sem exclamação
    const avisos = await db.query<{ corpo: { aluno_id: string; title: string; body: string; gatilho: string } }>(
      "SELECT corpo FROM _edge_calls WHERE nome = 'send-push-notification'");
    expect(avisos.rows.map((a) => a.corpo.aluno_id).sort()).toEqual([BIA, CAIO].sort());
    for (const a of avisos.rows) {
      expect(a.corpo.title).toBe("Horário cancelado");
      expect(a.corpo.gatilho).toBe("horario_excluido");
      expect(a.corpo.body).toContain("Seu crédito foi devolvido.");
      expect(a.corpo.body).not.toContain("!");
    }

    // A data excluída não aceita mais marcação nem fila; as outras semanas seguem normais
    expect(await agendarPortal(U_ANA, slot, d1)).toMatchObject({ ok: false, erro: "horario_indisponivel" });
    expect(await agendarEquipe(slot, d1, ANA)).toMatchObject({ ok: false, erro: "horario_indisponivel" });
    await como(U_ANA);
    expect(await rpc("fn_fila_espera_entrar_treino($1::uuid, $2::date)", [slot, d1])).toMatchObject({ ok: false, erro: "horario_indisponivel" });
    expect(await agendarPortal(U_CAIO, slot, d2)).toMatchObject({ ok: true });

    const log = await um<{ n: number }>(
      "SELECT count(*)::int AS n FROM audit_log WHERE tabela = 'treino_slots' AND registro_id = $1 AND operacao = 'delete'", [slot]);
    expect(log.n).toBe(1);
  });

  it("'este e os próximos' encerra o horário, cancela as marcações futuras, remove horários fixos e preserva o histórico", async () => {
    const slot = await criarSlot({ dia_semana: 5, horario_inicio: "07:00", horario_fim: "08:00" });
    const d1 = proxima(5);
    const d2 = proxima(5, 1);
    const d3 = proxima(5, 2);
    const antes = await usados(CICLO_BIA);
    expect((await agendarPortal(U_BIA, slot, d1)).ok).toBe(true);
    expect((await agendarPortal(U_BIA, slot, d2)).ok).toBe(true);
    expect((await agendarPortal(U_BIA, slot, d3)).ok).toBe(true);
    await db.query(
      "INSERT INTO treino_agendamentos (aluno_id, slot_id, data, horario_inicio, horario_fim, status) VALUES ($1, $2, CURRENT_DATE - 14, '07:00', '08:00', 'realizado')",
      [BIA, slot]);
    await db.query(
      "INSERT INTO treino_horarios_fixos (aluno_id, slot_id, dia_semana, horario_inicio, horario_fim) VALUES ($1, $2, 5, '07:00', '08:00')",
      [CAIO, slot]);
    await db.exec("DELETE FROM _edge_calls;");

    expect(await excluir(ADMIN, slot, d2, "proximos", true)).toMatchObject({ ok: true, previa: true, agendamentos: 2, alunos: 1, fixos: 1 });
    expect(await excluir(ADMIN, slot, d2, "proximos", false)).toMatchObject({ ok: true, agendamentos: 2, creditos_devolvidos: 2, fixos: 1 });

    const s = await um<{ data_fim: string }>("SELECT data_fim::text AS data_fim FROM treino_slots WHERE id = $1", [slot]);
    expect(s.data_fim).toBe(diaAnterior(d2));

    const st = await db.query<{ data: string; status: string }>(
      "SELECT data::text AS data, status FROM treino_agendamentos WHERE slot_id = $1 AND aluno_id = $2 ORDER BY data", [slot, BIA]);
    expect(st.rows.map((r) => r.status)).toEqual(["realizado", "agendado", "cancelado", "cancelado"]);
    expect(await usados(CICLO_BIA)).toBe(antes + 1);

    const fixo = await um<{ ativo: boolean }>("SELECT ativo FROM treino_horarios_fixos WHERE slot_id = $1", [slot]);
    expect(fixo.ativo).toBe(false);

    // Um único aviso para a aluna, citando as duas marcações
    const avisos = await db.query<{ corpo: { aluno_id: string; body: string } }>("SELECT corpo FROM _edge_calls");
    expect(avisos.rows).toHaveLength(1);
    expect(avisos.rows[0].corpo.body).toContain("Seus 2 horários de Treino às 07:00");
    expect(avisos.rows[0].corpo.body).toContain("Seus créditos foram devolvidos.");

    // Antes da data de corte o horário continua valendo; depois, não
    expect(await agendarPortal(U_CAIO, slot, d1)).toMatchObject({ ok: true });
    expect(await agendarPortal(U_CAIO, slot, d2)).toMatchObject({ ok: false, erro: "horario_indisponivel" });
    expect(await agendarEquipe(slot, d3, ANA)).toMatchObject({ ok: false, erro: "horario_indisponivel" });

    // O mesmo dia e hora pode ser cadastrado de novo
    await expect(criarSlot({ dia_semana: 5, horario_inicio: "07:00", horario_fim: "08:00" })).resolves.toBeTruthy();
  });

  it("excluir uma atividade avulsa remove a atividade inteira", async () => {
    const data = proxima(0, 1);
    const slot = await criarSlot({ dia_semana: 0, horario_inicio: "08:00", horario_fim: "09:00", data_unica: data, cobranca: "livre", nome_atividade: "Aulão" });
    expect((await agendarPortal(U_ANA, slot, data)).ok).toBe(true);
    await db.exec("DELETE FROM _edge_calls;");
    expect(await excluir(ADMIN, slot, null, "dia", false)).toMatchObject({ ok: true, escopo: "proximos", agendamentos: 1, creditos_devolvidos: 0 });
    expect(await agendarPortal(U_BIA, slot, data)).toMatchObject({ ok: false, erro: "horario_indisponivel" });
    const aviso = await um<{ corpo: { body: string } }>("SELECT corpo FROM _edge_calls");
    expect(aviso.corpo.body).toContain("O horário de Aulão");
    expect(aviso.corpo.body).not.toContain("crédito");
  });

  it("horário fixo não gera marcação em data excluída nem em horário encerrado", async () => {
    const slot = await criarSlot({ dia_semana: 1, horario_inicio: "20:00", horario_fim: "21:00" });
    const d1 = proxima(1);
    const d2 = proxima(1, 1);
    await db.exec("UPDATE treino_horarios_fixos SET ativo = false;");
    await db.query(
      "INSERT INTO treino_horarios_fixos (aluno_id, slot_id, dia_semana, horario_inicio, horario_fim) VALUES ($1, $2, 1, '20:00', '21:00')",
      [CAIO, slot]);
    expect((await excluir(ADMIN, slot, d2, "dia", false)).ok).toBe(true);

    await como(ADMIN);
    await db.query("SELECT fn_processar_horarios_fixos()");
    const datas = await db.query<{ data: string }>(
      "SELECT data::text AS data FROM treino_agendamentos WHERE slot_id = $1 AND aluno_id = $2 AND status = 'agendado' ORDER BY data", [slot, CAIO]);
    const lista = datas.rows.map((r) => r.data);
    expect(lista).toContain(d1);
    expect(lista).not.toContain(d2);
  });
});
