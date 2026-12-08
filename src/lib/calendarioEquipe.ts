import type { Database } from "@/integrations/supabase/types";

type LinhaFuncao = Database["public"]["Functions"]["fn_calendario_equipe"]["Returns"][number];
/** Recovery e grade voltam sem responsável/aluno: esses campos podem ser nulos. */
export type ItemCalendario = Omit<LinhaFuncao, "profissional_id" | "consultor_id" | "aluno_nome"> & {
  profissional_id: string | null;
  consultor_id: string | null;
  aluno_nome: string | null;
};
export type Cargo = "admin" | "coordenador" | "professor" | "nutricionista" | "fisioterapeuta";
export type Visao = "dia" | "semana" | "mes" | "lista";

export const RECOVERY = "Recovery (Bota de Compressão)";

export interface TipoCalendario { atividade: string; rotulo: string; cor: string; texto: string; textoEscuro: string }

/** Cores do Calendário da Equipe: fundo claro do tom + texto escuro do mesmo tom (AA). */
export const TIPOS: TipoCalendario[] = [
  { atividade: "Treino Experimental", rotulo: "Treino Experimental", cor: "#2563EB", texto: "#1E3A8A", textoEscuro: "#BFDBFE" },
  { atividade: "Avaliação Funcional", rotulo: "Avaliação Funcional", cor: "#EA580C", texto: "#7C2D12", textoEscuro: "#FED7AA" },
  { atividade: "Nutrição", rotulo: "Nutrição", cor: "#16A34A", texto: "#14532D", textoEscuro: "#BBF7D0" },
  { atividade: "Reabilitação", rotulo: "Reabilitação", cor: "#0D9488", texto: "#134E4A", textoEscuro: "#99F6E4" },
  { atividade: RECOVERY, rotulo: "Recovery (bota)", cor: "#DB2777", texto: "#831843", textoEscuro: "#FBCFE8" },
];
const OUTRO: TipoCalendario = { atividade: "", rotulo: "Outro", cor: "#64748B", texto: "#1E293B", textoEscuro: "#E2E8F0" };

export const CARGOS: { valor: Cargo; rotulo: string }[] = [
  { valor: "admin", rotulo: "Admin" },
  { valor: "coordenador", rotulo: "Coordenação" },
  { valor: "professor", rotulo: "Professor" },
  { valor: "nutricionista", rotulo: "Nutricionista" },
  { valor: "fisioterapeuta", rotulo: "Fisioterapeuta" },
];

export const HORA_INICIO = 6;
export const HORA_FIM = 21;

export function tipoDe(atividade: string): TipoCalendario {
  return TIPOS.find((t) => t.atividade === atividade) ?? { ...OUTRO, atividade, rotulo: atividade };
}

export function ehRecovery(item: Pick<ItemCalendario, "tipo">): boolean {
  return item.tipo === RECOVERY;
}

function misturar(hex: string, alvo: number, f: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (alvo - v) * f));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase()}`;
}
/** Tom de texto para uma cor qualquer (tipos de evento e cores trocadas): escuro no claro, claro no escuro. */
export function tonsDaCor(cor: string): { texto: string; textoEscuro: string } {
  if (!/^#[0-9A-Fa-f]{6}$/.test(cor)) return { texto: OUTRO.texto, textoEscuro: OUTRO.textoEscuro };
  return { texto: misturar(cor, 0, 0.55), textoEscuro: misturar(cor, 255, 0.7) };
}

/** Variáveis CSS do bloco (claro e escuro); a classe `bloco-calendario` as consome. */
export function estiloBloco(atividade: string, grade: boolean, cor?: string | null): Record<string, string> {
  const base = tipoDe(atividade);
  const t = cor && /^#[0-9A-Fa-f]{6}$/.test(cor) && cor.toUpperCase() !== base.cor.toUpperCase()
    ? { ...base, cor, ...tonsDaCor(cor) } : base;
  return {
    "--bloco-cor": t.cor,
    "--bloco-bg": grade ? `${t.cor}0D` : `${t.cor}1F`,
    "--bloco-bg-escuro": grade ? `${t.cor}14` : `${t.cor}33`,
    "--bloco-fg": t.texto,
    "--bloco-fg-escuro": t.textoEscuro,
  };
}

// ── Fuso: Brasília não tem horário de verão desde 2019 (UTC-3 fixo) ──
const OFFSET_MS = 3 * 60 * 60 * 1000;
/** Data "de parede" de Brasília representada em campos UTC. */
export function emBrasilia(iso: string | Date): Date {
  const t = typeof iso === "string" ? Date.parse(iso) : iso.getTime();
  return new Date(t - OFFSET_MS);
}
export function chaveDia(d: Date): string {
  return d.toISOString().slice(0, 10);
}
export function horaCurta(iso: string): string {
  return emBrasilia(iso).toISOString().slice(11, 16);
}
export function minutosDoDia(iso: string): number {
  const d = emBrasilia(iso);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}
export function hojeBrasilia(): string {
  return chaveDia(emBrasilia(new Date()));
}
function diaUTC(chave: string): Date { return new Date(`${chave}T00:00:00Z`); }
export function somarDias(chave: string, n: number): string {
  const d = diaUTC(chave); d.setUTCDate(d.getUTCDate() + n); return chaveDia(d);
}
export function diaDaSemana(chave: string): number { return diaUTC(chave).getUTCDay(); }
export function segundaDaSemana(chave: string): string {
  const dow = diaDaSemana(chave); return somarDias(chave, dow === 0 ? -6 : 1 - dow);
}
/** Dias exibidos: segunda a sexta por padrão; segunda a domingo com fim de semana. */
export function diasDaSemana(chave: string, fimDeSemana: boolean): string[] {
  const seg = segundaDaSemana(chave);
  return Array.from({ length: fimDeSemana ? 7 : 5 }, (_, i) => somarDias(seg, i));
}
export function diasDoMes(chave: string, fimDeSemana: boolean): string[] {
  const primeiro = `${chave.slice(0, 7)}-01`;
  let d = segundaDaSemana(primeiro);
  const out: string[] = [];
  for (let i = 0; i < 42; i++) {
    if (fimDeSemana || ![0, 6].includes(diaDaSemana(d))) out.push(d);
    d = somarDias(d, 1);
  }
  return out;
}
/** Intervalo [início, fim) em ISO (horário de Brasília) pedido ao servidor para a visão. */
export function intervaloDaVisao(visao: Visao, chave: string): { inicio: string; fim: string } {
  let ini = chave, fim = somarDias(chave, 1);
  if (visao === "semana") { ini = segundaDaSemana(chave); fim = somarDias(ini, 7); }
  if (visao === "mes") { ini = segundaDaSemana(`${chave.slice(0, 7)}-01`); fim = somarDias(ini, 42); }
  if (visao === "lista") { ini = chave; fim = somarDias(chave, 14); }
  return { inicio: `${ini}T00:00:00-03:00`, fim: `${fim}T00:00:00-03:00` };
}

// ── Filtros ──
export interface FiltrosCalendario {
  escopo: "meus" | "equipe";
  tiposOcultos: string[];
  cargos: Cargo[];
  pessoas: string[];
  grade: boolean;
  fimDeSemana: boolean;
}
export const FILTROS_PADRAO: FiltrosCalendario = { escopo: "meus", tiposOcultos: [], cargos: [], pessoas: [], grade: false, fimDeSemana: false };

export interface ContextoFiltro { podeVerEquipe: boolean; cargosPorPessoa: Record<string, Cargo[]>; usuarioId?: string }

/**
 * Recovery é de todos: ignora escopo, pessoas e cargos; só some se o tipo for desmarcado.
 * "Só os meus": eventos exigem participação, nunca apenas autoria; serviços usam `meu` do servidor.
 */
export function aplicarFiltros(itens: ItemCalendario[], f: FiltrosCalendario, ctx: ContextoFiltro): ItemCalendario[] {
  const soMeus = f.escopo === "meus" || !ctx.podeVerEquipe;
  return itens.filter((it) => {
    if (it.grade && !f.grade) return false;
    if (f.tiposOcultos.includes(it.tipo)) return false;
    if (ehRecovery(it)) return true;
    const meu = it.origem === "evento" && ctx.usuarioId
      ? (it.participantes ?? []).includes(ctx.usuarioId) : it.meu;
    if (soMeus && !meu) return false;
    const part = it.participantes ?? [];
    if (f.pessoas.length && !part.some((p) => f.pessoas.includes(p))) return false;
    if (f.cargos.length && !part.some((p) => (ctx.cargosPorPessoa[p] ?? []).some((c) => f.cargos.includes(c)))) return false;
    return true;
  });
}

export interface ColunaPessoa { id: string; nome: string; itens: { item: ItemCalendario; comoConsultor: boolean }[] }
/** "Equipe lado a lado": Recovery só na coluna fixa; consultor ganha seus agendamentos com a marca; evento entra na coluna de cada participante. */
export function agruparLadoALado(itens: ItemCalendario[], pessoas: { id: string; nome: string }[]): { recovery: ItemCalendario[]; colunas: ColunaPessoa[] } {
  const recovery = itens.filter(ehRecovery);
  const colunas = pessoas.map((p) => ({
    ...p,
    itens: itens
      .filter((it) => !ehRecovery(it) && (it.origem === "evento"
        ? (it.participantes ?? []).includes(p.id)
        : it.profissional_id === p.id || it.consultor_id === p.id))
      .map((item) => ({ item, comoConsultor: item.consultor_id === p.id && item.profissional_id !== p.id })),
  }));
  return { recovery, colunas };
}

/** Distribui itens sobrepostos em faixas lado a lado. */
export function atribuirFaixas<T extends { inicio: string; fim: string }>(itens: T[]): { item: T; faixa: number; total: number }[] {
  const ord = [...itens].sort((a, b) => a.inicio.localeCompare(b.inicio));
  const out: { item: T; faixa: number; total: number }[] = [];
  let grupo: { item: T; faixa: number; total: number }[] = [];
  let fimGrupo = "";
  const fecha = () => { const t = Math.max(1, ...grupo.map((g) => g.faixa + 1)); grupo.forEach((g) => (g.total = t)); out.push(...grupo); grupo = []; };
  for (const it of ord) {
    if (grupo.length && it.inicio >= fimGrupo) fecha();
    const ocupadas = new Set(grupo.filter((g) => g.item.fim > it.inicio).map((g) => g.faixa));
    let faixa = 0; while (ocupadas.has(faixa)) faixa++;
    grupo.push({ item: it, faixa, total: 1 });
    if (it.fim > fimGrupo) fimGrupo = it.fim;
  }
  if (grupo.length) fecha();
  return out;
}

// ── Filtros salvos por usuário ──
const chaveFiltros = (uid: string) => `fortem.calendarioEquipe.filtros.${uid}`;
export function carregarFiltrosSalvos(uid: string | undefined, podeVerEquipe = false): FiltrosCalendario {
  const padrao: FiltrosCalendario = podeVerEquipe ? { ...FILTROS_PADRAO, escopo: "equipe" } : FILTROS_PADRAO;
  if (!uid) return padrao;
  try {
    const bruto = localStorage.getItem(chaveFiltros(uid));
    if (!bruto) return padrao;
    const v: unknown = JSON.parse(bruto);
    if (!v || typeof v !== "object") return padrao;
    const o = v as Partial<FiltrosCalendario>;
    const lista = (x: unknown): string[] => (Array.isArray(x) ? x.filter((s): s is string => typeof s === "string") : []);
    return {
      escopo: o.escopo === "equipe" ? "equipe" : "meus",
      tiposOcultos: lista(o.tiposOcultos),
      cargos: lista(o.cargos).filter((c): c is Cargo => CARGOS.some((k) => k.valor === c)),
      pessoas: lista(o.pessoas),
      grade: o.grade === true,
      fimDeSemana: o.fimDeSemana === true,
    };
  } catch {
    return padrao;
  }
}
export function salvarFiltros(uid: string | undefined, f: FiltrosCalendario): void {
  if (!uid) return;
  try { localStorage.setItem(chaveFiltros(uid), JSON.stringify(f)); } catch { /* armazenamento indisponível */ }
}
