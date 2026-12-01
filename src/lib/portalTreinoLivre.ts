export interface ExibicaoSaldoTreino {
  texto: string;
  bloqueia: boolean;
}

/**
 * Regra de exibição e bloqueio do saldo de créditos de treino no portal do aluno:
 * - Plano Livre: mostra "Livre" (sem número) e nunca bloqueia por falta de crédito.
 * - Demais planos: mostra o saldo numérico e bloqueia quando <= 0.
 */
export function exibicaoSaldoTreino(params: {
  livre: boolean;
  saldo: number;
}): ExibicaoSaldoTreino {
  if (params.livre) {
    return { texto: "Livre", bloqueia: false };
  }
  const n = Math.max(0, params.saldo);
  return { texto: String(n), bloqueia: n <= 0 };
}