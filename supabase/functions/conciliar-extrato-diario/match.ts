const STOP = new Set([
  "pix", "enviado", "enviada", "recebido", "pagamento", "pagto", "transferencia", "ted", "doc", "boleto",
  "debito", "credito", "conta", "salario", "ferias", "vale", "transporte", "aluguel", "ltda", "eireli",
  "servicos", "servico", "comercio", "parcela", "referente", "mensal", "fatura", "cartao", "banco", "inter",
]);

export function normTexto(s: string): string {
  return (s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
}

export function tokensNome(s: string): string[] {
  return Array.from(
    new Set(normTexto(s).split(" ").filter((t) => t.length >= 4 && !/\d/.test(t) && !STOP.has(t))),
  );
}

export interface DespesaPendenteCand {
  id: string;
  descricao: string;
  valor: number;
}

export type EscolhaPendente =
  | { tipo: "encontrado"; despesa: DespesaPendenteCand; confianca: "exata" | "aproximada" }
  | { tipo: "multiplos" }
  | { tipo: "nenhum" };

function pontuarNome(movTokens: Set<string>, despDesc: string): number {
  const dt = tokensNome(despDesc);
  if (!dt.length) return 0;
  const emComum = dt.filter((t) => movTokens.has(t)).length;
  // Exige ao menos 2 palavras em comum, ou todas (1) quando a descrição só tem 1 palavra útil.
  const minimo = dt.length >= 2 ? 2 : 1;
  return emComum >= minimo ? emComum : 0;
}

export function escolherDespesaPendente(
  pend: DespesaPendenteCand[],
  mov: { valor: number; texto: string },
): EscolhaPendente {
  const movTokens = new Set(tokensNome(mov.texto));
  const pontuados = pend
    .map((d) => ({ d, pontos: pontuarNome(movTokens, d.descricao) }))
    .filter((x) => x.pontos > 0);

  if (!pontuados.length) return { tipo: "nenhum" };

  const maxPontos = Math.max(...pontuados.map((x) => x.pontos));
  let melhores = pontuados.filter((x) => x.pontos === maxPontos).map((x) => x.d);

  const valorBanco = Math.round(Number(mov.valor) * 100) / 100;
  if (melhores.length > 1) {
    const exatos = melhores.filter((d) => Math.abs(Number(d.valor) - valorBanco) < 0.005);
    if (exatos.length === 1) {
      return { tipo: "encontrado", despesa: exatos[0], confianca: "exata" };
    }
    if (exatos.length > 1) return { tipo: "multiplos" };
    return { tipo: "multiplos" };
  }

  const escolhida = melhores[0];
  const confianca = Math.abs(Number(escolhida.valor) - valorBanco) < 0.005 ? "exata" : "aproximada";
  return { tipo: "encontrado", despesa: escolhida, confianca };
}