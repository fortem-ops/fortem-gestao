import { useState } from "react";
import { CalendarPlus, ChevronDown, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { usePortalCalendario } from "@/hooks/usePortalCalendario";

export function PortalCalendario({ configuracoes = false }: { configuracoes?: boolean }) {
  const calendario = usePortalCalendario();
  const [aberto, setAberto] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [renovar, setRenovar] = useState(false);
  const integrado = !!calendario.data?.integrado_em;
  if (!configuracoes && integrado) return null;

  const alterar = async (acao: "confirmar" | "renovar") => {
    try {
      await calendario.alterar.mutateAsync(acao);
      setRenovar(false);
      toast.success(acao === "renovar" ? "Novo link gerado. O anterior foi invalidado." : "Integração confirmada.");
    } catch {
      toast.error("Não foi possível atualizar o calendário. Tente novamente.");
    }
  };
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(calendario.feedHttpsUrl);
      setCopiado(true);
      toast.success("Link copiado");
    } catch { toast.error("Não foi possível copiar"); }
  };

  return (
    <section className="border border-border bg-card" aria-label="Calendário do celular">
      <Button variant="ghost" className="h-auto min-h-16 w-full justify-between gap-3 whitespace-normal rounded-none p-4 text-left" aria-expanded={aberto} onClick={() => setAberto(!aberto)}>
        <span className="flex items-center gap-3"><CalendarPlus className="h-5 w-5 shrink-0 text-primary" /><span>
          <span className="block text-sm font-bold">{configuracoes ? "Calendário do celular" : "Integrar com calendário do celular"}</span>
          {configuracoes && <span className="block text-xs font-normal text-muted-foreground">{integrado ? "Integrado" : "Não integrado"}</span>}
        </span></span>
        <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground ${aberto ? "rotate-180" : ""}`} />
      </Button>
      {aberto && <div className="space-y-3 border-t border-border p-4">
        <p className="text-xs text-muted-foreground">Seus treinos e serviços aparecem automaticamente no seu calendário.</p>
        {calendario.isError ? <div className="space-y-2"><p className="text-xs text-destructive">Não foi possível gerar o link do calendário.</p><Button variant="outline" onClick={() => void calendario.refetch()}>Tentar novamente</Button></div> :
          <div className="flex min-w-0 items-center gap-2 border border-border bg-background px-3 py-2">
            <p className="min-w-0 flex-1 truncate font-mono text-xs text-muted-foreground">{calendario.feedHttpsUrl || "Gerando link…"}</p>
            <Button variant="ghost" size="icon" aria-label="Copiar link" title="Copiar link" disabled={!calendario.feedHttpsUrl} onClick={() => void copiar()}>{copiado ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}</Button>
          </div>}
        {calendario.feedWebcalUrl && <>
          <Button asChild variant="outline" className="min-h-11 w-full whitespace-normal rounded-none"><a href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(calendario.feedWebcalUrl)}`} target="_blank" rel="noopener noreferrer"><CalendarPlus className="mr-2 h-4 w-4" />Adicionar ao Google Agenda</a></Button>
          <Button asChild variant="outline" className="min-h-11 w-full whitespace-normal rounded-none"><a href={calendario.feedWebcalUrl}><CalendarPlus className="mr-2 h-4 w-4" />Abrir no Calendário do iPhone</a></Button>
        </>}
        <div className="space-y-2 text-xs text-muted-foreground">
          <div><p className="font-semibold text-foreground">Google Calendar</p><p>Toque em Adicionar ao Google Agenda e confirme. Depois, no app Google Agenda, abra Configurações, toque na agenda FORTEM e ative Sincronizar. Se o botão não funcionar, abra calendar.google.com (no navegador, use 'Versão para computador'), vá em Outras agendas (+), toque em Do URL e cole o link.</p></div>
          <div><p className="font-semibold text-foreground">iPhone</p><p>Toque em Abrir no Calendário do iPhone, ou copie o link e cole em Ajustes → Calendário → Contas → Adicionar Conta → Outra → Calendário por Assinatura.</p></div>
        </div>
        <p className="text-xs text-muted-foreground">No Google Agenda, novos treinos podem levar algumas horas para aparecer. No iPhone a atualização é mais rápida.</p>
        <p className="text-xs text-muted-foreground">O link é pessoal — não compartilhe.</p>
        {!integrado && <Button className="min-h-11 w-full rounded-none" disabled={calendario.alterar.isPending || !calendario.data} onClick={() => void alterar("confirmar")}>Já integrei</Button>}
        {configuracoes && <Button variant="outline" className="min-h-11 w-full rounded-none" disabled={calendario.alterar.isPending || !calendario.data} onClick={() => setRenovar(true)}>Gerar novo link</Button>}
      </div>}
      <Dialog open={renovar} onOpenChange={setRenovar}><DialogContent><DialogHeader><DialogTitle>Gerar novo link?</DialogTitle><DialogDescription>O link anterior deixará de atualizar o calendário. Remova a assinatura antiga no aplicativo de calendário. Para integrar novamente, use o novo link.</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setRenovar(false)}>Cancelar</Button><Button disabled={calendario.alterar.isPending} onClick={() => void alterar("renovar")}>Gerar novo link</Button></DialogFooter></DialogContent></Dialog>
    </section>
  );
}