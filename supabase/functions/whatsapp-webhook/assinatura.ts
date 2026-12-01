const encoder = new TextEncoder();

function comparacaoTempoConstante(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

function hexParaBytes(hex: string): Uint8Array | null {
  if (hex.length === 0 || hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
    return null;
  }
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export type ResultadoAssinaturaMeta =
  | { ok: true }
  | { ok: false; status: 401 | 503; motivo: "segredo_ausente" | "assinatura_ausente" | "assinatura_invalida" };

export async function verificarAssinaturaMeta(
  corpoBruto: string,
  cabecalhoAssinatura: string | null,
  appSecret: string | undefined,
): Promise<ResultadoAssinaturaMeta> {
  if (!appSecret || appSecret.trim().length === 0) {
    return { ok: false, status: 503, motivo: "segredo_ausente" };
  }

  if (!cabecalhoAssinatura) {
    return { ok: false, status: 401, motivo: "assinatura_ausente" };
  }

  const prefixo = "sha256=";
  if (!cabecalhoAssinatura.startsWith(prefixo)) {
    return { ok: false, status: 401, motivo: "assinatura_invalida" };
  }

  const recebido = hexParaBytes(cabecalhoAssinatura.slice(prefixo.length));
  if (!recebido) {
    return { ok: false, status: 401, motivo: "assinatura_invalida" };
  }

  const chave = await crypto.subtle.importKey(
    "raw",
    encoder.encode(appSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const esperadoBuf = await crypto.subtle.sign("HMAC", chave, encoder.encode(corpoBruto));
  const esperado = new Uint8Array(esperadoBuf);

  if (!comparacaoTempoConstante(recebido, esperado)) {
    return { ok: false, status: 401, motivo: "assinatura_invalida" };
  }

  return { ok: true };
}

export function verificarTokenWebhook(
  tokenRecebido: string | null,
  tokenEsperado: string | undefined,
): boolean {
  if (!tokenRecebido || !tokenEsperado || tokenEsperado.trim().length === 0) {
    return false;
  }
  return comparacaoTempoConstante(encoder.encode(tokenRecebido), encoder.encode(tokenEsperado));
}