import { useState } from "react";
import { MessageCircleQuestion, X } from "lucide-react";

import { useNotifChat } from "@/contexts/NotifChatContext";
import { useUserRoles } from "@/hooks/useUserRoles";
import { CHAVE_RECOLHIDO, posicaoBalao } from "@/lib/suporteEquipe";
import { SuporteJanela } from "./SuporteJanela";
import { useEhEquipeSuporte } from "./useSuporteChat";

function lerRecolhido(): boolean {
  try { return localStorage.getItem(CHAVE_RECOLHIDO) === "1"; } catch { return false; }
}

/**
 * Balão "Suporte" das telas da equipe (montado só no AppLayout, nunca no portal nem no site).
 * Fica em z-40, abaixo de diálogos e gavetas (z-50), para não cobrir "Salvar".
 */
export function SuporteBalao() {
  const { data: ehEquipe } = useEhEquipeSuporte();
  const { data: papeis } = useUserRoles();
  const { openChats } = useNotifChat();
  const [aberto, setAberto] = useState(false);
  const [recolhido, setRecolhido] = useState(lerRecolhido);

  if (!ehEquipe) return null;

  function recolher(valor: boolean) {
    setRecolhido(valor);
    try { localStorage.setItem(CHAVE_RECOLHIDO, valor ? "1" : "0"); } catch { /* armazenamento bloqueado: vale só nesta sessão */ }
  }

  if (aberto) return <SuporteJanela ehAdmin={!!papeis?.isAdmin} onFechar={() => setAberto(false)} />;

  const pos = posicaoBalao(openChats.length);

  if (recolhido) {
    return (
      <button
        type="button"
        aria-label="Mostrar Suporte"
        onClick={() => recolher(false)}
        className={`fixed z-40 right-0 bottom-28 rounded-l-md bg-primary text-primary-foreground px-1 py-3 text-[11px] font-semibold shadow-lg [writing-mode:vertical-rl] ${pos.escondeNoCelular ? "max-sm:hidden" : ""}`}
      >
        Suporte
      </button>
    );
  }

  return (
    <div
      data-testid="suporte-balao"
      className={`fixed z-40 bottom-[calc(1rem+env(safe-area-inset-bottom))] flex items-center transition-[right] ${pos.escondeNoCelular ? "max-sm:hidden" : ""}`}
      style={{ right: pos.direitaPx }}
    >
      <button
        type="button"
        onClick={() => setAberto(true)}
        aria-label="Abrir Suporte"
        className="group inline-flex items-center gap-2 h-12 min-w-12 justify-center rounded-full bg-primary text-primary-foreground shadow-lg px-3 sm:px-4 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
      >
        <MessageCircleQuestion className="h-5 w-5" />
        <span className="hidden sm:inline text-sm font-semibold">Suporte</span>
      </button>
      <button
        type="button"
        aria-label="Recolher Suporte"
        title="Recolher"
        onClick={() => recolher(true)}
        className="absolute -top-2 -right-1 h-5 w-5 rounded-full bg-card text-muted-foreground border border-border shadow flex items-center justify-center hover:text-foreground"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}
