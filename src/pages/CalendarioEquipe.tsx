import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { CalendarSync, ChevronLeft, ChevronRight, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRoles } from "@/hooks/useUserRoles";
import { Button } from "@/components/ui/button";
import { AddAgendaDialog } from "@/components/agenda/AddAgendaDialog";
import { FiltrosPainel } from "@/components/calendario-equipe/FiltrosPainel";
import { VisaoGrade, type ColunaGrade } from "@/components/calendario-equipe/VisaoGrade";
import { VisaoMes } from "@/components/calendario-equipe/VisaoMes";
import { VisaoLista } from "@/components/calendario-equipe/VisaoLista";
import { NovoEventoDialog, type EventoEdicao } from "@/components/calendario-equipe/NovoEventoDialog";
import { EventoDetalhePainel } from "@/components/calendario-equipe/EventoDetalhePainel";
import { TiposEventoDialog } from "@/components/calendario-equipe/TiposEventoDialog";
import { SincronizarCalendarioDialog } from "@/components/calendario-equipe/SincronizarCalendarioDialog";
import type { PessoaEquipe } from "@/lib/equipeEventos";
import {
  agruparLadoALado, aplicarFiltros, carregarFiltrosSalvos, chaveDia, diasDaSemana, diasDoMes, emBrasilia, hojeBrasilia,
  intervaloDaVisao, salvarFiltros, somarDias, TIPOS, type Cargo, type FiltrosCalendario, type ItemCalendario, type Visao,
} from "@/lib/calendarioEquipe";
import { cn } from "@/lib/utils";

type AgendaRow = Database["public"]["Tables"]["agenda_servicos"]["Row"];
const VISOES: { v: Visao; rotulo: string }[] = [
  { v: "dia", rotulo: "Dia" }, { v: "semana", rotulo: "Semana" }, { v: "mes", rotulo: "Mês" }, { v: "lista", rotulo: "Lista" },
];
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR", { ...o, timeZone: "UTC" });

export default function CalendarioEquipe() {
  const { user } = useAuth();
  const { data: papeis } = useUserRoles();
  const podeGerir = !!papeis?.isCoordAdmin;
  const professor = useQuery({
    queryKey: ["calendario-equipe-professor", user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data: temPapel, error } = await supabase.rpc("has_role", { _user_id: user.id, _role: "professor" });
      if (error) throw error;
      return temPapel === true;
    },
    enabled: !!user,
  });
  const podeVerEquipe = podeGerir || professor.data === true;
  const qc = useQueryClient();
  const [params, setParams] = useSearchParams();
  const visao = (VISOES.some((x) => x.v === params.get("visao")) ? params.get("visao") : "semana") as Visao;
  const data = /^\d{4}-\d{2}-\d{2}$/.test(params.get("data") ?? "") ? (params.get("data") as string) : hojeBrasilia();
  const ladoALado = visao === "dia" && podeGerir && params.get("lado") === "1";
  const setParam = (p: Record<string, string | null>) => {
    const n = new URLSearchParams(params);
    for (const [k, v] of Object.entries(p)) { if (v === null) n.delete(k); else n.set(k, v); }
    setParams(n, { replace: true });
  };

  const [filtros, setFiltros] = useState<FiltrosCalendario>(() => carregarFiltrosSalvos(user?.id, podeGerir));
  useEffect(() => { setFiltros(carregarFiltrosSalvos(user?.id, podeGerir)); }, [user?.id, podeGerir]);
  const mudarFiltros = (f: FiltrosCalendario) => { setFiltros(f); salvarFiltros(user?.id, f); };

  const { inicio, fim } = intervaloDaVisao(visao, data);
  const consulta = useQuery({
    queryKey: ["calendario-equipe", user?.id, podeVerEquipe, inicio, fim, filtros.grade],
    queryFn: async () => {
      const { data: d, error } = await supabase.rpc("fn_calendario_equipe", { p_inicio: inicio, p_fim: fim, p_incluir_grade: filtros.grade });
      if (error) throw error;
      return d ?? [];
    },
    enabled: !!user,
  });

  const equipe = useQuery({
    queryKey: ["calendario-equipe-pessoas", user?.id, podeGerir],
    queryFn: async () => {
      const { data: d, error } = await supabase.rpc("fn_listar_profissionais");
      if (error) throw error;
      const profissionais = d ?? [];
      if (!podeGerir || !profissionais.length) return profissionais;
      // A RPC escolhe um cargo por pessoa; gestores leem todos via RLS, sem mudar a lista de pessoas.
      const { data: papeisEquipe, error: erroPapeis } = await supabase.from("user_roles")
        .select("user_id, role").in("user_id", profissionais.map((p) => p.user_id));
      if (erroPapeis) throw erroPapeis;
      return profissionais.flatMap((p) => (papeisEquipe ?? [])
        .filter((r) => r.user_id === p.user_id && r.role !== "aluno")
        .map((r) => ({ ...p, role: r.role })));
    },
    enabled: !!user,
    staleTime: 10 * 60_000,
  });
  const { pessoas, nomes, cargosPorPessoa } = useMemo(() => {
    const nomesMap: Record<string, string> = {};
    const cargos: Record<string, Cargo[]> = {};
    for (const r of equipe.data ?? []) {
      nomesMap[r.user_id] = r.full_name;
      if (r.role !== "aluno") cargos[r.user_id] = [...(cargos[r.user_id] ?? []), r.role];
    }
    const lista = Object.entries(nomesMap).map(([id, nome]) => ({ id, nome })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    return { pessoas: lista, nomes: nomesMap, cargosPorPessoa: cargos };
  }, [equipe.data]);

  // Fase 2: tipos de evento, cores dos serviços e pessoas ativas
  const tiposEv = useQuery({
    queryKey: ["eq-tipos"],
    queryFn: async () => {
      const { data: d, error } = await supabase.from("equipe_evento_tipos").select("*").order("nome");
      if (error) throw error;
      return d ?? [];
    },
    enabled: !!user,
  });
  const cores = useQuery({
    queryKey: ["eq-cores"],
    queryFn: async () => {
      const { data: d, error } = await supabase.from("equipe_servico_cores").select("*");
      if (error) throw error;
      return d ?? [];
    },
    enabled: !!user,
  });
  const ativas = useQuery({
    queryKey: ["eq-pessoas-ativas"],
    queryFn: async () => {
      const { data: d, error } = await supabase.rpc("fn_equipe_pessoas_ativas");
      if (error) throw error;
      return (d ?? []).map((r): PessoaEquipe => ({ id: r.user_id, nome: r.full_name, papeis: r.papeis ?? [] }));
    },
    enabled: !!user && podeGerir,
    staleTime: 10 * 60_000,
  });
  const tiposFiltro = useMemo(() => [
    ...TIPOS.map((t) => ({ atividade: t.atividade, rotulo: t.rotulo, cor: cores.data?.find((c) => c.atividade === t.atividade)?.cor ?? t.cor })),
    ...(tiposEv.data ?? []).filter((t) => t.ativo).map((t) => ({ atividade: t.nome, rotulo: t.nome, cor: t.cor })),
  ], [cores.data, tiposEv.data]);

  const [novoAberto, setNovoAberto] = useState(false);
  const [edicao, setEdicao] = useState<EventoEdicao | null>(null);
  const [eventoAberto, setEventoAberto] = useState<string | null>(null);
  const [tiposAberto, setTiposAberto] = useState(false);
  const [sincAberto, setSincAberto] = useState(false);
  const recarregar = () => { void qc.invalidateQueries({ queryKey: ["calendario-equipe"] }); void qc.invalidateQueries({ queryKey: ["eq-evento"] }); };

  const itens = useMemo(
    () => aplicarFiltros(consulta.data ?? [], filtros, { podeVerEquipe, cargosPorPessoa, usuarioId: user?.id }),
    [consulta.data, filtros, podeVerEquipe, cargosPorPessoa, user?.id],
  );

  // Clique: abre o mesmo diálogo da Agenda de Serviços com a linha completa.
  const [editEvent, setEditEvent] = useState<AgendaRow | null>(null);
  const [cellDate, setCellDate] = useState<Date | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const abrir = async (it: ItemCalendario) => {
    if (it.origem === "evento") {
      if (podeGerir || (user && it.participantes.includes(user.id))) setEventoAberto(it.id);
      return;
    }
    const { data: linha, error } = await supabase.from("agenda_servicos").select("*").eq("id", it.id).maybeSingle();
    if (error || !linha) { toast.error("Não foi possível abrir este agendamento."); return; }
    const dia = chaveDia(emBrasilia(it.inicio));
    setEditEvent(linha);
    setCellDate(new Date(`${dia}T12:00:00`));
    setDialogOpen(true);
  };
  const aoFechar = (o: boolean) => {
    setDialogOpen(o);
    if (!o) { setEditEvent(null); setCellDate(null); void qc.invalidateQueries({ queryKey: ["calendario-equipe"] }); }
  };

  const passo = visao === "dia" ? 1 : visao === "semana" ? 7 : visao === "lista" ? 14 : 0;
  const navegar = (dir: 1 | -1) => {
    if (visao === "mes") {
      const [y, m] = data.split("-").map(Number);
      const d = new Date(Date.UTC(y, m - 1 + dir, 1));
      setParam({ data: chaveDia(d) });
    } else setParam({ data: somarDias(data, dir * passo) });
  };
  const titulo = visao === "dia" ? fmt(data, { weekday: "long", day: "2-digit", month: "long", year: "numeric" })
    : visao === "mes" ? fmt(data, { month: "long", year: "numeric" })
    : visao === "semana" ? (() => { const d = diasDaSemana(data, filtros.fimDeSemana); return `${fmt(d[0], { day: "2-digit", month: "short" })} – ${fmt(d[d.length - 1], { day: "2-digit", month: "short", year: "numeric" })}`; })()
    : `${fmt(data, { day: "2-digit", month: "short" })} – ${fmt(somarDias(data, 13), { day: "2-digit", month: "short", year: "numeric" })}`;

  const porDia = (d: string) => itens.filter((i) => chaveDia(emBrasilia(i.inicio)) === d).map((item) => ({ item }));
  let colunas: ColunaGrade[] = [];
  if (visao === "semana") {
    const hoje = hojeBrasilia();
    colunas = diasDaSemana(data, filtros.fimDeSemana).map((d) => ({
      chave: d, titulo: fmt(d, { weekday: "short" }).replace(".", ""), subtitulo: fmt(d, { day: "2-digit", month: "2-digit" }), destaque: d === hoje, itens: porDia(d),
    }));
  } else if (visao === "dia" && ladoALado) {
    const doDia = itens.filter((i) => chaveDia(emBrasilia(i.inicio)) === data);
    const escolhidas = filtros.pessoas.length ? pessoas.filter((p) => filtros.pessoas.includes(p.id)) : pessoas;
    const comCargo = filtros.cargos.length ? escolhidas.filter((p) => (cargosPorPessoa[p.id] ?? []).some((c) => filtros.cargos.includes(c))) : escolhidas;
    const g = agruparLadoALado(doDia, comCargo);
    colunas = [
      { chave: "recovery", titulo: "Recovery (bota)", subtitulo: "Toda a equipe", itens: g.recovery.map((item) => ({ item })) },
      ...g.colunas.map((c) => ({ chave: c.id, titulo: c.nome, itens: c.itens })),
    ];
  } else if (visao === "dia") {
    colunas = [{ chave: data, titulo: fmt(data, { weekday: "long" }), itens: porDia(data) }];
  }

  return (
    <div className="space-y-4 p-4 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold">Calendário da Equipe</h1>
          <p className="text-sm text-muted-foreground">Agendamentos da Agenda de Serviços e eventos da equipe. Clique para abrir.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-md border border-border bg-card p-0.5">
            {VISOES.map((x) => (
              <button key={x.v} type="button" onClick={() => setParam({ visao: x.v, lado: x.v === "dia" ? params.get("lado") : null })}
                className={cn("rounded px-3 py-1 text-sm font-medium", visao === x.v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                {x.rotulo}
              </button>
            ))}
          </div>
          {podeGerir && (
            <Button size="sm" onClick={() => { setEdicao(null); setNovoAberto(true); }}><Plus className="mr-1.5 h-4 w-4" />Novo evento</Button>
          )}
          <Button variant="outline" size="sm" onClick={() => setSincAberto(true)}><CalendarSync className="mr-1.5 h-4 w-4" />Sincronizar com meu calendário</Button>
          {visao === "dia" && podeGerir && (
            <Button variant={ladoALado ? "default" : "outline"} size="sm" onClick={() => setParam({ lado: ladoALado ? null : "1" })}>Equipe lado a lado</Button>
          )}
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => setParam({ data: null })}>Hoje</Button>
        <Button variant="ghost" size="icon" aria-label="Anterior" onClick={() => navegar(-1)}><ChevronLeft className="h-4 w-4" /></Button>
        <Button variant="ghost" size="icon" aria-label="Próximo" onClick={() => navegar(1)}><ChevronRight className="h-4 w-4" /></Button>
        <h2 className="font-heading text-lg font-semibold capitalize">{titulo}</h2>
        {consulta.isFetching && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
      </div>

      <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <FiltrosPainel filtros={filtros} onChange={mudarFiltros} podeVerEquipe={podeVerEquipe} podeGerir={podeGerir} pessoas={pessoas}
          tipos={tiposFiltro} onGerenciarTipos={podeGerir ? () => setTiposAberto(true) : undefined} />
        <main className="min-w-0">
          {consulta.isError ? (
            <p className="rounded-lg border border-border bg-card p-8 text-center text-sm text-destructive">Não foi possível carregar o calendário.</p>
          ) : visao === "mes" ? (
            <VisaoMes dias={diasDoMes(data, filtros.fimDeSemana)} mes={data.slice(0, 7)} itens={itens} onClick={abrir} onDia={(d) => setParam({ visao: "dia", data: d })} />
          ) : visao === "lista" ? (
            <VisaoLista itens={itens} nomes={nomes} onClick={abrir} />
          ) : (
            <VisaoGrade colunas={colunas} onClick={abrir} />
          )}
        </main>
      </div>

      <AddAgendaDialog open={dialogOpen} onOpenChange={aoFechar} editEvent={editEvent} cellDate={cellDate}
        onSaved={() => qc.invalidateQueries({ queryKey: ["calendario-equipe"] })} />
      {podeGerir && (
        <NovoEventoDialog open={novoAberto} onOpenChange={(o) => { setNovoAberto(o); if (!o) setEdicao(null); }}
          tipos={tiposEv.data ?? []} pessoas={ativas.data ?? []} dataInicial={data} edicao={edicao} criadorId={user?.id} onSaved={recarregar} />
      )}
      <EventoDetalhePainel eventoId={eventoAberto} onClose={() => setEventoAberto(null)} onAbrirEvento={setEventoAberto}
        onEditar={(e) => { setEdicao(e); setNovoAberto(true); }} podeGerir={podeGerir}
        tipos={tiposEv.data ?? []} pessoas={ativas.data ?? []} nomes={nomes} />
      <SincronizarCalendarioDialog open={sincAberto} onOpenChange={setSincAberto} isAdmin={!!papeis?.isAdmin} />
      {podeGerir && <TiposEventoDialog open={tiposAberto} onOpenChange={setTiposAberto} tipos={tiposEv.data ?? []} cores={cores.data ?? []} />}
    </div>
  );
}
