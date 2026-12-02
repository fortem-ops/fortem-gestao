import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { concluirRetornoSocial, detectarRetornoSocial, estaStandalone, retornoSocialConcluido } from "@/lib/oauthPortalReturn";
import { prepararDestinoLogin } from "@/lib/retornoLoginSocial";
import { registrarDiag } from "@/lib/diagnosticoApp";

/**
 * Rede de segurança da raiz: OAuth por URL/flag/login recente ou abertura standalone do aluno.
 * A tela /portal/login usa a mesma operação, sem disputar o redirecionamento com esta rede.
 */
export function OAuthPortalReturn() {
  const { user, isReady } = useAuth();
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (pathname !== "/" || !isReady || !user) return;
    const provider = typeof user.app_metadata.provider === "string" ? user.app_metadata.provider : undefined;
    const social = detectarRetornoSocial({ search, hash, provider, ultimoLogin: user.last_sign_in_at }) &&
      !retornoSocialConcluido(user.id, user.last_sign_in_at);
    if (!social && !estaStandalone()) return;
    let cancelado = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tentar = async (tentativa = 0) => {
      try {
        const para = await prepararDestinoLogin({ user, rota: pathname, social, somenteAlunoStandalone: !social });
        if (cancelado || !para) return;
        if (social) concluirRetornoSocial(user.id, user.last_sign_in_at);
        registrarDiag({ tipo: "redirecionamento", origem: "OAuthPortalReturn", de: pathname, para, motivo: social ? "oauth" : "aluno_standalone" });
        navigate(para, { replace: true });
      } catch {
        if (!cancelado && tentativa < 2) timer = setTimeout(() => { void tentar(tentativa + 1); }, 1500 * (tentativa + 1));
      }
    };
    const retomar = () => { void tentar(); };
    window.addEventListener("online", retomar);
    window.addEventListener("focus", retomar);
    void tentar();
    return () => {
      cancelado = true;
      clearTimeout(timer);
      window.removeEventListener("online", retomar);
      window.removeEventListener("focus", retomar);
    };
  }, [isReady, user, pathname, search, hash, navigate]);

  return null;
}