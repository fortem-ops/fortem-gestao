import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { detectarAcessoApp } from "./acessoApp";

export function useRegistroAcessoApp(alunoId?: string, equipe?: boolean) {
  useEffect(() => {
    if (!alunoId || equipe) return;
    const registrar = () => {
      if (document.visibilityState !== "visible") return;
      const nav = navigator as Navigator & { standalone?: boolean };
      const acesso = detectarAcessoApp(nav.userAgent, window.matchMedia("(display-mode: standalone)").matches, nav.standalone);
      void supabase.rpc("fn_portal_registrar_acesso_app", acesso).then(({ error }) => {
        if (error) console.warn("Não foi possível registrar o modo de acesso ao portal.");
      });
    };
    registrar();
    window.addEventListener("pageshow", registrar);
    document.addEventListener("visibilitychange", registrar);
    return () => {
      window.removeEventListener("pageshow", registrar);
      document.removeEventListener("visibilitychange", registrar);
    };
  }, [alunoId, equipe]);
}