// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AddAgendaDialog } from "@/components/agenda/AddAgendaDialog";

const mockUpdate = vi.fn();
const mockInsertAgenda = vi.fn();
const mockInsertExcecao = vi.fn();
const mockDeleteAgenda = vi.fn();

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "user-1" } }),
}));

vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  },
}));

vi.mock("@/integrations/supabase/client", () => {
  const emptyChain = {
    select: () => emptyChain,
    in: () => emptyChain,
    eq: () => emptyChain,
    order: () => emptyChain,
    limit: () => emptyChain,
    maybeSingle: async () => ({ data: null, error: null }),
    then: (resolve: (v: { data: unknown[]; error: null }) => void) =>
      resolve({ data: [], error: null }),
  };

  return {
    supabase: {
      functions: {
        invoke: vi.fn().mockResolvedValue({ data: null, error: null }),
      },
      from: (table: string) => {
        if (table === "agenda_servicos") {
          return {
            ...emptyChain,
            update: (payload: Record<string, unknown>) => {
              mockUpdate(payload);
              return {
                eq: () => ({
                  select: () => ({
                    single: async () => ({
                      data: { id: "fixo-1", ...payload },
                      error: null,
                    }),
                  }),
                }),
              };
            },
            insert: (payload: Record<string, unknown>) => {
              mockInsertAgenda(payload);
              return {
                select: () => ({
                  single: async () => ({
                    data: { id: "avulso-novo-1", ...payload },
                    error: null,
                  }),
                }),
              };
            },
            delete: () => ({
              eq: async (col: string, val: string) => {
                mockDeleteAgenda(col, val);
                return { error: null };
              },
            }),
          };
        }
        if (table === "agenda_servicos_excecoes") {
          return {
            insert: async (payload: Record<string, unknown>) => {
              mockInsertExcecao(payload);
              return { error: null };
            },
          };
        }
        return emptyChain;
      },
    },
  };
});

const eventoFixo = {
  id: "fixo-1",
  atividade: "Nutrição",
  local: "Sala de Nutrição",
  tipo: "fixo",
  dia_semana: 3,
  data_inicio: "2026-12-01",
  horario_inicio: "08:00:00",
  horario_fim: "09:00:00",
  profissional_id: "prof-1",
  consultor_id: null,
  protocolo: null,
  observacoes: "Original",
  aluno_id: null,
  visivel_portal: true,
};

function renderDialog() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <AddAgendaDialog
        open
        onOpenChange={vi.fn()}
        editEvent={eventoFixo}
        cellDate={new Date("2026-12-09T12:00:00")}
      />
    </QueryClientProvider>,
  );
}

describe("AddAgendaDialog — escopo ao editar horário fixo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("ao escolher 'Somente em 09/12/2026 (avulsa)', não altera o modelo e grava avulso + exceção", async () => {
    renderDialog();

    const obs = screen.getByPlaceholderText("Opcional");
    fireEvent.change(obs, { target: { value: "Só neste dia" } });

    fireEvent.click(screen.getByRole("button", { name: "Salvar Alterações" }));

    expect(
      await screen.findByText("Esta alteração vale para quais dias?"),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Somente em 09\/12\/2026/i }),
    );

    await waitFor(() => {
      expect(mockInsertAgenda).toHaveBeenCalledTimes(1);
      expect(mockInsertExcecao).toHaveBeenCalledTimes(1);
    });

    expect(mockUpdate).not.toHaveBeenCalled();
    expect(mockInsertAgenda.mock.calls[0]?.[0]).toMatchObject({
      tipo: "avulso",
      data_especifica: "2026-12-09",
      observacoes: "Só neste dia",
      aluno_id: null,
    });
    expect(mockInsertExcecao.mock.calls[0]?.[0]).toEqual({
      agenda_id: "fixo-1",
      data_excecao: "2026-12-09",
    });
  });

  it("ao escolher 'Toda a recorrência', atualiza o modelo semanal", async () => {
    renderDialog();

    const obs = screen.getByPlaceholderText("Opcional");
    fireEvent.change(obs, { target: { value: "Vale para todos" } });

    fireEvent.click(screen.getByRole("button", { name: "Salvar Alterações" }));

    expect(
      await screen.findByText("Esta alteração vale para quais dias?"),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /Toda a recorrência/i }),
    );

    await waitFor(() => {
      expect(mockUpdate).toHaveBeenCalledTimes(1);
    });

    expect(mockInsertAgenda).not.toHaveBeenCalled();
    expect(mockInsertExcecao).not.toHaveBeenCalled();
    expect(mockUpdate.mock.calls[0]?.[0]).toMatchObject({
      tipo: "fixo",
      observacoes: "Vale para todos",
    });
  });
});