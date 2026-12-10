// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { SlotDialog } from "@/pages/AgendaTreinos";
import {
  etiquetaCobranca,
  resumoImpactoExclusao,
  rotuloAtividade,
  slotAindaVigente,
  slotValeEm,
  validarAtividade,
  type NovaAtividadeForm,
} from "@/lib/treinoSlotExcecoes";

const rpcMock = vi.fn();
const insertMock = vi.fn();

vi.mock("@/integrations/supabase/client", () => {
  const consulta = () => {
    const q: Record<string, unknown> = {};
    for (const m of ["select", "eq", "in", "gte", "lte", "order", "is", "neq"]) q[m] = () => q;
    q.then = (ok: (v: { data: unknown[]; error: null; count: number }) => unknown) =>
      Promise.resolve({ data: [], error: null, count: 0 }).then(ok);
    q.insert = (linhas: unknown) => {
      insertMock(linhas);
      return Promise.resolve({ error: null });
    };
    return q;
  };
  return { supabase: { rpc: (...a: unknown[]) => rpcMock(...a), from: () => consulta() } };
});
vi.mock("@/lib/toast-helpers", () => ({ toastSuccess: vi.fn(), toastError: vi.fn() }));

const SLOT = {
  id: "slot-1", dia_semana: 4, horario_inicio: "07:00:00", horario_fim: "08:00:00", capacidade_maxima: 8,
  instrutor_id: null, ativo: true, observacoes: null, modalidade: "treino", nome_atividade: null,
  cobranca: "creditos", valor_avulso: null, data_unica: null, data_fim: null,
};
// 17/12/2026 é uma quinta-feira (dia_semana 4)
const DATA = "2026-12-17";

function abrir(props: Partial<Parameters<typeof SlotDialog>[0]> = {}) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const onSaved = vi.fn();
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <SlotDialog open onOpenChange={() => {}} slot={null} profiles={[]} podeExcluir onSaved={onSaved} {...props} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { onSaved };
}

beforeEach(() => {
  rpcMock.mockReset();
  insertMock.mockReset();
});

describe("Agenda de Treinos — criar atividade", () => {
  it("pergunta nome, forma de participação e se é recorrente ou avulsa", () => {
    abrir();
    expect(screen.getByLabelText("Nome da atividade")).toBeTruthy();
    expect(screen.getByText("Como o aluno participa?")).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Recorrente (toda semana)" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByText("Dias da semana")).toBeTruthy();

    fireEvent.click(screen.getByRole("radio", { name: "Avulsa (um único dia)" }));
    expect(screen.queryByText("Dias da semana")).toBeNull();
    expect(screen.getByLabelText("Data")).toBeTruthy();
  });

  it("atividade avulsa é gravada com a data e o dia da semana correspondente", async () => {
    abrir();
    fireEvent.change(screen.getByLabelText("Nome da atividade"), { target: { value: "Aulão de Mobilidade" } });
    fireEvent.click(screen.getByRole("radio", { name: "Avulsa (um único dia)" }));
    fireEvent.change(screen.getByLabelText("Data"), { target: { value: "2099-06-06" } }); // sábado
    fireEvent.click(screen.getByRole("button", { name: /Adicionar/ }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
    await waitFor(() => expect(insertMock).toHaveBeenCalledTimes(1));
    expect(insertMock.mock.calls[0][0]).toEqual([
      expect.objectContaining({
        nome_atividade: "Aulão de Mobilidade", cobranca: "creditos", valor_avulso: null,
        data_unica: "2099-06-06", dia_semana: 6, horario_inicio: "07:00",
      }),
    ]);
  });

  it("valida as respostas", () => {
    const base: NovaAtividadeForm = {
      nome_atividade: "", modalidade: "treino", cobranca: "creditos", valor_avulso: null,
      recorrencia: "semanal", dias: [1], data_unica: "",
    };
    expect(validarAtividade(base, DATA)).toBeNull();
    expect(validarAtividade({ ...base, cobranca: "venda_avulsa" }, DATA)).toBe("Informe o valor por aluno da venda avulsa.");
    expect(validarAtividade({ ...base, cobranca: "venda_avulsa", valor_avulso: 0 }, DATA)).toBe("Informe o valor por aluno da venda avulsa.");
    expect(validarAtividade({ ...base, cobranca: "venda_avulsa", valor_avulso: 40 }, DATA)).toBeNull();
    expect(validarAtividade({ ...base, modalidade: "corrida", cobranca: "livre" }, DATA)).toMatch(/Corrida/);
    expect(validarAtividade({ ...base, dias: [] }, DATA)).toBe("Selecione ao menos um dia da semana");
    expect(validarAtividade({ ...base, recorrencia: "avulsa" }, DATA)).toBe("Escolha a data da atividade avulsa.");
    expect(validarAtividade({ ...base, recorrencia: "avulsa", data_unica: "2026-12-16" }, DATA)).toMatch(/passado/);
    expect(validarAtividade({ ...base, recorrencia: "avulsa", data_unica: DATA }, DATA)).toBeNull();
  });
});

describe("Agenda de Treinos — quando o horário aparece", () => {
  it("semanal vale em todo dia da semana correspondente, até a data final", () => {
    expect(slotValeEm(SLOT, DATA)).toBe(true);
    expect(slotValeEm(SLOT, "2026-12-18")).toBe(false);
    expect(slotValeEm({ ...SLOT, data_fim: "2026-12-17" }, DATA)).toBe(true);
    expect(slotValeEm({ ...SLOT, data_fim: "2026-12-17" }, "2026-12-24")).toBe(false);
    expect(slotValeEm(SLOT, DATA, { cancelado: true })).toBe(false);
  });

  it("avulsa não aparece nas outras semanas", () => {
    const avulsa = { ...SLOT, data_unica: DATA };
    expect(slotValeEm(avulsa, DATA)).toBe(true);
    expect(slotValeEm(avulsa, "2026-12-10")).toBe(false);
    expect(slotValeEm(avulsa, "2026-12-24")).toBe(false);
    expect(slotAindaVigente(avulsa, "2026-12-18")).toBe(false);
    expect(slotAindaVigente(avulsa, DATA)).toBe(true);
  });

  it("mostra o nome e a etiqueta da forma de participação", () => {
    expect(rotuloAtividade(SLOT)).toBe("Treino");
    expect(rotuloAtividade({ ...SLOT, modalidade: "corrida" })).toBe("Corrida");
    expect(rotuloAtividade({ ...SLOT, nome_atividade: " Aulão " })).toBe("Aulão");
    expect(etiquetaCobranca(SLOT)).toBeNull();
    expect(etiquetaCobranca({ cobranca: "livre", valor_avulso: null })).toBe("Livre");
    expect(etiquetaCobranca({ cobranca: "venda_avulsa", valor_avulso: 40 })?.replace(/\s/g, " ")).toBe("Avulsa R$ 40,00");
  });
});

describe("Agenda de Treinos — excluir horário", () => {
  it("resume o impacto antes de confirmar", () => {
    expect(resumoImpactoExclusao({ agendamentos: 0, alunos: 0, com_credito: 0, fixos: 0, fila: 0 }))
      .toBe("Nenhum aluno marcado será afetado.");
    expect(resumoImpactoExclusao({ agendamentos: 1, alunos: 1, com_credito: 1, fixos: 0, fila: 0 }))
      .toBe("1 aluno marcado terá a marcação cancelada, o crédito devolvido e será avisado.");
    expect(resumoImpactoExclusao({ agendamentos: 5, alunos: 3, com_credito: 4, fixos: 2, fila: 1 }))
      .toBe("3 alunos marcados (5 marcações) terão a marcação cancelada, os créditos devolvidos e serão avisados. 2 horários fixos serão removidos. 1 aluno sairá da fila de espera.");
  });

  it("oferece Cancelar, Somente neste dia e Este e os próximos, com o impacto de cada opção", async () => {
    rpcMock.mockImplementation(async (_fn: string, args: { p_escopo: string; p_previa: boolean }) => ({
      data: args.p_previa
        ? { ok: true, previa: true, agendamentos: args.p_escopo === "dia" ? 2 : 6, alunos: 2, com_credito: 2, fixos: args.p_escopo === "dia" ? 0 : 1, fila: 0 }
        : { ok: true, previa: false, alunos: 2 },
      error: null,
    }));
    const { onSaved } = abrir({ slot: SLOT, dataOrigem: DATA });

    fireEvent.click(screen.getByRole("button", { name: /Excluir horário/ }));
    expect(await screen.findByText("Excluir este horário?")).toBeTruthy();
    const dialogo = screen.getByRole("alertdialog");
    await waitFor(() => expect(dialogo.textContent).toContain("2 alunos marcados terão a marcação cancelada"));
    expect(dialogo.textContent).toContain("1 horário fixo será removido.");

    const botoes = Array.from(dialogo.querySelectorAll("button")).map((b) => b.textContent?.trim());
    expect(botoes).toEqual(["Cancelar", "Somente neste dia (17/12)", "Este e os próximos"]);

    fireEvent.click(screen.getByRole("button", { name: "Somente neste dia (17/12)" }));
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(rpcMock).toHaveBeenCalledWith("fn_staff_excluir_horario_treino", {
      p_slot_id: "slot-1", p_data: DATA, p_escopo: "dia", p_previa: false,
    });
  });

  it("'Este e os próximos' exclui a partir da data escolhida", async () => {
    rpcMock.mockResolvedValue({ data: { ok: true, agendamentos: 0, alunos: 0, com_credito: 0, fixos: 0, fila: 0 }, error: null });
    abrir({ slot: SLOT, dataOrigem: DATA });
    fireEvent.click(screen.getByRole("button", { name: /Excluir horário/ }));
    const botao = await screen.findByRole("button", { name: "Este e os próximos" });
    await waitFor(() => expect((botao as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(botao);
    await waitFor(() =>
      expect(rpcMock).toHaveBeenCalledWith("fn_staff_excluir_horario_treino", {
        p_slot_id: "slot-1", p_data: DATA, p_escopo: "proximos", p_previa: false,
      }),
    );
  });

  it("atividade avulsa só oferece Cancelar e Excluir", async () => {
    rpcMock.mockResolvedValue({ data: { ok: true, agendamentos: 1, alunos: 1, com_credito: 0, fixos: 0, fila: 0 }, error: null });
    abrir({ slot: { ...SLOT, data_unica: DATA, nome_atividade: "Aulão", cobranca: "livre" } });
    fireEvent.click(screen.getByRole("button", { name: /Excluir horário/ }));
    const dialogo = await screen.findByRole("alertdialog");
    expect(dialogo.textContent).toContain("Excluir esta atividade?");
    const botoes = Array.from(dialogo.querySelectorAll("button")).map((b) => b.textContent?.trim());
    expect(botoes).toEqual(["Cancelar", "Excluir"]);
  });

  it("quem não é admin nem coordenador não vê a exclusão", () => {
    abrir({ slot: SLOT, dataOrigem: DATA, podeExcluir: false });
    expect(screen.queryByRole("button", { name: /Excluir horário/ })).toBeNull();
  });
});
