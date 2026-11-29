/**
 * Aviso temporário sobre o saldo de créditos de TREINO no portal do aluno.
 *
 * A FORTEM fica fechada de 19/12/2026 a 03/01/2027 e, nesse recesso, a equipe
 * confere e atualiza o saldo exato de créditos de treino de cada aluno. Até lá,
 * o número mostrado no portal é o do plano.
 *
 * Este arquivo só decide SE o aviso aparece. Nada aqui mexe em cálculo de
 * créditos, consultas ou regras de agenda.
 *
 * Para mudar a data em que o aviso deixa de aparecer, ajuste apenas
 * PORTAL_CREDITOS_AVISO_LIMITE — não é preciso publicar de novo.
 */

/** Primeiro dia (calendário de Brasília) SEM o aviso: 04/01/2027. */
export const PORTAL_CREDITOS_AVISO_LIMITE = "2027-01-04";

/** Nota exibida abaixo do card de créditos de treino. */
export const PORTAL_CREDITOS_AVISO_TEXTO =
  "* O seu saldo exato será atualizado no período de recesso. Você já pode agendar os seus treinos normalmente";

/** Dia civil em Brasília (yyyy-MM-dd) para o instante informado. */
export function diaEmBrasilia(agora: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(agora);
}

/**
 * O aviso está em vigor?
 * Aparece até 03/01/2027 e some sozinho a partir de 04/01/2027 00:00 (Brasília).
 */
export function portalAvisoCreditosVigente(agora: Date = new Date()): boolean {
  return diaEmBrasilia(agora) < PORTAL_CREDITOS_AVISO_LIMITE;
}
