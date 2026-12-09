import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const mig0349 = readFileSync("drizzle/migrations/0349_portal_avaliacao_funcional.sql", "utf8");

const PROF_A = "00000000-0000-0000-0000-000000000101";
const PROF_B = "00000000-0000-0000-0000-000000000102";
const ADMIN_U = "00000000-0000-0000-0000-000000000103";

const ALUNO_AGREG = "00000000-0000-0000-0000-000000000201";
const USER_AGREG = "00000000-0000-0000-0000-000000000301";
const ALUNO_START = "00000000-0000-0000-0000-000000000202";
const USER_START = "00000000-0000-0000-0000-000000000302";
const ALUNO_START_PLUS = "00000000-0000-0000-0000-000000000203";
const USER_START_PLUS = "00000000-0000-0000-0000-000000000303";
const ALUNO_POWER = "00000000-0000-0000-0000-000000000204";
const USER_POWER = "00000000-0000-0000-0000-000000000304";
const ALUNO_PRO = "00000000-0000-0000-0000-000000000205";
const USER_PRO = "00000000-0000-0000-0000-000000000305";
const ALUNO_VIP = "00000000-0000-0000-0000-000000000206";
const USER_VIP = "00000000-0000-0000-0000-000000000306";
const ALUNO_MAX = "00000000-0000-0000-0000-000000000207";
const USER_MAX = "00000000-0000-0000-0000-000000000307";
const ALUNO_CORRIDA = "00000000-0000-0000-0000-000000000208";
const USER_CORRIDA = "00000000-0000-0000-0000-000000000308";
const ALUNO_SEM_PLANO = "00000000-0000-0000-0000-000000000209";
const USER_SEM_PLANO = "00000000-0000-0000-0000-000000000309";
const ALUNO_SEM_RESP = "00000000-0000-0000-0000-000000000210";
const USER_SEM_RESP = "00000000-0000-0000-0000-000000000310";

const SLOT_PROF_A_1 = "00000000-0000-0000-0000-000000000401";
const SLOT_PROF_A_2 = "00000000-0000-0000-0000-000000000402";
const SLOT_PROF_B = "00000000-0000-0000-0000-000000000403";
const SLOT_OCULTO = "00000000-0000-0000-0000-000000000404";

const db = new PGlite();

async function comoUsuario(uid: string) {
  await db.query("SELECT set_config('test.uid', $1, false)", [uid]);
}

beforeAll(async () => {
  await db.exec(`
    CREATE ROLE authenticated;
    CREATE ROLE anon;
    CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE SCHEMA extensions;

    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$
      SELECT nullif(current_setting('test.uid', true), '')::uuid
    $$;
    CREATE FUNCTION extensions.gen_random_bytes(n integer) RETURNS bytea LANGUAGE sql AS $$
      SELECT decode(repeat(md5(random()::text || clock_timestamp()::text), 2), 'hex')
    $$;
    CREATE FUNCTION public.is_staff(_uid uuid DEFAULT auth.uid()) RETURNS boolean LANGUAGE sql AS $$
      SELECT coalesce(current_setting('test.staff', true), 'false') = 'true'
    $$;
    CREATE FUNCTION public.fn_is_agregadora(_tipo text) RETURNS boolean LANGUAGE sql IMMUTABLE AS $$
      SELECT coalesce(_tipo, '') ~* '(gympass|wellhub|total ?pass)'
    $$;

    CREATE TABLE public.sistema_config (
      chave text PRIMARY KEY,
      valor jsonb NOT NULL,
      descricao text,
      updated_at timestamptz DEFAULT now(),
      updated_by uuid
    );
    CREATE TABLE public.profiles (
      user_id uuid PRIMARY KEY,
      full_name text
    );
    CREATE TABLE public.user_roles (
      user_id uuid NOT NULL,
      role text NOT NULL
    );
    CREATE TABLE public.alunos (
      id uuid PRIMARY KEY,
      user_id uuid,
      nome text,
      status text DEFAULT 'ativo',
      responsavel_id uuid
    );
    CREATE TABLE public.planos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      aluno_id uuid NOT NULL,
      tipo text,
      atividade text,
      plano_codigo text,
      servicos text[],
      ativo boolean DEFAULT true,
      data_inicio date,
      data_fim date,
      renovacao_automatica boolean DEFAULT false,
      created_at timestamptz DEFAULT now()
    );
    CREATE TABLE public.servicos_catalogo (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      nome text NOT NULL,
      atividade text NOT NULL,
      quantidade_sessoes integer NOT NULL DEFAULT 1,
      valor numeric NOT NULL DEFAULT 0,
      ativo boolean NOT NULL DEFAULT true,
      codigo text,
      liberar_apos_pagamento boolean NOT NULL DEFAULT false
    );
    CREATE TABLE public.vendas (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      aluno_id uuid NOT NULL,
      tipo text,
      catalogo_id uuid,
      nome_snapshot text,
      valor numeric,
      desconto numeric DEFAULT 0,
      valor_final numeric,
      status_pagamento text DEFAULT 'pendente',
      origem text,
      parcelas integer DEFAULT 1,
      canal_pagamento text,
      vendedor_id uuid,
      created_at timestamptz DEFAULT now()
    );
    CREATE TABLE public.links_pagamento (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      venda_id uuid NOT NULL,
      token text NOT NULL,
      criado_por uuid,
      criado_em timestamptz DEFAULT now(),
      expira_em timestamptz NOT NULL,
      usado_em timestamptz
    );
    CREATE TABLE public.vendas_creditos_pos_pagamento (
      venda_id uuid PRIMARY KEY,
      credito_id uuid NOT NULL,
      liberado_em timestamptz DEFAULT now(),
      retirado_em timestamptz
    );
    CREATE TABLE public.creditos_aluno (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      aluno_id uuid NOT NULL,
      origem_tipo text NOT NULL,
      origem_id uuid,
      atividade text NOT NULL,
      quantidade_inicial integer NOT NULL DEFAULT 1,
      quantidade_usada integer NOT NULL DEFAULT 0,
      ilimitado boolean NOT NULL DEFAULT false,
      data_validade date,
      ativo boolean NOT NULL DEFAULT true,
      created_at timestamptz DEFAULT now(),
      updated_at timestamptz DEFAULT now()
    );
    CREATE TABLE public.creditos_movimentos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      credito_id uuid NOT NULL,
      tipo text NOT NULL,
      quantidade integer NOT NULL,
      agenda_id uuid,
      registrado_por uuid,
      observacao text
    );
    CREATE TABLE public.consumo_servicos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      aluno_id uuid NOT NULL,
      plano_id uuid,
      agenda_id uuid,
      tipo_servico text NOT NULL,
      data_consumo date DEFAULT CURRENT_DATE,
      quantidade integer DEFAULT 1,
      valor_unitario numeric DEFAULT 0,
      registrado_por uuid,
      tipo_registro text,
      observacoes text
    );
    CREATE TABLE public.agenda_servicos (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      atividade text NOT NULL,
      local text,
      dia_semana integer,
      horario_inicio time NOT NULL,
      horario_fim time NOT NULL,
      tipo text NOT NULL,
      data_especifica date,
      profissional_id uuid,
      aluno_id uuid,
      observacoes text,
      credito_origem text,
      visivel_portal boolean DEFAULT false,
      data_inicio date,
      created_at timestamptz DEFAULT now()
    );
    CREATE TABLE public.agenda_servicos_excecoes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      agenda_id uuid NOT NULL,
      data_excecao date NOT NULL
    );
    CREATE TABLE public.notificacoes (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      titulo text NOT NULL,
      descricao text,
      categoria text,
      prioridade text,
      tipo text,
      criado_por uuid,
      aluno_id uuid,
      created_at timestamptz DEFAULT now()
    );
    CREATE TABLE public.notificacao_destinatarios (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      notificacao_id uuid NOT NULL,
      usuario_id uuid NOT NULL
    );
    CREATE TABLE public.system_logs (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      modulo text,
      acao text,
      mensagem text,
      payload jsonb,
      user_id uuid
    );
    CREATE TABLE public._edge_calls (
      fn text,
      body jsonb
    );

    CREATE FUNCTION public.fn_call_edge_function(p_fn text, p_body jsonb) RETURNS void LANGUAGE plpgsql AS $$
    BEGIN
      INSERT INTO public._edge_calls(fn, body) VALUES (p_fn, p_body);
    END;
    $$;
    CREATE FUNCTION public.fn_current_aluno_id() RETURNS uuid LANGUAGE sql STABLE AS $$
      SELECT id FROM public.alunos WHERE user_id = auth.uid() LIMIT 1
    $$;
    CREATE FUNCTION public.fn_aluno_somente_online(_aluno_id uuid) RETURNS boolean LANGUAGE sql STABLE AS $$
      SELECT false
    $$;
    CREATE FUNCTION public.fn_plano_principal_ativo(p_aluno_id uuid) RETURNS public.planos LANGUAGE sql STABLE AS $$
      SELECT * FROM public.planos p WHERE p.aluno_id = p_aluno_id AND p.ativo = true
      ORDER BY
        CASE
          WHEN coalesce(p.atividade, '') = 'treinamento_funcional' THEN 0
          WHEN coalesce(p.atividade, '') = 'corrida' THEN 2
          WHEN lower(coalesce(p.tipo, '')) ~ '(^|[^a-z])(start\\+?|power|pro|max|vip|gympass|wellhub|total\\s*pass|totalpass)([^a-z]|$)' THEN 0
          ELSE 1
        END ASC,
        p.created_at DESC
      LIMIT 1
    $$;

    -- Gatilho real de crédito pós-pagamento (espelho de 0240)
    CREATE FUNCTION public.fn_vendas_credito_apos_pagamento() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE _cat record; _cred uuid;
    BEGIN
      IF NEW.tipo IS DISTINCT FROM 'servico' OR NEW.catalogo_id IS NULL THEN RETURN NEW; END IF;
      SELECT * INTO _cat FROM public.servicos_catalogo WHERE id = NEW.catalogo_id;
      IF _cat IS NULL OR NOT COALESCE(_cat.liberar_apos_pagamento, false) THEN RETURN NEW; END IF;
      IF NEW.status_pagamento = 'pago' AND (TG_OP = 'INSERT' OR OLD.status_pagamento IS DISTINCT FROM 'pago') THEN
        IF EXISTS (SELECT 1 FROM public.vendas_creditos_pos_pagamento WHERE venda_id = NEW.id) THEN RETURN NEW; END IF;
        INSERT INTO public.creditos_aluno (aluno_id, origem_tipo, origem_id, atividade, quantidade_inicial, ilimitado)
        VALUES (NEW.aluno_id, 'servico', NEW.id, _cat.atividade, _cat.quantidade_sessoes, false)
        RETURNING id INTO _cred;
        INSERT INTO public.vendas_creditos_pos_pagamento (venda_id, credito_id) VALUES (NEW.id, _cred);
      END IF;
      RETURN NEW;
    END;
    $$;
    CREATE TRIGGER trg_vendas_credito_apos_pagamento
      AFTER INSERT OR UPDATE OF status_pagamento ON public.vendas
      FOR EACH ROW EXECUTE FUNCTION public.fn_vendas_credito_apos_pagamento();

    -- Gatilho real de débito de crédito ao inserir em agenda_servicos
    CREATE FUNCTION public.fn_agenda_debitar_credito() RETURNS trigger LANGUAGE plpgsql AS $$
    DECLARE _plano record; _base int := 0; _comprado int := 0; _usado int := 0; _cred record;
    BEGIN
      IF NEW.aluno_id IS NULL THEN RETURN NEW; END IF;
      IF NEW.atividade = 'Avaliação Funcional' AND (NEW.credito_origem IS NULL OR NEW.credito_origem = 'plano') THEN
        SELECT * INTO _plano FROM public.fn_plano_principal_ativo(NEW.aluno_id);
        IF _plano.id IS NOT NULL THEN
          SELECT COALESCE(MAX((regexp_match(s, '^(\\d+)\\s+(.+)$'))[1]::int), 0) INTO _base
          FROM unnest(_plano.servicos) AS s WHERE (regexp_match(s, '^(\\d+)\\s+(.+)$'))[2] = 'Avaliação Funcional';
          SELECT COALESCE(SUM(quantidade), 0) INTO _comprado FROM public.consumo_servicos
          WHERE aluno_id = NEW.aluno_id AND plano_id = _plano.id AND tipo_servico = 'Avaliação Funcional' AND tipo_registro = 'compra';
          SELECT COUNT(*) INTO _usado FROM public.consumo_servicos
          WHERE aluno_id = NEW.aluno_id AND plano_id = _plano.id AND tipo_servico = 'Avaliação Funcional' AND (agenda_id IS NOT NULL OR tipo_registro = 'uso_manual');
          IF (_base + _comprado) - _usado > 0 THEN
            INSERT INTO public.consumo_servicos (aluno_id, plano_id, agenda_id, tipo_servico, quantidade, tipo_registro)
            VALUES (NEW.aluno_id, _plano.id, NEW.id, 'Avaliação Funcional', 1, 'uso_manual');
            RETURN NEW;
          END IF;
        END IF;
      END IF;
      SELECT * INTO _cred FROM public.creditos_aluno
      WHERE aluno_id = NEW.aluno_id AND atividade = NEW.atividade AND ativo = true
        AND quantidade_usada < quantidade_inicial
        AND (NEW.credito_origem IS NULL OR origem_tipo = NEW.credito_origem)
      ORDER BY created_at LIMIT 1;
      IF _cred IS NULL THEN RAISE EXCEPTION 'Aluno sem créditos disponíveis'; END IF;
      UPDATE public.creditos_aluno SET quantidade_usada = quantidade_usada + 1 WHERE id = _cred.id;
      INSERT INTO public.creditos_movimentos (credito_id, tipo, quantidade, agenda_id) VALUES (_cred.id, 'consumo', 1, NEW.id);
      RETURN NEW;
    END;
    $$;
    CREATE TRIGGER trg_agenda_debitar_credito
      AFTER INSERT ON public.agenda_servicos
      FOR EACH ROW EXECUTE FUNCTION public.fn_agenda_debitar_credito();

    -- fn_agendar_servico simplificada (mesma assinatura e checagem)
    CREATE FUNCTION public.fn_agendar_servico(p_agenda_servico_id uuid, p_data date) RETURNS jsonb LANGUAGE plpgsql AS $$
    DECLARE _aluno_id uuid := public.fn_current_aluno_id(); _tpl record; _novo_id uuid;
    BEGIN
      SELECT * INTO _tpl FROM public.agenda_servicos WHERE id = p_agenda_servico_id AND aluno_id IS NULL;
      IF _tpl.id IS NULL THEN RETURN jsonb_build_object('ok', false, 'erro', 'horario_invalido'); END IF;
      IF EXISTS (SELECT 1 FROM public.agenda_servicos WHERE profissional_id = _tpl.profissional_id AND data_especifica = p_data AND horario_inicio = _tpl.horario_inicio AND aluno_id IS NOT NULL) THEN
        RETURN jsonb_build_object('ok', false, 'erro', 'sem_vaga');
      END IF;
      INSERT INTO public.agenda_servicos (atividade, local, dia_semana, horario_inicio, horario_fim, tipo, data_especifica, profissional_id, aluno_id)
      VALUES (_tpl.atividade, _tpl.local, EXTRACT(DOW FROM p_data)::int, _tpl.horario_inicio, _tpl.horario_fim, 'avulso', p_data, _tpl.profissional_id, _aluno_id)
      RETURNING id INTO _novo_id;
      PERFORM public.fn_call_edge_function('whatsapp-disparo-agenda', jsonb_build_object('evento', 'agendamento_criado', 'agenda_id', _novo_id));
      RETURN jsonb_build_object('ok', true, 'id', _novo_id);
    EXCEPTION WHEN OTHERS THEN
      RETURN jsonb_build_object('ok', false, 'erro', 'sem_creditos');
    END;
    $$;

    INSERT INTO public.servicos_catalogo (nome, atividade, quantidade_sessoes, valor, ativo, codigo, liberar_apos_pagamento)
    VALUES ('Recovery - 1 sessão', 'Recovery (Bota de Compressão)', 1, 50.00, true, 'recovery_avulso', true);

    INSERT INTO public.profiles VALUES ('${PROF_A}', 'Prof. Lucas'), ('${PROF_B}', 'Prof. Carla');
    INSERT INTO public.user_roles VALUES ('${ADMIN_U}', 'admin'), ('${PROF_A}', 'professor'), ('${PROF_B}', 'professor');

    INSERT INTO public.alunos VALUES
      ('${ALUNO_AGREG}', '${USER_AGREG}', 'Aluno Agreg', 'ativo', '${PROF_A}'),
      ('${ALUNO_START}', '${USER_START}', 'Aluno Start', 'ativo', '${PROF_A}'),
      ('${ALUNO_START_PLUS}', '${USER_START_PLUS}', 'Aluno Start+', 'ativo', '${PROF_A}'),
      ('${ALUNO_POWER}', '${USER_POWER}', 'Aluno Power', 'ativo', '${PROF_A}'),
      ('${ALUNO_PRO}', '${USER_PRO}', 'Aluno Pro', 'ativo', '${PROF_A}'),
      ('${ALUNO_VIP}', '${USER_VIP}', 'Aluno VIP', 'ativo', '${PROF_A}'),
      ('${ALUNO_MAX}', '${USER_MAX}', 'Aluno Max', 'ativo', '${PROF_A}'),
      ('${ALUNO_CORRIDA}', '${USER_CORRIDA}', 'Aluno Corrida', 'ativo', '${PROF_A}'),
      ('${ALUNO_SEM_PLANO}', '${USER_SEM_PLANO}', 'Aluno Sem Plano', 'ativo', '${PROF_A}'),
      ('${ALUNO_SEM_RESP}', '${USER_SEM_RESP}', 'Aluno Sem Resp', 'ativo', NULL);

    INSERT INTO public.planos (aluno_id, tipo, atividade, servicos) VALUES
      ('${ALUNO_AGREG}', 'Gympass/Wellhub', 'treinamento_funcional', NULL),
      ('${ALUNO_START}', 'Start', 'treinamento_funcional', NULL),
      ('${ALUNO_START_PLUS}', 'Start+', 'treinamento_funcional', NULL),
      ('${ALUNO_POWER}', 'Power', 'treinamento_funcional', ARRAY['1 Avaliação Funcional']),
      ('${ALUNO_PRO}', 'Pro', 'treinamento_funcional', ARRAY['2 Avaliação Funcional']),
      ('${ALUNO_VIP}', 'VIP 3x/semana', 'treinamento_funcional', NULL),
      ('${ALUNO_MAX}', 'Max', 'treinamento_funcional', NULL),
      ('${ALUNO_CORRIDA}', 'Corrida - Sem Plano', 'corrida', NULL);

    -- Power já consumiu sua 1 avaliação; Pro consumiu 1 de 2 (ainda tem 1 disponível)
    INSERT INTO public.consumo_servicos (aluno_id, plano_id, tipo_servico, tipo_registro)
    SELECT aluno_id, id, 'Avaliação Funcional', 'uso_manual'
    FROM public.planos WHERE aluno_id IN ('${ALUNO_POWER}', '${ALUNO_PRO}');

    -- Horários avulsos livres daqui a 3 dias
    INSERT INTO public.agenda_servicos (id, atividade, local, horario_inicio, horario_fim, tipo, data_especifica, profissional_id, visivel_portal)
    VALUES
      ('${SLOT_PROF_A_1}', 'Avaliação Funcional', 'Fortem Matriz', '10:00', '11:00', 'avulso', CURRENT_DATE + 3, '${PROF_A}', true),
      ('${SLOT_PROF_A_2}', 'Avaliação Funcional', 'Fortem Matriz', '14:00', '15:00', 'avulso', CURRENT_DATE + 4, '${PROF_A}', true),
      ('${SLOT_PROF_B}', 'Avaliação Funcional', 'Fortem Matriz', '10:00', '11:00', 'avulso', CURRENT_DATE + 3, '${PROF_B}', true),
      ('${SLOT_OCULTO}', 'Avaliação Funcional', 'Fortem Matriz', '16:00', '17:00', 'avulso', CURRENT_DATE + 3, '${PROF_A}', false);
  `);
  await db.exec(mig0349);
}, 25_000);

afterAll(async () => {
  await db.close();
});

describe.sequential("migração 0349: Avaliação Funcional no portal", () => {
  it("calcula preço certo por plano a partir de sistema_config e preserva Recovery", async () => {
    const casos: Array<[string, number, boolean]> = [
      [USER_AGREG, 250, true],
      [USER_START, 200, false],
      [USER_START_PLUS, 200, false],
      [USER_POWER, 180, false],
      [USER_PRO, 150, false],
      [USER_VIP, 150, false],
      [USER_MAX, 150, false],
      [USER_CORRIDA, 250, false],
      [USER_SEM_PLANO, 250, false],
    ];
    for (const [uid, esperado, agreg] of casos) {
      await comoUsuario(uid);
      const r = await db.query<{ res: { preco: number; eh_agregador: boolean; a_partir_de: number } }>(
        "SELECT public.fn_portal_avaliacao_resumo() AS res",
      );
      expect(r.rows[0]?.res.preco).toBe(esperado);
      expect(r.rows[0]?.res.eh_agregador).toBe(agreg);
      expect(r.rows[0]?.res.a_partir_de).toBe(150);
    }

    // Alterar sistema_config muda o preço imediatamente
    await db.exec(
      `UPDATE public.sistema_config SET valor = jsonb_set(valor, '{power}', '195') WHERE chave = 'avaliacao_funcional_precos'`,
    );
    await comoUsuario(USER_POWER);
    const alterado = await db.query<{ res: { preco: number } }>(
      "SELECT public.fn_portal_avaliacao_resumo() AS res",
    );
    expect(alterado.rows[0]?.res.preco).toBe(195);
    await db.exec(
      `UPDATE public.sistema_config SET valor = jsonb_set(valor, '{power}', '180') WHERE chave = 'avaliacao_funcional_precos'`,
    );

    // Recovery avulso segue intacto
    const rec = await db.query<{ valor: string }>(
      "SELECT valor FROM public.servicos_catalogo WHERE codigo = 'recovery_avulso'",
    );
    expect(Number(rec.rows[0]?.valor)).toBe(50);
  });

  it("mostra apenas horários visíveis do professor responsável e permite agendar com crédito (Pro 1 de 2)", async () => {
    await comoUsuario(USER_PRO);
    const resumo = await db.query<{ res: { creditos_disponiveis: number; creditos_plano: number } }>(
      "SELECT public.fn_portal_avaliacao_resumo() AS res",
    );
    expect(resumo.rows[0]?.res.creditos_disponiveis).toBe(1);
    expect(resumo.rows[0]?.res.creditos_plano).toBe(1);

    const horarios = await db.query<{ agenda_id: string; profissional_id: string }>(
      "SELECT agenda_id, profissional_id FROM public.fn_portal_avaliacao_horarios()",
    );
    expect(horarios.rows.map((h) => h.agenda_id).sort()).toEqual([SLOT_PROF_A_1, SLOT_PROF_A_2].sort());
    expect(horarios.rows.every((h) => h.profissional_id === PROF_A)).toBe(true);

    const ag = await db.query<{ res: { ok: boolean } }>(
      "SELECT public.fn_portal_avaliacao_agendar($1, CURRENT_DATE + 3) AS res",
      [SLOT_PROF_A_1],
    );
    expect(ag.rows[0]?.res.ok).toBe(true);

    // Crédito do Pro zerou e o horário ocupado sumiu para os demais alunos
    const depois = await db.query<{ res: { creditos_disponiveis: number } }>(
      "SELECT public.fn_portal_avaliacao_resumo() AS res",
    );
    expect(depois.rows[0]?.res.creditos_disponiveis).toBe(0);

    await comoUsuario(USER_POWER);
    const hPower = await db.query<{ agenda_id: string }>(
      "SELECT agenda_id FROM public.fn_portal_avaliacao_horarios()",
    );
    expect(hPower.rows.map((h) => h.agenda_id)).toEqual([SLOT_PROF_A_2]);
  });

  it("compra com cartão 2x reserva o horário, confirma após pagamento e avisa o professor", async () => {
    await comoUsuario(USER_POWER);
    const compra = await db.query<{ res: { ok: boolean; venda_id: string; valor: number; parcelas: number } }>(
      "SELECT public.fn_portal_avaliacao_comprar($1, CURRENT_DATE + 4, 2) AS res",
      [SLOT_PROF_A_2],
    );
    expect(compra.rows[0]?.res.ok).toBe(true);
    expect(compra.rows[0]?.res.valor).toBe(180);
    expect(compra.rows[0]?.res.parcelas).toBe(2);

    // Horário reservado some para outro aluno
    await comoUsuario(USER_START);
    const hStart = await db.query<{ agenda_id: string }>(
      "SELECT agenda_id FROM public.fn_portal_avaliacao_horarios()",
    );
    expect(hStart.rows).toHaveLength(0);

    // Pagamento confirmado → crédito criado e consumido, agendamento criado, reserva confirmada
    const vendaId = compra.rows[0]!.res.venda_id;
    await db.query("UPDATE public.vendas SET status_pagamento = 'pago' WHERE id = $1", [vendaId]);

    const reserva = await db.query<{ status: string; agenda_confirmada_id: string | null }>(
      "SELECT status, agenda_confirmada_id FROM public.portal_avaliacao_reservas WHERE venda_id = $1",
      [vendaId],
    );
    expect(reserva.rows[0]?.status).toBe("confirmada");
    expect(reserva.rows[0]?.agenda_confirmada_id).toBeTruthy();

    const cred = await db.query<{ quantidade_inicial: number; quantidade_usada: number }>(
      "SELECT quantidade_inicial, quantidade_usada FROM public.creditos_aluno WHERE origem_id = $1",
      [vendaId],
    );
    expect(cred.rows[0]).toEqual({ quantidade_inicial: 1, quantidade_usada: 1 });

    const edge = await db.query<{ fn: string }>(
      "SELECT fn FROM public._edge_calls WHERE fn = 'whatsapp-disparo-agenda'",
    );
    expect(edge.rows.length).toBeGreaterThanOrEqual(2);
  });

  it("libera a reserva após 2 horas sem pagamento e mantém o crédito se pagamento tardio encontra vaga ocupada", async () => {
    const slotNovo = "00000000-0000-0000-0000-000000000405";
    await db.query(
      `INSERT INTO public.agenda_servicos (id, atividade, local, horario_inicio, horario_fim, tipo, data_especifica, profissional_id, visivel_portal)
       VALUES ($1, 'Avaliação Funcional', 'Fortem Matriz', '11:00', '12:00', 'avulso', CURRENT_DATE + 5, $2, true)`,
      [slotNovo, PROF_A],
    );

    // Aluno Start compra com Pix (1x)
    await comoUsuario(USER_START);
    const c1 = await db.query<{ res: { ok: boolean; venda_id: string } }>(
      "SELECT public.fn_portal_avaliacao_comprar($1, CURRENT_DATE + 5, 1) AS res",
      [slotNovo],
    );
    expect(c1.rows[0]?.res.ok).toBe(true);
    const venda1 = c1.rows[0]!.res.venda_id;

    // Passam 2 horas sem pagamento
    await db.query(
      "UPDATE public.portal_avaliacao_reservas SET expira_em = now() - interval '1 minute' WHERE venda_id = $1",
      [venda1],
    );

    // Outro aluno (Agregador) vê o horário de novo, compra e paga primeiro
    await comoUsuario(USER_AGREG);
    const livres = await db.query<{ agenda_id: string }>(
      "SELECT agenda_id FROM public.fn_portal_avaliacao_horarios()",
    );
    expect(livres.rows.map((h) => h.agenda_id)).toContain(slotNovo);

    const c2 = await db.query<{ res: { ok: boolean; venda_id: string; valor: number } }>(
      "SELECT public.fn_portal_avaliacao_comprar($1, CURRENT_DATE + 5, 1) AS res",
      [slotNovo],
    );
    expect(c2.rows[0]?.res.ok).toBe(true);
    expect(c2.rows[0]?.res.valor).toBe(250);
    await db.query("UPDATE public.vendas SET status_pagamento = 'pago' WHERE id = $1", [
      c2.rows[0]!.res.venda_id,
    ]);

    // Pagamento tardio da venda1 chega: crédito nasce, fica salvo (não consumido)
    await db.query("UPDATE public.vendas SET status_pagamento = 'pago' WHERE id = $1", [venda1]);
    const cred1 = await db.query<{ quantidade_inicial: number; quantidade_usada: number }>(
      "SELECT quantidade_inicial, quantidade_usada FROM public.creditos_aluno WHERE origem_id = $1",
      [venda1],
    );
    expect(cred1.rows[0]).toEqual({ quantidade_inicial: 1, quantidade_usada: 0 });
  });

  it("aluno sem responsável não recebe horários e avisa a equipe uma única vez em 7 dias", async () => {
    await comoUsuario(USER_SEM_RESP);
    const h = await db.query("SELECT * FROM public.fn_portal_avaliacao_horarios()");
    expect(h.rows).toHaveLength(0);

    const n1 = await db.query<{ res: { ok: boolean; avisado: boolean } }>(
      "SELECT public.fn_portal_avaliacao_sem_horario() AS res",
    );
    expect(n1.rows[0]?.res).toMatchObject({ ok: true, avisado: true });

    const n2 = await db.query<{ res: { ok: boolean; avisado: boolean } }>(
      "SELECT public.fn_portal_avaliacao_sem_horario() AS res",
    );
    expect(n2.rows[0]?.res).toMatchObject({ ok: true, avisado: false });

    const dest = await db.query<{ usuario_id: string }>(
      "SELECT usuario_id FROM public.notificacao_destinatarios",
    );
    expect(dest.rows.map((d) => d.usuario_id)).toContain(ADMIN_U);
  });
});