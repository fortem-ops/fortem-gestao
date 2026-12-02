// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import type { User } from "@supabase/supabase-js";
import { StrictMode } from "react";

const mocks = vi.hoisted(() => ({
  auth: { user: null as User | null, isReady: true },
  papel: vi.fn(), rpc: vi.fn(), insert: vi.fn(), executarInsert: vi.fn(), diag: vi.fn<(evento: Record<string, unknown>) => void>(),
}));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => mocks.auth }));
vi.mock("@/lib/authAccess", () => ({ checarPapelEquipe: mocks.papel }));
vi.mock("@/lib/diagnosticoApp", () => ({ registrarDiag: mocks.diag }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {
  rpc: mocks.rpc, from: () => ({ insert: mocks.insert }),
} }));
import { OAuthPortalReturn } from "@/components/portal/OAuthPortalReturn";
import { prepararDestinoLogin } from "@/lib/retornoLoginSocial";

function Rota() { return <span data-testid="rota">{useLocation().pathname}</span>; }
function abrir(url = "/") {
  return render(<MemoryRouter initialEntries={[url]}><OAuthPortalReturn /><Rota /></MemoryRouter>);
}
describe("retorno OAuth na raiz", () => {
  afterEach(() => { vi.useRealTimers(); });
  beforeEach(() => {
    vi.clearAllMocks(); localStorage.clear(); sessionStorage.clear();
    Object.defineProperty(window, "matchMedia", { configurable: true, value: () => ({ matches: false }) });
    mocks.auth.user = { id: "aluno-teste", app_metadata: { provider: "apple" },
      last_sign_in_at: new Date().toISOString() } as User;
    mocks.papel.mockResolvedValue({ status: "nao_equipe" });
    mocks.rpc.mockResolvedValue({ data: { reason: "linked" }, error: null });
    mocks.executarInsert.mockResolvedValue({ error: null });
    // Como o client real: a requisição só é executada quando o builder é aguardado.
    mocks.insert.mockImplementation(() => ({
      then: (resolve: (v: { error: null | { message: string } }) => void, reject: (erro: unknown) => void) =>
        mocks.executarInsert().then(resolve, reject),
    }));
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
  it("erro na gravação do log é diagnosticado e não impede /portal", async () => {
    localStorage.setItem("fortem_oauth_portal_return", String(Date.now()));
    mocks.executarInsert.mockResolvedValue({ error: { message: "log recusado" } });
    const tela = abrir();
    await waitFor(() => expect(tela.getByTestId("rota").textContent).toBe("/portal"));
    expect(localStorage.getItem("fortem_oauth_portal_return")).toBeNull();
    expect(mocks.diag).toHaveBeenCalledWith(expect.objectContaining({ tipo: "erro", motivo: "oauth_retorno", para: "/portal" }));
  });
  it("erro no vínculo é diagnosticado e não impede /portal", async () => {
    localStorage.setItem("fortem_oauth_portal_return", String(Date.now()));
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "offline" } });
    const tela = abrir();
    await waitFor(() => expect(tela.getByTestId("rota").textContent).toBe("/portal"));
    expect(localStorage.getItem("fortem_oauth_portal_return")).toBeNull();
    expect(mocks.executarInsert).toHaveBeenCalledTimes(1);
    expect(mocks.diag).toHaveBeenCalledWith(expect.objectContaining({ tipo: "erro", motivo: "fn_portal_link_aluno", para: "/portal" }));
  });
  it.each(["erro_vinculo", "not_authenticated"])("resultado %s do vínculo não impede /portal", async (reason) => {
    mocks.rpc.mockResolvedValue({ data: { reason }, error: null });
    const tela = abrir();
    await waitFor(() => expect(tela.getByTestId("rota").textContent).toBe("/portal"));
    expect(mocks.diag).toHaveBeenCalledWith(expect.objectContaining({ tipo: "erro", motivo: "fn_portal_link_aluno" }));
  });
  it("rejeição da requisição de vínculo não impede /portal", async () => {
    mocks.rpc.mockRejectedValue(new Error("offline"));
    const tela = abrir();
    await waitFor(() => expect(tela.getByTestId("rota").textContent).toBe("/portal"));
  });
  it("erro no log da equipe não impede /equipe", async () => {
    mocks.papel.mockResolvedValue({ status: "equipe" });
    mocks.executarInsert.mockResolvedValue({ error: { message: "log recusado" } });
    const tela = abrir();
    await waitFor(() => expect(tela.getByTestId("rota").textContent).toBe("/equipe"));
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("retorno em /portal/login também mantém o destino com falhas no vínculo e log", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: { message: "offline" } });
    mocks.executarInsert.mockRejectedValue(new Error("offline"));
    const user = mocks.auth.user;
    if (!user) throw new Error("Fixture de usuário ausente");
    await expect(prepararDestinoLogin({ user, rota: "/portal/login", social: true })).resolves.toBe("/portal");
    expect(mocks.diag).toHaveBeenCalledWith(expect.objectContaining({ de: "/portal/login", motivo: "fn_portal_link_aluno" }));
    expect(mocks.diag).toHaveBeenCalledWith(expect.objectContaining({ de: "/portal/login", motivo: "oauth_retorno" }));
  });
  it("falha na confirmação do papel continua bloqueando um destino não confirmado", async () => {
    mocks.papel.mockResolvedValue({ status: "erro" });
    const user = mocks.auth.user;
    if (!user) throw new Error("Fixture de usuário ausente");
    await expect(prepararDestinoLogin({ user, rota: "/", social: true })).rejects.toThrow("confirmar o destino");
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(mocks.insert).not.toHaveBeenCalled();
  });
  it.each(["vinculo", "log", "ambos"])("limita espera de %s a 3 segundos", async (pendente) => {
    vi.useFakeTimers();
    if (pendente !== "log") mocks.rpc.mockReturnValue(new Promise(() => {}));
    if (pendente !== "vinculo") mocks.executarInsert.mockReturnValue(new Promise(() => {}));
    const tela = abrir();
    await act(async () => { await vi.advanceTimersByTimeAsync(2999); });
    expect(tela.getByTestId("rota").textContent).toBe("/");
    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(tela.getByTestId("rota").textContent).toBe("/portal");
    expect(mocks.diag).toHaveBeenCalledWith(expect.objectContaining({ tipo: "erro", erro: "tempo_limite_3s" }));
    // Respostas atrasadas não navegam nem registram um segundo retorno.
    await act(async () => { await vi.advanceTimersByTimeAsync(10_000); });
    expect(mocks.diag.mock.calls.filter(([ev]) => ev.tipo === "redirecionamento")).toHaveLength(1);
  });
});