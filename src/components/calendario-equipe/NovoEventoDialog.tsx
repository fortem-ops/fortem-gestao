import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { horaCurta, emBrasilia, chaveDia } from "@/lib/calendarioEquipe";
import {
  ATALHOS, gerarOcorrencias, idsDoAtalho, isoBrasilia, mensagemErro, REPETICOES, somarMinutos,
  type Escopo, type EventoRow, type PessoaEquipe, type Repetir, type TipoEvento,
} from "@/lib/equipeEventos";

export interface EventoEdicao { evento: EventoRow; participantes: string[] }
interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  tipos: TipoEvento[];
  pessoas: PessoaEquipe[];
  dataInicial?: string;
  edicao?: EventoEdicao | null;
  criadorId?: string;
  onSaved: () => void;
}

function useDebounce<T>(v: T, ms: number): T {
  const [d, setD] = useState(v);
  useEffect(() => { const t = setTimeout(() => setD(v), ms); return () => clearTimeout(t); }, [v, ms]);
  return d;
}

export function NovoEventoDialog({ open, onOpenChange, tipos, pessoas, dataInicial, edicao, criadorId, onSaved }: Props) {
  const ativos = tipos.filter((t) => t.ativo || t.id === edicao?.evento.tipo_id);
  const [tipoId, setTipoId] = useState("");
  const [titulo, setTitulo] = useState("");
  const [data, setData] = useState("");
  const [ini, setIni] = useState("09:00");
  const [fim, setFim] = useState("10:00");
  const [repetir, setRepetir] = useState<Repetir>("nao");
  const [ate, setAte] = useState("");
  const [local, setLocal] = useState("");
  const [pauta, setPauta] = useState("");
  const [part, setPart] = useState<string[]>([]);
  const [busca, setBusca] = useState("");
  const [push, setPush] = useState(false);
  const [lembrete, setLembrete] = useState(false);
  const [escopo, setEscopo] = useState<Escopo>("este");
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!open) return;
    const e = edicao?.evento;
    if (e) {
      setTipoId(e.tipo_id); setTitulo(e.titulo); setData(chaveDia(emBrasilia(e.inicio)));
      setIni(horaCurta(e.inicio)); setFim(horaCurta(e.fim));
      setRepetir((e.serie_regra as Repetir | null) ?? "nao"); setAte(e.serie_ate ?? "");
      setLocal(e.local ?? ""); setPauta(e.pauta ?? ""); setPart(edicao.participantes);
      setPush(e.avisar_push); setLembrete(e.incluir_lembrete); setEscopo("este");
    } else {
      const t = ativos[0];
      setTipoId(t?.id ?? ""); setTitulo(t?.nome ?? ""); setData(dataInicial ?? chaveDia(emBrasilia(new Date())));
      setIni("09:00"); setFim(somarMinutos("09:00", t?.duracao_padrao_min ?? 60));
      const inicial = criadorId && pessoas.some((p) => p.id === criadorId) ? [criadorId] : [];
      setRepetir("nao"); setAte(""); setLocal(""); setPauta(""); setPart(inicial); setPush(false); setLembrete(false); setEscopo("este");
    }
    setBusca("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, edicao]);

  const tipo = tipos.find((t) => t.id === tipoId);
  const escolherTipo = (id: string) => {
    const novo = tipos.find((t) => t.id === id);
    const antigo = tipo;
    setTipoId(id);
    if (novo) {
      setFim(somarMinutos(ini, novo.duracao_padrao_min));
      if (!titulo.trim() || titulo === antigo?.nome) setTitulo(novo.nome);
    }
  };
  const mudarInicio = (h: string) => { setIni(h); setFim(somarMinutos(h, tipo?.duracao_padrao_min ?? 60)); };

  const emSerie = !!edicao?.evento.serie_id;
  const podeMudarRepeticao = !edicao || (emSerie ? escopo === "proximos" : true);
  const previa = useMemo(() => (data ? gerarOcorrencias(data, repetir, ate || null) : { datas: [], erro: null }), [data, repetir, ate]);

  const chaveConflito = useDebounce(JSON.stringify({ data, ini, fim, part }), 400);
  const conflitos = useQuery({
    queryKey: ["eq-conflitos", chaveConflito, edicao?.evento.id ?? null],
    enabled: open && !!data && part.length > 0 && fim > ini,
    queryFn: async () => {
      const { data: d, error } = await supabase.rpc("fn_equipe_evento_conflitos", {
        p_inicio: isoBrasilia(data, ini), p_fim: isoBrasilia(data, fim), p_participantes: part,
        ...(edicao ? { p_ignorar_evento: edicao.evento.id } : {}),
      });
      if (error) throw error;
      return d ?? [];
    },
  });
  const nome = (id: string) => pessoas.find((p) => p.id === id)?.nome ?? "Pessoa";

  const visiveis = pessoas.filter((p) => p.nome.toLowerCase().includes(busca.trim().toLowerCase()));
  const alternar = (id: string) => setPart((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id]));
  const aplicarAtalho = (ids: string[]) => setPart((l) => Array.from(new Set([...l, ...ids])));

  const erroForm = !tipoId ? "Escolha o tipo." : !titulo.trim() ? "Informe o título." : !data ? "Informe a data."
    : fim <= ini ? "O fim deve ser depois do início." : part.length < 1 ? "Escolha ao menos 1 participante."
    : podeMudarRepeticao && previa.erro ? previa.erro : null;

  const salvar = async () => {
    if (erroForm) { toast.error(erroForm); return; }
    setSalvando(true);
    const base = {
      p_tipo_id: tipoId, p_titulo: titulo.trim(), p_inicio: isoBrasilia(data, ini), p_fim: isoBrasilia(data, fim),
      p_local: local, p_pauta: pauta, p_participantes: part, p_avisar_push: push, p_incluir_lembrete: lembrete,
    };
    const { error } = edicao
      ? await supabase.rpc("fn_equipe_evento_editar", {
          ...base, p_id: edicao.evento.id, p_escopo: emSerie ? escopo : "este",
          ...(podeMudarRepeticao && emSerie ? { p_repetir: repetir, p_ate: repetir === "nao" ? undefined : ate } : {}),
        })
      : await supabase.rpc("fn_equipe_evento_criar", { ...base, p_repetir: repetir, ...(repetir === "nao" ? {} : { p_ate: ate }) });
    setSalvando(false);
    if (error) { toast.error(mensagemErro(error)); return; }
    toast.success(edicao ? "Evento atualizado." : previa.datas.length > 1 ? `${previa.datas.length} eventos criados.` : "Evento criado.");
    onSaved();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
        <DialogHeader><DialogTitle className="font-heading">{edicao ? "Editar evento" : "Novo evento"}</DialogTitle></DialogHeader>
        <div className="grid gap-4">
          {emSerie && (
            <div className="rounded-md border border-border bg-muted/40 p-3">
              <p className="mb-2 text-sm font-medium">Este evento faz parte de uma série. Aplicar a alteração em:</p>
              <RadioGroup value={escopo} onValueChange={(v) => setEscopo(v as Escopo)} className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="este" aria-label="Somente este" />Somente este</label>
                <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="proximos" aria-label="Este e os próximos" />Este e os próximos</label>
              </RadioGroup>
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Tipo</Label>
              <Select value={tipoId} onValueChange={escolherTipo}>
                <SelectTrigger aria-label="Tipo"><SelectValue placeholder="Escolha" /></SelectTrigger>
                <SelectContent>
                  {ativos.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: t.cor }} />{t.nome}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ev-titulo">Título</Label>
              <Input id="ev-titulo" value={titulo} maxLength={120} onChange={(e) => setTitulo(e.target.value)} />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5"><Label htmlFor="ev-data">Data</Label><Input id="ev-data" type="date" value={data} onChange={(e) => setData(e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="ev-ini">Início</Label><Input id="ev-ini" type="time" value={ini} onChange={(e) => mudarInicio(e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="ev-fim">Fim</Label><Input id="ev-fim" type="time" value={fim} onChange={(e) => setFim(e.target.value)} /></div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Repetir</Label>
              <Select value={repetir} onValueChange={(v) => setRepetir(v as Repetir)} disabled={!podeMudarRepeticao}>
                <SelectTrigger aria-label="Repetir"><SelectValue /></SelectTrigger>
                <SelectContent>{REPETICOES.map((r) => <SelectItem key={r.valor} value={r.valor}>{r.rotulo}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            {repetir !== "nao" && (
              <div className="space-y-1.5">
                <Label htmlFor="ev-ate">Até</Label>
                <Input id="ev-ate" type="date" value={ate} min={data} onChange={(e) => setAte(e.target.value)} disabled={!podeMudarRepeticao} />
              </div>
            )}
          </div>
          {repetir !== "nao" && podeMudarRepeticao && (
            <p className={previa.erro ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
              {previa.erro ?? `${previa.datas.length} ocorrência(s) até ${ate.split("-").reverse().join("/")}. Máximo de 52 e 1 ano.`}
            </p>
          )}
          <div className="space-y-1.5"><Label htmlFor="ev-local">Local</Label><Input id="ev-local" value={local} onChange={(e) => setLocal(e.target.value)} placeholder="Ex.: Sala de reuniões" /></div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>Participantes ({part.length})</Label>
              <div className="flex flex-wrap gap-1">
                {ATALHOS.map((a) => (
                  <Button key={a.valor} type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={() => aplicarAtalho(idsDoAtalho(pessoas, a.valor))}>{a.rotulo}</Button>
                ))}
                {part.length > 0 && <Button type="button" size="sm" variant="ghost" className="h-7 text-xs" onClick={() => setPart([])}>Limpar</Button>}
              </div>
            </div>
            <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar pessoa" className="h-8" />
            <div className="grid max-h-40 gap-1 overflow-auto rounded-md border border-border p-2 sm:grid-cols-2">
              {visiveis.map((p) => (
                <label key={p.id} className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox checked={part.includes(p.id)} onCheckedChange={() => alternar(p.id)} aria-label={p.nome} />
                  <span className="truncate">{p.nome}</span>
                </label>
              ))}
            </div>
          </div>

          {(conflitos.data?.length ?? 0) > 0 && (
            <div role="alert" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-200">
              <p className="mb-1 flex items-center gap-1.5 font-medium"><AlertTriangle className="h-4 w-4" />Conflito de horário (pode salvar mesmo assim)</p>
              <ul className="space-y-0.5">
                {conflitos.data?.map((c, i) => (
                  <li key={`${c.user_id}-${i}`}>{nome(c.user_id)}: {c.titulo} ({horaCurta(c.inicio)}–{horaCurta(c.fim)})</li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-1.5"><Label htmlFor="ev-pauta">Pauta</Label><Textarea id="ev-pauta" rows={3} value={pauta} onChange={(e) => setPauta(e.target.value)} /></div>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm"><Checkbox checked={push} onCheckedChange={(v) => setPush(v === true)} aria-label="Avisar os participantes por push agora" />Avisar os participantes por push agora</label>
            <label className="flex items-center gap-2 text-sm"><Checkbox checked={lembrete} onCheckedChange={(v) => setLembrete(v === true)} aria-label="Incluir no lembrete do dia (07:30)" />Incluir no lembrete do dia (07:30)</label>
            <p className="text-xs text-muted-foreground">Os avisos por push serão ativados em uma próxima etapa; por enquanto a escolha fica salva.</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={salvar} disabled={salvando}>{salvando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
