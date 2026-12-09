/**
 * Visão do seletor de professor no Dashboard.
 * Admin abre sempre em "Todos os professores"; os demais abrem na própria carteira.
 * A escolha feita na tela vale só enquanto a tela está aberta.
 */
export function visaoInicialDashboard(p: {
  escolhido: string | null;
  isAdmin: boolean;
  userId: string | null;
}): string {
  if (p.escolhido) return p.escolhido;
  if (p.isAdmin) return "todos";
  return p.userId ?? "todos";
}
