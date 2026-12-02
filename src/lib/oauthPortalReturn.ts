const STORAGE_KEY = "fortem_oauth_portal_return";
const TTL_MS = 10 * 60 * 1000;
const CONCLUIDO_KEY = "fortem_oauth_retorno_concluido";

interface SinaisRetorno {
  search?: string;
  hash?: string;
  provider?: string;
  ultimoLogin?: string;
  agora?: number;
}

export function detectarRetornoSocial({ search = "", hash = "", provider, ultimoLogin, agora = Date.now() }: SinaisRetorno): boolean {
  const params = [new URLSearchParams(search), new URLSearchParams(hash.replace(/^#/, ""))];
  if (params.some((p) => ["code", "access_token", "id_token", "oauthPortalReturn"].some((k) => p.has(k)))) return true;
  if (temRetornoOAuthPortal(agora)) return true;
  const inicio = ultimoLogin ? Date.parse(ultimoLogin) : NaN;
  return (provider === "google" || provider === "apple") && Number.isFinite(inicio) && agora >= inicio && agora - inicio < 120_000;
}

export function estaStandalone(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(display-mode: standalone)").matches === true ||
    ("standalone" in navigator && navigator.standalone === true);
}

export function retornoSocialConcluido(userId: string, ultimoLogin?: string): boolean {
  try { return localStorage.getItem(CONCLUIDO_KEY) === `${userId}:${ultimoLogin ?? ""}`; }
  catch { return false; }
}

export function concluirRetornoSocial(userId: string, ultimoLogin?: string): void {
  limparRetornoOAuthPortal();
  try { localStorage.setItem(CONCLUIDO_KEY, `${userId}:${ultimoLogin ?? ""}`); } catch { /* storage bloqueado */ }
}

/** Só decide carregar o código de auth; nunca confia no storage para autorizar acesso. */
export function deveCarregarRetornoPublico(pathname: string, search = "", hash = ""): boolean {
  if (pathname !== "/") return false;
  if (detectarRetornoSocial({ search, hash })) return true;
  try {
    return Object.keys(localStorage).some((key) => {
      if (!/^sb-.+-auth-token$/.test(key)) return false;
      const raw = localStorage.getItem(key);
      if (!raw) return false;
      const saved: unknown = JSON.parse(raw);
      return typeof saved === "object" && saved !== null && "access_token" in saved;
    });
  } catch { return false; }
}

export function marcarRetornoOAuthPortal(agora = Date.now()): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(agora));
  } catch {
    // ignora storage bloqueado
  }
}

export function limparRetornoOAuthPortal(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem("oauthPortalReturn");
    if (typeof sessionStorage !== "undefined") sessionStorage.removeItem("oauthPortalReturn");
  } catch {
    // ignora storage bloqueado
  }
}

/** Só verifica (não consome) se há retorno de login social pendente. */
export function temRetornoOAuthPortal(agora = Date.now()): boolean {
  try {
    const legacy = localStorage.getItem("oauthPortalReturn") ??
      (typeof sessionStorage !== "undefined" ? sessionStorage.getItem("oauthPortalReturn") : null);
    if (legacy === "true" || legacy === "1") return true;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const ts = Number(raw);
    return Number.isFinite(ts) && agora - ts >= 0 && agora - ts <= TTL_MS;
  } catch {
    return false;
  }
}

export function consumirRetornoOAuthPortal(agora = Date.now()): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    localStorage.removeItem(STORAGE_KEY);
    const ts = Number(raw);
    return Number.isFinite(ts) && agora - ts >= 0 && agora - ts <= TTL_MS;
  } catch {
    return false;
  }
}