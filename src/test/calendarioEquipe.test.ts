// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import {
  aplicarFiltros, agruparLadoALado, carregarFiltrosSalvos, diasDaSemana, FILTROS_PADRAO, intervaloDaVisao, minutosDoDia, RECOVERY,
  type ItemCalendario,
} from "@/lib/calendarioEquipe";

const eu = "u-eu", outro = "u-outro", consultor = "u-cons";
function item(p: Partial<ItemCalendario>): ItemCalendario {
  return {
    origem: "servico", id: Math.random().toString(), tipo: "Treino Experimental", titulo: "", inicio: "2026-12-07T10:00:00Z",
    fim: "2026-12-07T11:00:00Z", aluno_nome: "Ana", profissional_id: null, consultor_id: null, participantes: [],
    cor: "", meu: false, grade: false, ...p,
  };
}
const ctxAdmin = { podeVerEquipe: true, cargosPorPessoa: { [eu]: ["professor" as const], [outro]: ["nutricionista" as const] } };
const recovery = item({ id: "rec", tipo: RECOVERY, meu: false });
const meuTreino = item({ id: "meu", profissional_id: eu, participantes: [eu], meu: true });
const comoConsultor = item({ id: "cons", profissional_id: outro, consultor_id: eu, participantes: [outro, eu], meu: true });
const alheio = item({ id: "alheio", tipo: "Nutrição", profissional_id: outro, participantes: [outro] });

describe("filtros do Calendário da Equipe", () => {
  it("'Só os meus' inclui agendamentos em que sou consultor e mantém Recovery", () => {
    const r = aplicarFiltros([recovery, meuTreino, comoConsultor, alheio], FILTROS_PADRAO, ctxAdmin).map((i) => i.id);
    expect(r).toEqual(["rec", "meu", "cons"]);
  });
  it("Recovery só some ao desmarcar o tipo", () => {
    expect(aplicarFiltros([recovery], { ...FILTROS_PADRAO, tiposOcultos: [RECOVERY] }, ctxAdmin)).toEqual([]);
  });
  it("filtro de pessoa e cargo não esconde nem mostra Recovery", () => {
    const f = { ...FILTROS_PADRAO, escopo: "equipe" as const, pessoas: [outro], cargos: ["nutricionista" as const] };
    expect(aplicarFiltros([recovery, meuTreino, alheio], f, ctxAdmin).map((i) => i.id)).toEqual(["rec", "alheio"]);
  });
  it("'Equipe toda' é ignorado para quem não é admin/coordenação", () => {
    const f = { ...FILTROS_PADRAO, escopo: "equipe" as const };
    expect(aplicarFiltros([alheio, meuTreino], f, { ...ctxAdmin, podeVerEquipe: false }).map((i) => i.id)).toEqual(["meu"]);
  });
  it("grade só aparece com o filtro ligado", () => {
    const g = item({ id: "g", grade: true, meu: true });
    expect(aplicarFiltros([g], FILTROS_PADRAO, ctxAdmin)).toEqual([]);
    expect(aplicarFiltros([g], { ...FILTROS_PADRAO, grade: true }, ctxAdmin)).toHaveLength(1);
  });
});

describe("Equipe lado a lado", () => {
  it("Recovery fica só na coluna fixa, mesmo com profissional gravado", () => {
    const recComDono = item({ id: "rec2", tipo: RECOVERY, profissional_id: eu, participantes: [eu] });
    const r = agruparLadoALado([recComDono, meuTreino], [{ id: eu, nome: "Eu" }]);
    expect(r.recovery.map((i) => i.id)).toEqual(["rec2"]);
    expect(r.colunas[0].itens.map((i) => i.item.id)).toEqual(["meu"]);
  });
  it("consultor recebe o agendamento com a marca 'consultor'", () => {
    const r = agruparLadoALado([comoConsultor], [{ id: eu, nome: "Eu" }, { id: outro, nome: "Outro" }]);
    expect(r.colunas[0].itens[0].comoConsultor).toBe(true);
    expect(r.colunas[1].itens[0].comoConsultor).toBe(false);
  });
});

describe("datas e filtros salvos", () => {
  it("semana de segunda a sexta por padrão, até domingo com fim de semana", () => {
    expect(diasDaSemana("2026-12-09", false)).toEqual(["2026-12-07", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11"]);
    expect(diasDaSemana("2026-12-13", true)).toHaveLength(7);
    expect(diasDaSemana("2026-12-13", true)[0]).toBe("2026-12-07");
  });
  it("horário e intervalo em Brasília", () => {
    expect(minutosDoDia("2026-12-07T10:00:00Z")).toBe(7 * 60);
    expect(intervaloDaVisao("dia", "2026-12-07")).toEqual({ inicio: "2026-12-07T00:00:00-03:00", fim: "2026-12-08T00:00:00-03:00" });
  });
  it("localStorage quebrado não derruba a tela", () => {
    const spy = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("bloqueado"); });
    expect(carregarFiltrosSalvos("u")).toEqual(FILTROS_PADRAO);
    spy.mockRestore();
  });
  it("gestor sem filtro salvo abre em 'equipe'; professor abre em 'meus'; filtro salvo é respeitado", () => {
    const mapa = new Map<string, string>();
    const get = vi.spyOn(Storage.prototype, "getItem").mockImplementation((k) => mapa.get(k) ?? null);
    const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation((k, v) => { mapa.set(k, v); });
    try {
      expect(carregarFiltrosSalvos("gestor-1", true).escopo).toBe("equipe");
      expect(carregarFiltrosSalvos("prof-1", false).escopo).toBe("meus");
      mapa.set("fortem.calendarioEquipe.filtros.gestor-1", JSON.stringify({ ...FILTROS_PADRAO, escopo: "meus" }));
      expect(carregarFiltrosSalvos("gestor-1", true).escopo).toBe("meus");
    } finally {
      get.mockRestore();
      set.mockRestore();
    }
  });
});
