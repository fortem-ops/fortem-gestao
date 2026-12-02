import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { checarPapelEquipe } from "@/lib/authAccess";

interface EntradaRetorno {
  user: User;
  rota: string;
  social: boolean;
  somenteAlunoStandalone?: boolean;
}

const emAndamento = new Map<string, Promise<string | null>>();

/** Uma operação compartilhada pelos retornos na raiz, na tela de login e no StrictMode. */
export function prepararDestinoLogin(entrada: EntradaRetorno): Promise<string | null> {
  const key = `${entrada.user.id}:${entrada.user.last_sign_in_at ?? ""}:${entrada.rota}`;
  const existente = emAndamento.get(key);
  if (existente) return existente;
  const promessa = executar(entrada).finally(() => { emAndamento.delete(key); });
  emAndamento.set(key, promessa);
  return promessa;
}

async function executar({ user, rota, social, somenteAlunoStandalone }: EntradaRetorno): Promise<string | null> {
  const papel = await checarPapelEquipe(user.id);
  if (papel.status === "erro") throw new Error("Não foi possível confirmar o destino do login");
  if (somenteAlunoStandalone && papel.status === "equipe") return null;
  const destino = papel.status === "equipe" ? "/equipe" : "/portal";
  let vinculo: string | null = null;
  if (papel.status !== "equipe") {
    const { data, error } = await supabase.rpc("fn_portal_link_aluno");
    if (error) throw error;
    if (data && typeof data === "object" && !Array.isArray(data)) {
      vinculo = typeof data.reason === "string" ? data.reason : data.linked === true ? "linked" : null;
    }
    // Falta de cadastro deve abrir a tela de vínculo; erro transitório deve ser tentado de novo.
    if (vinculo === "erro_vinculo" || vinculo === "not_authenticated") throw new Error("Não foi possível concluir o vínculo");
  }
  if (social) {
    const provider = typeof user.app_metadata.provider === "string" ? user.app_metadata.provider : null;
    const { error } = await supabase.from("system_logs").insert({
      modulo: "auth", acao: "oauth_retorno", user_id: user.id,
      mensagem: `${rota} -> ${destino}`,
      payload: { rota_chegada: rota, destino, provider, vinculo, origem: "retornoLoginSocial" },
    });
    if (error) throw error;
  }
  return destino;
}