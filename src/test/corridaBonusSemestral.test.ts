import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import {
  LINHA_BONUS_LABEL,
  bonusDaVenda,
  bonusSemestralDisponivel,
  calcularVigenciaCorrida,
  inserirCondicaoPromocional,
  normalizarLinhasBonus,
  paragrafoCondicaoPromocional,
} from "../../supabase/functions/_shared/corrida-bonus-semestral";
import {
  LINHA_BONUS_LABEL as LABEL_TELA,
  bonusSemestralDisponivel as disponivelTela,
  calcularResumoCorrida,
  type CampanhaItem,
  type ResumoParams,
} from "@/lib/corridaPreco";

// Promoção "feche 6 meses e o 7º é cortesia" (Semestral da /corrida).
// Só código puro e PGlite local: nada vai ao banco da nuvem, nenhuma cobrança real.

const promo = (over = {}) => ({ ativo: true, valido_ate: "2027-01-31", vagas_totais: null, vagas_utilizadas: 0, ...over });
const HOJE = "2026-12-10";

describe("vigência do plano da corrida", () => {
  it("Semestral com a promoção: início + 7 meses, pagando 6", () => {
    const v = calcularVigenciaCorrida({ rota: "prospect", periodo: "semestral", dataInicio: HOJE, promo: promo(), hoje: HOJE });
    expect(v).toMatchObject({ mesesPagos: 6, mesesBonus: 1, dataFim: "2027-07-10" });
  });
  it("Semestral sem promoção: início + 6 meses", () => {
    expect(calcularVigenciaCorrida({ rota: "prospect", periodo: "semestral", dataInicio: HOJE, promo: null }).dataFim).toBe("2027-06-10");
    expect(calcularVigenciaCorrida({ rota: "prospect", periodo: "semestral", dataInicio: HOJE, promo: promo({ ativo: false }) }).mesesBonus).toBe(0);
  });
  it("Mensal e Anual nunca ganham o mês de cortesia", () => {
    const m = calcularVigenciaCorrida({ rota: "prospect", periodo: "mensal", dataInicio: HOJE, promo: promo(), hoje: HOJE });
    const a = calcularVigenciaCorrida({ rota: "prospect", periodo: "anual", dataInicio: HOJE, promo: promo(), hoje: HOJE });
    expect([m.mesesBonus, m.dataFim]).toEqual([0, "2027-01-10"]);
    expect([a.mesesBonus, a.dataFim]).toEqual([0, "2027-12-10"]);
  });
  it("promoção vencida ou sem vagas não concede; último dia e última vaga concedem", () => {
    expect(bonusSemestralDisponivel(promo({ valido_ate: "2026-12-09" }), HOJE)).toBe(false);
    expect(bonusSemestralDisponivel(promo({ valido_ate: HOJE }), HOJE)).toBe(true);
    expect(bonusSemestralDisponivel(promo({ vagas_totais: 10, vagas_utilizadas: 10 }), HOJE)).toBe(false);
    expect(bonusSemestralDisponivel(promo({ vagas_totais: 10, vagas_utilizadas: 9 }), HOJE)).toBe(true);
    expect(bonusSemestralDisponivel(null, HOJE)).toBe(false);
  });
  it("sem data de término (nula ou 31/12/2099) vale até ser desligada no painel", () => {
    expect(bonusSemestralDisponivel(promo({ valido_ate: null }), "2031-05-01")).toBe(true);
    expect(bonusSemestralDisponivel(promo({ valido_ate: "2099-12-31" }), "2031-05-01")).toBe(true);
    expect(bonusSemestralDisponivel(promo({ valido_ate: null, ativo: false }), "2031-05-01")).toBe(false);
  });
  it("só Prospect e Sem Plano ganham; aluno Start/Start+/Power/Pro e rota ausente não ganham", () => {
    const fim = (rota?: string) =>
      calcularVigenciaCorrida({ rota, periodo: "semestral", dataInicio: HOJE, promo: promo(), hoje: HOJE });
    expect(fim("prospect")).toMatchObject({ mesesBonus: 1, dataFim: "2027-07-10" });
    expect(fim("somente_corrida")).toMatchObject({ mesesBonus: 1, dataFim: "2027-07-10" });
    expect(fim("aluno")).toMatchObject({ mesesBonus: 0, dataFim: "2027-06-10" });
    expect(fim()).toMatchObject({ mesesBonus: 0, dataFim: "2027-06-10" });
  });
  it("virada de mês segue a conta histórica do pedido (31/08 + 7 meses)", () => {
    const v = calcularVigenciaCorrida({ rota: "prospect", periodo: "semestral", dataInicio: "2026-08-31", promo: promo({ valido_ate: "2026-12-31" }) });
    expect(v.dataFim).toBe("2027-03-31");
  });
});

describe("contrato e resumo", () => {
  const html = "<p>Plano<br>\nVigência: 6 (seis) meses</p>\n<p>§1º ...</p><p>período contratual de 6 (seis) meses</p>";
  it("parágrafo entra uma vez, logo após a Vigência, e o período contratado segue de 6 meses", () => {
    const out = inserirCondicaoPromocional(html, "6 (seis) meses", paragrafoCondicaoPromocional("2027-07-10"));
    expect(out).toContain("Vigência: 6 (seis) meses</p>\n<p><strong>Condição promocional</strong>");
    expect(out).toContain("encerrando-se a prestação dos serviços em 10/07/2027");
    expect(out).toContain("não entra no cálculo de multa");
    expect(out.match(/Condição promocional<\/strong>/g)).toHaveLength(1);
    expect(out).toContain("período contratual de 6 (seis) meses");
  });
  it("modelo sem a linha de vigência recusa o pedido em vez de conceder bônus sem cláusula", () => {
    expect(() => inserirCondicaoPromocional("<p>x</p>", "6 (seis) meses", "<p>y</p>")).toThrow("template_sem_ancora_vigencia");
  });
  it("linha de cortesia vinda do navegador só fica se o servidor concedeu", () => {
    const linhas = [
      { label: "Assessoria — R$ 180,00/mês (Plano Semestral)", valor: 1080 },
      { label: LINHA_BONUS_LABEL, valor: 0 },
      { label: "Kit", valor: 79 },
    ];
    expect(normalizarLinhasBonus(linhas, false).map((l) => l.valor)).toEqual([1080, 79]);
    const com = normalizarLinhasBonus([linhas[0], linhas[2]], true);
    expect(com.map((l) => l.label)).toEqual([linhas[0].label, LINHA_BONUS_LABEL, "Kit"]);
    expect(normalizarLinhasBonus(linhas, true).filter((l) => l.label === LINHA_BONUS_LABEL)).toHaveLength(1);
  });
  it("bônus lido da venda", () => {
    expect(bonusDaVenda(JSON.stringify({ bonus_semestral: { meses: 1, data_fim: "2027-07-10" } }))).toEqual({ meses: 1, data_fim: "2027-07-10" });
    expect(bonusDaVenda(JSON.stringify({ bonus_semestral: null }))).toBeNull();
    expect(bonusDaVenda("texto livre")).toBeNull();
  });
});

describe("resumo na tela", () => {
  const item: CampanhaItem = {
    id: "b", tipo: "bonus_semestral", rota: "ambos", tier: null, nivel: null, prova_nome: null, distancia: null,
    descricao: "7º mês", valor: 0, isento: true, condicao: null, valido_ate: "2999-01-01", ativo: true,
  };
  const params = (periodo: ResumoParams["periodo"], bonus: CampanhaItem | null): ResumoParams => ({
    oferta: {
      planoAnual: { nome: "Corrida - Prospect", periodo_meses: 12, valor: 2040 },
      planoSemestral: { nome: "Corrida - Prospect", periodo_meses: 6, valor: 1080 },
      planoMensal: { nome: "Corrida - Prospect", periodo_meses: 1, valor: 200 },
      kits: [], bonusSemestral: bonus,
    },
    rota: "prospect", periodo, distanciaCortesia: "5K", kitNivel: null, mipoa: false, distanciaMipoa: "5K",
    avaliacao: false, provasSel: { NB: { ativo: false, distancia: "5K" }, MIPOA: { ativo: false, distancia: "5K" } },
    maxParcelas: 6,
  });
  const temLinha = (r: ReturnType<typeof calcularResumoCorrida>) => r!.linhas.some((l) => l.label === LABEL_TELA);

  it("Semestral com promoção mostra a cortesia e o total continua R$ 1.080", () => {
    const r = calcularResumoCorrida(params("semestral", item));
    expect(temLinha(r)).toBe(true);
    expect(r!.hoje).toBe(1080);
  });
  it("Semestral sem promoção, Mensal e Anual não mostram", () => {
    expect(temLinha(calcularResumoCorrida(params("semestral", null)))).toBe(false);
    expect(temLinha(calcularResumoCorrida(params("mensal", item)))).toBe(false);
    expect(temLinha(calcularResumoCorrida(params("anual", item)))).toBe(false);
  });
  it("tela e servidor usam o mesmo rótulo e a mesma regra de disponibilidade", () => {
    expect(LABEL_TELA).toBe(LINHA_BONUS_LABEL);
    const d = new Date("2026-12-10T12:00:00Z");
    for (const over of [{}, { valido_ate: null }, { ativo: false }, { valido_ate: "2026-12-09" }, { vagas_totais: 2, vagas_utilizadas: 2 }, { vagas_totais: 2, vagas_utilizadas: 1 }]) {
      const row = { ...item, valido_ate: "2027-01-31", ...over };
      expect(disponivelTela(row, d)).toBe(bonusSemestralDisponivel(row, HOJE));
    }
  });
});

describe("vaga do bônus no banco (PGlite)", () => {
  const db = new PGlite();
  const V = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
  const consumir = async (n: number) =>
    (await db.query<{ registrado: boolean; dentro_do_limite: boolean; vagas_utilizadas: number }>(
      "select * from public.fn_corrida_bonus_semestral_consumir($1)", [V(n)])).rows[0];

  beforeAll(async () => {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create function public.is_staff() returns boolean language sql as 'select false';
      create table public.corrida_campanha_itens (
        id uuid primary key default gen_random_uuid(), tipo text not null, valor numeric not null default 0,
        ativo boolean not null default true, valido_ate date not null default '2026-08-20',
        vagas_totais int, vagas_utilizadas int not null default 0, updated_at timestamptz not null default now(),
        constraint corrida_campanha_itens_tipo_chk check (tipo = any (array['kit_fortem','mipoa','cortesia_nb','avaliacao_funcional','prova_avulsa'])));
    `);
    await db.exec(readFileSync("drizzle/migrations/0347_corrida_bonus_semestral.sql", "utf8"));
    await db.exec("insert into public.corrida_campanha_itens (tipo, vagas_totais) values ('bonus_semestral', 2)");
  });

  it("conta uma vez por venda, mesmo se o pagamento for processado duas vezes", async () => {
    expect(await consumir(1)).toMatchObject({ registrado: true, dentro_do_limite: true, vagas_utilizadas: 1 });
    expect(await consumir(1)).toMatchObject({ registrado: false, dentro_do_limite: true, vagas_utilizadas: 1 });
  });
  it("venda paga além do limite fica registrada e sinalizada à equipe", async () => {
    expect(await consumir(2)).toMatchObject({ registrado: true, dentro_do_limite: true, vagas_utilizadas: 2 });
    expect(await consumir(3)).toMatchObject({ registrado: true, dentro_do_limite: false, vagas_utilizadas: 3 });
  });
  it("só o servidor pode contar a vaga; só existe um item da promoção", async () => {
    const acl = await db.query<{ a: boolean; u: boolean; s: boolean }>(`select
      has_function_privilege('anon','public.fn_corrida_bonus_semestral_consumir(uuid)','execute') a,
      has_function_privilege('authenticated','public.fn_corrida_bonus_semestral_consumir(uuid)','execute') u,
      has_function_privilege('service_role','public.fn_corrida_bonus_semestral_consumir(uuid)','execute') s`);
    expect(acl.rows[0]).toEqual({ a: false, u: false, s: true });
    await expect(db.exec("insert into public.corrida_campanha_itens (tipo) values ('bonus_semestral')")).rejects.toThrow();
  });
});
