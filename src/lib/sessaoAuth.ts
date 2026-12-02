export const AUTH_STORAGE_KEY_RE = /^sb-.+-auth-token$/;

export type TipoErroSessao = "rede" | "definitivo";

const ERRO_REDE_RE = /fetch|network|timeout|aborted|offline|load failed|networkerror/i;
const ERRO_DEFINITIVO_RE =
  /refresh_token_not_found|refresh token not found|invalid_grant|invalid grant|session_not_found|session not found|invalid_refresh_token|invalid refresh token|refresh_token_already_used|bad_jwt|user_not_found/i;
const CODIGOS_DEFINITIVOS = new Set([
  "refresh_token_not_found",
  "invalid_grant",
  "session_not_found",
  "refresh_token_already_used",
  "bad_jwt",
  "user_not_found",
]);

function lerCampoString(obj: Record<string, unknown>, chave: string): string {
  const val = obj[chave];
  return typeof val === "string" ? val : "";
}

function lerStatus(obj: Record<string, unknown>): number | null {
  const val = obj["status"];
  return typeof val === "number" ? val : null;
}

export function classificarErroSessao(erro: unknown): TipoErroSessao {
  if (!erro) return "rede";

  let mensagem = "";
  let codigo = "";
  let status: number | null = null;

  if (erro instanceof Error) {
    mensagem = erro.message;
    const extra = erro as Error & Record<string, unknown>;
    codigo = lerCampoString(extra, "code");
    status = lerStatus(extra);
  } else if (typeof erro === "object") {
    const obj = erro as Record<string, unknown>;
    mensagem = lerCampoString(obj, "message") || lerCampoString(obj, "error_description");
    codigo = lerCampoString(obj, "code") || lerCampoString(obj, "error");
    status = lerStatus(obj);
  } else if (typeof erro === "string") {
    mensagem = erro;
  }

  if (ERRO_REDE_RE.test(mensagem)) return "rede";
  if (status !== null && (status === 0 || status >= 500)) return "rede";
  if (CODIGOS_DEFINITIVOS.has(codigo.toLowerCase())) return "definitivo";
  if (ERRO_DEFINITIVO_RE.test(mensagem)) return "definitivo";
  if (status === 400 || status === 401 || status === 403) return "definitivo";

  return "rede";
}

export function temTokenSessaoSalvo(
  storage: Pick<Storage, "length" | "key" | "getItem"> | null = typeof window !== "undefined" ? window.localStorage : null,
): boolean {
  if (!storage) return false;
  try {
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key && AUTH_STORAGE_KEY_RE.test(key)) {
        const val = storage.getItem(key);
        if (val && val.trim().length > 0) return true;
      }
    }
  } catch {
    return false;
  }
  return false;
}

export function deveLiberarSemUsuario(params: {
  temTokenSalvo: boolean;
  getSessionTerminou: boolean;
}): boolean {
  if (params.getSessionTerminou) return true;
  return !params.temTokenSalvo;
}