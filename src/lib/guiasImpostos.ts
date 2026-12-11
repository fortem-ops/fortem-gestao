/** Leitura de guias de impostos (DAS, DARF de INSS, FGTS Digital, GA de ICMS do RS) a partir do texto do PDF. Sem IA. */
import { acharPixCopiaCola } from "../../supabase/functions/_shared/pix-copia-cola";

export type GuiaTipo = "das" | "darf_inss" | "fgts" | "icms";

export type GuiaLida = {
  tipo: GuiaTipo;
  /** MM/AAAA do período de apuração; vazio quando não foi possível ler. */
  referencia: string;
  /** AAAA-MM-DD */
  vencimento: string;
  valor: number;
  numero: string;
  /** Código Pix encontrado no texto do PDF (só o FGTS traz em texto). */
  pixCopiaCola: string | null;
};

export const GUIA_ROTULO: Record<GuiaTipo, string> = {
  das: "DAS (Simples Nacional)",
  darf_inss: "INSS (DARF)",
  fgts: "FGTS",
  icms: "ICMS (Sefaz-RS)",
};

/** Como a categoria de cada guia se chama em Despesas › Categorias (subcategoria ativa). */
export const GUIA_CATEGORIA: Record<GuiaTipo, RegExp> = {
  das: /^das\b/i,
  darf_inss: /^inss$/i,
  fgts: /^fgts$/i,
  icms: /^sefaz$/i,
};

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

const num = (s: string) => Number(s.replace(/\./g, "").replace(",", "."));
const iso = (br: string) => { const [d, m, a] = br.split("/"); return `${a}-${m}-${d}`; };
const semAcento = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export class GuiaNaoReconhecida extends Error {}

export function identificarGuia(texto: string): GuiaTipo | null {
  const t = semAcento(texto).replace(/\s+/g, " ");
  if (t.includes("documento de arrecadacao do simples nacional")) return "das";
  if (t.includes("documento de arrecadacao de receitas federais")) return /contr prev|\bcp (segurados|descontada)/.test(t) ? "darf_inss" : null;
  if (t.includes("guia do fgts digital")) return "fgts";
  if (t.includes("guia de arrecadacao - ga") && t.includes("secretaria da fazenda") && /\bicms\b/.test(t)) return "icms";
  return null;
}

function exigir<T>(v: T | null | undefined | false, campo: string): T {
  if (v === null || v === undefined || v === false || (typeof v === "number" && !(v > 0))) throw new GuiaNaoReconhecida(`Não foi possível ler ${campo} da guia. Preencha à mão em Nova Despesa.`);
  return v;
}

function lerReceitaFederal(texto: string, tipo: "das" | "darf_inss"): GuiaLida {
  const cab = texto.match(/([a-zçA-ZÇ]+)\/(\d{4})\s+(\d{2}\/\d{2}\/\d{4})\s+([\d.]+-\d)/);
  const mes = cab ? MESES.findIndex((m) => semAcento(m) === semAcento(cab[1])) + 1 : 0;
  const venc = texto.match(/Pagar até:\s*(\d{2}\/\d{2}\/\d{4})/)?.[1] ?? cab?.[3];
  const valor = texto.match(/Valor:\s*([\d.]+,\d{2})/)?.[1] ?? texto.match(/Valor Total do Documento\s*([\d.]+,\d{2})/)?.[1];
  const numero = texto.match(/Número:\s*([\d.]+-\d)/)?.[1] ?? cab?.[4];
  return {
    tipo,
    referencia: mes > 0 && cab ? `${String(mes).padStart(2, "0")}/${cab[2]}` : "",
    vencimento: iso(exigir(venc, "o vencimento")),
    valor: exigir(valor ? num(valor) : 0, "o valor"),
    numero: exigir(numero, "o número do documento"),
    pixCopiaCola: acharPixCopiaCola(texto),
  };
}

function lerFgts(texto: string): GuiaLida {
  const venc = texto.match(/Pagar este documento até[\s\S]{0,120}?(\d{2}\/\d{2}\/\d{4})/)?.[1];
  const valor = texto.match(/Total da Guia:\s*([\d.]+,\d{2})/)?.[1] ?? texto.match(/Valor a recolher[\s\S]{0,60}?([\d.]+,\d{2})/)?.[1];
  const numero = texto.match(/\b(\d{16}-\d)\b/)?.[1];
  const ref = texto.match(/\b(\d{2}\/\d{4})\s+MENSAL/)?.[1] ?? texto.match(/^(\d{2}\/\d{4})\s+\d+\s/m)?.[1];
  return {
    tipo: "fgts",
    referencia: ref ?? "",
    vencimento: iso(exigir(venc, "o vencimento")),
    valor: exigir(valor ? num(valor) : 0, "o valor"),
    numero: exigir(numero, "o identificador"),
    pixCopiaCola: acharPixCopiaCola(texto),
  };
}

function lerIcms(texto: string): GuiaLida {
  const venc = texto.match(/válido para pagamento até:\s*(\d{2}\/\d{2}\/\d{4})/)?.[1];
  const valor = texto.match(/Total:\s*R\$\s*([\d.]+,\d{2})/)?.[1] ?? texto.match(/ICMS\s+R\$\s*([\d.]+,\d{2})/)?.[1];
  const numero = texto.match(/Guia Nº[\s\S]{0,80}?\b(\d{14})\b/)?.[1];
  const per = texto.match(/Período de Apuração[\s\S]{0,80}?\b\d{14}(\d{2})(\d{4})\b/);
  const mes = per ? Number(per[1]) : 0;
  return {
    tipo: "icms",
    referencia: per && mes >= 1 && mes <= 12 ? `${per[1]}/${per[2]}` : "",
    vencimento: iso(exigir(venc, "o vencimento")),
    valor: exigir(valor ? num(valor) : 0, "o valor"),
    numero: exigir(numero, "o número da guia"),
    pixCopiaCola: acharPixCopiaCola(texto),
  };
}

/** Lê uma guia a partir do texto do PDF. Lança `GuiaNaoReconhecida` com mensagem para a tela. */
export function lerGuia(texto: string): GuiaLida {
  const tipo = identificarGuia(texto);
  if (!tipo) throw new GuiaNaoReconhecida("Guia não reconhecida. São aceitas: DAS, DARF de INSS, FGTS Digital e ICMS (Sefaz-RS).");
  if (tipo === "fgts") return lerFgts(texto);
  if (tipo === "icms") return lerIcms(texto);
  return lerReceitaFederal(texto, tipo);
}

export function descricaoGuia(tipo: GuiaTipo, referencia: string): string {
  const base = { das: "DAS", darf_inss: "INSS (DARF)", fgts: "FGTS", icms: "ICMS" }[tipo];
  return referencia ? `${base} ${referencia}` : base;
}

export type DespesaCandidata = {
  id: string; descricao: string; valor: number; data_competencia: string; status: string;
  categoria_id: string | null; pix_status: string | null; guia_tipo: string | null; guia_numero: string | null;
};

export type DestinoGuia =
  | { acao: "ja_lancada"; despesa: DespesaCandidata }
  | { acao: "atualizar"; despesa: DespesaCandidata }
  | { acao: "escolher"; candidatas: DespesaCandidata[] }
  | { acao: "criar" };

const enviada = (d: DespesaCandidata) => !!d.pix_status && !["ERRO", "REJEITADO"].includes(d.pix_status);

/**
 * Decide o que fazer com a guia: atualizar o lançamento pendente do mesmo imposto no mês do vencimento
 * (ex.: DAS recorrente com valor estimado), criar um novo, ou recusar por já ter sido lançada.
 */
export function casarLancamentoImposto(guia: Pick<GuiaLida, "tipo" | "numero" | "vencimento">, categoriaId: string, despesas: DespesaCandidata[]): DestinoGuia {
  const mesma = despesas.find((d) => d.guia_tipo === guia.tipo && d.guia_numero === guia.numero);
  if (mesma) return mesma.status === "pendente" && !enviada(mesma) ? { acao: "atualizar", despesa: mesma } : { acao: "ja_lancada", despesa: mesma };
  const mes = guia.vencimento.slice(0, 7);
  const candidatas = despesas.filter((d) => d.status === "pendente" && d.categoria_id === categoriaId && d.data_competencia.slice(0, 7) === mes && !d.guia_numero && !enviada(d));
  if (candidatas.length === 1) return { acao: "atualizar", despesa: candidatas[0] };
  if (candidatas.length > 1) return { acao: "escolher", candidatas };
  return { acao: "criar" };
}

/** Data sugerida para pagar: o vencimento, nunca antes de hoje. Guia vencida não tem data válida. */
export function dataPagamentoPadrao(vencimento: string, hoje: string): string | null {
  return vencimento < hoje ? null : vencimento;
}

export function erroDataPagamento(data: string, vencimento: string, hoje: string): string | null {
  if (vencimento < hoje) return "Guia vencida: emita uma nova.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return "Informe a data de pagamento.";
  if (data < hoje) return "Data passada.";
  if (data > vencimento) return "Depois do vencimento da guia.";
  return null;
}

/** Guia de imposto: paga pelo código Pix da própria guia, sem fornecedor nem chave. */
export const ehGuia = (l: { pix_copia_cola: string | null }) => !!l.pix_copia_cola?.trim();
export const guiaVencida = (l: { pix_copia_cola: string | null; guia_vencimento: string | null }, hoje: string) => ehGuia(l) && !!l.guia_vencimento && l.guia_vencimento < hoje;
/** Última data aceita para o pagamento: guia não pode passar do vencimento. */
export const dataMaxima = (l: { pix_copia_cola: string | null; guia_vencimento: string | null }) => (ehGuia(l) ? l.guia_vencimento : null);
