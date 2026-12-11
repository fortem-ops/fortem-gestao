import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  GuiaNaoReconhecida, casarLancamentoImposto, dataMaxima, ehGuia, guiaVencida, dataPagamentoPadrao, descricaoGuia, erroDataPagamento, identificarGuia, lerGuia,
  type DespesaCandidata,
} from "@/lib/guiasImpostos";
import { acharPixCopiaCola, avaliarEnvioPix, lerPixCopiaCola, type DespesaEnvio } from "../../supabase/functions/_shared/pix-copia-cola";

const texto = (n: string) => readFileSync(`src/test/fixtures/guias/${n}.txt`, "utf8");
const pix = JSON.parse(readFileSync("src/test/fixtures/guias/pix.json", "utf8")) as Record<"darf" | "das" | "icms" | "fgts", string>;

describe("leitura das guias reais de impostos", () => {
  it("DAS do Simples Nacional", () => {
    expect(lerGuia(texto("das"))).toEqual({ tipo: "das", referencia: "11/2026", vencimento: "2026-12-21", valor: 10537.41, numero: "07.20.26343.3216791-7", pixCopiaCola: null });
  });
  it("DARF de INSS retido", () => {
    expect(lerGuia(texto("darf"))).toEqual({ tipo: "darf_inss", referencia: "11/2026", vencimento: "2026-12-18", valor: 1746.37, numero: "07.16.26335.1023479-3", pixCopiaCola: null });
  });
  it("FGTS Digital, com o código Pix que vem em texto", () => {
    expect(lerGuia(texto("fgts"))).toEqual({ tipo: "fgts", referencia: "11/2026", vencimento: "2026-12-18", valor: 2229.41, numero: "0126120276271434-6", pixCopiaCola: pix.fgts });
  });
  it("ICMS da Sefaz-RS, com a referência tirada do período de apuração", () => {
    expect(lerGuia(texto("icms"))).toEqual({ tipo: "icms", referencia: "10/2026", vencimento: "2026-12-23", valor: 13.13, numero: "42226010593654", pixCopiaCola: null });
  });
  it("recusa documento que não é guia e DARF de outro tributo", () => {
    expect(() => lerGuia("AVISO E RECIBO DE FÉRIAS\nBRUNO")).toThrow(GuiaNaoReconhecida);
    expect(identificarGuia("Documento de Arrecadação\nde Receitas Federais\n0561 IRRF - RENDIMENTO DO TRABALHO ASSALARIADO")).toBeNull();
  });
  it("monta a descrição padronizada", () => {
    expect(descricaoGuia("das", "11/2026")).toBe("DAS 11/2026");
    expect(descricaoGuia("darf_inss", "11/2026")).toBe("INSS (DARF) 11/2026");
    expect(descricaoGuia("icms", "")).toBe("ICMS");
  });
});

describe("código Pix copia e cola", () => {
  it("aceita os quatro códigos reais e mostra o recebedor", () => {
    expect(lerPixCopiaCola(pix.icms)).toMatchObject({ ok: true, recebedor: "SEFAZ-RS" });
    expect(lerPixCopiaCola(pix.darf)).toMatchObject({ ok: true, recebedor: "RECEITA FEDERAL" });
    expect(lerPixCopiaCola(pix.fgts)).toMatchObject({ ok: true, recebedor: "CAIXA ECONOMICA FEDERAL" });
    expect(lerPixCopiaCola(pix.das)).toMatchObject({ ok: true, valor: 10537.41 });
  });
  it("recusa código alterado, cortado ou que não é Pix", () => {
    expect(lerPixCopiaCola(pix.icms.replace("SEFAZ-RS", "SEFAZ-RJ")).ok).toBe(false);
    expect(lerPixCopiaCola(pix.icms.slice(0, -3)).ok).toBe(false);
    expect(lerPixCopiaCola("85870000000-6 13130021263-8 57037942226-6 01059365412-6").ok).toBe(false);
  });
  it("acha o código no meio do texto do PDF", () => {
    expect(acharPixCopiaCola(texto("fgts"))).toBe(pix.fgts);
    expect(acharPixCopiaCola(texto("das"))).toBeNull();
  });
});

const desp = (p: Partial<DespesaCandidata>): DespesaCandidata => ({
  id: "d1", descricao: "DAS", valor: 9004.4, data_competencia: "2026-12-21", status: "pendente", categoria_id: "cat-das", pix_status: null, guia_tipo: null, guia_numero: null, ...p,
});
const guiaDas = { tipo: "das" as const, numero: "07.20.26343.3216791-7", vencimento: "2026-12-21" };

describe("destino da guia em Despesas", () => {
  it("atualiza o lançamento recorrente pendente do mesmo mês em vez de duplicar", () => {
    expect(casarLancamentoImposto(guiaDas, "cat-das", [desp({}), desp({ id: "jan", data_competencia: "2027-01-21" })])).toEqual({ acao: "atualizar", despesa: desp({}) });
  });
  it("cria quando não há pendente do imposto no mês (INSS e FGTS)", () => {
    expect(casarLancamentoImposto({ tipo: "fgts", numero: "1", vencimento: "2026-12-18" }, "cat-fgts", [desp({})])).toEqual({ acao: "criar" });
    expect(casarLancamentoImposto(guiaDas, "cat-das", [desp({ status: "pago" })])).toEqual({ acao: "criar" });
  });
  it("subir a mesma guia de novo reaproveita o lançamento pendente e recusa o já enviado ou pago", () => {
    const mesma = desp({ guia_tipo: "das", guia_numero: guiaDas.numero });
    expect(casarLancamentoImposto(guiaDas, "cat-das", [mesma])).toEqual({ acao: "atualizar", despesa: mesma });
    const enviada = { ...mesma, pix_status: "AGUARDANDO_APROVACAO" };
    expect(casarLancamentoImposto(guiaDas, "cat-das", [enviada])).toEqual({ acao: "ja_lancada", despesa: enviada });
    const paga = { ...mesma, status: "pago" };
    expect(casarLancamentoImposto(guiaDas, "cat-das", [paga]).acao).toBe("ja_lancada");
  });
  it("pede escolha quando há mais de um pendente e ignora os que já são de outra guia", () => {
    expect(casarLancamentoImposto(guiaDas, "cat-das", [desp({}), desp({ id: "d2" })]).acao).toBe("escolher");
    expect(casarLancamentoImposto(guiaDas, "cat-das", [desp({}), desp({ id: "d2", guia_tipo: "das", guia_numero: "outra" })])).toEqual({ acao: "atualizar", despesa: desp({}) });
  });
});

describe("data de pagamento da guia", () => {
  it("sugere o vencimento e não sugere nada para guia vencida", () => {
    expect(dataPagamentoPadrao("2026-12-23", "2026-12-11")).toBe("2026-12-23");
    expect(dataPagamentoPadrao("2026-12-10", "2026-12-11")).toBeNull();
  });
  it("recusa data passada, depois do vencimento e guia vencida", () => {
    expect(erroDataPagamento("2026-12-14", "2026-12-23", "2026-12-11")).toBeNull();
    expect(erroDataPagamento("2026-12-23", "2026-12-23", "2026-12-11")).toBeNull();
    expect(erroDataPagamento("2026-12-10", "2026-12-23", "2026-12-11")).toBe("Data passada.");
    expect(erroDataPagamento("2026-12-24", "2026-12-23", "2026-12-11")).toBe("Depois do vencimento da guia.");
    expect(erroDataPagamento("2026-12-24", "2026-12-23", "2026-12-24")).toBe("Guia vencida: emita uma nova.");
  });
});

const envio = (p: Partial<DespesaEnvio>): DespesaEnvio => ({
  status: "pendente", forma_pagamento: "PIX", pix_status: null, pix_copia_cola: pix.icms, guia_vencimento: "2026-12-23", chave_fornecedor: null, valor: 13.13, ...p,
});

describe("envio ao Inter (regra do servidor)", () => {
  it("guia sem fornecedor nem chave é elegível e vai pelo código copia e cola", () => {
    expect(avaliarEnvioPix(envio({}), "2026-12-14", "2026-12-11")).toEqual({ ok: true, destino: { tipo: "PIX_COPIA_E_COLA", pixCopiaECola: pix.icms } });
  });
  it("recusa guia vencida e data depois do vencimento", () => {
    expect(avaliarEnvioPix(envio({}), "2026-12-24", "2026-12-24")).toEqual({ ok: false, motivo: "guia vencida: emita uma nova" });
    expect(avaliarEnvioPix(envio({}), "2026-12-24", "2026-12-11")).toEqual({ ok: false, motivo: "data de pagamento depois do vencimento da guia" });
  });
  it("recusa código inválido e valor diferente do que está no código", () => {
    expect(avaliarEnvioPix(envio({ pix_copia_cola: pix.icms.slice(0, -1) + "0" }), "2026-12-14", "2026-12-11").ok).toBe(false);
    expect(avaliarEnvioPix(envio({ pix_copia_cola: pix.das, valor: 9004.4 }), "2026-12-14", "2026-12-11")).toEqual({ ok: false, motivo: "valor da despesa diferente do valor da guia" });
    expect(avaliarEnvioPix(envio({ pix_copia_cola: pix.das, valor: 10537.41, guia_vencimento: "2026-12-21" }), "2026-12-21", "2026-12-11").ok).toBe(true);
  });
  it("não envia duas vezes nem despesa paga", () => {
    expect(avaliarEnvioPix(envio({ pix_status: "AGUARDANDO_APROVACAO" }), "2026-12-14", "2026-12-11")).toEqual({ ok: false, motivo: "já em AGUARDANDO_APROVACAO" });
    expect(avaliarEnvioPix(envio({ status: "pago" }), "2026-12-14", "2026-12-11").ok).toBe(false);
    expect(avaliarEnvioPix(envio({ pix_status: "ERRO" }), "2026-12-14", "2026-12-11").ok).toBe(true);
  });
  it("despesa comum continua indo pela chave do fornecedor", () => {
    expect(avaliarEnvioPix(envio({ pix_copia_cola: null, guia_vencimento: null, chave_fornecedor: " 51999999999 " }), "2026-12-14", "2026-12-11")).toEqual({ ok: true, destino: { tipo: "CHAVE", chave: "51999999999" } });
    expect(avaliarEnvioPix(envio({ pix_copia_cola: null, chave_fornecedor: null }), "2026-12-14", "2026-12-11")).toEqual({ ok: false, motivo: "sem chave Pix" });
    expect(avaliarEnvioPix(null, "2026-12-14", "2026-12-11")).toEqual({ ok: false, motivo: "não encontrada" });
  });
});

describe("Pagamentos Pix — guias", () => {
  it("reconhece guia, vencimento e data máxima", () => {
    const g = { pix_copia_cola: pix.icms, guia_vencimento: "2026-12-23" };
    expect(ehGuia(g)).toBe(true);
    expect(guiaVencida(g, "2026-12-23")).toBe(false);
    expect(guiaVencida(g, "2026-12-24")).toBe(true);
    expect(dataMaxima(g)).toBe("2026-12-23");
    expect(dataMaxima({ pix_copia_cola: null, guia_vencimento: null })).toBeNull();
  });
});
