import { addDays, format } from "date-fns";

export type TreinoSlotBase = {
  id: string;
  dia_semana: number;
  horario_inicio: string;
  horario_fim: string;
  capacidade_maxima: number;
  instrutor_id: string | null;
  ativo?: boolean;
  observacoes?: string | null;
  modalidade?: string | null;
  nome_atividade?: string | null;
  cobranca?: string | null;
  valor_avulso?: number | null;
  /** Preenchida = atividade avulsa (vale só nesta data); nula = semanal. */
  data_unica?: string | null;
  /** Último dia em que o horário acontece; nula = sem fim. */
  data_fim?: string | null;
};

export type CobrancaAtividade = "creditos" | "livre" | "venda_avulsa";

export type TreinoSlotExcecao = {
  id?: string;
  slot_id: string;
  data: string;
  horario_inicio: string;
  horario_fim: string;
  capacidade_maxima: number;
  instrutor_id: string | null;
  modalidade: string;
  observacoes: string | null;
  /** true = o horário não acontece nesta data ("excluir somente neste dia"). */
  cancelado?: boolean | null;
};

export type SlotComExcecao<T extends TreinoSlotBase = TreinoSlotBase> = T & {
  temExcecao: boolean;
};

export function aplicarExcecaoNoSlot<T extends TreinoSlotBase>(
  slot: T,
  excecao?: TreinoSlotExcecao | null,
): SlotComExcecao<T> {
  if (!excecao) {
    return { ...slot, temExcecao: false };
  }
  return {
    ...slot,
    horario_inicio: excecao.horario_inicio,
    horario_fim: excecao.horario_fim,
    capacidade_maxima: excecao.capacidade_maxima,
    instrutor_id: excecao.instrutor_id,
    modalidade: excecao.modalidade,
    observacoes: excecao.observacoes,
    temExcecao: true,
  };
}

export function proximaOcorrenciaDiaSemana(diaSemana: number, referencia: Date = new Date()): string {
  const diff = (diaSemana - referencia.getDay() + 7) % 7;
  return format(addDays(referencia, diff), "yyyy-MM-dd");
}

export function validarCapacidadeExcecao(novaCapacidade: number, reservasAtivas: number): string | null {
  if (!Number.isFinite(novaCapacidade) || novaCapacidade < 1) {
    return "Capacidade máxima deve ser de pelo menos 1 vaga.";
  }
  if (novaCapacidade < reservasAtivas) {
    return `Já existem ${reservasAtivas} reserva${reservasAtivas === 1 ? "" : "s"} neste dia. A capacidade não pode ser menor que ${reservasAtivas}.`;
  }
  return null;
}

export function cobrancaDoSlot(slot: Pick<TreinoSlotBase, "cobranca">): CobrancaAtividade {
  return slot.cobranca === "livre" || slot.cobranca === "venda_avulsa" ? slot.cobranca : "creditos";
}

/**
 * O horário acontece nesta data? Mesma regra de `fn_treino_slot_vale_em` no banco,
 * exceto `ativo` (a grade da equipe mostra os desativados como "off").
 */
export function slotValeEm(
  slot: Pick<TreinoSlotBase, "dia_semana" | "data_unica" | "data_fim">,
  dataStr: string,
  excecao?: Pick<TreinoSlotExcecao, "cancelado"> | null,
): boolean {
  const [ano, mes, dia] = dataStr.split("-").map(Number);
  if (!ano || !mes || !dia) return false;
  if (new Date(ano, mes - 1, dia).getDay() !== slot.dia_semana) return false;
  if (slot.data_unica && slot.data_unica.slice(0, 10) !== dataStr) return false;
  if (slot.data_fim && dataStr > slot.data_fim.slice(0, 10)) return false;
  if (excecao?.cancelado) return false;
  return true;
}

/** O horário ainda tem alguma ocorrência de `hojeStr` em diante? */
export function slotAindaVigente(slot: Pick<TreinoSlotBase, "data_unica" | "data_fim">, hojeStr: string): boolean {
  if (slot.data_unica && slot.data_unica.slice(0, 10) < hojeStr) return false;
  if (slot.data_fim && slot.data_fim.slice(0, 10) < hojeStr) return false;
  return true;
}

export function rotuloAtividade(slot: Pick<TreinoSlotBase, "nome_atividade" | "modalidade">): string {
  const nome = slot.nome_atividade?.trim();
  if (nome) return nome;
  return slot.modalidade === "corrida" ? "Corrida" : "Treino";
}

export function formatarValorAvulso(valor: number | null | undefined): string {
  return (valor ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** Etiqueta curta da forma de participação; nula quando é a regra padrão (créditos). */
export function etiquetaCobranca(slot: Pick<TreinoSlotBase, "cobranca" | "valor_avulso">): string | null {
  const c = cobrancaDoSlot(slot);
  if (c === "livre") return "Livre";
  if (c === "venda_avulsa") return `Avulsa ${formatarValorAvulso(slot.valor_avulso)}`;
  return null;
}

export type NovaAtividadeForm = {
  nome_atividade: string;
  modalidade: string;
  cobranca: CobrancaAtividade;
  valor_avulso: number | null;
  recorrencia: "semanal" | "avulsa";
  dias: number[];
  data_unica: string;
};

/** Valida as perguntas novas da criação de horário; devolve a mensagem de erro ou null. */
export function validarAtividade(form: NovaAtividadeForm, hojeStr: string, edicao = false): string | null {
  if (form.nome_atividade.trim().length > 60) return "O nome da atividade pode ter no máximo 60 caracteres.";
  if (form.modalidade === "corrida" && form.cobranca !== "creditos") {
    return "Horários de Corrida seguem a regra do plano de Corrida.";
  }
  if (form.cobranca === "venda_avulsa" && !(Number.isFinite(form.valor_avulso) && (form.valor_avulso ?? 0) > 0)) {
    return "Informe o valor por aluno da venda avulsa.";
  }
  if (edicao) return null;
  if (form.recorrencia === "avulsa") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.data_unica)) return "Escolha a data da atividade avulsa.";
    if (form.data_unica < hojeStr) return "A data da atividade avulsa não pode estar no passado.";
    return null;
  }
  if (form.dias.length === 0) return "Selecione ao menos um dia da semana";
  return null;
}

export type PreviaExclusaoHorario = {
  agendamentos: number;
  alunos: number;
  com_credito: number;
  fixos: number;
  fila: number;
};

/** Texto do impacto mostrado antes de confirmar a exclusão de um horário. */
export function resumoImpactoExclusao(p: PreviaExclusaoHorario): string {
  const partes: string[] = [];
  if (p.alunos === 0) {
    partes.push("Nenhum aluno marcado será afetado.");
  } else {
    const alunos = `${p.alunos} aluno${p.alunos === 1 ? "" : "s"} marcado${p.alunos === 1 ? "" : "s"}`;
    const marc = p.agendamentos > p.alunos ? ` (${p.agendamentos} marcações)` : "";
    const verbo = p.alunos === 1 ? "terá a marcação cancelada" : "terão a marcação cancelada";
    const credito =
      p.com_credito > 0
        ? `, ${p.com_credito === 1 ? "o crédito devolvido" : "os créditos devolvidos"}`
        : "";
    partes.push(`${alunos}${marc} ${verbo}${credito} e ${p.alunos === 1 ? "será avisado" : "serão avisados"}.`);
  }
  if (p.fixos > 0) partes.push(`${p.fixos} horário${p.fixos === 1 ? " fixo será removido" : "s fixos serão removidos"}.`);
  if (p.fila > 0) partes.push(`${p.fila} aluno${p.fila === 1 ? " sairá" : "s sairão"} da fila de espera.`);
  return partes.join(" ");
}
