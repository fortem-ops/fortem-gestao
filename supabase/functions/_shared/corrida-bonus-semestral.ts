// Promoção "feche 6 meses e o 7º é cortesia" do plano Semestral da /corrida.
// Módulo puro (sem Deno/banco) para ser usado pelo pedido, pelo e-mail e pelos testes.
// A decisão é sempre do servidor, na criação do pedido; o valor cobrado nunca muda.

export type PeriodoCorrida = "mensal" | "semestral" | "anual";

export const MESES_BONUS_SEMESTRAL = 1;

/** Rótulo único da linha de cortesia no resumo do pedido (site, link e e-mail). */
export const LINHA_BONUS_LABEL = "7º mês de cortesia — Plano Semestral";
export const LINHA_BONUS_NOTA = "6 meses + 1 mês de cortesia, sem custo";

export interface PromoBonusSemestral {
  ativo?: boolean | null;
  valido_ate?: string | null;
  vagas_totais?: number | null;
  vagas_utilizadas?: number | null;
}

export interface LinhaResumo {
  label?: unknown;
  valor?: unknown;
  nota?: unknown;
  [k: string]: unknown;
}

/** Data de hoje (UTC) em AAAA-MM-DD, mesma referência usada no restante do pedido. */
export function hojeIso(agora: Date = new Date()): string {
  return agora.toISOString().slice(0, 10);
}

/** Promoção disponível: ligada, dentro da validade (quando há data) e com vaga (quando há limite). */
export function bonusSemestralDisponivel(promo: PromoBonusSemestral | null | undefined, hoje: string): boolean {
  if (!promo || promo.ativo !== true) return false;
  if (promo.valido_ate && promo.valido_ate < hoje) return false;
  const totais = promo.vagas_totais ?? null;
  if (totais !== null && Number(promo.vagas_utilizadas ?? 0) >= Number(totais)) return false;
  return true;
}

export function mesesPagosPeriodo(periodo: PeriodoCorrida): number {
  return periodo === "mensal" ? 1 : periodo === "semestral" ? 6 : 12;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Soma meses a uma data AAAA-MM-DD (mesma conta histórica do pedido da corrida). */
export function somarMeses(dataIso: string, meses: number): string {
  const [a, m, d] = dataIso.split("-").map(Number);
  const fim = new Date(Date.UTC(a, m - 1 + meses, d));
  return `${fim.getUTCFullYear()}-${pad(fim.getUTCMonth() + 1)}-${pad(fim.getUTCDate())}`;
}

export interface VigenciaCorrida {
  mesesPagos: number;
  mesesBonus: number;
  dataInicio: string;
  dataFim: string;
}

/** O 7º mês só vale para quem não tem plano de treino: Prospect e Sem Plano. */
export const ROTAS_BONUS_SEMESTRAL = ["prospect", "somente_corrida"] as const;
export const rotaGanhaBonusSemestral = (rota: unknown): boolean =>
  (ROTAS_BONUS_SEMESTRAL as readonly unknown[]).includes(rota);

/**
 * Vigência do plano: só o Semestral de Prospect/Sem Plano, com a promoção disponível,
 * ganha o mês de cortesia. Sem `rota` informada, ninguém ganha.
 */
export function calcularVigenciaCorrida(params: {
  periodo: PeriodoCorrida;
  rota?: string | null;
  dataInicio: string;
  promo?: PromoBonusSemestral | null;
  hoje?: string;
}): VigenciaCorrida {
  const mesesPagos = mesesPagosPeriodo(params.periodo);
  const concede =
    params.periodo === "semestral" &&
    rotaGanhaBonusSemestral(params.rota) &&
    bonusSemestralDisponivel(params.promo, params.hoje ?? params.dataInicio);
  const mesesBonus = concede ? MESES_BONUS_SEMESTRAL : 0;
  return {
    mesesPagos,
    mesesBonus,
    dataInicio: params.dataInicio,
    dataFim: somarMeses(params.dataInicio, mesesPagos + mesesBonus),
  };
}

export function dataBr(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

/** Parágrafo do contrato: o período contratado segue de 6 meses; a cortesia não tem valor financeiro. */
export function paragrafoCondicaoPromocional(dataFimIso: string): string {
  return (
    "<p><strong>Condição promocional</strong> – Como condição promocional, a CONTRATADA concede ao ALUNO " +
    "1 (um) mês adicional de cortesia, sem custo, ao final do período contratado, encerrando-se a prestação " +
    `dos serviços em ${dataBr(dataFimIso)}. O mês de cortesia não tem valor financeiro, não gera restituição ` +
    "e não entra no cálculo de multa.</p>"
  );
}

/**
 * Insere o parágrafo logo após a linha "Vigência: ..." da Cláusula 5ª.
 * Sem a âncora o pedido falha: nunca conceder o bônus com um contrato que não o descreve.
 */
export function inserirCondicaoPromocional(html: string, vigenciaTexto: string, paragrafo: string): string {
  const ancora = `Vigência: ${vigenciaTexto}</p>`;
  const i = html.indexOf(ancora);
  if (i < 0) throw new Error("template_sem_ancora_vigencia");
  const corte = i + ancora.length;
  return `${html.slice(0, corte)}\n${paragrafo}${html.slice(corte)}`;
}

const ehLinhaBonus = (l: LinhaResumo) => /7º mês de cortesia/i.test(String(l?.label ?? ""));

/**
 * O resumo chega do navegador: a linha de cortesia só fica se o servidor concedeu o bônus
 * (e é acrescentada logo após a linha do plano quando faltou).
 */
export function normalizarLinhasBonus<T extends LinhaResumo>(linhas: T[] | null | undefined, concedido: boolean): LinhaResumo[] {
  const base: LinhaResumo[] = Array.isArray(linhas) ? linhas.filter((l) => !ehLinhaBonus(l)) : [];
  if (!concedido) return base;
  const linha: LinhaResumo = { label: LINHA_BONUS_LABEL, valor: 0, nota: LINHA_BONUS_NOTA };
  const iPlano = base.findIndex((l) => /Plano Semestral/i.test(String(l?.label ?? "")));
  const pos = iPlano >= 0 ? iPlano + 1 : Math.min(1, base.length);
  return [...base.slice(0, pos), linha, ...base.slice(pos)];
}

/** Lê o bônus gravado em vendas.observacoes (JSON). */
export function bonusDaVenda(observacoes: unknown): { meses: number; data_fim: string } | null {
  try {
    const obs = JSON.parse(String(observacoes ?? "{}"));
    const b = obs?.bonus_semestral;
    if (b && Number(b.meses) > 0 && typeof b.data_fim === "string") return { meses: Number(b.meses), data_fim: b.data_fim };
  } catch { /* observacoes não-JSON */ }
  return null;
}
