import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { checarPapelEquipe } from "@/lib/authAccess";
import { registrarDiag } from "@/lib/diagnosticoApp";

interface EntradaRetorno {
  user: User;
  rota: string;
  social: boolean;
  somenteAlunoStandalone?: boolean;
}

const emAndamento = new Map<string, Promise<string | null>>();

/** Vínculo e auditoria compartilham 3s; nenhuma resposta tardia bloqueia o destino. */
async function comPrazo<T>(operacao: () => PromiseLike<T>, limite: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve().then(operacao),
      new Promise<never>((_, reject) => {
        const restante = limite - Date.now();
        if (restante <= 0) reject(new Error("tempo_limite_3s"));
        else timer = setTimeout(() => reject(new Error("tempo_limite_3s")), restante);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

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
  const limite = Date.now() + 3000;
  const diagnosticar = (motivo: string, erro: unknown) => {
    registrarDiag({
      tipo: "erro", origem: "retornoLoginSocial", de: rota, para: destino, motivo,
      // Não armazenar mensagens externas que possam conter dados pessoais ou tokens.
      erro: erro instanceof Error && erro.message === "tempo_limite_3s" ? "tempo_limite_3s" : "falha_requisicao",
    });
  };
  let vinculo: string | null = null;
  if (papel.status !== "equipe") {
    try {
      const { data, error } = await comPrazo(() => supabase.rpc("fn_portal_link_aluno"), limite);
      if (error) throw error;
      if (data && typeof data === "object" && !Array.isArray(data)) {
        vinculo = typeof data.reason === "string" ? data.reason : data.linked === true ? "linked" : null;
      }
      if (vinculo === "erro_vinculo" || vinculo === "not_authenticated") throw new Error("Não foi possível concluir o vínculo");
    } catch (erro: unknown) {
      diagnosticar("fn_portal_link_aluno", erro);
    }
    // O portal tenta vincular novamente ao carregar, inclusive após falha ou timeout.
  }
  if (social) {
    const provider = typeof user.app_metadata.provider === "string" ? user.app_metadata.provider : null;
    try {
      const { error } = await comPrazo(() => supabase.from("system_logs").insert({
        modulo: "auth", acao: "oauth_retorno", user_id: user.id,
        mensagem: `${rota} -> ${destino}`,
        payload: { rota_chegada: rota, destino, provider, vinculo, origem: "retornoLoginSocial" },
      }), limite);
      if (error) throw error;
    } catch (erro: unknown) {
      diagnosticar("oauth_retorno", erro);
    }
  }
  return destino;
}