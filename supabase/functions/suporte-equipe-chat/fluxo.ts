// Fluxo do Suporte da equipe, sem dependências de plataforma (testado no vitest).
// Toda gravação passa por aqui; o navegador só lê as tabelas.
import type { MensagemHistorico } from "./prompt.ts";

export const LIMITE_DIARIO = 40;
export const MAX_CARACTERES = 2000;
export const HISTORICO_MAX = 20;

export type Corpo =
  | { acao: "enviar"; mensagem: string; conversa_id?: string }
  | { acao: "repetir"; conversa_id: string }
  | { acao: "encerrar" | "reabrir"; conversa_id: string };

// Formato mínimo do zod usado aqui: o index passa "npm:zod" e o teste passa o "zod" do projeto.
interface Resultado {
  success: boolean;
  data?: unknown;
  error?: { flatten(): unknown };
}
interface Tipo { safeParse(x: unknown): Resultado }
interface Texto extends Tipo { uuid(): Texto; trim(): Texto; min(n: number): Texto; max(n: number): Texto; optional(): Tipo }
interface Objeto extends Tipo { strict(): Tipo }
export interface ZodMinimo {
  string(): Texto;
  literal(v: string): Tipo;
  object(forma: Record<string, Tipo>): Objeto;
  discriminatedUnion(chave: string, opcoes: Tipo[]): Tipo;
}

export function criarValidador(z: ZodMinimo) {
  const id = z.string().uuid();
  const esquema = z.discriminatedUnion("acao", [
    z.object({ acao: z.literal("enviar"), mensagem: z.string().trim().min(1).max(MAX_CARACTERES), conversa_id: id.optional() }).strict(),
    z.object({ acao: z.literal("repetir"), conversa_id: id }).strict(),
    z.object({ acao: z.literal("encerrar"), conversa_id: id }).strict(),
    z.object({ acao: z.literal("reabrir"), conversa_id: id }).strict(),
  ]);
  return (bruto: unknown): { ok: true; dados: Corpo } | { ok: false; campos: unknown } => {
    const r = esquema.safeParse(bruto);
    return r.success ? { ok: true, dados: r.data as Corpo } : { ok: false, campos: r.error?.flatten() ?? null };
  };
}

export interface Pergunta {
  erro?: "nao_equipe" | "tamanho" | "limite_diario" | "conversa_invalida" | "conversa_encerrada";
  conversa_id?: string;
  titulo?: string;
  usadas?: number;
}

export interface Deps {
  validar: ReturnType<typeof criarValidador>;
  /** Id do usuário do JWT, ou null se o token for inválido ou ausente. */
  usuarioDoToken: (token: string | null) => Promise<string | null>;
  /** Cargos de equipe de quem tem perfil ativo; lista vazia = não é da equipe. */
  cargosEquipe: (usuarioId: string) => Promise<string[]>;
  registrarPergunta: (usuarioId: string, conversaId: string | null, texto: string, limite: number) => Promise<Pergunta>;
  /** Conversa do próprio usuário, ou null. */
  conversaDoUsuario: (usuarioId: string, conversaId: string) => Promise<{ id: string; titulo: string; status: string } | null>;
  historico: (conversaId: string, max: number) => Promise<MensagemHistorico[]>;
  perguntasHoje: (usuarioId: string) => Promise<number>;
  chamarClaude: (cargos: string[], historico: MensagemHistorico[]) => Promise<string>;
  gravarResposta: (usuarioId: string, conversaId: string, texto: string) => Promise<{ id: string; criada_em: string }>;
  mudarStatus: (usuarioId: string, conversaId: string, status: "aberta" | "encerrada") => Promise<boolean>;
  agora: () => Date;
}

export interface Saida {
  status: number;
  corpo: Record<string, unknown>;
  headers?: Record<string, string>;
}

/** Próxima meia-noite de Brasília (UTC-3, sem horário de verão), quando o limite diário zera. */
export function liberaEm(agora: Date): Date {
  const local = new Date(agora.getTime() - 3 * 3600_000);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + 1, 3, 0, 0));
}

const STATUS_ERRO: Record<NonNullable<Pergunta["erro"]>, number> = {
  nao_equipe: 403,
  tamanho: 400,
  limite_diario: 429,
  conversa_invalida: 404,
  conversa_encerrada: 409,
};

export async function tratarSuporte(token: string | null, bruto: unknown, d: Deps): Promise<Saida> {
  // Anônimo, aluno e conta sem cargo de equipe: 403, antes de olhar o corpo.
  const usuarioId = await d.usuarioDoToken(token);
  if (!usuarioId) return { status: 403, corpo: { erro: "nao_equipe" } };
  const cargos = await d.cargosEquipe(usuarioId);
  if (cargos.length === 0) return { status: 403, corpo: { erro: "nao_equipe" } };

  const v = d.validar(bruto);
  if (!v.ok) return { status: 400, corpo: { erro: "dados_invalidos", campos: v.campos } };
  const dados = v.dados;

  if (dados.acao === "encerrar" || dados.acao === "reabrir") {
    const status = dados.acao === "encerrar" ? "encerrada" : "aberta";
    const ok = await d.mudarStatus(usuarioId, dados.conversa_id, status);
    return ok
      ? { status: 200, corpo: { conversa_id: dados.conversa_id, status } }
      : { status: 404, corpo: { erro: "conversa_invalida" } };
  }

  let conversaId: string;
  let titulo: string | undefined;
  let usadas: number;

  if (dados.acao === "enviar") {
    const p = await d.registrarPergunta(usuarioId, dados.conversa_id ?? null, dados.mensagem, LIMITE_DIARIO);
    if (p.erro) {
      const saida: Saida = { status: STATUS_ERRO[p.erro], corpo: { erro: p.erro, limite: LIMITE_DIARIO } };
      if (p.erro === "limite_diario") {
        const quando = liberaEm(d.agora());
        saida.corpo.usadas = p.usadas ?? LIMITE_DIARIO;
        saida.corpo.libera_em = quando.toISOString();
        saida.headers = { "Retry-After": String(Math.max(1, Math.ceil((quando.getTime() - d.agora().getTime()) / 1000))) };
      }
      return saida;
    }
    conversaId = p.conversa_id!;
    titulo = p.titulo;
    usadas = p.usadas ?? 0;
  } else {
    // "Tentar de novo": refaz só a resposta de uma pergunta que ficou sem resposta.
    const conv = await d.conversaDoUsuario(usuarioId, dados.conversa_id);
    if (!conv) return { status: 404, corpo: { erro: "conversa_invalida" } };
    if (conv.status !== "aberta") return { status: 409, corpo: { erro: "conversa_encerrada" } };
    conversaId = conv.id;
    titulo = conv.titulo;
    usadas = await d.perguntasHoje(usuarioId);
  }

  const historico = await d.historico(conversaId, HISTORICO_MAX);
  if (historico.length === 0 || historico[historico.length - 1].autor !== "usuario") {
    return { status: 409, corpo: { erro: "sem_pergunta_pendente", conversa_id: conversaId } };
  }

  const base = { conversa_id: conversaId, titulo, usadas, limite: LIMITE_DIARIO };
  let texto: string;
  try {
    texto = (await d.chamarClaude(cargos, historico)).trim();
    if (!texto) throw new Error("resposta vazia");
  } catch (_e) {
    // A pergunta fica salva; a tela oferece "Tentar de novo".
    return { status: 502, corpo: { erro: "claude_indisponivel", ...base } };
  }
  const resposta = await d.gravarResposta(usuarioId, conversaId, texto.slice(0, 8000));
  return { status: 200, corpo: { ...base, resposta: { id: resposta.id, conteudo: texto.slice(0, 8000), criada_em: resposta.criada_em } } };
}
