import { Badge } from "@/components/ui/badge";
import { dataCurta } from "@/lib/suporteEquipe";
import { useConversasSuporte, type ConversaListada, type EscopoConversas } from "./useSuporteChat";

interface Props {
  ehAdmin: boolean;
  escopo: EscopoConversas;
  onEscopo: (e: EscopoConversas) => void;
  onAbrir: (c: ConversaListada, somenteLeitura: boolean) => void;
}

export function SuporteListaConversas({ ehAdmin, escopo, onEscopo, onAbrir }: Props) {
  const efetivo: EscopoConversas = ehAdmin ? escopo : "minhas";
  const { data: conversas = [], isLoading, isError } = useConversasSuporte(efetivo, true);

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {ehAdmin && (
        <div role="tablist" aria-label="Conversas" className="flex gap-1 p-2 border-b border-border">
          {(["minhas", "equipe"] as const).map((e) => (
            <button
              key={e}
              role="tab"
              type="button"
              aria-selected={efetivo === e}
              onClick={() => onEscopo(e)}
              className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                efetivo === e ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              {e === "minhas" ? "Minhas" : "Da equipe"}
            </button>
          ))}
        </div>
      )}
      <div className="flex-1 overflow-y-auto">
        {isLoading && <p className="p-4 text-sm text-muted-foreground">Carregando conversas…</p>}
        {isError && <p className="p-4 text-sm text-destructive">Não foi possível carregar as conversas.</p>}
        {!isLoading && !isError && conversas.length === 0 && (
          <p className="p-4 text-sm text-muted-foreground">
            {efetivo === "minhas" ? "Você ainda não tem conversas com o Suporte." : "Ninguém da equipe conversou com o Suporte ainda."}
          </p>
        )}
        <ul className="divide-y divide-border">
          {conversas.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => onAbrir(c, efetivo === "equipe")}
                className="w-full text-left px-4 py-3 hover:bg-muted/60 focus-visible:outline-none focus-visible:bg-muted/60"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-medium text-foreground line-clamp-2">{c.titulo}</span>
                  <Badge variant={c.status === "aberta" ? "default" : "secondary"} className="shrink-0">
                    {c.status === "aberta" ? "Aberta" : "Encerrada"}
                  </Badge>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  {c.autor_nome ? `${c.autor_nome} · ` : ""}{dataCurta(c.atualizada_em)}
                </div>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
