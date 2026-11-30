import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { CartProvider } from "@/hooks/useCartLoja";
import { DiagnosticoSessao } from "@/components/DiagnosticoSessao";
import { OAuthPortalReturn } from "@/components/portal/OAuthPortalReturn";
import { Skeleton } from "@/components/ui/skeleton";

const Carregando = () => (
  <div className="space-y-4 p-2">
    <Skeleton className="h-8 w-48" />
    <Skeleton className="h-64 w-full" />
  </div>
);

/** Providers do sistema (equipe, portal, loja e páginas com login). Carregado sob demanda, fora da home pública. */
export default function SistemaShell() {
  return (
    <AuthProvider>
      <DiagnosticoSessao />
      <OAuthPortalReturn />
      <CartProvider>
        <Suspense fallback={<Carregando />}>
          <Outlet />
        </Suspense>
      </CartProvider>
    </AuthProvider>
  );
}
