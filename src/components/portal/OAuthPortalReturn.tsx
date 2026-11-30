import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { checarPapelEquipe } from "@/lib/authAccess";
import { consumirRetornoOAuthPortal } from "@/lib/oauthPortalReturn";
import { registrarDiag } from "@/lib/diagnosticoApp";
import { supabase } from "@/integrations/supabase/client";

/**
 * Após retorno de login social (Google/Apple) em redirect_uri = window.location.origin,
 * leva o aluno direto para /portal e equipe para /equipe, inclusive no app instalado (PWA).
 */
export function OAuthPortalReturn() {
  const { user, isReady } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isReady || !user) return;
    if (!consumirRetornoOAuthPortal()) return;
    let cancelado = false;
    checarPapelEquipe(user.id).then((r) => {
      if (cancelado || r.status === "erro") return;
      const para = r.status === "equipe" ? "/equipe" : "/portal";
      registrarDiag({
        tipo: "redirecionamento",
        origem: "OAuthPortalReturn",
        de: pathname,
        para,
        motivo: r.status,
      });
      if (pathname !== "/portal/login") {
        const provider = typeof user.app_metadata?.provider === "string" ? user.app_metadata.provider : null;
        void supabase.from("system_logs").insert({
          modulo: "auth",
          acao: "oauth_retorno",
          user_id: user.id,
          mensagem: `${pathname} -> ${para}`,
          payload: { rota_chegada: pathname, destino: para, origem: "OAuthPortalReturn", provider },
        });
      }
      navigate(para, { replace: true });
    });
    return () => {
      cancelado = true;
    };
  }, [isReady, user, pathname, navigate]);

  return null;
}