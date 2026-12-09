import { useState } from "react";
import { History, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { mensagemErro, type StatusConversa } from "@/lib/suporteEquipe";
import { SuporteConversa } from "./SuporteConversa";
import { SuporteListaConversas } from "./SuporteListaConversas";
import { useAcaoSuporte, type EscopoConversas } from "./useSuporteChat";

interface Aberta {
  id: string | null;
  status: StatusConversa;
  somenteLeitura: boolean;
  autorNome: string | null;
}
const NOVA: Aberta = { id: null, status: "aberta", somenteLeitura: false, autorNome: null };

interface Props {
  ehAdmin: boolean;
  onFechar: () => void;
}

/** Painel flutuante no computador; tela cheia no celular. Fica abaixo de diálogos (z-40). */
export function SuporteJanela({ ehAdmin, onFechar }: Props) {
  const [vista, setVista] = useState<"conversa" | "lista">("conversa");
  const [escopo, setEscopo] = useState<EscopoConversas>("minhas");
  const [aberta, setAberta] = useState<Aberta>(NOVA);
  const [erro, setErro] = useState<string | null>(null);
  const acao = useAcaoSuporte();

  const podeEncerrar = vista === "conversa" && !!aberta.id && !aberta.somenteLeitura && aberta.status === "aberta";

  return (
    <section
      role="dialog"
      aria-label="Suporte"
      className="fixed z-40 inset-0 sm:inset-auto sm:bottom-20 sm:right-4 sm:w-[380px] sm:h-[560px] sm:max-h-[calc(100vh-6rem)] flex flex-col bg-card text-card-foreground border border-border sm:rounded-xl shadow-2xl overflow-hidden"
    >
      <header className="flex items-center gap-1 px-3 h-12 shrink-0 border-b border-border bg-primary text-primary-foreground pt-[env(safe-area-inset-top)] box-content">
        <h2 className="flex-1 text-sm font-semibold font-heading">Suporte</h2>
        <Button
          size="sm" variant="ghost" className="h-8 px-2 text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
          onClick={() => setVista(vista === "lista" ? "conversa" : "lista")}
        >
          <History className="h-4 w-4 mr-1" />{vista === "lista" ? "Voltar" : "Conversas"}
        </Button>
        <Button
          size="icon" variant="ghost" aria-label="Nova conversa" title="Nova conversa"
          className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
          onClick={() => { setAberta(NOVA); setVista("conversa"); setErro(null); }}
        >
          <Plus className="h-4 w-4" />
        </Button>
        <Button
          size="icon" variant="ghost" aria-label="Fechar Suporte"
          className="h-8 w-8 text-primary-foreground hover:bg-primary-foreground/15 hover:text-primary-foreground"
          onClick={onFechar}
        >
          <X className="h-4 w-4" />
        </Button>
      </header>

      {podeEncerrar && (
        <div className="flex items-center justify-end px-3 py-1 border-b border-border">
          <Button
            size="sm" variant="ghost" className="h-7 text-xs" disabled={acao.isPending}
            onClick={async () => {
              const r = await acao.mutateAsync({ acao: "encerrar", conversa_id: aberta.id! });
              if (r.erro) setErro(mensagemErro(r.erro)); else setAberta({ ...aberta, status: "encerrada" });
            }}
          >
            Encerrar conversa
          </Button>
        </div>
      )}
      {erro && <p role="alert" className="px-3 py-1 text-xs text-destructive">{erro}</p>}

      {vista === "lista" ? (
        <SuporteListaConversas
          ehAdmin={ehAdmin}
          escopo={escopo}
          onEscopo={setEscopo}
          onAbrir={(c, somenteLeitura) => {
            setAberta({ id: c.id, status: c.status, somenteLeitura, autorNome: c.autor_nome });
            setVista("conversa");
            setErro(null);
          }}
        />
      ) : (
        <SuporteConversa
          conversaId={aberta.id}
          status={aberta.status}
          somenteLeitura={aberta.somenteLeitura}
          autorNome={aberta.autorNome}
          onConversa={(id, status) => setAberta((a) => ({ ...a, id, status }))}
        />
      )}
    </section>
  );
}
