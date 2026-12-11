import { describe, expect, it } from "vitest";
import { lerRecibosFerias } from "./ferias";

const brl = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const casos = [
  { nome: "BRUNO SILVA FUNARI", ferias: 1955.71, terco: 651.90, inss: 210.36, proventos: 2607.61, liquido: 2397.25 },
  { nome: "CRISTIANO RANSOLIN", ferias: 807.16, terco: 269.05, inss: 80.71, proventos: 1076.21, liquido: 995.50 },
  { nome: "GUSTAVO CASPANI DUBOIS", ferias: 1945.39, terco: 648.46, inss: 209.12, proventos: 2593.85, liquido: 2384.73 },
  { nome: "JONAS SANTOS HUBNER", ferias: 1933.14, terco: 644.38, inss: 207.65, proventos: 2577.52, liquido: 2369.87 },
  { nome: "THAIS DOS SANTOS", ferias: 921.35, terco: 307.12, inss: 92.13, proventos: 1228.47, liquido: 1136.34 },
  { nome: "VANESSA MOREIRA COUTINHO", ferias: 1040.90, terco: 346.96, inss: 104.08, proventos: 1387.86, liquido: 1283.78 },
  { nome: "YASMIM RODRIGUES AVILA", bolsa: 333.33, proventos: 333.33, inss: 0, liquido: 333.33 },
];

const bloco = (c: typeof casos[number], indice: number) => {
  const principal = "bolsa" in c
    ? `Período de Gozo: 21/12/2026 A 31/12/2026 Bolsa Auxilio Ferias: ${brl(c.bolsa ?? 0)} P`
    : `Férias: ${brl(c.ferias ?? 0)} P`;
  const terco = "terco" in c ? `Faltas não justificadas: 0 1/3 das Férias: ${brl(c.terco ?? 0)} P` : "Faltas não justificadas: 0";
  return `AVISO E RECIBO DE FÉRIAS
AVISO PRÉVIO DE FÉRIAS
NOTIFICAÇÃO
Nome do empregado CPF Número Carteira Profissional Série
${c.nome} 000.000.00${indice}-00 3551948 0020
PERÍODOS
De Aquisição De Gozo das Férias De Abono
02/05/2025 A 01/05/2026 21/12/2026 A 03/01/2027 = 14 Dias
BASE PARA CÁLCULO PROVENTOS E DESCONTOS
${principal}
${terco}
Desconto da Previdência: ${brl(c.inss)} D
Desconto do Imposto de Renda: 0,00 D
Salário Férias (Sal. Base/ Dias Mês* Dias Gozados): 1.536,63 TOTAL DOS PROVENTOS: ${brl(c.proventos)} P
Média Horas: 0,00 TOTAL DOS DESCONTOS: ${brl(c.inss)} D
Média Valores: 0,00 TOTAL LIQUIDO: ${brl(c.liquido)} P
Ciente,
Data: 19/11/2026
RECIBO DE FÉRIAS
Recebi da firma FORTEM TREINAMENTO FÍSICO LTDA a importância devida.
Data: 18/12/2026
${c.nome}`;
};

const texto = casos.map(bloco).join("\n\n");

describe("leitura de AVISO E RECIBO DE FÉRIAS", () => {
  it("reconhece os sete recibos rejeitados pelo leitor de holerite", () => {
    const registros = lerRecibosFerias(texto);
    expect(registros).not.toBeNull();
    expect(registros).toHaveLength(7);
    expect(registros?.map((r) => r.funcionario)).toEqual(casos.map((c) => c.nome));
    expect(registros?.map((r) => r.valor_liquido)).toEqual(casos.map((c) => c.liquido));
    expect(registros?.every((r) => !r.erro)).toBe(true);
  });

  it("usa a data do recibo, não a do aviso, e deriva a competência", () => {
    const [bruno] = lerRecibosFerias(texto) ?? [];
    expect(bruno.data_pagamento).toBe("2026-12-18");
    expect(bruno.competencia).toBe("12/2026");
    expect(bruno.mapeado?.tipoDetectado).toBe("ferias");
    expect(bruno.mapeado?.campos.horasFerias).toBe(1955.71);
    expect(bruno.mapeado?.campos.tercoFerias).toBe(651.90);
    expect(bruno.mapeado?.campos.inss).toBe(210.36);
  });

  it("aceita Bolsa Auxílio Férias sem inventar terço ou desconto", () => {
    const registros = lerRecibosFerias(texto) ?? [];
    const yasmim = registros[6];
    expect(yasmim.mapeado?.campos.horasFerias).toBe(333.33);
    expect(yasmim.mapeado?.campos.tercoFerias).toBeUndefined();
    expect(yasmim.mapeado?.campos.inss).toBeUndefined();
    expect(yasmim.total_descontos).toBe(0);
  });

  it("mantém proventos, descontos e líquido coerentes em todos os recibos", () => {
    for (const r of lerRecibosFerias(texto) ?? []) {
      expect(Number((r.total_vencimentos ?? 0).toFixed(2))).toBe(Number(((r.valor_liquido ?? 0) + (r.total_descontos ?? 0)).toFixed(2)));
      const c = r.mapeado?.campos ?? {};
      const mapeado = (c.horasFerias ?? 0) + (c.tercoFerias ?? 0) + (r.mapeado?.outrosVenc ?? 0);
      expect(Number(mapeado.toFixed(2))).toBe(r.total_vencimentos);
    }
  });

  it("marca erro em vez de aceitar um líquido divergente", () => {
    const divergente = bloco(casos[0], 0).replace("TOTAL LIQUIDO: 2.397,25", "TOTAL LIQUIDO: 2.397,26");
    const [r] = lerRecibosFerias(divergente) ?? [];
    expect(r.erro).toMatch(/não fecha|diverg/i);
    expect(r.mapeado).toBeUndefined();
  });

  it("não captura holerites de outros formatos", () => {
    expect(lerRecibosFerias("Recibo de Pagamento de Salário\nFuncionário: Teste")).toBeNull();
  });
});
