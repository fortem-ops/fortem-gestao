// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import PortalDesafioColetivo from "@/components/portal/PortalDesafioColetivo";

const mockOrder = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          lte: () => ({
            gte: () => ({
              order: mockOrder,
            }),
          }),
        }),
      }),
    }),
  },
}));

function renderDesafio() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <PortalDesafioColetivo enabled />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  mockOrder.mockReset();
});

describe("PortalDesafioColetivo", () => {
  it("renderiza desafio ativo sem recompensa sem lançar erro e sem linha de recompensa", async () => {
    mockOrder.mockResolvedValueOnce({
      data: [
        {
          id: "d-sem-recompensa",
          titulo: "Desafio 100 treinos",
          descricao: null,
          valor_meta: 100,
          progresso_atual: 40,
          data_inicio: "2026-11-01",
          data_fim: "2026-12-31",
          status: "ativo",
          mensagem_recompensa: null,
          pontos_recompensa: 0,
        },
      ],
    });

    renderDesafio();

    expect(await screen.findByText("Desafio 100 treinos")).toBeTruthy();
    expect(screen.queryByText(/Recompensa:/i)).toBeNull();
    expect(screen.queryByText(/pontos/i)).toBeNull();
  });

  it("mantém a linha de recompensa para desafio com recompensa", async () => {
    mockOrder.mockResolvedValueOnce({
      data: [
        {
          id: "d-com-recompensa",
          titulo: "Desafio Verão",
          descricao: null,
          valor_meta: 50,
          progresso_atual: 25,
          data_inicio: "2026-11-01",
          data_fim: "2026-12-31",
          status: "ativo",
          mensagem_recompensa: "Camiseta exclusiva",
          pontos_recompensa: 0,
        },
      ],
    });

    renderDesafio();

    expect(await screen.findByText("Desafio Verão")).toBeTruthy();
    expect(screen.getByText(/Camiseta exclusiva/)).toBeTruthy();
  });
});