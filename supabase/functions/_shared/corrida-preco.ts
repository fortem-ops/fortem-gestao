/**
 * Cálculo puro do resumo de preço da Campanha Corrida (sem Deno, sem banco).
 * Usado pela tela (via src/lib/corridaPreco.ts) e por `corrida-criar-pedido`,
 * que recalcula o total no servidor e recusa o pedido se o navegador divergir.
 */

export type Rota = "aluno" | "somente_corrida" | "prospect" | "somente_provas";
export type Tier = "start" | "start_plus" | "power" | "pro";

/** Nome do plano de Corrida no catálogo para cada plano de treino do aluno. */
export const TIER_NOME: Record<Tier, string> = {
  start: "Corrida - Start",
  start_plus: "Corrida - Start+",
  power: "Corrida - Power",
  pro: "Corrida - Pro",
};

export const ehTier = (v: unknown): v is Tier => typeof v === "string" && Object.prototype.hasOwnProperty.call(TIER_NOME, v);
export type Periodo = "mensal" | "semestral" | "anual";
export type Distancia = "5K" | "10K" | "21K" | "42K";
export type ProvaKey = "NB" | "MIPOA";

/** Máximo de parcelas no cartão para o período semestral. */
export const MAX_PARCELAS_SEMESTRAL = 6;

/**
 * Período efetivo: apenas a rota Prospect tem mensalidade recorrente.
 * Nas demais rotas, "mensal" cai para o plano anual (comportamento histórico).
 */
export function periodoEfetivo(rota: Rota | null, periodo: Periodo): Periodo {
  if (rota === "prospect" || rota === "somente_corrida") return periodo;
  return periodo === "mensal" ? "anual" : periodo;
}

/** Máximo de parcelas conforme rota e período. */
export function maxParcelasPeriodo(rota: Rota | null, periodo: Periodo): number {
  const p = periodoEfetivo(rota, periodo);
  if (p === "semestral") return MAX_PARCELAS_SEMESTRAL;
  return 12;
}


export interface PlanoCatalogo {
  nome: string;
  periodo_meses: number;
  valor: number;
}

export interface CampanhaItem {
  id: string;
  tipo: string;
  rota: string | null;
  tier: string | null;
  nivel: string | null;
  prova_nome: string | null;
  distancia: string | null;
  descricao: string | null;
  valor: number;
  isento: boolean;
  condicao: string | null;
  imagem_url?: string | null;
  valido_ate?: string | null;
  vagas_totais?: number | null;
  vagas_utilizadas?: number | null;
  ativo?: boolean | null;
}

/** Linha do resumo do 7º mês de cortesia (mesmo texto usado pelo servidor). */
export const LINHA_BONUS_LABEL = "7º mês de cortesia — Plano Semestral";
export const LINHA_BONUS_NOTA = "6 meses + 1 mês de cortesia, sem custo";

/** Data usada para "sem data de término": a promoção vale até ser desligada no painel. */
export const BONUS_SEM_VALIDADE = "2099-12-31";

type PromoBonus = Pick<CampanhaItem, "ativo" | "valido_ate" | "vagas_totais" | "vagas_utilizadas">;

/**
 * Promoção "feche 6 meses e o 7º é cortesia": ligada, dentro da validade (quando houver)
 * e com vaga (quando houver limite). Só orienta a tela; quem concede é o servidor.
 */
export function bonusSemestralDisponivel(item?: PromoBonus | null, hoje: Date = new Date()) {
  if (!item || item.ativo !== true) return false;
  if (item.valido_ate && item.valido_ate < hoje.toISOString().slice(0, 10)) return false;
  const totais = item.vagas_totais ?? null;
  if (totais !== null && (item.vagas_utilizadas ?? 0) >= totais) return false;
  return true;
}

/** O 7º mês só vale para quem não tem plano de treino: Prospect e Sem Plano. */
export const bonusSemestralElegivelRota = (rota: Rota | string | null | undefined) =>
  rota === "prospect" || rota === "somente_corrida";

/** Itens que o visitante enxerga: ligados e dentro da validade (mesma regra da leitura pública). */
export function itensVisiveis<T extends Pick<CampanhaItem, "ativo" | "valido_ate">>(itens: T[], hoje: Date = new Date()): T[] {
  const h = hoje.toISOString().slice(0, 10);
  return itens.filter((i) => i.ativo !== false && (!i.valido_ate || i.valido_ate >= h));
}

/** Valor cheio da inscrição NB 42k, derivado do banco: a linha cortesia_nb é 50% OFF. */
export const valorCheioNb = (item?: Pick<CampanhaItem, "valor"> | null) =>
  item ? Number(item.valor) * 2 : null;

/** O desconto de 50% na inscrição da NB está disponível? (data válida + vagas). */
export function descontoNbDisponivel(item?: CampanhaItem | null, hoje: Date = new Date()) {
  if (!item) return false;
  if (item.valido_ate) {
    const hojeStr = hoje.toISOString().slice(0, 10);
    if (item.valido_ate < hojeStr) return false;
  }
  const totais = item.vagas_totais ?? null;
  if (totais !== null && (item.vagas_utilizadas ?? 0) >= totais) return false;
  return true;
}

export function vagasRestantesNb(item?: CampanhaItem | null) {
  if (!item || item.vagas_totais == null) return null;
  return Math.max(0, Number(item.vagas_totais) - Number(item.vagas_utilizadas ?? 0));
}

/* Datas oficiais das provas */
export const PROVA_LABEL: Record<ProvaKey, string> = {
  NB: "NB 42k 2027",
  MIPOA: "42ª Maratona Internacional de Porto Alegre 2027",
};

export const PROVA_DATAS: Record<ProvaKey, { curtas: string; maratona: string }> = {
  NB: { curtas: "21 de agosto de 2027", maratona: "22 de agosto de 2027" },
  MIPOA: { curtas: "5 de junho de 2027", maratona: "6 de junho de 2027" },
};

export const dataProva = (prova: ProvaKey, distancia: Distancia) =>
  distancia === "42K" ? PROVA_DATAS[prova].maratona : PROVA_DATAS[prova].curtas;

export const brl = (v: number) =>
  v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/* Nome do plano exibido ao cliente (esconde nomenclatura interna) */
export const PLANO_NOME_EXIBICAO: Record<string, string> = {
  "Corrida - Prospect": "Assessoria de Corrida Fortem",
  "Corrida - Sem Plano": "Corrida Fortem (sem plano de treino)",
};

export const nomePlanoExibicao = (nome: string) => PLANO_NOME_EXIBICAO[nome] ?? nome;

export interface OfertaCorrida {
  planoAnual?: PlanoCatalogo | null;
  planoSemestral?: PlanoCatalogo | null;
  planoMensal?: PlanoCatalogo | null;
  kits: CampanhaItem[];
  aval?: CampanhaItem | null;
  cortesia?: CampanhaItem | null;
  /** Item da promoção do Semestral, só quando disponível. */
  bonusSemestral?: CampanhaItem | null;
  mipoaItem?: CampanhaItem | null;
  provaValor?: ((prova: ProvaKey, distancia: Distancia) => CampanhaItem | undefined) | null;
}

export interface ResumoParams {
  oferta: OfertaCorrida | null;
  rota: Rota | null;
  periodo: Periodo;
  distanciaCortesia: Distancia;
  kitNivel: string | null;
  mipoa: boolean;
  distanciaMipoa: Distancia;
  avaliacao: boolean;
  provasSel: Record<ProvaKey, { ativo: boolean; distancia: Distancia }>;
  maxParcelas: number;
  incluirNb?: boolean;
}

export interface ResumoLinha {
  label: string;
  valor: number;
  nota?: string;
}

export interface ResumoCorrida {
  linhas: ResumoLinha[];
  hoje: number;
  recorrente: number;
}

export function calcularResumoCorrida(params: ResumoParams): ResumoCorrida | null {
  const {
    oferta,
    rota,
    periodo,
    distanciaCortesia,
    kitNivel,
    mipoa,
    distanciaMipoa,
    avaliacao,
    provasSel,
    maxParcelas,
    incluirNb = true,
  } = params;

  if (!oferta || !rota) return null;
  const linhas: ResumoLinha[] = [];
  let hoje = 0;
  let recorrente = 0;

  if (rota === "somente_provas") {
    (["NB", "MIPOA"] as ProvaKey[]).forEach((pk) => {
      const sel = provasSel[pk];
      if (!sel.ativo) return;
      const item = oferta.provaValor?.(pk, sel.distancia);
      if (!item) return;
      linhas.push({
        label: `${PROVA_LABEL[pk]} — ${sel.distancia} · ${dataProva(pk, sel.distancia)}`,
        valor: Number(item.valor),
      });
      hoje += Number(item.valor);
    });
  } else {
    const efetivo = periodoEfetivo(rota, periodo);
    const p =
      efetivo === "mensal"
        ? oferta.planoMensal
        : efetivo === "semestral"
          ? oferta.planoSemestral
          : oferta.planoAnual;
    if (p) {
      const nomeExib = nomePlanoExibicao(p.nome);
      if (efetivo === "mensal") {
        linhas.push({ label: `${nomeExib} — Mensal`, valor: Number(p.valor), nota: "recorrência mensal no cartão" });
        hoje += Number(p.valor);
        recorrente = Number(p.valor);
      } else {
        const meses = efetivo === "semestral" ? 6 : 12;
        const parcelasMax =
          efetivo === "semestral" ? Math.min(MAX_PARCELAS_SEMESTRAL, maxParcelas) : maxParcelas;
        linhas.push({
          label: `${nomeExib} — ${brl(Number(p.valor) / meses)}/mês (Plano ${efetivo === "semestral" ? "Semestral" : "Anual"})`,
          valor: Number(p.valor),
          nota: `${brl(Number(p.valor))} em até ${parcelasMax}x`,
        });
        hoje += Number(p.valor);
        // 7º mês de cortesia: só no Semestral; não altera o total.
        if (efetivo === "semestral" && oferta.bonusSemestral) {
          linhas.push({ label: LINHA_BONUS_LABEL, valor: 0, nota: LINHA_BONUS_NOTA });
        }
      }
    }
    const descontoNbAtivo = incluirNb && oferta.cortesia && efetivo === "anual";
    if (descontoNbAtivo) {
      const c = oferta.cortesia!;
      const valorDescontoNb = c.isento ? 0 : Number(c.valor);
      const prefixo = valorDescontoNb === 0 ? "Cortesia" : "Inscrição NB 42k 2027 (50% OFF)";
      linhas.push({
        label: `${prefixo}: ${c.descricao} — ${distanciaCortesia} · ${dataProva("NB", distanciaCortesia)}`,
        valor: valorDescontoNb,
        nota: valorDescontoNb > 0 ? `de ${brl(valorCheioNb(c)!)} por ${brl(valorDescontoNb)}` : undefined,
      });
      hoje += valorDescontoNb;
    }
  }

  if (kitNivel) {
    const kit = oferta.kits.find((k) => k.nivel === kitNivel);
    if (kit) {
      linhas.push({ label: `Kit Fortem — ${kit.descricao}`, valor: kit.isento ? 0 : Number(kit.valor) });
      if (!kit.isento) hoje += Number(kit.valor);
    }
  }
  if (mipoa && oferta.mipoaItem) {
    linhas.push({
      label: `+MIPOA 2027 — ${oferta.mipoaItem.descricao} — ${distanciaMipoa} · ${dataProva("MIPOA", distanciaMipoa)}`,
      valor: Number(oferta.mipoaItem.valor),
    });
    hoje += Number(oferta.mipoaItem.valor);
  }
  if (avaliacao && oferta.aval) {
    linhas.push({ label: oferta.aval.descricao ?? "Avaliação Funcional", valor: Number(oferta.aval.valor) });
    hoje += Number(oferta.aval.valor);
  }

  return { linhas, hoje, recorrente };
}

/* ------------------------------------------------------------------ */
/* Oferta (o que está à venda para cada caminho)                       */
/* ------------------------------------------------------------------ */

/** Monta a oferta do caminho escolhido a partir do catálogo e dos itens visíveis. */
export function montarOfertaCorrida(params: {
  rota: Rota | null;
  tier?: Tier | null;
  planos: PlanoCatalogo[];
  itens: CampanhaItem[];
  hoje?: Date;
}): OfertaCorrida | null {
  const { rota, tier, planos } = params;
  if (!rota) return null;
  const hoje = params.hoje ?? new Date();
  const itens = itensVisiveis(params.itens, hoje);

  if (rota === "somente_provas") {
    const provaValor = (prova: ProvaKey, distancia: Distancia) =>
      itens.find((i) => i.tipo === "prova_avulsa" && i.prova_nome === prova && i.distancia === distancia);
    const kits = itens
      .filter((i) => i.tipo === "kit_fortem" && i.rota === "somente_provas")
      .sort((a, b) => (a.nivel ?? "").localeCompare(b.nivel ?? ""));
    const aval = itens.find((i) => i.tipo === "avaliacao_funcional" && i.tier === "somente_provas");
    return { provaValor, kits, aval, cortesia: null, mipoaItem: null, planoAnual: null, planoMensal: null };
  }

  let nomePlano: string;
  let tierAval: string;
  let kitRota: string;
  if (rota === "aluno" && tier) {
    nomePlano = TIER_NOME[tier];
    tierAval = tier;
    kitRota = "aluno";
  } else if (rota === "somente_corrida") {
    nomePlano = "Corrida - Sem Plano";
    tierAval = "somente_corrida";
    kitRota = "aluno";
  } else {
    nomePlano = "Corrida - Prospect";
    tierAval = "prospect";
    kitRota = "prospect";
  }

  const plano = (meses: number) => planos.find((p) => p.nome === nomePlano && p.periodo_meses === meses);
  const descontoNbItem = itens.find((i) => i.tipo === "cortesia_nb") ?? null;
  const bonusItem = itens.find((i) => i.tipo === "bonus_semestral") ?? null;

  return {
    planoAnual: plano(12),
    planoSemestral: plano(6),
    planoMensal: plano(1),
    kits: itens
      .filter((i) => i.tipo === "kit_fortem" && i.rota === kitRota)
      .sort((a, b) => (a.nivel ?? "").localeCompare(b.nivel ?? "")),
    aval: itens.find((i) => i.tipo === "avaliacao_funcional" && i.tier === tierAval),
    cortesia: descontoNbDisponivel(descontoNbItem, hoje) ? (descontoNbItem ?? undefined) : undefined,
    bonusSemestral: bonusSemestralElegivelRota(rota) && bonusSemestralDisponivel(bonusItem, hoje) ? bonusItem : null,
    mipoaItem: itens.find((i) => i.tipo === "mipoa" && i.rota === "ambos"),
    provaValor: null,
  };
}

/* ------------------------------------------------------------------ */
/* Recalcular o pedido no servidor                                      */
/* ------------------------------------------------------------------ */

const ROTAS: Rota[] = ["aluno", "somente_corrida", "prospect", "somente_provas"];
const ehDistancia = (v: unknown): v is Distancia => v === "5K" || v === "10K" || v === "21K" || v === "42K";
const distanciaOu5k = (v: unknown): Distancia => (ehDistancia(v) ? v : "5K");
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

export type PedidoRecalculado =
  | { ok: true; resumo: ResumoCorrida; periodo: Periodo; totalInformado: number }
  | { ok: false; erro: "rota_invalida" | "tier_invalido" | "total_invalido" | "prova_indisponivel" | "total_divergente"; esperado?: number; informado?: number };

/**
 * Refaz no servidor a conta que a tela mostrou, a partir do que foi escolhido
 * (nunca dos valores enviados), e compara com o total informado pelo navegador.
 */
export function recalcularPedidoCorrida(params: {
  body: unknown;
  planos: PlanoCatalogo[];
  itens: CampanhaItem[];
  hoje?: Date;
}): PedidoRecalculado {
  const body = obj(params.body);
  const rota = body.rota as Rota;
  if (!ROTAS.includes(rota)) return { ok: false, erro: "rota_invalida" };
  const tier = body.tier;
  if (rota === "aluno" && !ehTier(tier)) return { ok: false, erro: "tier_invalido" };

  const totalInformado = Number(obj(body.pedidoResumo).total ?? 0);
  if (!Number.isFinite(totalInformado) || totalInformado < 0) return { ok: false, erro: "total_invalido" };

  const periodoBody = String(body.periodo ?? "");
  const periodoPedido: Periodo = periodoBody === "semestral" ? "semestral" : periodoBody === "mensal" ? "mensal" : "anual";
  const periodo = periodoEfetivo(rota, periodoPedido);

  const oferta = montarOfertaCorrida({
    rota,
    tier: rota === "aluno" ? (tier as Tier) : null,
    planos: params.planos,
    itens: params.itens,
    hoje: params.hoje,
  });

  const provasSel: Record<ProvaKey, { ativo: boolean; distancia: Distancia }> = {
    NB: { ativo: false, distancia: "5K" },
    MIPOA: { ativo: false, distancia: "5K" },
  };
  if (rota === "somente_provas") {
    for (const p of Array.isArray(body.provasSel) ? body.provasSel : []) {
      const prova = obj(p).prova;
      const distancia = obj(p).distancia;
      if ((prova !== "NB" && prova !== "MIPOA") || !ehDistancia(distancia)) return { ok: false, erro: "prova_indisponivel" };
      // prova escolhida sem valor cadastrado não pode entrar de graça no pedido
      if (!oferta?.provaValor?.(prova, distancia)) return { ok: false, erro: "prova_indisponivel" };
      provasSel[prova] = { ativo: true, distancia };
    }
  }

  const cortesiaNb = obj(body.cortesiaNb);
  const mipoa = obj(body.mipoa);
  const resumo = calcularResumoCorrida({
    oferta,
    rota,
    periodo,
    distanciaCortesia: distanciaOu5k(cortesiaNb.distancia),
    kitNivel: typeof body.kitNivel === "string" && body.kitNivel ? body.kitNivel : null,
    mipoa: rota !== "somente_provas" && mipoa.ativo === true,
    distanciaMipoa: distanciaOu5k(mipoa.distancia),
    avaliacao: body.avaliacao === true,
    provasSel,
    maxParcelas: maxParcelasPeriodo(rota, periodo),
    incluirNb: cortesiaNb.ativo === true,
  });
  if (!resumo) return { ok: false, erro: "rota_invalida" };

  if (Math.round(resumo.hoje * 100) !== Math.round(totalInformado * 100)) {
    return { ok: false, erro: "total_divergente", esperado: resumo.hoje, informado: totalInformado };
  }
  return { ok: true, resumo, periodo, totalInformado };
}
