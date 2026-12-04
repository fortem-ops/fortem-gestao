export type EscopoEdicaoFixa = "avulso" | "recorrente";

export interface CamposEventoFixo {
  atividade: string;
  local: string;
  tipo: string;
  dia_semana: number | null;
  data_inicio: string | null;
  horario_inicio: string;
  horario_fim: string;
  profissional_id: string | null;
  consultor_id: string | null;
  protocolo: string | null;
  observacoes: string | null;
  visivel_portal: boolean;
}

function normHora(v: string | null | undefined): string {
  return (v ?? "").slice(0, 5);
}

function normStr(v: string | null | undefined): string | null {
  const s = (v ?? "").trim();
  return s.length > 0 ? s : null;
}

export function houveAlteracaoEventoFixo(
  original: CamposEventoFixo,
  atual: CamposEventoFixo,
): boolean {
  return (
    original.atividade !== atual.atividade ||
    original.local !== atual.local ||
    original.tipo !== atual.tipo ||
    (original.dia_semana ?? null) !== (atual.dia_semana ?? null) ||
    normStr(original.data_inicio) !== normStr(atual.data_inicio) ||
    normHora(original.horario_inicio) !== normHora(atual.horario_inicio) ||
    normHora(original.horario_fim) !== normHora(atual.horario_fim) ||
    normStr(original.profissional_id) !== normStr(atual.profissional_id) ||
    normStr(original.consultor_id) !== normStr(atual.consultor_id) ||
    normStr(original.protocolo) !== normStr(atual.protocolo) ||
    normStr(original.observacoes) !== normStr(atual.observacoes) ||
    Boolean(original.visivel_portal) !== Boolean(atual.visivel_portal)
  );
}

export function precisaPerguntarEscopo(params: {
  editEventTipo: string | null | undefined;
  cellDateStr: string | null;
  alterado: boolean;
  vinculandoAluno: boolean;
}): boolean {
  return (
    params.editEventTipo === "fixo" &&
    Boolean(params.cellDateStr) &&
    params.alterado &&
    !params.vinculandoAluno
  );
}

export interface BaseAlteracaoAvulsa {
  atividade: string;
  local: string;
  horario_inicio: string;
  horario_fim: string;
  profissional_id: string;
  consultor_id: string | null;
  protocolo: string | null;
  observacoes: string | null;
  visivel_portal: boolean;
}

export function montarAlteracaoAvulsa(params: {
  agendaId: string;
  cellDateStr: string;
  base: BaseAlteracaoAvulsa;
}) {
  return {
    linhaAvulsa: {
      ...params.base,
      tipo: "avulso" as const,
      data_especifica: params.cellDateStr,
      dia_semana: new Date(params.cellDateStr + "T12:00:00").getDay(),
      data_inicio: null,
      aluno_id: null,
      credito_origem: null,
    },
    excecao: {
      agenda_id: params.agendaId,
      data_excecao: params.cellDateStr,
    },
  };
}