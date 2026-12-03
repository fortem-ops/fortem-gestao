import { describe, it, expect } from "vitest";
import { autorizarRotinaPix } from "../../supabase/functions/verificar-pagamentos-pix-diario/auth";

describe("autorizarRotinaPix", () => {
  it("aceita quando a credencial gerenciada do agendador (cronAuth) valida a requisição", async () => {
    const req = new Request("https://example.com", {
      headers: { Authorization: "Bearer segredo-cron-ok" },
    });
    const res = await autorizarRotinaPix(req, {
      cronAuth: () => null,
      serviceRoleKey: "outra-chave",
      exigirAdmin: async () => ({ error: new Response("Unauthorized", { status: 401 }) }),
    });
    expect(res).toBeNull();
  });

  it("recusa com 401 quando não há credencial de rotina, nem service role, nem admin", async () => {
    const req = new Request("https://example.com");
    const res = await autorizarRotinaPix(req, {
      cronAuth: () => new Response("Unauthorized", { status: 401 }),
      serviceRoleKey: "chave-servico",
      exigirAdmin: async () => ({ error: new Response("Unauthorized", { status: 401 }) }),
    });
    expect(res).not.toBeNull();
    expect(res?.status).toBe(401);
  });
});