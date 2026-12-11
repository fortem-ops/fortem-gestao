export type MapeadoFerias = {
  campos: Record<string, number>;
  outrosVenc: number;
  outrosVencDesc: string;
  outrosDesc: number;
  outrosDescDesc: string;
  ferias: true;
  tipoDetectado: "ferias";
};

export type RegistroFerias = {
  funcionario: string | null;
  cpf: string | null;
  competencia: string | null;
  data_pagamento: string | null;
  periodo_gozo: string | null;
  total_vencimentos: number | null;
  total_descontos: number | null;
  valor_liquido: number | null;
  mapeado?: MapeadoFerias;
  erro?: string;
};

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const numero = (s: string) => Number(s.replace(/\./g, "").replace(",", "."));

function dataIso(s: string | undefined): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s ?? "");
  if (!m) return null;
  const dia = Number(m[1]), mes = Number(m[2]), ano = Number(m[3]);
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  if (d.getUTCFullYear() !== ano || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

const DESCRICOES: Record<string, string> = {
  FERIAS: "Férias",
  "BOLSA AUXILIO FERIAS": "Bolsa Auxílio Férias",
  "1/3 DAS FERIAS": "1/3 das Férias",
  "ABONO DE FERIAS": "Abono de Férias",
  "1/3 DO ABONO DE FERIAS": "1/3 do Abono de Férias",
  "ADICIONAL DO DOBRO DAS FERIAS": "Adicional do Dobro das Férias",
  "1/3 DO DOBRO DAS FERIAS": "1/3 do Dobro das Férias",
  "SALARIO FAMILIA": "Salário Família",
  "1ª PARCELA 13º SALARIO": "1ª Parcela 13º Salário",
  "DESCONTO DA PREVIDENCIA": "Desconto da Previdência",
  "DESCONTO DO IMPOSTO DE RENDA": "Desconto do Imposto de Renda",
};

const ROTULOS = Object.keys(DESCRICOES).sort((a, b) => b.length - a.length);
const RE_ITEM = new RegExp(`(${ROTULOS.join("|")}):\\s*(\\d[\\d.]*,\\d{2})\\s*([PD])\\b`, "g");

function total(normalizado: string, rotulo: "TOTAL DOS PROVENTOS" | "TOTAL DOS DESCONTOS" | "TOTAL LIQUIDO"): number | null {
  const m = new RegExp(`${rotulo}:\\s*(\\d[\\d.]*,\\d{2})\\s*[PD]\\b`).exec(normalizado);
  return m ? numero(m[1]) : null;
}

function mapear(normalizado: string): MapeadoFerias {
  const campos: Record<string, number> = {};
  const outrosV: string[] = [], outrosD: string[] = [];
  let outrosVenc = 0, outrosDesc = 0;
  const add = (campo: string, valor: number) => { campos[campo] = r2((campos[campo] ?? 0) + valor); };

  for (const m of normalizado.matchAll(RE_ITEM)) {
    const descricao = m[1], valor = numero(m[2]), desconto = m[3] === "D";
    if (!valor) continue;
    if (descricao === "FERIAS" || descricao === "BOLSA AUXILIO FERIAS") add("horasFerias", valor);
    else if (descricao === "1/3 DAS FERIAS") add("tercoFerias", valor);
    else if (descricao === "DESCONTO DA PREVIDENCIA") add("inss", valor);
    else if (desconto) {
      outrosDesc = r2(outrosDesc + valor);
      outrosD.push(DESCRICOES[descricao]);
    } else {
      outrosVenc = r2(outrosVenc + valor);
      outrosV.push(DESCRICOES[descricao]);
    }
  }

  return {
    campos,
    outrosVenc,
    outrosVencDesc: outrosV.join(", "),
    outrosDesc,
    outrosDescDesc: outrosD.join(", "),
    ferias: true,
    tipoDetectado: "ferias",
  };
}

function lerBloco(bloco: string): RegistroFerias {
  const linhas = bloco.split("\n");
  const iCabecalho = linhas.findIndex((l) => /Nome do empregado\s+CPF/i.test(l));
  const identificacao = iCabecalho >= 0 ? linhas[iCabecalho + 1] ?? "" : "";
  const mNome = /^(.+?)\s+(\d{3}\.?\d{3}\.?\d{3}-?\d{2})\b/.exec(identificacao.trim());
  const funcionario = mNome?.[1]?.trim() || null;
  const cpf = mNome?.[2] ?? null;

  const normalizado = norm(bloco);
  const trechoRecibo = normalizado.split(/RECIBO DE FERIAS/).slice(1).join("RECIBO DE FERIAS");
  const data_pagamento = dataIso(/DATA:\s*(\d{2}\/\d{2}\/\d{4})/.exec(trechoRecibo)?.[1]);
  const competencia = data_pagamento ? `${data_pagamento.slice(5, 7)}/${data_pagamento.slice(0, 4)}` : null;
  const periodos = bloco.match(/\d{2}\/\d{2}\/\d{4}\s+A\s+\d{2}\/\d{2}\/\d{4}/g) ?? [];
  const periodo_gozo = periodos[1] ?? null;
  const total_vencimentos = total(normalizado, "TOTAL DOS PROVENTOS");
  const total_descontos = total(normalizado, "TOTAL DOS DESCONTOS");
  const valor_liquido = total(normalizado, "TOTAL LIQUIDO");
  const base: RegistroFerias = {
    funcionario, cpf, competencia, data_pagamento, periodo_gozo,
    total_vencimentos, total_descontos, valor_liquido,
  };

  if (!funcionario || !cpf || !data_pagamento || total_vencimentos === null || total_descontos === null || valor_liquido === null) {
    return { ...base, erro: "Não encontrei nome, CPF, totais e a data do recibo de férias. Confira esta página ou preencha manualmente." };
  }
  if (r2(total_vencimentos - total_descontos) !== r2(valor_liquido)) {
    return { ...base, erro: "O líquido não fecha com proventos menos descontos. Confira esta página antes de lançar." };
  }

  const mapeado = mapear(normalizado);
  const vencMapeado = r2((mapeado.campos.horasFerias ?? 0) + (mapeado.campos.tercoFerias ?? 0) + mapeado.outrosVenc);
  const descMapeado = r2((mapeado.campos.inss ?? 0) + mapeado.outrosDesc);
  if (vencMapeado !== r2(total_vencimentos) || descMapeado !== r2(total_descontos)) {
    return { ...base, erro: "Há proventos ou descontos que não consegui identificar. Confira esta página ou preencha manualmente." };
  }
  return { ...base, mapeado };
}

/** Reconhece somente o layout AVISO E RECIBO DE FÉRIAS; outros holerites seguem o leitor genérico. */
export function lerRecibosFerias(texto: string): RegistroFerias[] | null {
  if (!/AVISO E RECIBO DE F[EÉ]RIAS/i.test(texto)) return null;
  const blocos = texto.split(/AVISO E RECIBO DE F[EÉ]RIAS/i).slice(1).filter((b) => b.trim());
  return blocos.slice(0, 60).map(lerBloco);
}

