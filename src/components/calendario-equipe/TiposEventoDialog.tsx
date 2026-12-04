import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { tipoDe } from "@/lib/calendarioEquipe";
import { mensagemErro, type TipoEvento } from "@/lib/equipeEventos";

type CorServico = Database["public"]["Tables"]["equipe_servico_cores"]["Row"];
interface Props { open: boolean; onOpenChange: (o: boolean) => void; tipos: TipoEvento[]; cores: CorServico[] }

function LinhaTipo({ t, onSalvo }: { t: TipoEvento; onSalvo: () => void }) {
  const [nome, setNome] = useState(t.nome);
  const [cor, setCor] = useState(t.cor);
  const [dur, setDur] = useState(String(t.duracao_padrao_min));
  const salvar = async (extra: Partial<TipoEvento> = {}) => {
    const { error } = await supabase.from("equipe_evento_tipos").update({ nome: nome.trim(), cor, duracao_padrao_min: Number(dur) || 60, ...extra }).eq("id", t.id);
    if (error) toast.error(mensagemErro(error)); else { toast.success("Tipo salvo."); onSalvo(); }
  };
  const mudou = nome.trim() !== t.nome || cor.toUpperCase() !== t.cor.toUpperCase() || Number(dur) !== t.duracao_padrao_min;
  return (
    <div className={`grid grid-cols-[36px_minmax(0,1fr)_80px_auto] items-center gap-2 rounded-md border border-border p-2 ${t.ativo ? "" : "opacity-60"}`}>
      <input type="color" value={cor} onChange={(e) => setCor(e.target.value.toUpperCase())} aria-label={`Cor de ${t.nome}`} className="h-8 w-8 cursor-pointer rounded border-0 bg-transparent" />
      <div className="flex items-center gap-2">
        <Input value={nome} onChange={(e) => setNome(e.target.value)} disabled={t.sistema} className="h-8" aria-label="Nome do tipo" />
        {t.sistema && <Badge variant="outline" className="shrink-0">Padrão</Badge>}
      </div>
      <Input type="number" min={5} max={480} step={5} value={dur} onChange={(e) => setDur(e.target.value)} className="h-8" aria-label="Duração padrão (min)" />
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-1 text-xs"><Switch checked={t.permite_notas} onCheckedChange={(v) => salvar({ permite_notas: v })} aria-label="Permite notas" />Notas</label>
        <label className="flex items-center gap-1 text-xs"><Switch checked={t.ativo} onCheckedChange={(v) => salvar({ ativo: v })} aria-label="Ativo" />Ativo</label>
        <Button size="sm" className="h-8" disabled={!mudou} onClick={() => salvar()}>Salvar</Button>
      </div>
    </div>
  );
}

function LinhaCor({ c, onSalvar }: { c: CorServico; onSalvar: (a: string, cor: string) => Promise<void> }) {
  const [cor, setCor] = useState(c.cor);
  return (
    <div className="flex items-center gap-3 rounded-md border border-border p-2 text-sm">
      <input type="color" value={cor} onChange={(e) => setCor(e.target.value.toUpperCase())} aria-label={`Cor de ${tipoDe(c.atividade).rotulo}`} className="h-8 w-8 cursor-pointer rounded border-0 bg-transparent" />
      <span className="flex-1">{tipoDe(c.atividade).rotulo}</span>
      <Button size="sm" className="h-8" disabled={cor.toUpperCase() === c.cor.toUpperCase()} onClick={() => onSalvar(c.atividade, cor)}>Salvar</Button>
    </div>
  );
}

export function TiposEventoDialog({ open, onOpenChange, tipos, cores }: Props) {
  const qc = useQueryClient();
  const recarregar = () => { void qc.invalidateQueries({ queryKey: ["eq-tipos"] }); void qc.invalidateQueries({ queryKey: ["eq-cores"] }); void qc.invalidateQueries({ queryKey: ["calendario-equipe"] }); };
  const [nome, setNome] = useState("");
  const [cor, setCor] = useState("#0EA5E9");
  const [dur, setDur] = useState("60");
  const criar = async () => {
    if (nome.trim().length < 2) { toast.error("Informe o nome do tipo."); return; }
    const { error } = await supabase.from("equipe_evento_tipos").insert({ nome: nome.trim(), cor, duracao_padrao_min: Number(dur) || 60 });
    if (error) { toast.error(mensagemErro(error, "Não foi possível criar o tipo.")); return; }
    setNome(""); toast.success("Tipo criado."); recarregar();
  };
  const salvarCor = async (atividade: string, c: string) => {
    const { error } = await supabase.from("equipe_servico_cores").update({ cor: c }).eq("atividade", atividade);
    if (error) toast.error(mensagemErro(error)); else recarregar();
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle className="font-heading">Tipos de evento</DialogTitle></DialogHeader>
        <section className="space-y-2">
          <p className="text-xs text-muted-foreground">Cor · nome · duração padrão (min). Desativar não apaga eventos antigos.</p>
          {tipos.map((t) => <LinhaTipo key={`${t.id}-${t.updated_at}`} t={t} onSalvo={recarregar} />)}
          <div className="grid grid-cols-[36px_minmax(0,1fr)_80px_auto] items-center gap-2 rounded-md border border-dashed border-border p-2">
            <input type="color" value={cor} onChange={(e) => setCor(e.target.value.toUpperCase())} aria-label="Cor do novo tipo" className="h-8 w-8 cursor-pointer rounded border-0 bg-transparent" />
            <Input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Gravação de conteúdo" className="h-8" aria-label="Nome do novo tipo" />
            <Input type="number" min={5} max={480} step={5} value={dur} onChange={(e) => setDur(e.target.value)} className="h-8" aria-label="Duração do novo tipo" />
            <Button size="sm" className="h-8" onClick={criar}>Criar tipo</Button>
          </div>
        </section>
        <section className="space-y-2 border-t border-border pt-4">
          <h3 className="font-heading text-sm font-semibold">Agenda de Serviços</h3>
          <p className="text-xs text-muted-foreground">Somente consulta e cor no calendário. Os serviços continuam sendo agendados na Agenda de Serviços.</p>
          {cores.map((c) => <LinhaCor key={c.atividade} c={c} onSalvar={salvarCor} />)}
        </section>
      </DialogContent>
    </Dialog>
  );
}
