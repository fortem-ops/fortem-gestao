import { describe, it, expect, vi } from "vitest";
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { decidirMfa, codigoValido } from "@/lib/mfa";
import { validarResetMfa, ehEquipe, validarRemocaoPropria, ultimoTotpDoToken, JANELA_CODIGO_MS } from "../../supabase/functions/admin-users/mfa-regras";

describe("2FA Fase 1 — acesso", () => {
  it("equipe sem fator é levada ao cadastro", () => {
    expect(decidirMfa({ isStaff: true, currentLevel: "aal1", fatoresVerificados: 0 })).toBe("cadastro");
  });
  it("equipe com fator em aal1 recebe o desafio", () => {
    expect(decidirMfa({ isStaff: true, currentLevel: "aal1", fatoresVerificados: 1 })).toBe("desafio");
  });
  it("equipe em aal2 entra", () => {
    expect(decidirMfa({ isStaff: true, currentLevel: "aal2", fatoresVerificados: 1 })).toBe("liberado");
  });
  it("aluno e usuário sem papel não são afetados", () => {
    expect(decidirMfa({ isStaff: false, currentLevel: "aal1", fatoresVerificados: 0 })).toBe("liberado");
    expect(ehEquipe(["aluno"])).toBe(false);
    expect(ehEquipe([])).toBe(false);
  });
  it("código precisa ter 6 dígitos", () => {
    expect(codigoValido("12345")).toBe(false);
    expect(codigoValido("123456")).toBe(true);
  });
});

describe("2FA — redefinição", () => {
  const base = { callerId: "a", callerIsAdmin: true, targetId: "b", targetRoles: ["professor"] };
  it("admin não redefine o próprio fator", () => {
    expect(validarResetMfa({ ...base, targetId: "a" })).toMatch(/próprio/);
  });
  it("coordenador (não admin) é recusado", () => {
    expect(validarResetMfa({ ...base, callerIsAdmin: false })).toMatch(/admin/);
  });
  it("alvo aluno ou sem papel é recusado", () => {
    expect(validarResetMfa({ ...base, targetRoles: ["aluno"] })).not.toBeNull();
    expect(validarResetMfa({ ...base, targetRoles: [] })).not.toBeNull();
  });
  it("admin redefine outro usuário da equipe", () => {
    expect(validarResetMfa(base)).toBeNull();
  });
});

describe("2FA — exclusão de um aparelho pela própria pessoa", () => {
  const agora = Date.parse("2026-12-10T12:00:00Z");
  const iso = (ms: number) => new Date(ms).toISOString();
  const base = {
    aal: "aal2", callerRoles: ["professor"], factorId: "velho", agoraMs: agora, ultimoTotpMs: agora - 10_000,
    fatores: [
      { id: "velho", status: "verified", last_challenged_at: iso(agora - 7 * 86_400_000) },
      { id: "fica", status: "verified", last_challenged_at: iso(agora - 10_000) },
    ],
  };
  it("com dois aparelhos e o código do que fica recém-confirmado, exclui", () => {
    expect(validarRemocaoPropria(base)).toBeNull();
  });
  it("recusa sem sessão em duas etapas", () => {
    expect(validarRemocaoPropria({ ...base, aal: "aal1" })).toMatch(/duas etapas/);
  });
  it("recusa aluno ou usuário sem papel", () => {
    expect(validarRemocaoPropria({ ...base, callerRoles: ["aluno"] })).toMatch(/equipe/);
    expect(validarRemocaoPropria({ ...base, callerRoles: [] })).toMatch(/equipe/);
  });
  it("recusa aparelho que não é da pessoa ou não está confirmado", () => {
    expect(validarRemocaoPropria({ ...base, factorId: "de-outro" })).toMatch(/não encontrado/);
    expect(validarRemocaoPropria({ ...base, fatores: [{ id: "velho", status: "unverified" }, base.fatores[1]] })).toMatch(/não encontrado/);
  });
  it("nunca exclui o último aparelho", () => {
    expect(validarRemocaoPropria({ ...base, fatores: [base.fatores[0]] })).toMatch(/único aparelho/);
    expect(validarRemocaoPropria({ ...base, fatores: [base.fatores[0], { id: "fica", status: "unverified" }] })).toMatch(/único aparelho/);
  });
  it("exige o código recente do aparelho que fica (não vale o do que sai nem código antigo)", () => {
    const soNoQueSai = [{ ...base.fatores[0], last_challenged_at: iso(agora - 10_000) }, { ...base.fatores[1], last_challenged_at: iso(agora - 86_400_000) }];
    expect(validarRemocaoPropria({ ...base, fatores: soNoQueSai })).toMatch(/aparelho que vai ficar/);
    expect(validarRemocaoPropria({ ...base, ultimoTotpMs: agora - JANELA_CODIGO_MS - 1 })).toMatch(/aparelho que vai ficar/);
    expect(validarRemocaoPropria({ ...base, ultimoTotpMs: null })).toMatch(/aparelho que vai ficar/);
  });
  it("lê do token a confirmação TOTP mais recente", () => {
    expect(ultimoTotpDoToken([{ method: "password", timestamp: 50 }, { method: "totp", timestamp: 100 }, { method: "totp", timestamp: 90 }])).toBe(100_000);
    expect(ultimoTotpDoToken([{ method: "password", timestamp: 50 }])).toBeNull();
    expect(ultimoTotpDoToken(undefined)).toBeNull();
  });
});
