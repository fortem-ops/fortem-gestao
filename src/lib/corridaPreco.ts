/**
 * Cálculo puro do resumo de preço da Campanha Corrida.
 * Extraído de CorridaConfigurator.tsx sem alteração de comportamento.
 */

export type Rota = "aluno" | "somente_corrida" | "prospect" | "somente_provas";
export type Tier = "start" | "start_plus" | "power" | "pro" | "max";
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

/**
 * Promoção "feche 6 meses e o 7º é cortesia": ligada, dentro da validade e com vaga.
 * Só orienta a tela; quem concede o bônus é o servidor, ao criar o pedido.
 */
export function bonusSemestralDisponivel(item?: CampanhaItem | null, hoje: Date = new Date()) {
  if (!item || item.ativo !== true) return false;
  if (!item.valido_ate || item.valido_ate < hoje.toISOString().slice(0, 10)) return false;
  const totais = item.vagas_totais ?? null;
  if (totais !== null && (item.vagas_utilizadas ?? 0) >= totais) return false;
  return true;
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
