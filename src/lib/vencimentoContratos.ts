/**
 * Relatório de Vencimento de Contratos (Análise › Relatórios › Vencimentos).
 * Funções puras: datas sempre como "AAAA-MM-DD" no calendário de Brasília.
 */

export type VigenciaContrato = "anual" | "semestral" | "mensal";
export type RenovacaoFiltro = "todas" | "automatica" | "manual";
export type FaixaAlerta = "vencido" | "critico" | "atencao" | "normal";

export interface ContratoVencimento {
  id: string;
  alunoId: string;
  alunoNome: string;
  plano: string;
  vigencia: string;
  status: string;
  dataInicio: string | null;
  dataFim: string;
  renovacaoAutomatica: boolean;
  consultorId: string | null;
  consultorNome: string | null;
  valor: number;
  equipe: boolean;
}

export interface FiltrosVencimento {
  /** Ponta inicial do período (inclusiva); vazio = sem limite. */
  de: string;
  /** Ponta final do período (inclusiva); vazio = sem limite. */
  ate: string;
  busca: string;
  vigencias: string[];
  plano: string;
  renovacao: RenovacaoFiltro;
  consultor: string;
  /** "AAAA-MM" ou vazio. */
  mes: string;
}

export const VIGENCIAS: { valor: VigenciaContrato; rotulo: string }[] = [
  { valor: "anual", rotulo: "Anual" },
  { valor: "semestral", rotulo: "Semestral" },
  { valor: "mensal", rotulo: "Mensal" },
];

/** Mensal renova todo mês e esconderia os demais: fica fora do filtro inicial. */
export const VIGENCIAS_PADRAO: VigenciaContrato[] = ["anual", "semestral"];
export const SEM_CONSULTOR = "sem";
export const DIAS_PERIODO_PADRAO = 90;

const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

export function hojeBrasilia(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function paraUtc(iso: string): number {
  const [a, m, d] = iso.split("-").map(Number);
  return Date.UTC(a, m - 1, d);
}

function deUtc(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function somarDias(iso: string, dias: number): string {
  return deUtc(paraUtc(iso) + dias * 86_400_000);
}

/** Dias corridos de `hoje` até `dataFim`; negativo = já venceu. */
export function diasAte(dataFim: string, hoje: string): number {
  return Math.round((paraUtc(dataFim) - paraUtc(hoje)) / 86_400_000);
}

export function faixaAlerta(dias: number): FaixaAlerta {
  if (dias < 0) return "vencido";
  if (dias <= 7) return "critico";
  if (dias <= 30) return "atencao";
  return "normal";
}

export function rotuloFaltam(dias: number): string {
  if (dias === 0) return "Vence hoje";
  if (dias === 1) return "1 dia";
  if (dias === -1) return "Venceu há 1 dia";
  if (dias < 0) return `Venceu há ${-dias} dias`;
  return `${dias} dias`;
}

export type AtalhoPeriodo = "este_mes" | "proximo_mes" | "30d" | "60d" | "90d" | "ano";

export function periodoAtalho(atalho: AtalhoPeriodo, hoje: string): { de: string; ate: string } {
  const [ano, mes] = hoje.split("-").map(Number);
  const mesInteiro = (a: number, m: number) => ({
    de: deUtc(Date.UTC(a, m - 1, 1)),
    ate: deUtc(Date.UTC(a, m, 0)),
  });
  switch (atalho) {
    case "este_mes":
      return mesInteiro(ano, mes);
    case "proximo_mes":
      return mesInteiro(ano, mes + 1);
    case "30d":
      return { de: hoje, ate: somarDias(hoje, 30) };
    case "60d":
      return { de: hoje, ate: somarDias(hoje, 60) };
    case "90d":
      return { de: hoje, ate: somarDias(hoje, 90) };
    case "ano":
      return { de: `${ano}-01-01`, ate: `${ano}-12-31` };
  }
}

export function periodoPadrao(hoje: string): { de: string; ate: string } {
  return { de: hoje, ate: somarDias(hoje, DIAS_PERIODO_PADRAO) };
}

function normalizar(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/** Tudo menos período e mês: base dos indicadores que não dependem do período escolhido. */
export function filtrarSemPeriodo(rows: ContratoVencimento[], f: FiltrosVencimento): ContratoVencimento[] {
  const q = normalizar(f.busca);
  return rows.filter((r) => {
    if (r.equipe) return false;
    if (!f.vigencias.includes(r.vigencia)) return false;
    if (f.plano !== "todos" && r.plano !== f.plano) return false;
    if (f.renovacao === "automatica" && !r.renovacaoAutomatica) return false;
    if (f.renovacao === "manual" && r.renovacaoAutomatica) return false;
    if (f.consultor === SEM_CONSULTOR && r.consultorId) return false;
    if (f.consultor !== "todos" && f.consultor !== SEM_CONSULTOR && r.consultorId !== f.consultor) return false;
    if (q && !normalizar(r.alunoNome).includes(q)) return false;
    return true;
  });
}

/** Período com as duas pontas inclusivas. */
export function filtrarPeriodo(rows: ContratoVencimento[], de: string, ate: string): ContratoVencimento[] {
  return rows.filter((r) => (!de || r.dataFim >= de) && (!ate || r.dataFim <= ate));
}

export function filtrarMes(rows: ContratoVencimento[], mes: string): ContratoVencimento[] {
  return mes ? rows.filter((r) => r.dataFim.slice(0, 7) === mes) : rows;
}

export function ordenarPorVencimento(rows: ContratoVencimento[]): ContratoVencimento[] {
  return [...rows].sort(
    (a, b) => a.dataFim.localeCompare(b.dataFim) || a.alunoNome.localeCompare(b.alunoNome, "pt-BR"),
  );
}

export function rotuloMes(mes: string): string {
  const [ano, m] = mes.split("-").map(Number);
  return `${MESES[m - 1]} ${ano}`;
}

export function rotuloMesCurto(mes: string): string {
  const [ano, m] = mes.split("-").map(Number);
  return `${MESES[m - 1].slice(0, 3).toLowerCase()}/${String(ano).slice(2)}`;
}

export interface GrupoMes {
  mes: string;
  rotulo: string;
  itens: ContratoVencimento[];
  valor: number;
}

export function agruparPorMes(rows: ContratoVencimento[]): GrupoMes[] {
  const mapa = new Map<string, ContratoVencimento[]>();
  for (const r of ordenarPorVencimento(rows)) {
    const mes = r.dataFim.slice(0, 7);
    mapa.set(mes, [...(mapa.get(mes) ?? []), r]);
  }
  return [...mapa.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([mes, itens]) => ({
      mes,
      rotulo: rotuloMes(mes),
      itens,
      valor: itens.reduce((s, r) => s + r.valor, 0),
    }));
}

export interface ResumoVencimento {
  noPeriodo: number;
  proximos30: number;
  vencidos: number;
  valor: number;
}

/**
 * `base` = contratos já filtrados sem o período; `listados` = o que aparece na lista.
 * "Já vencidos" conta só contratos que continuam ativos depois da data final.
 */
export function resumir(base: ContratoVencimento[], listados: ContratoVencimento[], hoje: string): ResumoVencimento {
  let proximos30 = 0;
  let vencidos = 0;
  for (const r of base) {
    const dias = diasAte(r.dataFim, hoje);
    if (dias >= 0 && dias <= 30) proximos30 += 1;
    if (dias < 0 && r.status === "ativo") vencidos += 1;
  }
  return {
    noPeriodo: listados.length,
    proximos30,
    vencidos,
    valor: listados.reduce((s, r) => s + r.valor, 0),
  };
}

function dataBR(iso: string | null): string {
  if (!iso) return "";
  const [a, m, d] = iso.split("-");
  return `${d}/${m}/${a}`;
}

export const COLUNAS_EXPORTACAO = [
  { key: "vencimento", label: "Vencimento" },
  { key: "aluno", label: "Aluno" },
  { key: "plano", label: "Plano" },
  { key: "vigencia", label: "Vigência" },
  { key: "inicio", label: "Início" },
  { key: "faltam", label: "Faltam" },
  { key: "renovacao", label: "Renovação" },
  { key: "consultor", label: "Consultor" },
  { key: "situacao", label: "Situação" },
  { key: "valor", label: "Valor" },
];

export function linhasExportacao(rows: ContratoVencimento[], hoje: string): Record<string, unknown>[] {
  return ordenarPorVencimento(rows).map((r) => ({
    vencimento: dataBR(r.dataFim),
    aluno: r.alunoNome,
    plano: r.plano,
    vigencia: rotuloVigencia(r.vigencia),
    inicio: dataBR(r.dataInicio),
    faltam: rotuloFaltam(diasAte(r.dataFim, hoje)),
    renovacao: r.renovacaoAutomatica ? "Automática" : "Manual",
    consultor: r.consultorNome ?? "",
    situacao: r.status,
    valor: r.valor.toFixed(2).replace(".", ","),
  }));
}

export function rotuloVigencia(v: string): string {
  return VIGENCIAS.find((x) => x.valor === v)?.rotulo ?? v;
}

export { dataBR as dataVencimentoBR };
