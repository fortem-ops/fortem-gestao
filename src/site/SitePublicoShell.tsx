import { Suspense, useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { lazyWithReload } from "@/lib/lazyWithReload";
import { deveCarregarRetornoPublico } from "@/lib/oauthPortalReturn";

/** Sessão sob demanda: visitantes sem sessão nem sinal OAuth continuam com a home leve. */
const RetornoOAuthPublico = lazyWithReload(() => import("@/components/portal/RetornoOAuthPublico"));

/** Páginas institucionais (home etc.): sem providers do sistema, para o pacote inicial ficar leve. */
export function SitePublicoShell() {
  const { pathname, search, hash } = useLocation();
  const [, atualizar] = useState(0);
  useEffect(() => {
    const conferir = () => atualizar((n) => n + 1);
    window.addEventListener("storage", conferir);
    window.addEventListener("focus", conferir);
    return () => {
      window.removeEventListener("storage", conferir);
      window.removeEventListener("focus", conferir);
    };
  }, []);
  const retorno = deveCarregarRetornoPublico(pathname, search, hash);
  return (
    <>
      {retorno && (
        <Suspense fallback={null}>
          <RetornoOAuthPublico />
        </Suspense>
      )}
      <Outlet />
    </>
  );
}
