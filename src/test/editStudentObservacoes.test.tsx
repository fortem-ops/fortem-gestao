// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Tables } from "@/integrations/supabase/types";

const writes: { table: string; op: string; payload: Record<string, unknown> }[] = [];

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => {
      if (table === "user_roles") {
        return { select: () => ({ in: () => Promise.resolve({ data: [] }) }) };
      }
      if (table === "alunos_notas_internas") {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: () =>
                Promise.resolve({ data: { observacoes: "Nota interna atual" }, error: null }),
            }),
          }),
          upsert: (payload: Record<string, unknown>) => {
            writes.push({ table, op: "upsert", payload });
            return Promise.resolve({ error: null });
          },
        };
      }
      if (table === "alunos") {
        return {
          update: (payload: Record<string, unknown>) => {
            writes.push({ table, op: "update", payload });
            return { eq: async () => ({ error: null }) };
          },
        };
      }
      return { select: () => Promise.resolve({ data: [] }) };
    },
  },
}));

vi.mock("sonner", () => ({
  toast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock("@/lib/planoCache", () => ({
  invalidatePlanoCaches: vi.fn(),
}));

import EditStudentDialog from "@/components/student/EditStudentDialog";

describe("EditStudentDialog — S2b alunos_notas_internas", () => {
  beforeEach(() => {
    writes.length = 0;
  });

  it("lê observações da tabela nova e grava lá sem mandar observacoes em alunos", async () => {
    const qc = new QueryClient();
    const student = {
      id: "aluno-9",
      nome: "Carlos",
      frequencia_semanal: 3,
      responsavel_id: null,
      consultor_id: null,
      observacoes: null,
    } as unknown as Tables<"alunos">;

    render(
      <QueryClientProvider client={qc}>
        <EditStudentDialog student={student} onStudentUpdated={vi.fn()} />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Editar/i }));
    const textarea = await screen.findByDisplayValue("Nota interna atual");
    fireEvent.change(textarea, { target: { value: "Nova anotação" } });
    fireEvent.click(screen.getByRole("button", { name: "Salvar Alterações" }));

    await waitFor(() => {
      expect(writes.some((w) => w.table === "alunos_notas_internas")).toBe(true);
    });
    const alunoUpdate = writes.find((w) => w.table === "alunos");
    expect(alunoUpdate?.payload).not.toHaveProperty("observacoes");
    const notaWrite = writes.find((w) => w.table === "alunos_notas_internas");
    expect(notaWrite?.payload).toMatchObject({ aluno_id: "aluno-9", observacoes: "Nova anotação" });
  });
});