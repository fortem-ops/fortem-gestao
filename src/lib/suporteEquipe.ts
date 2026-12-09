// Regras de tela do chat "Suporte" da equipe. Os limites espelham supabase/functions/suporte-equipe-chat/fluxo.ts
// (um teste garante que continuam iguais); quem aplica de verdade é o servidor.

export const LIMITE_DIARIO = 40;
export const MAX_CARACTERES = 2000;
export const CHAVE_RECOLHIDO = "suporte-balao-recolhido";

export type AutorSuporte = "usuario" | "claude";
export type StatusConversa = "aberta" | "encerrada";

export interface ConversaSuporte {
  id: string;
  usuario_id: string;
  titulo: string;
  status: StatusConversa;
  criada_em: string;
  atualizada_em: string;
}

export interface MensagemSuporte {
  id: string;
  conversa_id: string;
  autor: AutorSuporte;
  conteudo: string;
  criada_em: string;
}

/** Início do dia de hoje em Brasília (UTC-3), em ISO, para contar as mensagens do dia. */
export function inicioDoDiaBrasilia(agora: Date = new Date()): string {
  const local = new Date(agora.getTime() - 3 * 3600_000);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 3)).toISOString();
}

export type ErroSuporte =
  | "nao_equipe" | "dados_invalidos" | "tamanho" | "limite_diario" | "conversa_invalida"
  | "conversa_encerrada" | "claude_indisponivel" | "sem_pergunta_pendente" | "indisponivel";

export function mensagemErro(erro: string | undefined): string {
  switch (erro as ErroSuporte) {
    case "nao_equipe": return "O Suporte é só para a equipe.";
    case "limite_diario": return `Você chegou ao limite de ${LIMITE_DIARIO} mensagens de hoje. Amanhã o Suporte volta a responder.`;
    case "tamanho":
    case "dados_invalidos": return `A mensagem precisa ter entre 1 e ${MAX_CARACTERES.toLocaleString("pt-BR")} caracteres.`;
    case "conversa_encerrada": return "Esta conversa está encerrada. Reabra para continuar.";
    case "conversa_invalida": return "Conversa não encontrada.";
    case "claude_indisponivel": return "O Suporte não conseguiu responder agora. Sua pergunta ficou salva.";
    case "sem_pergunta_pendente": return "Não há pergunta aguardando resposta nesta conversa.";
    default: return "Não foi possível falar com o Suporte. Tente de novo em instantes.";
  }
}

/**
 * Onde o balão fica. A janela do Notificar ocupa o canto inferior direito (até 352 px de largura):
 * com ela aberta o balão vai para a esquerda dela no computador e some no celular.
 */
export function posicaoBalao(janelasNotificar: number): { direitaPx: number; escondeNoCelular: boolean } {
  return janelasNotificar > 0 ? { direitaPx: 360, escondeNoCelular: true } : { direitaPx: 16, escondeNoCelular: false };
}

export function dataCurta(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
  });
}
