import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useUserRoles } from "@/hooks/useUserRoles";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { KpiCard } from "@/components/relatorios/KpiCard";
import { ExportMenu } from "@/components/relatorios/ExportMenu";
import { AlertTriangle, CalendarClock, CalendarDays, DollarSign, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  COLUNAS_EXPORTACAO,
  SEM_CONSULTOR,
  VIGENCIAS,
  VIGENCIAS_PADRAO,
  agruparPorMes,
  dataVencimentoBR,
  diasAte,
  faixaAlerta,
  filtrarMes,
  filtrarPeriodo,
  filtrarSemPeriodo,
  hojeBrasilia,
  linhasExportacao,
  periodoAtalho,
  periodoPadrao,
  resumir,
  rotuloFaltam,
  rotuloMes,
  rotuloMesCurto,
  rotuloVigencia,
  somarDias,
  type AtalhoPeriodo,
  type ContratoVencimento,
  type FaixaAlerta,
  type FiltrosVencimento,
  type RenovacaoFiltro,
} from "@/lib/vencimentoContratos";

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const SITUACOES = [
  { valor: "ativo", rotulo: "Ativos" },
  { valor: "suspenso", rotulo: "Suspensos" },
  { valor: "encerrado", rotulo: "Encerrados" },
  { valor: "cancelado", rotulo: "Cancelados" },
];

const ATALHOS: { valor: AtalhoPeriodo; rotulo: string }[] = [
  { valor: "este_mes", rotulo: "Este mês" },
  { valor: "proximo_mes", rotulo: "Próx. mês" },
  { valor: "30d", rotulo: "30d" },
  { valor: "60d", rotulo: "60d" },
  { valor: "90d", rotulo: "90d" },
  { valor: "ano", rotulo: "Ano" },
];

const COR_FAIXA: Record<FaixaAlerta, string> = {
  vencido: "text-destructive font-medium",
  critico: "text-destructive font-medium",
  atencao: "text-amber-500 font-medium",
  normal: "text-muted-foreground",
};

type LinhaContrato = {
  id: string;
  aluno_id: string;
  plano_tipo: string | null;
  vigencia_tipo: string | null;
  status: string;
  data_inicio: string | null;
  data_fim: string | null;
  valor_cobrado: number | string | null;
  alunos: { nome: string | null; consultor_id: string | null; is_equipe: boolean | null } | null;
  planos: { tipo: string | null; renovacao_automatica: boolean | null } | null;
};

const PAGINA = 1000;

async function carregarContratos(situacao: string): Promise<ContratoVencimento[]> {
  const linhas: LinhaContrato[] = [];
  for (let de = 0; ; de += PAGINA) {
    const { data, error } = await supabase
      .from("contratos")
      .select(
        "id, aluno_id, plano_tipo, vigencia_tipo, status, data_inicio, data_fim, valor_cobrado, alunos!contratos_aluno_id_fkey(nome, consultor_id, is_equipe), planos!contratos_plano_id_fkey(tipo, renovacao_automatica)",
      )
      .eq("status", situacao)
      .not("data_fim", "is", null)
      .order("data_fim", { ascending: true })
      .order("id", { ascending: true })
      .range(de, de + PAGINA - 1);
    if (error) throw error;
    const pagina = (data ?? []) as unknown as LinhaContrato[];
    linhas.push(...pagina);
    if (pagina.length < PAGINA) break;
  }

  const consultorIds = [...new Set(linhas.map((l) => l.alunos?.consultor_id).filter((v): v is string => !!v))];
  const nomes = new Map<string, string>();
  if (consultorIds.length) {
    const { data: perfis } = await supabase.from("profiles").select("user_id, full_name").in("user_id", consultorIds);
    for (const p of perfis ?? []) nomes.set(p.user_id, p.full_name);
  }

  return linhas
    .filter((l): l is LinhaContrato & { data_fim: string } => !!l.data_fim)
    .map((l) => {
      const consultorId = l.alunos?.consultor_id ?? null;
      return {
        id: l.id,
        alunoId: l.aluno_id,
        alunoNome: l.alunos?.nome ?? "—",
        plano: l.planos?.tipo ?? l.plano_tipo ?? "—",
        vigencia: l.vigencia_tipo ?? "—",
        status: l.status,
        dataInicio: l.data_inicio,
        dataFim: l.data_fim,
        renovacaoAutomatica: !!l.planos?.renovacao_automatica,
        consultorId,
        consultorNome: consultorId ? (nomes.get(consultorId) ?? null) : null,
        valor: Number(l.valor_cobrado ?? 0),
        equipe: !!l.alunos?.is_equipe,
      };
    });
}

export default function RelatoriosVencimentos() {
  const [params, setParams] = useSearchParams();
  const { data: papeis, isLoading: carregandoPapeis } = useUserRoles();
  const podeVer = !!papeis?.isCoordAdmin;

  const hoje = hojeBrasilia();
  const padrao = periodoPadrao(hoje);
  const situacao = params.get("sit") ?? "ativo";
  const filtros: FiltrosVencimento = {
    de: params.get("de") ?? padrao.de,
    ate: params.get("ate") ?? padrao.ate,
    busca: params.get("q") ?? "",
    vigencias: params.has("vig") ? (params.get("vig") ?? "").split(",").filter(Boolean) : VIGENCIAS_PADRAO,
    plano: params.get("plano") ?? "todos",
    renovacao: (params.get("renov") ?? "todas") as RenovacaoFiltro,
    consultor: params.get("consultor") ?? "todos",
    mes: params.get("mes") ?? "",
  };

  const mudar = (alteracoes: Record<string, string | null>) => {
    const novo = new URLSearchParams(params);
    for (const [chave, valor] of Object.entries(alteracoes)) {
      if (valor === null) novo.delete(chave);
      else novo.set(chave, valor);
    }
    setParams(novo, { replace: true });
  };

  const { data: contratos = [], isLoading, isError } = useQuery({
    queryKey: ["rel-vencimentos", situacao],
    queryFn: () => carregarContratos(situacao),
    enabled: podeVer,
  });

  const semEquipe = useMemo(() => contratos.filter((c) => !c.equipe), [contratos]);
  const planos = useMemo(() => [...new Set(semEquipe.map((c) => c.plano))].sort((a, b) => a.localeCompare(b, "pt-BR")), [semEquipe]);
  const consultores = useMemo(() => {
    const mapa = new Map<string, string>();
    for (const c of semEquipe) if (c.consultorId) mapa.set(c.consultorId, c.consultorNome ?? "Sem nome");
    return [...mapa.entries()].sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
  }, [semEquipe]);

  const chaveFiltros = JSON.stringify(filtros);
  const { base, noPeriodo, listados, grupos, porMes, resumo } = useMemo(() => {
    const f = JSON.parse(chaveFiltros) as FiltrosVencimento;
    const base = filtrarSemPeriodo(contratos, f);
    const noPeriodo = filtrarPeriodo(base, f.de, f.ate);
    const listados = filtrarMes(noPeriodo, f.mes);
    return {
      base,
      noPeriodo,
      listados,
      grupos: agruparPorMes(listados),
      porMes: agruparPorMes(noPeriodo),
      resumo: resumir(base, listados, hoje),
    };
  }, [contratos, chaveFiltros, hoje]);

  if (carregandoPapeis) return <p className="text-sm text-muted-foreground">Carregando…</p>;
  if (!podeVer) {
    return (
      <Card className="glass-card">
        <CardContent className="p-6 text-sm text-muted-foreground">
          Disponível para coordenação e administração.
        </CardContent>
      </Card>
    );
  }

  const alternarVigencia = (valor: string) => {
    const atual = filtros.vigencias;
    const novo = atual.includes(valor) ? atual.filter((v) => v !== valor) : [...atual, valor];
    mudar({ vig: novo.join(","), mes: null });
  };

  const maxMes = Math.max(1, ...porMes.map((g) => g.itens.length));
  const temVencidos = base.some((c) => c.status === "ativo" && diasAte(c.dataFim, hoje) < 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-2">
          <div>
            <Label htmlFor="venc-de" className="text-xs">De</Label>
            <Input id="venc-de" type="date" value={filtros.de} onChange={(e) => mudar({ de: e.target.value, mes: null })} className="h-9" />
          </div>
          <div>
            <Label htmlFor="venc-ate" className="text-xs">Até</Label>
            <Input id="venc-ate" type="date" value={filtros.ate} onChange={(e) => mudar({ ate: e.target.value, mes: null })} className="h-9" />
          </div>
          <div className="flex flex-wrap gap-1">
            {ATALHOS.map((a) => (
              <Button
                key={a.valor}
                size="sm"
                variant="outline"
                onClick={() => {
                  const p = periodoAtalho(a.valor, hoje);
                  mudar({ de: p.de, ate: p.ate, mes: null });
                }}
              >
                {a.rotulo}
              </Button>
            ))}
          </div>
        </div>
        <ExportMenu filename="vencimento-contratos" rows={linhasExportacao(listados, hoje)} columns={COLUNAS_EXPORTACAO} />
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <div>
          <Label htmlFor="venc-busca" className="text-xs">Aluno</Label>
          <Input
            id="venc-busca"
            placeholder="Buscar aluno"
            value={filtros.busca}
            onChange={(e) => mudar({ q: e.target.value || null })}
            className="h-9 w-[200px]"
          />
        </div>
        <div>
          <p className="text-xs font-medium mb-1.5">Vigência</p>
          <div className="flex gap-1" role="group" aria-label="Vigência">
            {VIGENCIAS.map((v) => {
              const ativo = filtros.vigencias.includes(v.valor);
              return (
                <Button
                  key={v.valor}
                  size="sm"
                  variant={ativo ? "default" : "outline"}
                  aria-pressed={ativo}
                  onClick={() => alternarVigencia(v.valor)}
                >
                  {v.rotulo}
                </Button>
              );
            })}
          </div>
        </div>
        <div>
          <Label className="text-xs">Plano</Label>
          <Select value={filtros.plano} onValueChange={(v) => mudar({ plano: v === "todos" ? null : v, mes: null })}>
            <SelectTrigger className="h-9 w-[180px]" aria-label="Plano"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os planos</SelectItem>
              {planos.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Renovação</Label>
          <Select value={filtros.renovacao} onValueChange={(v) => mudar({ renov: v === "todas" ? null : v, mes: null })}>
            <SelectTrigger className="h-9 w-[150px]" aria-label="Renovação"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todas">Todas</SelectItem>
              <SelectItem value="automatica">Automática</SelectItem>
              <SelectItem value="manual">Manual</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Consultor</Label>
          <Select value={filtros.consultor} onValueChange={(v) => mudar({ consultor: v === "todos" ? null : v, mes: null })}>
            <SelectTrigger className="h-9 w-[190px]" aria-label="Consultor"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="todos">Todos os consultores</SelectItem>
              <SelectItem value={SEM_CONSULTOR}>Sem consultor</SelectItem>
              {consultores.map(([id, nome]) => <SelectItem key={id} value={id}>{nome}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Situação</Label>
          <Select value={situacao} onValueChange={(v) => mudar({ sit: v === "ativo" ? null : v, mes: null })}>
            <SelectTrigger className="h-9 w-[150px]" aria-label="Situação"><SelectValue /></SelectTrigger>
            <SelectContent>
              {SITUACOES.map((s) => <SelectItem key={s.valor} value={s.valor}>{s.rotulo}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="Vencem no período" value={resumo.noPeriodo} icon={CalendarDays} />
        <KpiCard
          label="Próximos 30 dias"
          value={resumo.proximos30}
          icon={CalendarClock}
          tone="warning"
          onClick={() => mudar({ de: hoje, ate: somarDias(hoje, 30), mes: null })}
        />
        <KpiCard
          label="Já vencidos"
          value={resumo.vencidos}
          icon={AlertTriangle}
          tone={resumo.vencidos ? "danger" : "default"}
          hint="Passaram da data e seguem ativos"
          onClick={temVencidos ? () => mudar({ de: "", ate: somarDias(hoje, -1), mes: null }) : undefined}
        />
        <KpiCard label="Valor em contratos" value={brl(resumo.valor)} icon={DollarSign} tone="success" hint="Soma dos contratos listados" />
      </div>

      <Card className="glass-card">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-base">Vencimentos por mês</CardTitle>
          {filtros.mes && (
            <Button size="sm" variant="ghost" onClick={() => mudar({ mes: null })}>
              <X className="h-4 w-4 mr-1" /> {rotuloMes(filtros.mes)}
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {porMes.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum contrato vence neste período com estes filtros.</p>
          ) : (
            <div className="flex items-end gap-2 overflow-x-auto pb-1">
              {porMes.map((g) => {
                const sel = filtros.mes === g.mes;
                return (
                  <button
                    key={g.mes}
                    type="button"
                    aria-pressed={sel}
                    aria-label={`${g.rotulo}: ${g.itens.length} ${g.itens.length === 1 ? "contrato" : "contratos"}`}
                    onClick={() => mudar({ mes: sel ? null : g.mes })}
                    className="flex min-w-[56px] flex-1 flex-col items-center gap-1 rounded-md p-1 hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="text-xs font-medium">{g.itens.length}</span>
                    <span className="flex h-28 w-full items-end">
                      <span
                        className={cn("w-full rounded-t-sm", sel ? "bg-primary" : "bg-primary/40")}
                        style={{ height: `${Math.max(4, (g.itens.length / maxMes) * 100)}%` }}
                      />
                    </span>
                    <span className={cn("text-xs", sel ? "text-foreground font-medium" : "text-muted-foreground")}>
                      {rotuloMesCurto(g.mes)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando contratos…</p>
      ) : isError ? (
        <p className="text-sm text-destructive">Não foi possível carregar os contratos. Recarregue a página.</p>
      ) : grupos.length === 0 ? (
        <Card className="glass-card">
          <CardContent className="p-6 text-sm text-muted-foreground">
            Nenhum contrato encontrado. Amplie o período ou inclua outras vigências.
          </CardContent>
        </Card>
      ) : (
        grupos.map((g) => (
          <Card key={g.mes} className="glass-card">
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-base uppercase tracking-wide">
                {g.rotulo} <span className="text-muted-foreground font-normal">({g.itens.length})</span>
              </CardTitle>
              <span className="text-sm text-muted-foreground">{brl(g.valor)}</span>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vencimento</TableHead>
                    <TableHead>Aluno</TableHead>
                    <TableHead>Plano</TableHead>
                    <TableHead>Vigência</TableHead>
                    <TableHead>Início</TableHead>
                    <TableHead>Faltam</TableHead>
                    <TableHead>Renovação</TableHead>
                    <TableHead>Consultor</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {g.itens.map((c) => {
                    const dias = diasAte(c.dataFim, hoje);
                    return (
                      <TableRow key={c.id}>
                        <TableCell className="whitespace-nowrap font-medium">{dataVencimentoBR(c.dataFim)}</TableCell>
                        <TableCell>
                          <Link to={`/alunos/${c.alunoId}`} className="hover:underline">{c.alunoNome}</Link>
                        </TableCell>
                        <TableCell>{c.plano}</TableCell>
                        <TableCell>{rotuloVigencia(c.vigencia)}</TableCell>
                        <TableCell className="whitespace-nowrap">{dataVencimentoBR(c.dataInicio) || "—"}</TableCell>
                        <TableCell className={cn("whitespace-nowrap", COR_FAIXA[faixaAlerta(dias)])}>{rotuloFaltam(dias)}</TableCell>
                        <TableCell>
                          <Badge variant={c.renovacaoAutomatica ? "secondary" : "outline"}>
                            {c.renovacaoAutomatica ? "Automática" : "Manual"}
                          </Badge>
                        </TableCell>
                        <TableCell>{c.consultorNome ?? "—"}</TableCell>
                        <TableCell className="text-right whitespace-nowrap">{brl(c.valor)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
