import { describe, it, expect } from "vitest";
import { CALENDARIO_PROVAS_2027, ordenarProvas, partesData, provaRealizada, mensagemProva } from "./conteudoCalendarioProvas";

describe("calendário de provas 2027", () => {
  it("ordena por data", () => {
    const o = ordenarProvas([...CALENDARIO_PROVAS_2027].reverse());
    expect(o.map((p) => p.data)).toEqual(["2027-01-16", "2027-04-25", "2027-06-05", "2027-10-03"]);
  });
  it("não inventa campos opcionais", () => {
    for (const p of CALENDARIO_PROVAS_2027) expect([p.local, p.linkInscricao, p.observacao].every((v) => !v)).toBe(true);
  });
  it("TTT acontece em 16 de janeiro com participação em Octeto", () => {
    const ttt = CALENDARIO_PROVAS_2027.find((p) => p.id === "ttt-torres-tramandai-2027");
    expect(ttt?.data).toBe("2027-01-16");
    expect(ttt?.distancias).toEqual(["Octeto"]);
  });
  it("mantém as distâncias das demais provas", () => {
    for (const p of CALENDARIO_PROVAS_2027.filter((p) => p.id !== "ttt-torres-tramandai-2027")) {
      expect(p.distancias).toEqual(["5 KM", "10 KM", "21 KM"]);
    }
  });
  it("formata dia e mês", () => expect(partesData("2027-06-05")).toEqual({ dia: "05", mes: "JUN" }));
  it("a NB saiu do calendário da /corrida", () => {
    expect(CALENDARIO_PROVAS_2027.some((p) => /new balance|\bNB\b/i.test(p.nome))).toBe(false);
  });
  it("marca realizada só depois do dia", () => {
    expect(provaRealizada("2027-04-25", "2027-04-25")).toBe(false);
    expect(provaRealizada("2027-04-25", "2027-04-26")).toBe(true);
  });
  it("mensagem cita a prova", () => expect(mensagemProva("42ª MARATONA INTERNACIONAL DE PORTO ALEGRE")).toContain("preparação para a 42ª MARATONA INTERNACIONAL DE PORTO ALEGRE"));
});

import { agruparPorMes, statusProva } from "./conteudoCalendarioProvas";
describe("cards por mês", () => {
  it("agrupa só meses com prova", () => {
    expect(agruparPorMes(CALENDARIO_PROVAS_2027).map((g) => g.rotulo)).toEqual(["JANEIRO 2027", "ABRIL 2027", "JUNHO 2027", "OUTUBRO 2027"]);
  });
  it("contagem regressiva", () => {
    expect(statusProva("2027-04-25", "2027-04-15")).toBe("FALTAM 10 DIAS");
    expect(statusProva("2027-04-25", "2027-04-25")).toBe("É HOJE");
    expect(statusProva("2027-04-25", "2027-04-26")).toBe("REALIZADA");
  });
});
