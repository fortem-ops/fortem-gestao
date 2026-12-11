export type FuncionarioParaCasar = { id: string; nome: string; cpf_cnpj: string | null };
export type PareamentoFuncionario = { id: string; status: "ok" | "confirme" | "nao" };

const normNome = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
const doc = (s?: string | null) => (s ?? "").replace(/\D/g, "");

/** Casa primeiro pelo documento; nome exato ou aproximado fica como alternativa para conferência. */
export function casarFuncionario(nome: string, funcs: FuncionarioParaCasar[], cpf?: string | null): PareamentoFuncionario {
  const documentoPdf = doc(cpf);
  if (documentoPdf) {
    const porDocumento = funcs.find((f) => doc(f.cpf_cnpj) === documentoPdf);
    if (porDocumento) return { id: porDocumento.id, status: "ok" };
  }

  const alvo = normNome(nome);
  const exato = funcs.find((f) => normNome(f.nome) === alvo);
  if (exato) {
    const documentoCadastro = doc(exato.cpf_cnpj);
    const diverge = !!documentoPdf && !!documentoCadastro && documentoPdf !== documentoCadastro;
    return { id: exato.id, status: diverge ? "confirme" : "ok" };
  }

  const ta = alvo.split(" ").filter((t) => t.length > 2);
  let melhor: FuncionarioParaCasar | null = null, score = 0;
  for (const f of funcs) {
    const tf = normNome(f.nome).split(" ").filter((t) => t.length > 2);
    const comum = ta.filter((t) => tf.includes(t)).length;
    let sc = comum / Math.max(ta.length, tf.length, 1);
    if (ta[0] && ta[0] === tf[0] && ta[ta.length - 1] === tf[tf.length - 1]) sc = Math.max(sc, 0.7);
    if (sc > score) { score = sc; melhor = f; }
  }
  if (melhor && score >= 0.4) return { id: melhor.id, status: "confirme" };
  return { id: "", status: "nao" };
}
