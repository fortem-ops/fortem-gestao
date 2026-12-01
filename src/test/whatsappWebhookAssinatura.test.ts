import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createHmac } from "node:crypto";
import {
  verificarAssinaturaMeta,
  verificarTokenWebhook,
} from "../../supabase/functions/whatsapp-webhook/assinatura";

const WEBHOOK_INDEX = join(process.cwd(), "supabase", "functions", "whatsapp-webhook", "index.ts");
const SETTINGS_FILE = join(process.cwd(), "src", "components", "whatsapp", "WhatsAppSettings.tsx");

function assinar(corpo: string, segredo: string): string {
  return `sha256=${createHmac("sha256", segredo).update(corpo, "utf8").digest("hex")}`;
}

describe("S1 — assinatura HMAC-SHA256 e verify token do whatsapp-webhook", () => {
  const segredo = "segredo_teste_meta_32chars_abcdef";
  const corpo = JSON.stringify({ object: "whatsapp_business_account", entry: [] });

  it("recusa com 503 (falha fechada) quando WHATSAPP_APP_SECRET está ausente", async () => {
    const res = await verificarAssinaturaMeta(corpo, assinar(corpo, segredo), "");
    expect(res).toEqual({ ok: false, status: 503, motivo: "segredo_ausente" });
  });

  it("recusa com 401 quando falta o cabeçalho X-Hub-Signature-256", async () => {
    const res = await verificarAssinaturaMeta(corpo, null, segredo);
    expect(res).toEqual({ ok: false, status: 401, motivo: "assinatura_ausente" });
  });

  it("recusa com 401 quando a assinatura é inválida ou de outro corpo", async () => {
    const resErrada = await verificarAssinaturaMeta(corpo, assinar(corpo, "outro_segredo"), segredo);
    expect(resErrada).toEqual({ ok: false, status: 401, motivo: "assinatura_invalida" });

    const resFormato = await verificarAssinaturaMeta(corpo, "md5=1234", segredo);
    expect(resFormato).toEqual({ ok: false, status: 401, motivo: "assinatura_invalida" });
  });

  it("aceita com 200 quando a assinatura HMAC-SHA256 do corpo bruto bate", async () => {
    const res = await verificarAssinaturaMeta(corpo, assinar(corpo, segredo), segredo);
    expect(res).toEqual({ ok: true });
  });

  it("valida o token do GET em tempo constante e recusa quando segredo ou token não bate", () => {
    expect(verificarTokenWebhook("meu_token", "meu_token")).toBe(true);
    expect(verificarTokenWebhook("token_errado", "meu_token")).toBe(false);
    expect(verificarTokenWebhook(null, "meu_token")).toBe(false);
    expect(verificarTokenWebhook("meu_token", "")).toBe(false);
  });

  it("index.ts lê o corpo bruto com req.text() antes de JSON.parse e não contém token fixo", () => {
    const codigo = readFileSync(WEBHOOK_INDEX, "utf8");
    const posText = codigo.indexOf("req.text()");
    const posParse = codigo.indexOf("JSON.parse(");
    expect(posText).toBeGreaterThan(-1);
    expect(posParse).toBeGreaterThan(posText);
    expect(codigo).not.toContain("fortem_webhook_2024");
    expect(codigo).toContain("WHATSAPP_APP_SECRET");
    expect(codigo).toContain("WHATSAPP_VERIFY_TOKEN");

    const settings = readFileSync(SETTINGS_FILE, "utf8");
    expect(settings).not.toContain("fortem_webhook_2024");
  });
});