// Dados simulados do feed do aluno usados para comparar o ICS byte a byte (antes x depois da etapa 1).
export const AGORA_FIXA = "2026-12-04T15:00:00.000Z";
export const FIX = {
  alunoId: "00000000-0000-0000-0000-000000000100",
  nome: "Ana; Souza, Teste",
  treinos: [
    { id: "t1", data: "2026-12-07", horario_inicio: "07:00:00", horario_fim: "08:00:00", status: "agendado" },
    { id: "t2", data: "2026-11-25", horario_inicio: "18:30:00", horario_fim: "19:30:00", status: "realizado" },
  ],
  servicos: [
    { id: "s1", atividade: "Nutrição", local: "Sala 2, FORTEM", dia_semana: 2, horario_inicio: "15:00:00", horario_fim: "16:00:00", data_especifica: "2026-12-08", data_inicio: null },
    { id: "s2", atividade: "Recovery (Bota de Compressão)", local: null, dia_semana: 3, horario_inicio: "11:00:00", horario_fim: "11:30:00", data_especifica: null, data_inicio: null },
    { id: "s3", atividade: null, local: "Orla", dia_semana: 5, horario_inicio: "09:00:00", horario_fim: "10:00:00", data_especifica: null, data_inicio: "2026-12-20" },
    { id: "s4", atividade: "Reabilitação com um nome bem comprido para forçar a dobra de linha do ICS acima de 75", local: "", dia_semana: 9, horario_inicio: "10:00:00", horario_fim: "11:00:00", data_especifica: null, data_inicio: null },
  ],
  excecoes: [{ agenda_id: "s2", data_excecao: "2026-12-09" }, { agenda_id: "s2", data_excecao: "2026-12-16" }],
};
