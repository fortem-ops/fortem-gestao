import type { Database } from "@/integrations/supabase/types";

export type TipoEvento = Database["public"]["Tables"]["equipe_evento_tipos"]["Row"];
export type EventoRow = Database["public"]["Tables"]["equipe_eventos"]["Row"];
export type CombinadoRow = Database["public"]["Tables"]["equipe_evento_combinados"]["Row"];
export type NotaRow = Database["public"]["Tables"]["equipe_evento_notas"]["Row"];
export type Repetir = "nao" | "semanal" | "quinzenal" | "mensal";
export type Escopo = "este" | "proximos";
export interface PessoaEquipe { id: string; nome: string; papeis: string[] }

export const REPETICOES: { valor: Repetir; rotulo: string }[] = [
  { valor: "nao", rotulo: "Não repete" },
  { valor: "semanal", rotulo: "Toda semana" },
  { valor: "quinzenal", rotulo: "A cada 2 semanas" },
  { valor: "mensal", rotulo: "Todo mês" },
];
export const MAX_OCORRENCIAS = 52;
export const MSG_SERIE_COM_NOTAS = "Esta série já tem notas ou combinados em datas futuras. Para mudar a repetição, encerre esta série e crie uma nova.";

/** ISO no horário de Brasília (UTC-3 fixo). */
export function isoBrasilia(data: string, hora: string): string {
  return `${data}T${hora.slice(0, 5)}:00-03:00`;
}
export function somarMinutos(hora: string, min: number): string {
  const [h, m] = hora.split(":").map(Number);
  const t = Math.min(h * 60 + m + min, 23 * 60 + 59);
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}
const diaUTC = (d: string) => new Date(`${d}T00:00:00Z`);
const chave = (d: Date) => d.toISOString().slice(0, 10);
function somarAno(d: string): string { const x = diaUTC(d); x.setUTCFullYear(x.getUTCFullYear() + 1); return chave(x); }

/**
 * Mesma regra do servidor (fn_eq_ocorrencias): datas das ocorrências, máximo 52 e 1 ano.
 * Mensal pula meses sem o dia (ex.: 31). Usado para mostrar a prévia na tela.
 */
export function gerarOcorrencias(inicio: string, repetir: Repetir, ate: string | null): { datas: string[]; erro: string | null } {
  if (repetir === "nao") return { datas: [inicio], erro: null };
  if (!ate) return { datas: [], erro: "Informe a data final da repetição." };
  if (ate < inicio) return { datas: [], erro: "A data final da repetição deve ser depois do início." };
  if (ate > somarAno(inicio)) return { datas: [], erro: "A repetição pode durar no máximo 1 ano." };
  const out: string[] = [];
  const base = diaUTC(inicio);
  const dia = base.getUTCDate();
  for (let n = 0; ; n++) {
    let cand: string | null;
    if (repetir === "mensal") {
      const mes = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + n, 1));
      if (chave(mes) > ate) break;
      const ultimo = new Date(Date.UTC(mes.getUTCFullYear(), mes.getUTCMonth() + 1, 0)).getUTCDate();
      cand = dia <= ultimo ? chave(new Date(Date.UTC(mes.getUTCFullYear(), mes.getUTCMonth(), dia))) : null;
    } else {
      const d = new Date(base); d.setUTCDate(dia + n * (repetir === "semanal" ? 7 : 14));
      cand = chave(d);
      if (cand > ate) break;
    }
    if (cand && cand <= ate) {
      out.push(cand);
      if (out.length > MAX_OCORRENCIAS) return { datas: [], erro: "A repetição pode ter no máximo 52 ocorrências." };
    }
  }
  return { datas: out, erro: null };
}

export type Atalho = "professores" | "coordenacao" | "equipe";
export const ATALHOS: { valor: Atalho; rotulo: string }[] = [
  { valor: "professores", rotulo: "Todos os professores" },
  { valor: "coordenacao", rotulo: "Coordenação" },
  { valor: "equipe", rotulo: "Equipe toda" },
];
/** Atalhos de participantes; a lista já vem só com funcionários ativos (fn_equipe_pessoas_ativas). */
export function idsDoAtalho(pessoas: PessoaEquipe[], a: Atalho): string[] {
  if (a === "equipe") return pessoas.map((p) => p.id);
  const papel = a === "professores" ? "professor" : "coordenador";
  return pessoas.filter((p) => p.papeis.includes(papel)).map((p) => p.id);
}

/** Mensagem legível de um erro do servidor. */
export function mensagemErro(e: unknown, padrao = "Não foi possível salvar."): string {
  if (e && typeof e === "object" && "message" in e && typeof (e as { message: unknown }).message === "string") {
    const m = (e as { message: string }).message;
    return m && !/^(acesso negado|permission denied)/i.test(m) ? m : padrao;
  }
  return padrao;
}
