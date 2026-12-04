// @vitest-environment jsdom
import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AlterarDadosVendaDialog } from "@/components/financeiro/AlterarDadosVendaDialog";

const mocks = vi.hoisted(() => ({
  update: vi.fn(),
  eq: vi.fn(),
  rpc: vi.fn(),
  toast: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({ update: mocks.update })),
    rpc: mocks.rpc,
  },
}));

vi.mock("@/hooks/useUserRoles", () => ({
  useUserRoles: () => ({ data: { isCoordAdmin: true } }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: mocks.toast }),
}));

vi.mock("@/components/ui/select", () => ({
  Select: ({ value, onValueChange, disabled }: {
    value: string;
    onValueChange: (value: string) => void;
    disabled?: boolean;
  }) => (
    <select
      aria-label="Forma de pagamento da cobrança 1"
      value={value}
      disabled={disabled}
      onChange={(event) => onValueChange(event.target.value)}
    >
      <option value="cartao_credito_online">Cartão de crédito (online)</option>
      <option value="pix">Pix</option>
    </select>
  ),
  SelectContent: ({ children }: { children: ReactNode }) => <>{children}</>,
  SelectItem: () => null,
  SelectTrigger: () => null,
  SelectValue: () => null,
}));

describe("AlterarDadosVendaDialog — forma de pagamento", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.update.mockReturnValue({ eq: mocks.eq });
    mocks.eq.mockResolvedValue({ error: null });
    mocks.rpc.mockResolvedValue({ error: null });
  });

  it("salva a correção de uma cobrança paga com motivo e sem alterar seu status", async () => {
    const onOpenChange = vi.fn();
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={queryClient}>
        <AlterarDadosVendaDialog
          open
          onOpenChange={onOpenChange}
          contratoId="contrato-1"
          cobrancas={[{
            id: "cobranca-1",
            status: "pago",
            data_vencimento: "2026-08-27",
            valor: 579,
            forma_pagamento: "cartao_credito_online",
          }]}
        />
      </QueryClientProvider>,
    );

    fireEvent.change(screen.getByLabelText("Forma de pagamento da cobrança 1"), {
      target: { value: "pix" },
    });
    expect(screen.getByRole("button", { name: "Salvar alterações" })).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText("Obrigatório para alterar parcelas pagas"), {
      target: { value: "Forma recebida registrada incorretamente" },
    });
    const salvar = screen.getByRole("button", { name: "Salvar alterações" });
    expect(salvar).toBeEnabled();
    fireEvent.click(salvar);

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(mocks.update).toHaveBeenCalledWith({
      data_vencimento: "2026-08-27",
      valor: 579,
      forma_pagamento: "pix",
    });
    expect(mocks.eq).toHaveBeenCalledWith("id", "cobranca-1");
    expect(mocks.rpc).toHaveBeenCalledWith("fn_registrar_motivo_edicao_cobranca", {
      p_cobranca_ids: ["cobranca-1"],
      p_motivo: "Forma recebida registrada incorretamente",
    });
  });
});
