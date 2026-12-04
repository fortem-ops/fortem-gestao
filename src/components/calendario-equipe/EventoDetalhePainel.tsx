import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarClock, CheckCircle2, ListTodo, MapPin, Pencil, Trash2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { horaCurta } from "@/lib/calendarioEquipe";
import { mensagemErro, type Escopo, type PessoaEquipe, type TipoEvento } from "@/lib/equipeEventos";
import type { EventoEdicao } from "./NovoEventoDialog";

interface Props {
  eventoId: string | null;
  onClose: () => void;
  onAbrirEvento: (id: string) => void;
  onEditar: (e: EventoEdicao) => void;
  podeGerir: boolean;
  tipos: TipoEvento[];
  pessoas: PessoaEquipe[];
  nomes: Record<string, string>;
}
const STATUS: Record<string, string> = { agendado: "Agendado", realizado: "Realizado", cancelado: "Cancelado" };
const dataLonga = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" });
const dataCurta = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

export function EventoDetalhePainel({ eventoId, onClose, onAbrirEvento, onEditar, podeGerir, tipos, pessoas, nomes }: Props) {
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ["eq-evento", eventoId],
    enabled: !!eventoId,
    queryFn: async () => {
      const id = eventoId as string;
      const [ev, pa, no, co, an] = await Promise.all([
        supabase.from("equipe_eventos").select("*").eq("id", id).maybeSingle(),
        supabase.from("equipe_evento_participantes").select("user_id").eq("evento_id", id),
        supabase.from("equipe_evento_notas").select("*").eq("evento_id", id).maybeSingle(),
        supabase.from("equipe_evento_combinados").select("*").eq("evento_id", id).order("created_at"),
        supabase.rpc("fn_equipe_conversas_anteriores", { p_evento: id }),
      ]);
      const erro = ev.error ?? pa.error ?? no.error ?? co.error ?? an.error;
      if (erro) throw erro;
      return { evento: ev.data, participantes: (pa.data ?? []).map((r) => r.user_id), nota: no.data, combinados: co.data ?? [], anteriores: an.data ?? [] };
    },
  });
  const atualizar = () => {
    void qc.invalidateQueries({ queryKey: ["eq-evento", eventoId] });
    void qc.invalidateQueries({ queryKey: ["calendario-equipe"] });
  };

  const ev = q.data?.evento ?? null;
  const tipo = tipos.find((t) => t.id === ev?.tipo_id);
  const cancelado = ev?.status === "cancelado";
  const notasPermitidas = tipo?.permite_notas ?? true;

  // Notas: salvamento automático (1 s após parar de digitar)
  const [texto, setTexto] = useState("");
  const [salvandoNota, setSalvandoNota] = useState<"" | "salvando" | "salvo" | "erro">("");
  const carregado = useRef<string | null>(null);
  useEffect(() => {
    if (q.data && carregado.current !== eventoId) { setTexto(q.data.nota?.texto ?? ""); carregado.current = eventoId; setSalvandoNota(""); }
  }, [q.data, eventoId]);
  useEffect(() => {
    if (!eventoId || carregado.current !== eventoId || cancelado || !notasPermitidas) return;
    if (texto === (q.data?.nota?.texto ?? "")) return;
    const t = setTimeout(async () => {
      setSalvandoNota("salvando");
      const { error } = await supabase.from("equipe_evento_notas").upsert({ evento_id: eventoId, texto }, { onConflict: "evento_id" });
      setSalvandoNota(error ? "erro" : "salvo");
      if (!error) void qc.invalidateQueries({ queryKey: ["eq-evento", eventoId] });
    }, 1000);
    return () => clearTimeout(t);
  }, [texto, eventoId, cancelado, notasPermitidas, q.data?.nota?.texto, qc]);

  // Combinados
  const [novo, setNovo] = useState("");
  const [resp, setResp] = useState<string>("");
  const [prazo, setPrazo] = useState("");
  const addCombinado = async () => {
    if (!eventoId || !novo.trim()) return;
    const { error } = await supabase.from("equipe_evento_combinados").insert({ evento_id: eventoId, texto: novo.trim(), responsavel_id: resp || null, prazo: prazo || null });
    if (error) { toast.error(mensagemErro(error)); return; }
    setNovo(""); setResp(""); setPrazo(""); atualizar();
  };
  const marcar = async (id: string, feito: boolean) => {
    const { error } = await supabase.from("equipe_evento_combinados").update({ feito }).eq("id", id);
    if (error) toast.error(mensagemErro(error)); else atualizar();
  };
  const removerCombinado = async (id: string) => {
    const { error } = await supabase.from("equipe_evento_combinados").delete().eq("id", id);
    if (error) toast.error(mensagemErro(error)); else atualizar();
  };
  const criarTarefa = async (id: string) => {
    const { error } = await supabase.rpc("fn_equipe_combinado_criar_tarefa", { p_combinado: id });
    if (error) { toast.error(mensagemErro(error, "Não foi possível criar a tarefa.")); return; }
    toast.success("Tarefa criada no módulo Tarefas.");
    atualizar();
  };

  // Status
  const [cancelando, setCancelando] = useState(false);
  const [escopoCancel, setEscopoCancel] = useState<Escopo>("este");
  const mudarStatus = async (status: "realizado" | "cancelado" | "agendado", escopo: Escopo = "este") => {
    if (!ev) return;
    const { error } = await supabase.rpc("fn_equipe_evento_status", { p_id: ev.id, p_status: status, p_escopo: escopo });
    if (error) { toast.error(mensagemErro(error)); return; }
    toast.success(status === "realizado" ? "Marcado como realizado." : status === "cancelado" ? "Evento cancelado." : "Evento reaberto.");
    atualizar();
  };

  const nome = (id: string | null) => (id ? nomes[id] ?? pessoas.find((p) => p.id === id)?.nome ?? "Pessoa" : "Sem responsável");
  const opcoesResp = q.data?.participantes ?? [];

  return (
    <Sheet open={!!eventoId} onOpenChange={(o) => { if (!o) onClose(); }}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        {!ev ? (
          <p className="p-6 text-sm text-muted-foreground">{q.isLoading ? "Carregando…" : "Evento não encontrado."}</p>
        ) : (
          <div className="space-y-5">
            <SheetHeader className="space-y-2 text-left">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: tipo?.cor ?? "#64748B" }} />{tipo?.nome ?? "Evento"}
                </span>
                <Badge variant={cancelado ? "destructive" : ev.status === "realizado" ? "default" : "secondary"}>{STATUS[ev.status] ?? ev.status}</Badge>
                {ev.serie_id && <Badge variant="outline">Série</Badge>}
              </div>
              <SheetTitle className={`font-heading text-xl ${cancelado ? "line-through opacity-70" : ""}`}>{ev.titulo}</SheetTitle>
              <p className="flex items-center gap-1.5 text-sm capitalize"><CalendarClock className="h-4 w-4" />{dataLonga(ev.inicio)} · {horaCurta(ev.inicio)}–{horaCurta(ev.fim)}</p>
              {ev.local && <p className="flex items-center gap-1.5 text-sm"><MapPin className="h-4 w-4" />{ev.local}</p>}
            </SheetHeader>

            {podeGerir && (
              <div className="flex flex-wrap gap-2">
                {ev.status === "agendado" && <Button size="sm" onClick={() => mudarStatus("realizado")}><CheckCircle2 className="mr-1.5 h-4 w-4" />Marcar como realizada</Button>}
                {ev.status !== "agendado" && <Button size="sm" variant="outline" onClick={() => mudarStatus("agendado")}>Reabrir</Button>}
                {!cancelado && <Button size="sm" variant="outline" onClick={() => onEditar({ evento: ev, participantes: q.data?.participantes ?? [] })}><CalendarClock className="mr-1.5 h-4 w-4" />Remarcar</Button>}
                {!cancelado && <Button size="sm" variant="outline" onClick={() => onEditar({ evento: ev, participantes: q.data?.participantes ?? [] })}><Pencil className="mr-1.5 h-4 w-4" />Editar</Button>}
                {!cancelado && <Button size="sm" variant="outline" className="text-destructive" onClick={() => { setEscopoCancel("este"); setCancelando(true); }}><XCircle className="mr-1.5 h-4 w-4" />Cancelar</Button>}
              </div>
            )}

            <section className="space-y-1.5">
              <h3 className="font-heading text-xs font-semibold uppercase tracking-wide text-muted-foreground">Participantes</h3>
              <div className="flex flex-wrap gap-1.5">{(q.data?.participantes ?? []).map((p) => <Badge key={p} variant="secondary">{nome(p)}</Badge>)}</div>
            </section>

            {ev.pauta && (
              <section className="space-y-1.5">
                <h3 className="font-heading text-xs font-semibold uppercase tracking-wide text-muted-foreground">Pauta</h3>
                <p className="whitespace-pre-wrap text-sm">{ev.pauta}</p>
              </section>
            )}

            {notasPermitidas && (
              <section className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading text-xs font-semibold uppercase tracking-wide text-muted-foreground">Notas</h3>
                  <span className="text-[11px] text-muted-foreground">
                    {salvandoNota === "salvando" ? "Salvando…" : salvandoNota === "erro" ? "Não foi possível salvar"
                      : q.data?.nota?.editado_por ? `Editado por ${nome(q.data.nota.editado_por)} em ${new Date(q.data.nota.editado_em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })}` : ""}
                  </span>
                </div>
                <Textarea aria-label="Notas" rows={5} value={texto} onChange={(e) => setTexto(e.target.value)} readOnly={cancelado}
                  placeholder={cancelado ? "Evento cancelado: notas só para leitura." : "Anote o que foi conversado…"} />
              </section>
            )}

            <section className="space-y-2">
              <h3 className="font-heading text-xs font-semibold uppercase tracking-wide text-muted-foreground">Combinados</h3>
              {(q.data?.combinados ?? []).map((c) => (
                <div key={c.id} className="flex items-start gap-2 rounded-md border border-border p-2 text-sm">
                  <Checkbox checked={c.feito} onCheckedChange={(v) => marcar(c.id, v === true)} aria-label={`Feito: ${c.texto}`} className="mt-0.5" />
                  <div className="min-w-0 flex-1">
                    <p className={c.feito ? "line-through opacity-70" : ""}>{c.texto}</p>
                    <p className="text-xs text-muted-foreground">{nome(c.responsavel_id)}{c.prazo ? ` · até ${c.prazo.split("-").reverse().join("/")}` : ""}</p>
                  </div>
                  {c.tarefa_id ? (
                    <Badge variant="outline" className="shrink-0"><ListTodo className="mr-1 h-3 w-3" />Tarefa criada</Badge>
                  ) : (
                    <Button size="sm" variant="outline" className="h-7 shrink-0 text-xs" disabled={!c.responsavel_id} title={c.responsavel_id ? undefined : "Escolha um responsável"} onClick={() => criarTarefa(c.id)}>
                      Criar tarefa no módulo Tarefas
                    </Button>
                  )}
                  {podeGerir && <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" aria-label="Remover combinado" onClick={() => removerCombinado(c.id)}><Trash2 className="h-3.5 w-3.5" /></Button>}
                </div>
              ))}
              <div className="grid gap-2 rounded-md border border-dashed border-border p-2">
                <Input value={novo} onChange={(e) => setNovo(e.target.value)} placeholder="Novo combinado" maxLength={300} className="h-8" />
                <div className="flex flex-wrap gap-2">
                  <Select value={resp} onValueChange={setResp}>
                    <SelectTrigger className="h-8 w-48" aria-label="Responsável"><SelectValue placeholder="Responsável" /></SelectTrigger>
                    <SelectContent>{opcoesResp.map((p) => <SelectItem key={p} value={p}>{nome(p)}</SelectItem>)}</SelectContent>
                  </Select>
                  <Input type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} className="h-8 w-40" aria-label="Prazo" />
                  <Button size="sm" className="h-8" onClick={addCombinado} disabled={!novo.trim()}>Adicionar</Button>
                </div>
              </div>
            </section>

            {(q.data?.anteriores.length ?? 0) > 0 && (
              <section className="space-y-1.5">
                <h3 className="font-heading text-xs font-semibold uppercase tracking-wide text-muted-foreground">Conversas anteriores com as mesmas pessoas</h3>
                <ul className="space-y-1">
                  {q.data?.anteriores.map((a) => (
                    <li key={a.id}>
                      <button type="button" className="text-left text-sm text-primary hover:underline" onClick={() => { carregado.current = null; onAbrirEvento(a.id); }}>
                        {dataCurta(a.inicio)} · {a.titulo}{a.tem_notas ? " · ver notas" : ""}
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </SheetContent>

      <AlertDialog open={cancelando} onOpenChange={setCancelando}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancelar evento?</AlertDialogTitle>
            <AlertDialogDescription>O evento sai do calendário e as notas ficam só para leitura.</AlertDialogDescription>
          </AlertDialogHeader>
          {ev?.serie_id && (
            <RadioGroup value={escopoCancel} onValueChange={(v) => setEscopoCancel(v as Escopo)} className="flex gap-4">
              <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="este" aria-label="Somente este" />Somente este</label>
              <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="proximos" aria-label="Este e os próximos" />Este e os próximos</label>
            </RadioGroup>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel>Voltar</AlertDialogCancel>
            <AlertDialogAction onClick={() => mudarStatus("cancelado", escopoCancel)}>Cancelar evento</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Sheet>
  );
}
