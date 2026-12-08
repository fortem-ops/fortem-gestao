import { describe, expect, it } from "vitest";
import {
  LINHA_BONUS_LABEL,
  calcularResumoCorrida,
  montarOfertaCorrida,
  maxParcelasPeriodo,
  periodoEfetivo,
  recalcularPedidoCorrida,
  type CampanhaItem,
  type Periodo,
  type PlanoCatalogo,
  type Rota,
  type Tier,
} from "@/lib/corridaPreco";

// O servidor refaz a conta do pedido da /corrida a partir do que foi escolhido e recusa
// qualquer total diferente do que ele mesmo calcula. Só código puro, sem banco.

const HOJE = new Date("2026-12-10T12:00:00Z");

const cat = (nome: string, m: number, valor: number): PlanoCatalogo => ({ nome, periodo_meses: m, valor });
const PLANOS: PlanoCatalogo[] = [
  cat("Corrida - Prospect", 1, 200), cat("Corrida - Prospect", 6, 1080), cat("Corrida - Prospect", 12, 2040),
  cat("Corrida - Sem Plano", 1, 200), cat("Corrida - Sem Plano", 6, 1080), cat("Corrida - Sem Plano", 12, 2040),
  cat("Corrida - Start", 6, 960), cat("Corrida - Start", 12, 1920),
  cat("Corrida - Pro", 6, 840), cat("Corrida - Pro", 12, 1680),
];

let seq = 0;
const item = (over: Partial<CampanhaItem>): CampanhaItem => ({
  id: `i${++seq}`, tipo: "kit_fortem", rota: null, tier: null, nivel: null, prova_nome: null, distancia: null,
  descricao: null, valor: 0, isento: false, condicao: null, valido_ate: "2026-12-31", ativo: true,
  vagas_totais: null, vagas_utilizadas: 0, ...over,
});
const ITENS = (bonusLigado = true, nbLigada = false): CampanhaItem[] => [
  item({ tipo: "bonus_semestral", rota: "ambos", isento: true, ativo: bonusLigado, valido_ate: "2099-12-31" }),
  item({ tipo: "kit_fortem", rota: "prospect", nivel: "kit_1", descricao: "Kit 1", valor: 79 }),
  // kit vencido em agosto: o visitante não vê, então não pode entrar na conta
  item({ tipo: "kit_fortem", rota: "prospect", nivel: "kit_2", descricao: "Kit 2", valor: 119, valido_ate: "2026-08-20" }),
  item({ tipo: "kit_fortem", rota: "aluno", nivel: "kit_1", descricao: "Kit aluno", isento: true, ativo: false }),
  item({ tipo: "avaliacao_funcional", tier: "prospect", descricao: "Avaliação Funcional", valor: 200 }),
  item({ tipo: "mipoa", rota: "ambos", prova_nome: "MIPOA", descricao: "Inscrição", valor: 289 }),
  // NB retirada da /corrida em 08/12/2026: as linhas ficam no banco, desligadas
  item({ tipo: "cortesia_nb", rota: "ambos", prova_nome: "NB", descricao: "NB 42k", valor: 144.5, valido_ate: "2026-11-30", vagas_totais: 10, vagas_utilizadas: 1, ativo: nbLigada }),
  item({ tipo: "prova_avulsa", rota: "somente_provas", prova_nome: "NB", distancia: "21K", valor: 319, ativo: nbLigada }),
  item({ tipo: "prova_avulsa", rota: "somente_provas", prova_nome: "MIPOA", distancia: "5K", valor: 289 }),
];

interface Escolha {
  rota: Rota; tier?: Tier | null; periodo?: Periodo; kitNivel?: string | null; avaliacao?: boolean;
  mipoa?: boolean; provas?: { prova: "MIPOA"; distancia: "5K" | "10K" | "21K" | "42K" }[];
}

/** Corpo do pedido como a página monta (mesma conta da tela). */
function corpoDaTela(e: Escolha, itens = ITENS()) {
  const periodo = e.periodo ?? "anual";
  const oferta = montarOfertaCorrida({ rota: e.rota, tier: e.tier ?? null, planos: PLANOS, itens, hoje: HOJE });
  const provasSel = {
    MIPOA: { ativo: false, distancia: "5K" as const },
    ...Object.fromEntries((e.provas ?? []).map((p) => [p.prova, { ativo: true, distancia: p.distancia }])),
  };
  const resumo = calcularResumoCorrida({
    oferta, rota: e.rota, periodo, kitNivel: e.kitNivel ?? null, mipoa: !!e.mipoa,
    distanciaMipoa: "5K", avaliacao: !!e.avaliacao, provasSel, maxParcelas: maxParcelasPeriodo(e.rota, periodo),
  })!;
  return {
    rota: e.rota, tier: e.tier ?? null,
    periodo: e.rota === "somente_provas" ? periodo : periodoEfetivo(e.rota, periodo),
    kitNivel: e.kitNivel ?? null, avaliacao: !!e.avaliacao,
    mipoa: { ativo: e.rota !== "somente_provas" && !!e.mipoa, distancia: "5K" },
    provasSel: (e.provas ?? []).map((p) => ({ prova: p.prova, nome: p.prova, distancia: p.distancia })),
    pedidoResumo: { linhas: resumo.linhas, total: resumo.hoje, recorrente_mensal: resumo.recorrente },
  };
}
const recalc = (body: unknown, itens = ITENS()) => recalcularPedidoCorrida({ body, planos: PLANOS, itens, hoje: HOJE });
const totalDe = (r: ReturnType<typeof recalc>) => (r.ok ? r.resumo.hoje : null);

describe("pedido honesto é aceito com o valor do catálogo", () => {
  const casos: [string, Escolha, number][] = [
    ["Prospect Semestral (Pix ou cartão)", { rota: "prospect", periodo: "semestral" }, 1080],
    ["Prospect Anual + kit + avaliação + MIPOA", { rota: "prospect", periodo: "anual", kitNivel: "kit_1", avaliacao: true, mipoa: true }, 2040 + 79 + 200 + 289],
    ["Prospect Mensal (recorrência)", { rota: "prospect", periodo: "mensal" }, 200],
    ["Sem Plano Semestral", { rota: "somente_corrida", periodo: "semestral" }, 1080],
    ["Aluno Pro Semestral", { rota: "aluno", tier: "pro", periodo: "semestral" }, 840],
    ["Aluno Start pedindo Mensal cai no Anual", { rota: "aluno", tier: "start", periodo: "mensal" }, 1920],
    ["Somente provas", { rota: "somente_provas", provas: [{ prova: "MIPOA", distancia: "5K" }] }, 289],
  ];
  it.each(casos)("%s", (_n, escolha, esperado) => {
    const r = recalc(corpoDaTela(escolha));
    expect(r.ok).toBe(true);
    expect(totalDe(r)).toBe(esperado);
  });
  it("Mensal informa a recorrência calculada pelo servidor", () => {
    const r = recalc(corpoDaTela({ rota: "prospect", periodo: "mensal" }));
    expect(r.ok && r.resumo.recorrente).toBe(200);
  });
});

describe("total adulterado no navegador é recusado", () => {
  it("total menor, zero ou com desconto inventado", () => {
    for (const total of [1, 0, 1079.99, 540]) {
      const body = corpoDaTela({ rota: "prospect", periodo: "semestral" });
      const r = recalc({ ...body, pedidoResumo: { ...body.pedidoResumo, total } });
      expect(r).toMatchObject({ ok: false, erro: "total_divergente", esperado: 1080 });
    }
  });
  it("total negativo ou não numérico é inválido", () => {
    const body = corpoDaTela({ rota: "prospect", periodo: "semestral" });
    expect(recalc({ ...body, pedidoResumo: { total: -5 } })).toMatchObject({ ok: false, erro: "total_invalido" });
    expect(recalc({ ...body, pedidoResumo: { total: "abc" } })).toMatchObject({ ok: false, erro: "total_invalido" });
  });
  it("linhas enviadas pelo navegador não mudam o que o servidor grava", () => {
    const body = corpoDaTela({ rota: "prospect", periodo: "semestral" });
    const r = recalc({ ...body, pedidoResumo: { total: 1080, linhas: [{ label: "Kit Fortem — grátis", valor: 0 }] } });
    expect(r.ok && r.resumo.linhas.some((l) => /Kit/.test(l.label))).toBe(false);
  });
  it("item vencido ou desligado não entra: total com ele diverge", () => {
    const body = corpoDaTela({ rota: "prospect", periodo: "anual" });
    const r = recalc({ ...body, kitNivel: "kit_2", pedidoResumo: { total: 2040 + 119 } });
    expect(r).toMatchObject({ ok: false, erro: "total_divergente", esperado: 2040 });
  });
  it("prova sem valor cadastrado não entra de graça", () => {
    const body = corpoDaTela({ rota: "somente_provas", provas: [{ prova: "MIPOA", distancia: "5K" }] });
    const r = recalc({ ...body, provasSel: [{ prova: "MIPOA", distancia: "42K" }] });
    expect(r).toMatchObject({ ok: false, erro: "prova_indisponivel" });
  });
  it("rota desconhecida, plano Max e aluno sem plano informado são recusados", () => {
    expect(recalc({ rota: "outra", pedidoResumo: { total: 0 } })).toMatchObject({ ok: false, erro: "rota_invalida" });
    expect(recalc({ rota: "aluno", tier: "max", periodo: "anual", pedidoResumo: { total: 0 } })).toMatchObject({ ok: false, erro: "tier_invalido" });
    expect(recalc({ rota: "aluno", tier: null, periodo: "anual", pedidoResumo: { total: 0 } })).toMatchObject({ ok: false, erro: "tier_invalido" });
  });
});

describe("7º mês de cortesia: quem ganha", () => {
  const temBonus = (e: Escolha, itens = ITENS()) => {
    const r = recalc(corpoDaTela(e, itens), itens);
    return r.ok && r.resumo.linhas.some((l) => l.label === LINHA_BONUS_LABEL);
  };
  it("Semestral de Prospect e de Sem Plano ganham, sem mudar o total", () => {
    expect(temBonus({ rota: "prospect", periodo: "semestral" })).toBe(true);
    expect(temBonus({ rota: "somente_corrida", periodo: "semestral" })).toBe(true);
    expect(totalDe(recalc(corpoDaTela({ rota: "prospect", periodo: "semestral" })))).toBe(1080);
  });
  it("alunos Start/Start+/Power/Pro não ganham; Mensal e Anual também não", () => {
    expect(temBonus({ rota: "aluno", tier: "pro", periodo: "semestral" })).toBe(false);
    expect(temBonus({ rota: "aluno", tier: "start", periodo: "semestral" })).toBe(false);
    expect(temBonus({ rota: "prospect", periodo: "anual" })).toBe(false);
    expect(temBonus({ rota: "prospect", periodo: "mensal" })).toBe(false);
  });
  it("promoção desligada: ninguém ganha", () => {
    expect(temBonus({ rota: "prospect", periodo: "semestral" }, ITENS(false))).toBe(false);
  });
});

describe("NB retirada da /corrida: pedido novo é recusado", () => {
  // Mesmo que alguém religue as linhas no banco, o servidor não aceita a NB.
  for (const nbLigada of [false, true]) {
    const itens = () => ITENS(true, nbLigada);
    const rotulo = nbLigada ? "linhas religadas" : "linhas desligadas";
    it(`inscrição avulsa da NB (${rotulo})`, () => {
      const body = corpoDaTela({ rota: "somente_provas", provas: [{ prova: "MIPOA", distancia: "5K" }] }, itens());
      const r = recalc({ ...body, provasSel: [{ prova: "NB", distancia: "21K" }], pedidoResumo: { total: 319 } }, itens());
      expect(r).toEqual({ ok: false, erro: "prova_encerrada" });
    });
    it(`NB junto com outra prova (${rotulo})`, () => {
      const body = corpoDaTela({ rota: "somente_provas", provas: [{ prova: "MIPOA", distancia: "5K" }] }, itens());
      const r = recalc({ ...body, provasSel: [...body.provasSel, { prova: "NB", distancia: "21K" }], pedidoResumo: { total: 289 + 319 } }, itens());
      expect(r).toEqual({ ok: false, erro: "prova_encerrada" });
    });
    it(`inscrição da NB com 50% no Anual (${rotulo})`, () => {
      const body = corpoDaTela({ rota: "prospect", periodo: "anual" }, itens());
      const r = recalc({ ...body, cortesiaNb: { ativo: true, distancia: "5K" }, pedidoResumo: { total: 2040 + 144.5 } }, itens());
      expect(r).toEqual({ ok: false, erro: "prova_encerrada" });
    });
    it(`a oferta não traz a NB (${rotulo})`, () => {
      const avulsa = montarOfertaCorrida({ rota: "somente_provas", planos: PLANOS, itens: itens(), hoje: HOJE })!;
      expect(avulsa.provaValor?.("NB" as never, "21K")).toBeUndefined();
      expect(avulsa.provaValor?.("MIPOA", "5K")?.valor).toBe(289);
      const anual = montarOfertaCorrida({ rota: "prospect", planos: PLANOS, itens: itens(), hoje: HOJE })!;
      expect(Object.keys(anual)).not.toContain("cortesia");
    });
  }
  it("Anual segue vendido sem NB, e quem manda cortesiaNb desligada não é afetado", () => {
    const body = corpoDaTela({ rota: "prospect", periodo: "anual", mipoa: true });
    const r = recalc({ ...body, cortesiaNb: { ativo: false, distancia: "5K" } });
    expect(totalDe(r)).toBe(2040 + 289);
    expect(r.ok && r.resumo.linhas.some((l) => /NB|New Balance/i.test(l.label))).toBe(false);
  });
  it("o 7º mês do Semestral continua valendo", () => {
    const r = recalc(corpoDaTela({ rota: "prospect", periodo: "semestral" }));
    expect(r.ok && r.resumo.linhas.some((l) => l.label === LINHA_BONUS_LABEL)).toBe(true);
    expect(totalDe(r)).toBe(1080);
  });
});
