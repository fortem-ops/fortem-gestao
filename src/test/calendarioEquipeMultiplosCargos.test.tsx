// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const { rpc, from } = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn() }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "gestor" } }) }));
vi.mock("@/hooks/useUserRoles", () => ({ useUserRoles: () => ({ data: { isCoordAdmin: true } }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc, from } }));
vi.mock("@/components/agenda/AddAgendaDialog", () => ({ AddAgendaDialog: () => null }));
vi.mock("@/components/calendario-equipe/NovoEventoDialog", () => ({ NovoEventoDialog: () => null }));
vi.mock("@/components/calendario-equipe/EventoDetalhePainel", () => ({ EventoDetalhePainel: () => null }));
vi.mock("@/components/calendario-equipe/TiposEventoDialog", () => ({ TiposEventoDialog: () => null }));
vi.mock("@/components/calendario-equipe/SincronizarCalendarioDialog", () => ({ SincronizarCalendarioDialog: () => null }));

import CalendarioEquipe from "@/pages/CalendarioEquipe";

const base = {
  inicio: "2026-12-08T10:00:00Z", fim: "2026-12-08T11:00:00Z",
  profissional_id: "multi", consultor_id: null, participantes: ["multi"],
  cor: "#2563EB", meu: false, grade: false,
};

describe("Calendário da Equipe — vários cargos por pessoa", () => {
  beforeEach(() => {
    cleanup();
    localStorage.clear();
    rpc.mockReset();
    from.mockReset();
    rpc.mockImplementation(async (nome: string) => ({
      data: nome === "fn_listar_profissionais"
        ? [{ user_id: "multi", full_name: "Pessoa Multicargo", role: "admin" }, { user_id: "nutri", full_name: "Pessoa Nutri", role: "nutricionista" }]
        : nome === "fn_calendario_equipe"
          ? [
            { ...base, origem: "servico", id: "servico", tipo: "Treino Experimental", titulo: "Treino Experimental", aluno_nome: "Aluno Multicargo" },
            { ...base, origem: "evento", id: "evento", tipo: "Reunião Técnica", titulo: "Encontro Multicargo", aluno_nome: null },
            { ...base, origem: "servico", id: "nutri-servico", tipo: "Nutrição", titulo: "Nutrição", aluno_nome: "Aluno Nutri", profissional_id: "nutri", participantes: ["nutri"] },
          ] : [],
      error: null,
    }));
    from.mockImplementation((tabela: string) => ({
      select: () => tabela === "user_roles"
        ? { in: () => Promise.resolve({ data: [
          { user_id: "multi", role: "admin" }, { user_id: "multi", role: "coordenador" },
          { user_id: "multi", role: "professor" }, { user_id: "nutri", role: "nutricionista" },
        ], error: null }) }
        : { order: () => Promise.resolve({ data: [], error: null }), then: (resolve: (v: unknown) => void) => resolve({ data: [], error: null }) },
    }));
  });

  it("preserva serviços e eventos ao filtrar por cada cargo e mantém a pessoa na visão lado a lado", async () => {
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={["/calendario-equipe?visao=lista&data=2026-12-08"]}><CalendarioEquipe /></MemoryRouter>
    </QueryClientProvider>);
    await screen.findByText("Aluno Multicargo");
    for (const cargo of ["Professor", "Coordenação", "Admin"]) {
      fireEvent.click(screen.getByRole("checkbox", { name: cargo }));
      await waitFor(() => {
        expect(screen.queryByText("Aluno Multicargo")).not.toBeNull();
        expect(screen.queryByText("Encontro Multicargo")).not.toBeNull();
        expect(screen.queryByText("Aluno Nutri")).toBeNull();
      });
      fireEvent.click(screen.getByRole("checkbox", { name: cargo }));
    }
    fireEvent.click(screen.getByRole("checkbox", { name: "Professor" }));
    fireEvent.click(screen.getByRole("button", { name: /^Dia$/ }));
    fireEvent.click(screen.getByRole("button", { name: "Equipe lado a lado" }));
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: /Aluno Multicargo/ })).not.toBeNull();
      expect(screen.queryByRole("button", { name: /Encontro Multicargo/ })).not.toBeNull();
    });
    expect(screen.getAllByText("Pessoa Multicargo")).toHaveLength(2);
  });
});