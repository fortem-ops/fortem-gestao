import { FORMAS_RECEBIMENTO, labelFormaPagamento } from "@/lib/formasRecebimento";

export interface CobrancaEdicaoDados {
  id: string;
  status: string;
  data_vencimento: string;
  valor: number | string;
  forma_pagamento: string | null;
}

export interface LinhaEdicaoCobranca {
  id: string;
  status: string;
  data_vencimento: string;
  valor: string;
  forma_pagamento: string;
  origData: string;
  origValor: string;
  origForma: string;
}

export interface PayloadEdicaoCobranca {
  data_vencimento: string;
  valor: number;
  forma_pagamento: string;
  status?: string;
}

export interface OpcaoFormaPagamento {
  value: string;
  label: string;
}

const FORMAS_CONTRATUAIS = [
  "pendente",
  "cartao_recorrencia",
  "cartao_parcelado",
  "pix_automatico",
  "plataforma_agregadora",
];

export function podeEditarFormaCobranca(status: string, isCoordAdmin: boolean): boolean {
  return status === "pendente" || status === "atrasado" || (status === "pago" && isCoordAdmin);
}

export function podeAbrirEdicaoDadosVenda(isCoordAdmin: boolean, statuses: string[]): boolean {
  return isCoordAdmin && statuses.some((status) => podeEditarFormaCobranca(status, isCoordAdmin));
}

export function cobrancaFoiAlterada(linha: LinhaEdicaoCobranca): boolean {
  return linha.data_vencimento !== linha.origData
    || Number(linha.valor) !== Number(linha.origValor)
    || linha.forma_pagamento !== linha.origForma;
}

export function montarPayloadEdicaoCobranca(
  linha: LinhaEdicaoCobranca,
  novoStatus?: string,
): PayloadEdicaoCobranca {
  return {
    data_vencimento: linha.data_vencimento,
    valor: Number(linha.valor),
    forma_pagamento: linha.forma_pagamento,
    ...(novoStatus ? { status: novoStatus } : {}),
  };
}

export function opcoesFormaPagamentoCobranca(formaAtual?: string | null): OpcaoFormaPagamento[] {
  const valores = [
    ...FORMAS_RECEBIMENTO.map((forma) => forma.value),
    ...FORMAS_CONTRATUAIS,
    ...(formaAtual ? [formaAtual] : []),
  ];

  return Array.from(new Set(valores)).map((value) => ({
    value,
    label: labelFormaPagamento(value),
  }));
}
