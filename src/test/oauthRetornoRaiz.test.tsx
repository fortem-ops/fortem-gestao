// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import { StrictMode } from "react";

const mocks = vi.hoisted(() => ({
  auth: { user: null as User | null, isReady: true },
  papel: vi.fn(), rpc: vi.fn(), insert: vi.fn(), executarInsert: vi.fn(),
}));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/lib/authAccess", () => ({ checarPapelEquipe: mocks.papel }));
vi.mock("@/lib/diagnosticoApp", () => ({ registrarDiag: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  rpc: mocks.rpc, from: () => ({ insert: mocks.insert }),
} }));
import { OAuthPortalReturn } from "@/components/portal/OAuthPortalReturn";

function Rota() { return <span data-testid="rota">{useLocation().pathname}</span>; }
function abrir(url = "/") {
  return render(<MemoryRouter initialEntries={[url]}><OAuthPortalReturn /><Rota /></MemoryRouter>);
}
describe("retorno OAuth na raiz", () => {
  beforeEach(() => {
    vi.clearAllMocks(); localStorage.clear(); sessionStorage.clear();
    Object.defineProperty(window, "matchMedia", { configurable: true, value: () => ({ matches: false }) });
    mocks.auth.user = { id: "aluno-teste", app_metadata: { provider: "apple" },
      last_sign_in_at: new Date().toISOString() } as User;
    mocks.papel.mockResolvedValue({ status: "nao_equipe" });
    mocks.rpc.mockResolvedValue({ data: { reason: "linked" }, error: null });
    mocks.executarInsert.mockResolvedValue({ error: null });
    // Como o client real: a requisição só é executada quando o builder é aguardado.
    mocks.insert.mockImplementation(() => ({ then: (resolve: (v: { error: null }) => void) =>
      mocks.executarInsert().then(resolve) }));
  });
  it("Apple recente sem flag vincula antes do destino e executa o insert do log", async () => {
    const tela = abrir();
    await waitFor(() => expect(tela.getByTestId("rota").textContent).toBe("/portal"));
    expect(mocks.rpc).toHaveBeenCalledWith("fn_portal_link_aluno");
    expect(mocks.executarInsert).toHaveBeenCalledTimes(1);
    expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ modulo: "auth", acao: "oauth_retorno",
      payload: expect.objectContaining({ rota_chegada: "/", destino: "/portal", provider: "apple" }) }));
    expect(mocks.rpc.mock.invocationCallOrder[0]).toBeLessThan(mocks.executarInsert.mock.invocationCallOrder[0]);
  });
  it("Google com código na URL leva equipe para /equipe sem vincular ficha de aluno", async () => {
    mocks.auth.user = { id: "equipe-teste", app_metadata: { provider: "google" } } as User;
    mocks.papel.mockResolvedValue({ status: "equipe" });
    const tela = abrir("/?code=retorno");
    await waitFor(() => expect(tela.getByTestId("rota").textContent).toBe("/equipe"));
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("aluno com sessão antiga no app instalado vai ao portal", async () => {
    mocks.auth.user = { id: "aluno-teste", app_metadata: { provider: "email" } } as User;
    Object.defineProperty(window, "matchMedia", { configurable: true, value: () => ({ matches: true }) });
    const tela = abrir();
    await waitFor(() => expect(tela.getByTestId("rota").textContent).toBe("/portal"));
  });
  it("visita voluntária com sessão antiga e visitante anônimo ficam na home", async () => {
    mocks.auth.user = { id: "aluno-teste", app_metadata: { provider: "apple" }, last_sign_in_at: "2026-01-01T00:00:00Z" } as User;
    const tela = abrir();
    await act(async () => { await Promise.resolve(); });
    expect(tela.getByTestId("rota").textContent).toBe("/");
    expect(mocks.papel).not.toHaveBeenCalled();
    mocks.auth.user = null;
    tela.rerender(<MemoryRouter><OAuthPortalReturn /><Rota /></MemoryRouter>);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("voltar à home após retorno concluído não redireciona nem grava novamente", async () => {
    const tela = abrir();
    await waitFor(() => expect(tela.getByTestId("rota").textContent).toBe("/portal"));
    tela.unmount();
    const volta = abrir();
    await act(async () => { await Promise.resolve(); });
    expect(volta.getByTestId("rota").textContent).toBe("/");
    expect(mocks.executarInsert).toHaveBeenCalledTimes(1);
  });
  it("StrictMode não perde a flag nem duplica vínculo e log", async () => {
    localStorage.setItem("fortem_oauth_portal_return", String(Date.now()));
    const tela = render(<StrictMode><MemoryRouter><OAuthPortalReturn /><Rota /></MemoryRouter></StrictMode>);
    await waitFor(() => expect(tela.getByTestId("rota").textContent).toBe("/portal"));
    expect(mocks.rpc).toHaveBeenCalledTimes(1);
    expect(mocks.executarInsert).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem("fortem_oauth_portal_return")).toBeNull();
  });
  it("navigator.standalone também envia aluno ao portal", async () => {
    mocks.auth.user = { id: "aluno-teste", app_metadata: { provider: "email" } } as User;
    Object.defineProperty(navigator, "standalone", { configurable: true, value: true });
    try {
      const tela = abrir();
      await waitFor(() => expect(tela.getByTestId("rota").textContent).toBe("/portal"));
    } finally { Reflect.deleteProperty(navigator, "standalone"); }
  });
  it("erro na gravação do log não é ignorado e mantém retorno pendente", async () => {
    localStorage.setItem("fortem_oauth_portal_return", String(Date.now()));
    mocks.executarInsert.mockResolvedValue({ error: { message: "log recusado" } });
    const tela = abrir();
    await waitFor(() => expect(mocks.executarInsert).toHaveBeenCalled());
    expect(tela.getByTestId("rota").textContent).toBe("/");
    expect(localStorage.getItem("fortem_oauth_portal_return")).not.toBeNull();
  });
  it("erro no vínculo preserva a flag e não redireciona antes de vincular", async () => {
    localStorage.setItem("fortem_oauth_portal_return", String(Date.now()));
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "offline" } });
    const tela = abrir();
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalled());
    expect(tela.getByTestId("rota").textContent).toBe("/");
    expect(localStorage.getItem("fortem_oauth_portal_return")).not.toBeNull();
  });
});