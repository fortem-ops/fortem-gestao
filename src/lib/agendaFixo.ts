/**
 * Regra única de vigência para horários fixos semanais da Agenda de Serviços.
 * - Horários avulsos não são restringidos por data_inicio.
 * - Horários fixos sem data_inicio (legados) valem para qualquer data.
 * - Horários fixos com data_inicio (YYYY-MM-DD) só valem a partir dessa data (inclusive).
 */
export function fixoValeNaData(
  evento: { tipo?: string | null; data_inicio?: string | null },
  dataYmd: string,
): boolean {
  if (evento.tipo && evento.tipo !== "fixo") return true;
  if (!evento.data_inicio) return true;
  return dataYmd >= evento.data_inicio.slice(0, 10);
}