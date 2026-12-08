// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const { estado, dialogProps, detalheProps } = vi.hoisted(() => ({
  estado: { gestor: false, professor: true }, dialogProps: vi.fn(), detalheProps: vi.fn(),
}));
const linha = { id: "s1", atividade: "Treino Experimental", tipo: "avulso" };
vi.mock("@/components/agenda/AddAgendaDialog", () => ({
  AddAgendaDialog: (p: { open: boolean; editEvent: unknown }) => { dialogProps(p); return p.open ? <div>dialogo-aberto</div> : null; },
}));
vi.mock("@/components/calendario-equipe/EventoDetalhePainel", () => ({
  EventoDetalhePainel: (p: { eventoId: string | null }) => { detalheProps(p); return p.eventoId ? <div>detalhe-{p.eventoId}</div> : null; },
}));
vi.mock("@/components/calendario-equipe/NovoEventoDialog", () => ({ NovoEventoDialog: () => null }));
vi.mock("@/components/calendario-equipe/TiposEventoDialog", () => ({ TiposEventoDialog: () => null }));
vi.mock("@/components/calendario-equipe/SincronizarCalendarioDialog", () => ({ SincronizarCalendarioDialog: () => null }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));
vi.mock("@/hooks/useUserRoles", () => ({ useUserRoles: () => ({ data: { isCoordAdmin: estado.gestor } }) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: (nome: string) => {
      const base = { inicio: "2026-12-07T10:00:00Z", fim: "2026-12-07T11:00:00Z", profissional_id: null, consultor_id: null,
        cor: "#2563EB", grade: false, aluno_nome: null };
      return Promise.resolve({
        data: nome === "has_role" ? estado.professor : nome === "fn_calendario_equipe" ? [
          { ...base, origem: "servico", id: "s1", tipo: "Treino Experimental", titulo: "Treino Experimental", aluno_nome: "Ana Teste", profissional_id: "u1", participantes: ["u1"], meu: true },
          { ...base, origem: "servico", id: "s2", tipo: "Avaliação Funcional", titulo: "Avaliação Funcional", aluno_nome: "Aluno Outro", profissional_id: "u2", participantes: ["u2"], meu: false },
          { ...base, origem: "evento", id: "e1", tipo: "Reunião", titulo: "Evento Participante", participantes: ["u1"], meu: true },
          // Reproduz inclusive uma resposta legada que marcava o criador como meu.
          { ...base, origem: "evento", id: "e2", tipo: "Reunião", titulo: "Evento Criado", participantes: ["u2"], meu: true },
        ] : [], error: null,
      });
    },
    from: () => ({ select: () => ({
      eq: () => ({ maybeSingle: () => Promise.resolve({ data: linha, error: null }) }),
      order: () => Promise.resolve({ data: [], error: null }),
      then: (resolve: (v: unknown) => void) => resolve({ data: [], error: null }),
    }) }),
  },
}));
import CalendarioEquipe from "@/pages/CalendarioEquipe";
const abrir = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <MemoryRouter initialEntries={["/calendario-equipe?visao=lista&data=2026-12-07"]}><CalendarioEquipe /></MemoryRouter>
  </QueryClientProvider>,
);

beforeEach(() => { cleanup(); localStorage.clear(); estado.gestor = false; estado.professor = true; vi.clearAllMocks(); });
describe("Calendário da Equipe — tela", () => {
  it("professor pode ver toda a equipe sem ganhar gestão e abre seu atendimento", async () => {
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Equipe toda" }));
    await screen.findByText("Aluno Outro");
    await screen.findByText("Evento Criado");
    expect(screen.queryByRole("button", { name: "Novo evento" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Gerenciar tipos" })).toBeNull();
    expect(screen.queryByRole("checkbox", { name: "Professor" })).toBeNull();
    fireEvent.click(screen.getByText("Ana Teste"));
    await screen.findByText("dialogo-aberto");
    await waitFor(() => expect(dialogProps).toHaveBeenLastCalledWith(expect.objectContaining({ open: true, editEvent: linha })));
  });
  it.each([false, true])("Só os meus usa participação e não autoria (gestor=%s)", async (gestor) => {
    estado.gestor = gestor;
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Só os meus" }));
    await screen.findByText("Evento Participante");
    expect(screen.queryByText("Evento Criado")).toBeNull();
    expect(screen.queryByText("Aluno Outro")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Equipe toda" }));
    await screen.findByText("Evento Criado");
  });
  it("professor não abre detalhes privados de evento alheio, mas abre o que participa", async () => {
    abrir();
    fireEvent.click(await screen.findByRole("button", { name: "Equipe toda" }));
    fireEvent.click(await screen.findByText("Evento Criado"));
    expect(detalheProps).toHaveBeenLastCalledWith(expect.objectContaining({ eventoId: null }));
    fireEvent.click(screen.getByText("Evento Participante"));
    await screen.findByText("detalhe-e1");
  });
  it("sem papel professor nem gestão continua restrito ao próprio calendário", async () => {
    estado.professor = false;
    abrir();
    await screen.findByText("Ana Teste");
    expect(screen.queryByRole("button", { name: "Equipe toda" })).toBeNull();
    expect(screen.queryByText("Aluno Outro")).toBeNull();
  });
});
