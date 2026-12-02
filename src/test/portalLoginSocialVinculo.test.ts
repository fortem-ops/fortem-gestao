import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  marcarRetornoOAuthPortal,
  consumirRetornoOAuthPortal,
  limparRetornoOAuthPortal,
  detectarRetornoSocial,
  deveCarregarRetornoPublico,
  concluirRetornoSocial,
  retornoSocialConcluido,
} from "@/lib/oauthPortalReturn";

const mig = readFileSync(
  resolve(process.cwd(), "drizzle/migrations/0301_portal_link_aluno_logs_aviso_e_integridade.sql"),
  "utf8",
);
const scriptSql = readFileSync(
  resolve(process.cwd(), "scripts/portal-primeiro-vinculo.test.sql"),
  "utf8",
);
const portalLayout = readFileSync(
  resolve(process.cwd(), "src/components/portal/PortalLayout.tsx"),
  "utf8",
);
const portalLogin = readFileSync(
  resolve(process.cwd(), "src/pages/portal/PortalLogin.tsx"),
  "utf8",
);
const oauthPortalReturn = readFileSync(
  resolve(process.cwd(), "src/lib/retornoLoginSocial.ts"),
  "utf8",
);

describe("Login social no Portal + prevenção de vínculo errado", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, "localStorage", {
      value: new Proxy({
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => { store.set(k, v); },
        removeItem: (k: string) => { store.delete(k); },
      }, {
        ownKeys: () => [...store.keys()],
        getOwnPropertyDescriptor: (_target, key) => typeof key === "string" && store.has(key)
          ? { configurable: true, enumerable: true, value: store.get(key) } : undefined,
      }),
      configurable: true,
    });
  });

  it("marca, consome uma única vez e expira após 10 min o retorno do OAuth do portal", () => {
    const t0 = 1_700_000_000_000;
    marcarRetornoOAuthPortal(t0);
    expect(consumirRetornoOAuthPortal(t0 + 60_000)).toBe(true);
    expect(consumirRetornoOAuthPortal(t0 + 61_000)).toBe(false);

    marcarRetornoOAuthPortal(t0);
    expect(consumirRetornoOAuthPortal(t0 + 11 * 60_000)).toBe(false);

    marcarRetornoOAuthPortal(t0);
    limparRetornoOAuthPortal();
    expect(consumirRetornoOAuthPortal(t0 + 1_000)).toBe(false);
  });

  it("detecta retorno na raiz sem flag pela URL ou login Apple/Google há menos de 2 minutos", () => {
    const detectar = detectarRetornoSocial;
    const agora = Date.parse("2026-12-02T17:00:00Z");
    expect(detectar({ search: "?code=oauth-code", agora })).toBe(true);
    expect(detectar({ hash: "#access_token=token&type=bearer", agora })).toBe(true);
    for (const provider of ["apple", "google"]) {
      expect(detectar({ provider, ultimoLogin: new Date(agora - 119_000).toISOString(), agora })).toBe(true);
      expect(detectar({ provider, ultimoLogin: new Date(agora - 120_000).toISOString(), agora })).toBe(false);
    }
    expect(detectar({ provider: "email", ultimoLogin: new Date(agora).toISOString(), agora })).toBe(false);
    expect(detectar({ search: "?utm_source=google", provider: "apple", agora })).toBe(false);
  });

  it("carrega auth na raiz com sessão sem flag, não em outras páginas nem para visitante", () => {
    expect(deveCarregarRetornoPublico("/")).toBe(false);
    localStorage.setItem("sb-teste-auth-token", JSON.stringify({ access_token: "token", user: { app_metadata: { provider: "apple" } } }));
    expect(deveCarregarRetornoPublico("/")).toBe(true);
    expect(deveCarregarRetornoPublico("/nutricao")).toBe(false);
    localStorage.removeItem("sb-teste-auth-token");
    expect(deveCarregarRetornoPublico("/", "?code=retorno")).toBe(true);
  });

  it("concluído o retorno, a mesma sessão não redireciona uma visita voluntária recente", () => {
    concluirRetornoSocial("aluno", "2026-12-02T17:00:00Z");
    expect(retornoSocialConcluido("aluno", "2026-12-02T17:00:00Z")).toBe(true);
    expect(retornoSocialConcluido("aluno", "2026-12-02T17:01:00Z")).toBe(false);
  });

  it("migration 0301 trata no_match, ja_vinculado_outra_conta, log e limite de 1 aviso/dia", () => {
    expect(mig).toMatch(/'ja_vinculado_outra_conta'/);
    expect(mig).toMatch(/'portal-link-aluno'/);
    expect(mig).toMatch(/'aviso_admin_enviado'/);
    expect(mig).toMatch(/fn_admin_alunos_vinculo_integridade/);
    expect(mig).toMatch(/REVOKE ALL ON FUNCTION public\.fn_admin_alunos_vinculo_integridade\(\) FROM PUBLIC, anon/);
  });

  it("tela 'Conta ainda não vinculada' traz botão de WhatsApp da equipe", () => {
    expect(portalLayout).toMatch(/https:\/\/wa\.me\/555135199451/);
    expect(portalLayout).toMatch(/ja_vinculado_outra_conta/);
  });

  it("script SQL de regressão usa fixtures próprias e não depende de 9e30eeda", () => {
    expect(scriptSql).not.toMatch(/9e30eeda/);
    expect(scriptSql).toMatch(/gen_random_uuid\(\)/);
  });

  it("Google e Apple no PortalLogin usam redirect_uri /portal/login e registram log oauth_retorno", () => {
    const matches = portalLogin.match(/redirect_uri:\s*`\$\{window\.location\.origin\}\/portal\/login`/g) ?? [];
    expect(matches).toHaveLength(2);
    expect(portalLogin).toMatch(/prepararDestinoLogin/);
    expect(oauthPortalReturn).toMatch(/modulo:\s*"auth"/);
    expect(oauthPortalReturn).toMatch(/acao:\s*"oauth_retorno"/);
  });
});