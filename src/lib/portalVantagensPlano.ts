/**
 * Vantagens do plano no portal do aluno, sempre a partir do cadastro real:
 * frequência do aluno, serviços gravados no plano e, na falta deles, os
 * créditos de serviço que o plano liberou. Nada de tabela fixa por tipo.
 */

/** Valor de `alunos.frequencia_semanal` que representa o plano Livre. */
export const FREQUENCIA_LIVRE = 5;

/** Tipos de plano que exibem o bloco "Vantagens do seu plano". */
const TIPOS_COM_VANTAGENS = new Set(["start", "start+", "power", "pro"]);

export interface FrequenciaPlano {
  livre: boolean;
  /** Rótulo curto do card de créditos da Home: "3x" ou "Livre". */
  curto: string;
  /** Linha de "Vantagens do seu plano": "Treinos 3x/semana". */
  vantagem: string;
}

/**
 * Frequência semanal de treino do aluno. Fonte única para a Home
 * ("POWER · 3X") e para Meu Plano ("Treinos 3x/semana").
 */
export function frequenciaPlano(frequenciaSemanal: number | null | undefined): FrequenciaPlano | null {
  const n = Number(frequenciaSemanal ?? 0);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (n === FREQUENCIA_LIVRE) return { livre: true, curto: "Livre", vantagem: "Treinos livres" };
  return { livre: false, curto: `${n}x`, vantagem: `Treinos ${n}x/semana` };
}

/** Rótulo do plano no card de créditos da Home: "Power · 3x · Corrida". */
export function rotuloPlanoHome(tipo: string | null | undefined, frequenciaSemanal: number | null | undefined): string {
  if (!tipo) return "";
  const partes = tipo.split(/\s*[-–·]\s*/).map((p) => p.trim()).filter(Boolean);
  const corrida = partes.filter((p) => p.toUpperCase().includes("CORRIDA"));
  const principais = partes.filter((p) => !p.toUpperCase().includes("CORRIDA"));
  const label: string[] = [];
  if (principais.length) label.push(principais.join(" - "));
  const freq = frequenciaPlano(frequenciaSemanal);
  if (freq) label.push(freq.curto);
  if (corrida.length) label.push("Corrida");
  return label.join(" · ");
}

export interface CreditoServicoPlano {
  atividade: string | null;
  quantidade_inicial: number | null;
  ilimitado: boolean | null;
  origem_tipo: string | null;
  competencia?: string | null;
}

const ehTreino = (atividade: string | null | undefined) => (atividade ?? "").trim().toLowerCase() === "treino";

function rotuloCredito(atividade: string, quantidade: number, mensal: boolean, ilimitado: boolean): string {
  const consulta = atividade === "Nutrição" || atividade === "Reabilitação";
  if (ilimitado) return consulta ? `Consultas ${atividade} sem limite` : `${atividade} sem limite`;
  const nome = consulta ? `${quantidade === 1 ? "Consulta" : "Consultas"} ${atividade}` : atividade;
  return `${quantidade} ${nome}${mensal ? " por mês" : ""}`;
}

/**
 * Serviços incluídos no plano exibido. Usa `planos.servicos`; se estiver
 * vazio, usa os créditos de serviço do plano (origem "plano", exceto Treino).
 * Créditos mensais (com competência) contam a quantidade do mês mais recente.
 */
export function servicosDoPlano(
  servicosPlano: readonly (string | null)[] | null | undefined,
  creditos: readonly CreditoServicoPlano[] = [],
): string[] {
  const doCadastro = Array.from(
    new Set((servicosPlano ?? []).map((s) => (s ?? "").trim()).filter(Boolean)),
  );
  if (doCadastro.length) return doCadastro;

  const porAtividade = new Map<string, { total: number; mensal: { competencia: string; qtd: number } | null; ilimitado: boolean }>();
  for (const c of creditos) {
    const atividade = (c.atividade ?? "").trim();
    if (c.origem_tipo !== "plano" || !atividade || ehTreino(atividade)) continue;
    const atual = porAtividade.get(atividade) ?? { total: 0, mensal: null, ilimitado: false };
    const qtd = Math.max(0, Number(c.quantidade_inicial ?? 0));
    if (c.ilimitado) atual.ilimitado = true;
    if (c.competencia) {
      if (!atual.mensal || c.competencia > atual.mensal.competencia) atual.mensal = { competencia: c.competencia, qtd };
    } else {
      atual.total += qtd;
    }
    porAtividade.set(atividade, atual);
  }

  const linhas: string[] = [];
  for (const [atividade, v] of porAtividade) {
    const quantidade = v.mensal ? v.mensal.qtd : v.total;
    if (!v.ilimitado && quantidade <= 0) continue;
    linhas.push(rotuloCredito(atividade, quantidade, !!v.mensal, v.ilimitado));
  }
  return linhas;
}

export type VantagemIcone = "treino" | "servico" | "prioridade" | "plataforma";

export interface VantagemPlano {
  icone: VantagemIcone;
  label: string;
}

/** Primeira palavra do tipo do plano, em minúsculas ("Pro", "Start+"…). */
function familiaPlano(tipo: string | null | undefined): string {
  return (tipo ?? "").trim().toLowerCase();
}

/**
 * Lista completa de "Vantagens do seu plano": frequência real do aluno,
 * serviços reais do plano e os itens fixos que não dependem do cadastro.
 * Devolve lista vazia para tipos que não exibem o bloco.
 */
export function vantagensDoPlano(params: {
  planoTipo: string | null | undefined;
  frequenciaSemanal: number | null | undefined;
  servicosPlano: readonly (string | null)[] | null | undefined;
  creditos?: readonly CreditoServicoPlano[];
}): VantagemPlano[] {
  const familia = familiaPlano(params.planoTipo);
  if (!TIPOS_COM_VANTAGENS.has(familia)) return [];

  const itens: VantagemPlano[] = [];
  const freq = frequenciaPlano(params.frequenciaSemanal);
  if (freq) itens.push({ icone: "treino", label: freq.vantagem });
  for (const s of servicosDoPlano(params.servicosPlano, params.creditos ?? [])) {
    itens.push({ icone: "servico", label: s });
  }
  if (familia === "pro") itens.push({ icone: "prioridade", label: "Prioridade no agendamento" });
  itens.push({ icone: "plataforma", label: "Acesso à plataforma digital" });
  return itens;
}
