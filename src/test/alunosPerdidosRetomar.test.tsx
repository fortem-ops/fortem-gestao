// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";

const writes: { table: string; op: string; payload: unknown }[] = [];

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => {
      if (table === "pipeline_stages") {
        return {
          select: () => Promise.resolve({ data: [{ id: "st-perdido", name: "Aluno perdido" }] }),
        };
      }
      if (table === "alunos") {
        return {
          select: () => ({
            eq: () => ({
              order: () =>
                Promise.resolve({
                  data: [{ id: "a-1", nome: "Maria Perdida", telefone: null, responsavel_id: null }],
                  error: null,
                }),
            }),
          }),
          update: (payload: unknown) => {
            writes.push({ table, op: "update", payload });
            return { eq: async () => ({ error: null }) };
          },
        };
      }
      if (table === "alunos_notas_internas") {
        return {
          select: () => ({
            in: () => Promise.resolve({ data: [{ aluno_id: "a-1", motivo_perda: "Preço" }], error: null }),
          }),
          update: (payload: unknown) => {
            writes.push({ table, op: "update", payload });
            return { eq: async () => ({ error: null }) };
          },
          upsert: (payload: unknown) => {
            writes.push({ table, op: "upsert", payload });
            return Promise.resolve({ error: null });
          },
        };
      }
      if (table === "pipeline_movements") {
        return {
          select: () => ({
            eq: () => ({
              in: () => ({
                order: () => Promise.resolve({ data: [] }),
              }),
            }),
          }),
        };
      }
      if (table === "profiles") {
        return { select: () => Promise.resolve({ data: [] }) };
      }
      return { select: () => Promise.resolve({ data: [] }) };
    },
    rpc: vi.fn().mockResolvedValue({ error: null }),
  },
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "staff-1" } }),
}));

vi.mock("@/hooks/useUserRoles", () => ({
  useUserRoles: () => ({ data: { isCoordAdmin: true } }),
}));

vi.mock("@/components/leads/ConvertToAvulsoButton", () => ({
  ConvertToAvulsoButton: () => null,
}));

vi.mock("@/components/pipeline/ConvertToAlunoDialog", () => ({
  ConvertToAlunoDialog: () => null,
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

import AlunosPerdidos from "@/pages/AlunosPerdidos";

describe("AlunosPerdidos — retomar zera motivo_perda em alunos_notas_internas", () => {
  beforeEach(() => {
    writes.length = 0;
  });

  it("zera motivo_perda em alunos_notas_internas e não atualiza alunos", async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <MemoryRouter>
        <QueryClientProvider client={qc}>
          <AlunosPerdidos />
        </QueryClientProvider>
      </MemoryRouter>,
    );

    const btnRetomar = await screen.findByTitle("Retomar para uma etapa");
    fireEvent.click(btnRetomar);
    fireEvent.click(await screen.findByRole("button", { name: "Retomar" }));

    await waitFor(() => {
      expect(writes.length).toBeGreaterThan(0);
    });
    expect(writes.some((w) => w.table === "alunos")).toBe(false);
    expect(writes.some((w) => w.table === "alunos_notas_internas")).toBe(true);
  });
});