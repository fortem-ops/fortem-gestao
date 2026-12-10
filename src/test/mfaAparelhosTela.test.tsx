import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const estado = vi.hoisted(() => ({
  fatores: [] as Array<{ id: string; status: string; friendly_name: string; created_at: string; last_challenged_at: string | null }>,
  verificar: vi.fn(),
  invoke: vi.fn(),
}));

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "eu" } }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { mfa: {
      getAuthenticatorAssuranceLevel: () => Promise.resolve({ data: { currentLevel: "aal2" }, error: null }),
      listFactors: () => Promise.resolve({ data: { totp: estado.fatores, all: estado.fatores }, error: null }),
      challengeAndVerify: estado.verificar,
    } },
    functions: { invoke: estado.invoke },
  },
}));

import { MfaAparelhosConteudo } from "@/components/auth/MfaAparelhos";

const principal = { id: "f-principal", status: "verified", friendly_name: "Principal", created_at: "2026-11-23T17:08:00Z", last_challenged_at: "2026-12-03T12:00:00Z" };
const reserva = { id: "f-reserva", status: "verified", friendly_name: "Reserva", created_at: "2026-11-26T12:58:00Z", last_challenged_at: "2026-12-10T12:00:00Z" };

function abrir() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={qc}><MfaAparelhosConteudo /></QueryClientProvider>);
}

beforeEach(() => {
  estado.fatores = [principal, reserva];
  estado.verificar.mockReset().mockResolvedValue({ data: {}, error: null });
  estado.invoke.mockReset().mockImplementation(() => {
    estado.fatores = estado.fatores.filter((f) => f.id !== "f-principal");
    return Promise.resolve({ data: { ok: true, restantes: 1 }, error: null });
  });
});

describe("Meus aparelhos 2FA — excluir aparelho", () => {
  it("com dois aparelhos, cada um tem Excluir e mostra o último uso", async () => {
    abrir();
    expect(await screen.findByText("Aparelho principal")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Excluir" })).toHaveLength(2);
    expect(screen.getAllByText(/Último uso/)).toHaveLength(2);
  });

  it("com um único aparelho não há Excluir", async () => {
    estado.fatores = [principal];
    abrir();
    expect(await screen.findByText("Aparelho principal")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Excluir" })).toBeNull();
    expect(screen.getByRole("button", { name: "Adicionar aparelho reserva" })).toBeInTheDocument();
  });

  it("só confirma com 6 dígitos; valida o código no aparelho que fica e exclui o escolhido", async () => {
    abrir();
    await screen.findByText("Aparelho principal");
    fireEvent.click(screen.getAllByRole("button", { name: "Excluir" })[0]);
    const confirmar = screen.getByRole("button", { name: "Excluir aparelho" });
    const campo = screen.getByLabelText("Código do aparelho que vai ficar");
    expect(confirmar).toBeDisabled();
    fireEvent.change(campo, { target: { value: "12345" } });
    expect(confirmar).toBeDisabled();
    fireEvent.change(campo, { target: { value: "123456" } });
    fireEvent.click(confirmar);
    await waitFor(() => expect(estado.invoke).toHaveBeenCalledTimes(1));
    expect(estado.verificar).toHaveBeenCalledWith({ factorId: "f-reserva", code: "123456" });
    expect(estado.invoke).toHaveBeenCalledWith("admin-users", { body: { action: "remove-own-mfa", factor_id: "f-principal" } });
    // A lista recarrega com um aparelho só e volta a oferecer o reserva.
    expect(await screen.findByRole("button", { name: "Adicionar aparelho reserva" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Excluir" })).toBeNull();
  });

  it("código errado não chama a exclusão e mostra o erro", async () => {
    estado.verificar.mockResolvedValue({ data: null, error: { message: "Invalid TOTP code entered" } });
    abrir();
    await screen.findByText("Aparelho principal");
    fireEvent.click(screen.getAllByRole("button", { name: "Excluir" })[1]);
    fireEvent.change(screen.getByLabelText("Código do aparelho que vai ficar"), { target: { value: "000000" } });
    fireEvent.click(screen.getByRole("button", { name: "Excluir aparelho" }));
    expect(await screen.findByText(/Código incorreto ou expirado/)).toBeInTheDocument();
    expect(estado.verificar).toHaveBeenCalledWith({ factorId: "f-principal", code: "000000" });
    expect(estado.invoke).not.toHaveBeenCalled();
  });
});
