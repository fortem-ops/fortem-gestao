// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

const rpc = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: (...a: unknown[]) => rpc(...a) } }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

import { NovoEventoDialog } from "@/components/calendario-equipe/NovoEventoDialog";
import type { TipoEvento } from "@/lib/equipeEventos";

const tipo: TipoEvento = { id: "t1", nome: "Reunião", cor: "#64748B", duracao_padrao_min: 60, permite_notas: true, envia_push: true, ativo: true, sistema: true, created_at: "", updated_at: "" };
const wrap = (n: ReactNode) => <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{n}</QueryClientProvider>;

describe("Novo evento", () => {
  beforeEach(() => { rpc.mockReset(); });
  it("conflito de horário só avisa: o botão Salvar continua habilitado e salva", async () => {
    rpc.mockImplementation((nome: string) => Promise.resolve(nome === "fn_equipe_evento_conflitos"
      ? { data: [{ user_id: "p1", origem: "servico", titulo: "Treino Experimental · Ana", inicio: "2026-12-07T12:00:00Z", fim: "2026-12-07T13:00:00Z" }], error: null }
      : { data: "novo", error: null }));
    const onSaved = vi.fn();
    render(wrap(<NovoEventoDialog open onOpenChange={() => {}} tipos={[tipo]} pessoas={[{ id: "p1", nome: "Prof Um", papeis: ["professor"] }]} dataInicial="2026-12-07" onSaved={onSaved} />));
    fireEvent.click(screen.getByRole("checkbox", { name: "Prof Um" }));
    expect(await screen.findByText(/Treino Experimental · Ana/, {}, { timeout: 3000 })).toBeTruthy();
    const salvar = screen.getByRole("button", { name: "Salvar" });
    expect((salvar as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(salvar);
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(rpc).toHaveBeenCalledWith("fn_equipe_evento_criar", expect.objectContaining({ p_tipo_id: "t1", p_participantes: ["p1"], p_inicio: "2026-12-07T09:00:00-03:00", p_fim: "2026-12-07T10:00:00-03:00" }));
  });
  it("atalho 'Equipe toda' marca todas as pessoas ativas", () => {
    rpc.mockResolvedValue({ data: [], error: null });
    render(wrap(<NovoEventoDialog open onOpenChange={() => {}} tipos={[tipo]} pessoas={[{ id: "a", nome: "Ana", papeis: ["admin"] }, { id: "b", nome: "Bia", papeis: ["professor"] }]} onSaved={() => {}} />));
    fireEvent.click(screen.getByRole("button", { name: "Equipe toda" }));
    expect(screen.getByText("Participantes (2)")).toBeTruthy();
  });
  it("criador já entra como participante na criação e pode ser removido", () => {
    rpc.mockResolvedValue({ data: [], error: null });
    render(wrap(
      <NovoEventoDialog
        open
        onOpenChange={() => {}}
        tipos={[tipo]}
        pessoas={[{ id: "adm", nome: "Nicolas", papeis: ["admin"] }, { id: "p1", nome: "Gustavo", papeis: ["professor"] }]}
        criadorId="adm"
        onSaved={() => {}}
      />,
    ));
    const cbCriador = screen.getByRole("checkbox", { name: "Nicolas" });
    expect(cbCriador.getAttribute("data-state")).toBe("checked");
    expect(screen.getByText("Participantes (1)")).toBeTruthy();
    fireEvent.click(cbCriador);
    expect(cbCriador.getAttribute("data-state")).toBe("unchecked");
    expect(screen.getByText("Participantes (0)")).toBeTruthy();
  });
});
