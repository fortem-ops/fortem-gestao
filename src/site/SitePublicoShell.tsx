import { Suspense, useState } from "react";
import { Outlet } from "react-router-dom";
import { lazyWithReload } from "@/lib/lazyWithReload";
import { temRetornoOAuthPortal } from "@/lib/oauthPortalReturn";

/** Rede de segurança do login social: só baixa o código de sessão se houver retorno OAuth pendente. */
const RetornoOAuthPublico = lazyWithReload(() => import("@/components/portal/RetornoOAuthPublico"));

/** Páginas institucionais (home etc.): sem providers do sistema, para o pacote inicial ficar leve. */
export function SitePublicoShell() {
  const [retorno] = useState(temRetornoOAuthPortal);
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
