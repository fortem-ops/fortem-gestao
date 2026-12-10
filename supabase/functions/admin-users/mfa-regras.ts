// Regras puras da redefinição de 2FA (testadas no vitest).
export const STAFF_ROLES = ["admin", "coordenador", "professor", "nutricionista", "fisioterapeuta"] as const;

export function ehEquipe(roles: string[]): boolean {
  return roles.some((r) => (STAFF_ROLES as readonly string[]).includes(r));
}

export function validarResetMfa(p: {
  callerId: string;
  callerIsAdmin: boolean;
  targetId: string;
  targetRoles: string[];
}): string | null {
  if (!p.callerIsAdmin) return "Somente admin pode redefinir o 2FA.";
  if (p.callerId === p.targetId) return "Você não pode redefinir o seu próprio 2FA.";
  if (!ehEquipe(p.targetRoles)) return "Só é possível redefinir o 2FA de usuários da equipe.";
  return null;
}

/** Janela em que a confirmação do código (no aparelho que fica) ainda vale para excluir o outro. */
export const JANELA_CODIGO_MS = 5 * 60 * 1000;

export interface FatorMfa { id: string; status: string; last_challenged_at?: string | null }

/**
 * Exclusão de um aparelho 2FA pela própria pessoa. Não é redefinição: sempre sobra um aparelho
 * verificado, e a pessoa precisa ter acabado de confirmar o código no aparelho que fica.
 */
export function validarRemocaoPropria(p: {
  aal: string | null | undefined;
  callerRoles: string[];
  fatores: FatorMfa[];
  factorId: string;
  /** Momento (ms) da última confirmação de código TOTP desta sessão, vindo do token. */
  ultimoTotpMs: number | null;
  agoraMs: number;
}): string | null {
  if (p.aal !== "aal2") return "Entre com a verificação em duas etapas antes de excluir um aparelho.";
  if (!ehEquipe(p.callerRoles)) return "Somente a equipe gerencia aparelhos 2FA.";
  const verificados = p.fatores.filter((f) => f.status === "verified");
  if (!verificados.some((f) => f.id === p.factorId)) return "Aparelho não encontrado.";
  const ficam = verificados.filter((f) => f.id !== p.factorId);
  if (ficam.length === 0) return "Você não pode excluir o seu único aparelho. Peça a um admin para redefinir o 2FA.";
  const recente = (ms: number | null) => ms !== null && p.agoraMs - ms <= JANELA_CODIGO_MS && ms <= p.agoraMs + 60_000;
  const ficaConfirmado = ficam.some((f) => recente(f.last_challenged_at ? Date.parse(f.last_challenged_at) : null));
  if (!recente(p.ultimoTotpMs) || !ficaConfirmado) return "Confirme o código do aparelho que vai ficar e tente de novo.";
  return null;
}

/** Lê do token o momento (ms) da última confirmação TOTP; nulo se não houver. */
export function ultimoTotpDoToken(amr: unknown): number | null {
  if (!Array.isArray(amr)) return null;
  let maior: number | null = null;
  for (const item of amr) {
    if (typeof item !== "object" || item === null) continue;
    const { method, timestamp } = item as { method?: unknown; timestamp?: unknown };
    if (method === "totp" && typeof timestamp === "number") maior = Math.max(maior ?? 0, timestamp * 1000);
  }
  return maior;
}
