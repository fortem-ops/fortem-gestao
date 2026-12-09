import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FunctionsHttpError } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import {
  inicioDoDiaBrasilia,
  type ConversaSuporte,
  type MensagemSuporte,
} from "@/lib/suporteEquipe";

const FUNCAO = "suporte-equipe-chat";

/** Só a equipe com perfil ativo vê o balão; o servidor confere de novo a cada mensagem. */
export function useEhEquipeSuporte() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["suporte", "equipe", user?.id],
    enabled: !!user,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("is_staff", { _user_id: user!.id });
      if (error) throw error;
      return data === true;
    },
  });
}

export type EscopoConversas = "minhas" | "equipe";

export interface ConversaListada extends ConversaSuporte {
  autor_nome: string | null;
}

export function useConversasSuporte(escopo: EscopoConversas, ativo: boolean) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["suporte", "conversas", user?.id, escopo],
    enabled: !!user && ativo,
    queryFn: async (): Promise<ConversaListada[]> => {
      let q = supabase
        .from("suporte_conversas")
        .select("id, usuario_id, titulo, status, criada_em, atualizada_em")
        .order("atualizada_em", { ascending: false })
        .limit(200);
      // "Da equipe" depende da política de leitura do admin; quem não é admin recebe lista vazia.
      q = escopo === "minhas" ? q.eq("usuario_id", user!.id) : q.neq("usuario_id", user!.id);
      const { data, error } = await q;
      if (error) throw error;
      const conversas = (data ?? []) as ConversaSuporte[];
      if (escopo === "minhas" || conversas.length === 0) return conversas.map((c) => ({ ...c, autor_nome: null }));
      const ids = [...new Set(conversas.map((c) => c.usuario_id))];
      const { data: perfis } = await supabase.from("profiles").select("user_id, full_name").in("user_id", ids);
      const nomes = new Map((perfis ?? []).map((p) => [p.user_id, p.full_name]));
      return conversas.map((c) => ({ ...c, autor_nome: nomes.get(c.usuario_id) ?? "Usuário removido" }));
    },
  });
}

export function useMensagensSuporte(conversaId: string | null) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["suporte", "mensagens", user?.id, conversaId],
    enabled: !!user && !!conversaId,
    queryFn: async (): Promise<MensagemSuporte[]> => {
      const { data, error } = await supabase
        .from("suporte_mensagens")
        .select("id, conversa_id, autor, conteudo, criada_em")
        .eq("conversa_id", conversaId!)
        .order("criada_em", { ascending: true });
      if (error) throw error;
      return (data ?? []) as MensagemSuporte[];
    },
  });
}

export function useUsoHojeSuporte(ativo: boolean) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["suporte", "uso", user?.id],
    enabled: !!user && ativo,
    queryFn: async () => {
      const { count, error } = await supabase
        .from("suporte_mensagens")
        .select("id", { count: "exact", head: true })
        .eq("usuario_id", user!.id)
        .eq("autor", "usuario")
        .gte("criada_em", inicioDoDiaBrasilia());
      if (error) throw error;
      return count ?? 0;
    },
  });
}

export interface RespostaSuporte {
  erro?: string;
  conversa_id?: string;
  titulo?: string;
  usadas?: number;
  status?: string;
}

export type PedidoSuporte =
  | { acao: "enviar"; mensagem: string; conversa_id?: string }
  | { acao: "repetir" | "encerrar" | "reabrir"; conversa_id: string };

/** Chama a função do servidor e devolve o corpo também quando a resposta é de erro (403, 429, 502...). */
export async function chamarSuporte(pedido: PedidoSuporte): Promise<RespostaSuporte> {
  const { data, error } = await supabase.functions.invoke(FUNCAO, { body: pedido });
  if (!error) return (data ?? {}) as RespostaSuporte;
  if (error instanceof FunctionsHttpError) {
    try {
      const corpo: unknown = await (error.context as Response).json();
      if (corpo && typeof corpo === "object") return corpo as RespostaSuporte;
    } catch { /* corpo sem JSON: cai no erro genérico */ }
  }
  return { erro: "indisponivel" };
}

export function useAcaoSuporte() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: chamarSuporte,
    onSettled: () => qc.invalidateQueries({ queryKey: ["suporte"] }),
  });
}
