import { describe, expect, it } from "vitest";
import { gerarOcorrencias, idsDoAtalho, isoBrasilia, somarMinutos, type PessoaEquipe } from "@/lib/equipeEventos";
import { agruparLadoALado, aplicarFiltros, FILTROS_PADRAO, RECOVERY, type ItemCalendario } from "@/lib/calendarioEquipe";

const item = (p: Partial<ItemCalendario>): ItemCalendario => ({
  origem: "servico", id: "x", tipo: "Treino Experimental", titulo: "t", inicio: "2026-12-07T12:00:00Z", fim: "2026-12-07T13:00:00Z",
  aluno_nome: null, profissional_id: null, consultor_id: null, participantes: [], cor: "#64748B", meu: false, grade: false, ...p,
});

describe("recorrência (prévia igual ao servidor)", () => {
  it("semanal, quinzenal e mensal (pula meses sem o dia 31)", () => {
    expect(gerarOcorrencias("2026-12-07", "semanal", "2026-12-28").datas).toEqual(["2026-12-07", "2026-12-14", "2026-12-21", "2026-12-28"]);
    expect(gerarOcorrencias("2026-12-07", "quinzenal", "2027-01-05").datas).toEqual(["2026-12-07", "2026-12-21", "2027-01-04"]);
    expect(gerarOcorrencias("2027-01-31", "mensal", "2027-05-31").datas).toEqual(["2027-01-31", "2027-03-31", "2027-05-31"]);
  });
  it("máximo 52 ocorrências e 1 ano; data final obrigatória", () => {
    expect(gerarOcorrencias("2027-01-04", "semanal", "2027-12-27").datas).toHaveLength(52);
    expect(gerarOcorrencias("2027-01-04", "semanal", "2028-01-03").erro).toMatch(/52 ocorrências/);
    expect(gerarOcorrencias("2027-01-04", "mensal", "2028-02-01").erro).toMatch(/1 ano/);
    expect(gerarOcorrencias("2027-01-04", "semanal", null).erro).toMatch(/data final/);
    expect(gerarOcorrencias("2027-01-04", "nao", null).datas).toEqual(["2027-01-04"]);
  });
  it("horário de Brasília e duração padrão", () => {
    expect(isoBrasilia("2026-12-07", "08:30")).toBe("2026-12-07T08:30:00-03:00");
    expect(somarMinutos("09:45", 30)).toBe("10:15");
  });
});

describe("atalhos de participantes", () => {
  const pessoas: PessoaEquipe[] = [
    { id: "a", nome: "A", papeis: ["admin"] }, { id: "c", nome: "C", papeis: ["coordenador", "professor"] }, { id: "p", nome: "P", papeis: ["professor"] },
  ];
  it("professores, coordenação e equipe toda", () => {
    expect(idsDoAtalho(pessoas, "professores")).toEqual(["c", "p"]);
    expect(idsDoAtalho(pessoas, "coordenacao")).toEqual(["c"]);
    expect(idsDoAtalho(pessoas, "equipe")).toEqual(["a", "c", "p"]);
  });
});

describe("eventos na visão da equipe", () => {
  const ev = item({ origem: "evento", id: "e1", tipo: "Reunião", participantes: ["p1", "p2"], meu: true });
  const rec = item({ id: "r1", tipo: RECOVERY });
  it("'Equipe lado a lado': evento na coluna de cada participante; Recovery só na coluna fixa", () => {
    const g = agruparLadoALado([ev, rec], [{ id: "p1", nome: "1" }, { id: "p2", nome: "2" }, { id: "p3", nome: "3" }]);
    expect(g.colunas.map((c) => c.itens.map((x) => x.item.id))).toEqual([["e1"], ["e1"], []]);
    expect(g.recovery.map((r) => r.id)).toEqual(["r1"]);
  });
  it("'Só os meus' mostra evento em que a pessoa participa e esconde os demais", () => {
    const outro = item({ origem: "evento", id: "e2", tipo: "Reunião", participantes: ["p9"], meu: false });
    const r = aplicarFiltros([ev, outro, rec], FILTROS_PADRAO, { podeVerEquipe: true, cargosPorPessoa: {} });
    expect(r.map((x) => x.id)).toEqual(["e1", "r1"]);
  });
});
