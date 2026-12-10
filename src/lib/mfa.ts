import { supabase } from "@/integrations/supabase/client";

export type MfaDestino = "liberado" | "cadastro" | "desafio";

/** Regra da Fase 1: só equipe precisa de 2FA; aluno e usuário sem papel passam direto. */
export function decidirMfa(params: {
  isStaff: boolean;
  currentLevel: string | null | undefined;
  fatoresVerificados: number;
}): MfaDestino {
  if (!params.isStaff) return "liberado";
  if (params.currentLevel === "aal2") return "liberado";
  return params.fatoresVerificados > 0 ? "desafio" : "cadastro";
}

export function codigoValido(codigo: string): boolean {
  return /^\d{6}$/.test(codigo);
}

export interface MfaFator { id: string; friendly_name?: string; created_at: string; last_challenged_at?: string | null }

export interface MfaEstado {
  currentLevel: string | null;
  fatores: MfaFator[];
}

export async function carregarMfaEstado(): Promise<MfaEstado> {
  const [{ data: aal, error: aalErr }, { data: lista, error: listErr }] = await Promise.all([
    supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    supabase.auth.mfa.listFactors(),
  ]);
  if (aalErr) throw aalErr;
  if (listErr) throw listErr;
  return {
    currentLevel: aal?.currentLevel ?? null,
    fatores: (lista?.totp ?? [])
      .filter((f) => f.status === "verified")
      .map((f) => ({ id: f.id, friendly_name: f.friendly_name, created_at: f.created_at, last_challenged_at: f.last_challenged_at ?? null })),
  };
}

/** Remove fatores não confirmados (cadastro interrompido) para permitir recomeçar. */
export async function limparFatoresPendentes(): Promise<void> {
  const { data } = await supabase.auth.mfa.listFactors();
  const pendentes = (data?.all ?? []).filter((f) => f.status !== "verified");
  for (const f of pendentes) await supabase.auth.mfa.unenroll({ factorId: f.id });
}

export const MSG_CODIGO_ERRADO =
  "Código incorreto ou expirado. Confira o horário do celular e tente de novo.";

export const MSG_EXCLUIR_APARELHO_FALHOU = "Não foi possível excluir o aparelho. Tente de novo.";

/**
 * Exclui um dos próprios aparelhos. Primeiro confirma o código no aparelho que fica (a pessoa prova
 * que ainda o tem e a sessão passa a depender dele); só então o servidor apaga o outro.
 */
export async function removerMeuAparelho(p: { excluirId: string; ficaId: string; codigo: string }): Promise<void> {
  if (!codigoValido(p.codigo)) throw new Error("Digite os 6 números do aplicativo.");
  const { error: vErr } = await supabase.auth.mfa.challengeAndVerify({ factorId: p.ficaId, code: p.codigo });
  if (vErr) throw new Error(MSG_CODIGO_ERRADO);
  const { data, error } = await supabase.functions.invoke<{ ok?: boolean; error?: string }>("admin-users", {
    body: { action: "remove-own-mfa", factor_id: p.excluirId },
  });
  if (error) {
    let msg = MSG_EXCLUIR_APARELHO_FALHOU;
    try {
      const corpo: unknown = await (error as { context?: { json?: () => Promise<unknown> } }).context?.json?.();
      if (typeof corpo === "object" && corpo !== null && typeof (corpo as { error?: unknown }).error === "string") {
        msg = (corpo as { error: string }).error;
      }
    } catch { /* mantém a mensagem genérica */ }
    throw new Error(msg);
  }
  if (data?.error) throw new Error(data.error);
}
