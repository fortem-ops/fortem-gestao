import { describe, expect, it } from "vitest";
import {
  VIGENCIAS_PADRAO,
  agruparPorMes,
  diasAte,
  faixaAlerta,
  filtrarMes,
  filtrarPeriodo,
  filtrarSemPeriodo,
  hojeBrasilia,
  linhasExportacao,
  periodoAtalho,
  periodoPadrao,
  resumir,
  rotuloFaltam,
  type ContratoVencimento,
  type FiltrosVencimento,
} from "./vencimentoContratos";
import { visaoInicialDashboard } from "./dashboardVisao";

const HOJE = "2026-12-09";

function contrato(p: Partial<ContratoVencimento> & { id: string; dataFim: string }): ContratoVencimento {
  return {
    alunoId: `aluno-${p.id}`,
    alunoNome: `Aluno ${p.id}`,
    plano: "Start+",
    vigencia: "anual",
    status: "ativo",
    dataInicio: "2026-01-01",
    renovacaoAutomatica: false,
    consultorId: null,
    consultorNome: null,
    valor: 100,
    equipe: false,
    ...p,
  };
}

const filtros = (p: Partial<FiltrosVencimento> = {}): FiltrosVencimento => ({
  de: "",
  ate: "",
  busca: "",
  vigencias: ["anual", "semestral", "mensal"],
  plano: "todos",
  renovacao: "todas",
  consultor: "todos",
  mes: "",
  ...p,
});

describe("visão inicial do Dashboard", () => {
  it("admin abre em Todos os professores", () => {
    expect(visaoInicialDashboard({ escolhido: null, isAdmin: true, userId: "u1" })).toBe("todos");
  });
  it("coordenador e professor abrem na própria carteira", () => {
    expect(visaoInicialDashboard({ escolhido: null, isAdmin: false, userId: "u1" })).toBe("u1");
  });
  it("a escolha feita na tela prevalece, inclusive para admin", () => {
    expect(visaoInicialDashboard({ escolhido: "prof", isAdmin: true, userId: "u1" })).toBe("prof");
  });
});

describe("datas do vencimento de contratos", () => {
  it("o dia vira à meia-noite de Brasília, não em UTC", () => {
    expect(hojeBrasilia(new Date("2026-12-10T02:30:00Z"))).toBe("2026-12-09");
    expect(hojeBrasilia(new Date("2026-12-10T03:00:00Z"))).toBe("2026-12-10");
  });

  it("conta dias corridos e marca negativos como vencidos", () => {
    expect(diasAte("2026-12-13", HOJE)).toBe(4);
    expect(diasAte("2026-12-09", HOJE)).toBe(0);
    expect(diasAte("2026-12-08", HOJE)).toBe(-1);
    expect(diasAte("2027-01-09", HOJE)).toBe(31);
  });

  it("faixas: vencido, até 7 dias, até 30 dias, normal", () => {
    expect(faixaAlerta(-1)).toBe("vencido");
    expect(faixaAlerta(0)).toBe("critico");
    expect(faixaAlerta(7)).toBe("critico");
    expect(faixaAlerta(8)).toBe("atencao");
    expect(faixaAlerta(30)).toBe("atencao");
    expect(faixaAlerta(31)).toBe("normal");
  });

  it("rótulos de prazo", () => {
    expect(rotuloFaltam(0)).toBe("Vence hoje");
    expect(rotuloFaltam(4)).toBe("4 dias");
    expect(rotuloFaltam(-3)).toBe("Venceu há 3 dias");
  });

  it("atalhos de período", () => {
    expect(periodoPadrao(HOJE)).toEqual({ de: "2026-12-09", ate: "2027-03-09" });
    expect(periodoAtalho("este_mes", HOJE)).toEqual({ de: "2026-12-01", ate: "2026-12-31" });
    expect(periodoAtalho("proximo_mes", HOJE)).toEqual({ de: "2027-01-01", ate: "2027-01-31" });
    expect(periodoAtalho("30d", HOJE)).toEqual({ de: "2026-12-09", ate: "2027-01-08" });
    expect(periodoAtalho("ano", HOJE)).toEqual({ de: "2026-01-01", ate: "2026-12-31" });
    expect(periodoAtalho("proximo_mes", "2027-01-31")).toEqual({ de: "2027-02-01", ate: "2027-02-28" });
  });
});

describe("filtros do vencimento de contratos", () => {
  const rows = [
    contrato({ id: "a", dataFim: "2026-12-13", consultorId: "c1", consultorNome: "Ana", alunoNome: "João Árvore" }),
    contrato({ id: "b", dataFim: "2027-01-20", vigencia: "semestral", renovacaoAutomatica: true, plano: "Corrida - Prospect" }),
    contrato({ id: "c", dataFim: "2026-12-20", vigencia: "mensal", renovacaoAutomatica: true, plano: "Start" }),
    contrato({ id: "d", dataFim: "2026-12-15", equipe: true }),
    contrato({ id: "e", dataFim: "2026-12-01" }),
  ];
  const ids = (l: ContratoVencimento[]) => l.map((r) => r.id);

  it("o filtro inicial deixa mensal de fora", () => {
    expect(VIGENCIAS_PADRAO).toEqual(["anual", "semestral"]);
    expect(ids(filtrarSemPeriodo(rows, filtros({ vigencias: VIGENCIAS_PADRAO })))).toEqual(["a", "b", "e"]);
  });

  it("equipe nunca entra", () => {
    expect(ids(filtrarSemPeriodo(rows, filtros()))).not.toContain("d");
  });

  it("plano, renovação, consultor e busca sem acento", () => {
    expect(ids(filtrarSemPeriodo(rows, filtros({ plano: "Start" })))).toEqual(["c"]);
    expect(ids(filtrarSemPeriodo(rows, filtros({ renovacao: "automatica" })))).toEqual(["b", "c"]);
    expect(ids(filtrarSemPeriodo(rows, filtros({ renovacao: "manual" })))).toEqual(["a", "e"]);
    expect(ids(filtrarSemPeriodo(rows, filtros({ consultor: "c1" })))).toEqual(["a"]);
    expect(ids(filtrarSemPeriodo(rows, filtros({ consultor: "sem" })))).toEqual(["b", "c", "e"]);
    expect(ids(filtrarSemPeriodo(rows, filtros({ busca: "arvore" })))).toEqual(["a"]);
  });

  it("período inclui as duas pontas e aceita ponta aberta", () => {
    expect(ids(filtrarPeriodo(rows, "2026-12-13", "2026-12-20"))).toEqual(["a", "c", "d"]);
    expect(ids(filtrarPeriodo(rows, "2026-12-14", "2026-12-19"))).toEqual(["d"]);
    expect(ids(filtrarPeriodo(rows, "", "2026-12-08"))).toEqual(["e"]);
  });

  it("mês filtra pela data de vencimento", () => {
    expect(ids(filtrarMes(rows, "2027-01"))).toEqual(["b"]);
    expect(filtrarMes(rows, "")).toHaveLength(rows.length);
  });

  it("agrupa por mês em ordem de data, somando o valor", () => {
    const grupos = agruparPorMes(filtrarSemPeriodo(rows, filtros()));
    expect(grupos.map((g) => g.rotulo)).toEqual(["Dezembro 2026", "Janeiro 2027"]);
    expect(ids(grupos[0].itens)).toEqual(["e", "a", "c"]);
    expect(grupos[0].valor).toBe(300);
  });

  it("resumo: período, próximos 30 dias, vencidos ainda ativos e valor", () => {
    const base = filtrarSemPeriodo(rows, filtros());
    const listados = filtrarPeriodo(base, HOJE, "2027-03-09");
    expect(resumir(base, listados, HOJE)).toEqual({ noPeriodo: 3, proximos30: 2, vencidos: 1, valor: 300 });
    const encerrado = [contrato({ id: "x", dataFim: "2026-11-01", status: "encerrado" })];
    expect(resumir(encerrado, [], HOJE).vencidos).toBe(0);
  });

  it("exporta na ordem de vencimento com datas em formato brasileiro", () => {
    const linhas = linhasExportacao([rows[1], rows[0]], HOJE);
    expect(linhas[0]).toMatchObject({ vencimento: "13/12/2026", aluno: "João Árvore", faltam: "4 dias", renovacao: "Manual", consultor: "Ana", valor: "100,00" });
    expect(linhas[1]).toMatchObject({ vencimento: "20/01/2027", vigencia: "Semestral", renovacao: "Automática" });
  });
});
