// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const calls: { table: string; op: string; payload: unknown }[] = [];

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => ({
      update: (payload: unknown) => {
        calls.push({ table, op: "update", payload });
        return { eq: async () => ({ error: null }) };
      },
      upsert: (payload: unknown) => {
        calls.push({ table, op: "upsert", payload });
        return Promise.resolve({ error: null });
      },
    }),
    rpc: vi.fn().mockResolvedValue({ error: null }),
  },
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "staff-1" } }),
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

import { MarkLostDialog } from "@/components/pipeline/MarkLostDialog";

describe("MarkLostDialog — S2b alunos_notas_internas", () => {
  beforeEach(() => {
    calls.length = 0;
    HTMLElement.prototype.scrollIntoView = vi.fn();
  });

  it("grava motivo_perda em alunos_notas_internas e não em alunos", async () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <MarkLostDialog
          open
          onOpenChange={vi.fn()}
          alunoId="aluno-1"
          alunoNome="João"
          destinoStage="Aluno perdido"
        />
      </QueryClientProvider>,
    );

    // Selecionar motivo "Preço"
    fireEvent.click(screen.getByRole("combobox"));
    fireEvent.click(await screen.findByText("Preço"));
    fireEvent.click(screen.getByRole("button", { name: "Confirmar perda" }));

    await waitFor(() => {
      expect(calls.length).toBeGreaterThan(0);
    });
    expect(calls.some((c) => c.table === "alunos")).toBe(false);
    expect(calls.some((c) => c.table === "alunos_notas_internas" && c.op === "upsert")).toBe(true);
  });
});