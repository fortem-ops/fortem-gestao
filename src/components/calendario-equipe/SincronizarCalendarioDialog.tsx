import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { lerEstadoLink, lerLinksAtivos, urlsAssinatura } from "@/lib/calendarioEquipeIcs";

interface Props { open: boolean; onOpenChange: (o: boolean) => void; isAdmin: boolean }
type Acao = "consultar" | "gerar" | "desativar";
const fmt = (d: string | null) => (d ? new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }) : "nunca");

function LinksAtivosAdmin() {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["equipe-calendario-links-admin"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("fn_equipe_calendario_admin", { p_acao: "listar" });
      if (error) throw error;
      return lerLinksAtivos(data);
    },
  });
  const revogar = async (id: string, nome: string) => {
    if (!window.confirm(`Revogar o link de ${nome}? O calendário dele para de atualizar.`)) return;
    const { error } = await supabase.rpc("fn_equipe_calendario_admin", { p_acao: "revogar", p_user: id });
    if (error) toast.error("Não foi possível revogar."); else { toast.success("Link revogado."); void qc.invalidateQueries({ queryKey: ["equipe-calendario-links-admin"] }); }
  };
  return (
    <div className="space-y-2 border-t border-border pt-4">
      <h3 className="font-heading text-sm font-semibold">Links ativos da equipe</h3>
      {q.isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : (q.data ?? []).length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum funcionário com link ativo.</p>
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {(q.data ?? []).map((l) => (
            <li key={l.user_id} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">{l.nome}</p>
                <p className="text-xs text-muted-foreground">Desde {fmt(l.criado_em)} · último acesso {fmt(l.ultimo_acesso_em)}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => void revogar(l.user_id, l.nome)}>Revogar</Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SincronizarCalendarioDialog({ open, onOpenChange, isAdmin }: Props) {
  const qc = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const estado = useQuery({
    queryKey: ["equipe-calendario-link"],
    enabled: open,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("fn_equipe_calendario_link", { p_acao: "consultar" });
      if (error) throw error;
      return lerEstadoLink(data);
    },
  });
  const executar = async (acao: Acao) => {
    setOcupado(true);
    const { data, error } = await supabase.rpc("fn_equipe_calendario_link", { p_acao: acao });
    setOcupado(false);
    if (error) { toast.error("Não foi possível atualizar o link."); return; }
    const e = lerEstadoLink(data);
    setToken(e.token);
    qc.setQueryData(["equipe-calendario-link"], e);
    if (isAdmin) void qc.invalidateQueries({ queryKey: ["equipe-calendario-links-admin"] });
    toast.success(acao === "desativar" ? "Sincronização desativada." : "Novo link gerado.");
  };
  const gerarNovo = () => {
    if (estado.data?.ativo && !window.confirm("O link anterior para de funcionar agora. Gerar um novo?")) return;
    void executar("gerar");
  };
  const urls = token ? urlsAssinatura(import.meta.env.VITE_SUPABASE_URL as string, token) : null;
  const copiar = async () => {
    if (!urls) return;
    try { await navigator.clipboard.writeText(urls.https); toast.success("Link copiado."); } catch { toast.error("Não foi possível copiar."); }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setToken(null); }}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Sincronizar com meu calendário</DialogTitle>
          <DialogDescription>
            Só leitura: seus compromissos aparecem no Google Agenda ou no iPhone, mas mudanças feitas lá não voltam para o software.
            O Google pode levar algumas horas para atualizar.
          </DialogDescription>
        </DialogHeader>

        {estado.isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : urls ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Guarde este link: por segurança ele só aparece agora. Não compartilhe.</p>
            <div className="flex gap-2">
              <Input readOnly value={urls.https} aria-label="Link do calendário" onFocus={(e) => e.currentTarget.select()} />
              <Button variant="outline" size="icon" aria-label="Copiar link" onClick={() => void copiar()}><Copy className="h-4 w-4" /></Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild size="sm"><a href={urls.google} target="_blank" rel="noopener noreferrer">Adicionar ao Google Agenda</a></Button>
              <Button asChild size="sm" variant="outline"><a href={urls.webcal}>Adicionar ao iPhone (webcal)</a></Button>
            </div>
          </div>
        ) : estado.data?.ativo ? (
          <p className="text-sm">Link ativo desde {fmt(estado.data.criado_em)} · último acesso {fmt(estado.data.ultimo_acesso_em)}.
            Para ver o link de novo, gere um novo (o atual deixa de funcionar).</p>
        ) : (
          <p className="text-sm text-muted-foreground">Você ainda não tem link ativo.</p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant={urls ? "outline" : "default"} disabled={ocupado} onClick={gerarNovo}>
            {estado.data?.ativo ? "Gerar novo link" : "Gerar link"}
          </Button>
          {estado.data?.ativo && (
            <Button size="sm" variant="ghost" disabled={ocupado} onClick={() => void executar("desativar")}>Desativar</Button>
          )}
        </div>

        {isAdmin && <LinksAtivosAdmin />}
      </DialogContent>
    </Dialog>
  );
}
