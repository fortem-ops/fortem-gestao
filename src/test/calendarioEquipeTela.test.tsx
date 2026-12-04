// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const linha = { id: "s1", atividade: "Treino Experimental", tipo: "avulso" };
const dialogProps = vi.fn();
vi.mock("@/components/agenda/AddAgendaDialog", () => ({
  AddAgendaDialog: (p: { open: boolean; editEvent: unknown }) => { dialogProps(p); return p.open ? <div>dialogo-aberto</div> : null; },
}));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));
vi.mock("@/hooks/useUserRoles", () => ({ useUserRoles: () => ({ data: { isCoordAdmin: false } }) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: (nome: string) => Promise.resolve({
      data: nome === "fn_calendario_equipe"
        ? [{ origem: "servico", id: "s1", tipo: "Treino Experimental", titulo: "Treino Experimental", inicio: "2026-12-07T10:00:00Z", fim: "2026-12-07T11:00:00Z",
            aluno_nome: "Ana Teste", profissional_id: "u1", consultor_id: null, participantes: ["u1"], cor: "#2563EB", meu: true, grade: false }]
        : [],
      error: null,
    }),
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: () => Promise.resolve({ data: linha, error: null }) }) }) }),
  },
}));
import CalendarioEquipe from "@/pages/CalendarioEquipe";

describe("Calendário da Equipe — tela", () => {
  it("clique no agendamento abre o diálogo da Agenda com a linha completa; sem 'Equipe toda' para professor", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={["/calendario-equipe?visao=lista&data=2026-12-07"]}><CalendarioEquipe /></MemoryRouter>
      </QueryClientProvider>,
    );
    expect(screen.queryByText("Equipe toda")).toBeNull();
    fireEvent.click(await screen.findByText("Ana Teste"));
    await screen.findByText("dialogo-aberto");
    await waitFor(() => expect(dialogProps).toHaveBeenLastCalledWith(expect.objectContaining({ open: true, editEvent: linha })));
  });
});
