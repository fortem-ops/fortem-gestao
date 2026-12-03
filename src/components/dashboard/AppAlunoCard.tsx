import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowUpDown, Download, Smartphone } from "lucide-react";
import { csvAdesaoApp, dataAcessoApp, filtrarOrdenarApp, resumirAdesaoApp, whatsappAluno, type ColunaApp, type FiltroOrigemApp } from "./appAlunoDados";

export function AppAlunoCard({ professorId }: { professorId: string | null }) {
  const [open, setOpen] = useState(false);
  const [aba, setAba] = useState("instalados");
  const [busca, setBusca] = useState("");
  const [filtroOrigem, setFiltroOrigem] = useState<FiltroOrigemApp>("todos");
  const [coluna, setColuna] = useState<ColunaApp>("nome");
  const [desc, setDesc] = useState(false);
  const consulta = useQuery({
    queryKey: ["dashboard-app-aluno", professorId], staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("fn_equipe_adesao_app_aluno", { p_professor_id: professorId ?? undefined });
      if (error) throw error;
      return data ?? [];
    },
  });
  const resumo = resumirAdesaoApp(consulta.data ?? []);
  const rows = filtrarOrdenarApp(aba === "instalados" ? resumo.instalados : resumo.faltam, busca, coluna, desc, filtroOrigem);
  const exportar = () => {
    const url = URL.createObjectURL(new Blob([csvAdesaoApp(rows)], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a"); a.href = url; a.download = `app-aluno-${aba}.csv`; a.click(); URL.revokeObjectURL(url);
  };
  const cabecalho = (label: string, key: ColunaApp) => <th className="text-left font-medium whitespace-nowrap p-2" aria-sort={coluna === key ? desc ? "descending" : "ascending" : "none"}>
    <Button variant="ghost" size="sm" onClick={() => { setColuna(key); setDesc(coluna === key ? !desc : false); }} className="gap-1">{label}<ArrowUpDown className="h-3 w-3" /></Button>
  </th>;
  return <>
    <Button variant="outline" onClick={() => setOpen(true)} className="h-auto w-full sm:w-auto min-w-64 items-start flex-col gap-2 p-5 bg-card text-card-foreground rounded-lg">
      <span className="flex items-center gap-2"><Smartphone className="h-5 w-5 text-primary" />App do aluno</span>
      <span className="text-xl font-bold">{consulta.isPending ? "Consultando..." : consulta.isError ? "Consulta indisponível" : `${resumo.percentual}% · ${resumo.instalados.length} de ${resumo.total} alunos`}</span>
      {!consulta.isPending && !consulta.isError && <span className="text-xs font-normal text-muted-foreground">{`Planos FORTEM ${resumo.percentualFortem}% · Agregadores ${resumo.percentualAgregadores}%`}</span>}
    </Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-4xl w-[calc(100%-2rem)] max-h-[85vh] overflow-y-auto">
        <DialogHeader><DialogTitle>App do aluno</DialogTitle><DialogDescription>{resumo.total} alunos ativos · {resumo.percentual}% com app instalado</DialogDescription></DialogHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Tabs value={aba} onValueChange={v => { setAba(v); setColuna("nome"); setDesc(false); }}>
            <TabsList><TabsTrigger value="instalados">Já instalaram ({resumo.instalados.length})</TabsTrigger><TabsTrigger value="faltam">Faltam ({resumo.faltam.length})</TabsTrigger></TabsList>
          </Tabs>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Filtrar por origem">
            {([["todos", "Todos"], ["fortem", "Planos FORTEM"], ["agregadores", "Agregadores"]] as const).map(([valor, label]) => (
              <Button key={valor} type="button" size="sm" variant={filtroOrigem === valor ? "default" : "outline"} onClick={() => setFiltroOrigem(valor)}>{label}</Button>
            ))}
          </div>
        </div>
        <div className="flex gap-2"><Input aria-label="Buscar aluno por nome" placeholder="Buscar por nome" value={busca} onChange={e => setBusca(e.target.value)} /><Button variant="outline" onClick={exportar} disabled={!rows.length} className="gap-2"><Download className="h-4 w-4" />CSV</Button></div>
        {consulta.isError ? <p className="text-destructive">Não foi possível consultar os acessos. <Button variant="link" onClick={() => void consulta.refetch()}>Tentar novamente</Button></p> : consulta.isPending ? <p>Consultando acessos...</p> : <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr>{cabecalho("Nome", "nome")}{cabecalho("Origem", "origem")}{aba === "instalados" ? <>{cabecalho("Plataforma", "plataforma_app")}{cabecalho("Primeiro acesso", "primeiro_acesso_app_em")}{cabecalho("Último acesso", "ultimo_acesso_app_em")}</> : <>{cabecalho("Situação", "situacao")}{cabecalho("Último acesso", "ultimo_acesso_navegador_em")}{cabecalho("Telefone", "telefone")}</>}</tr></thead><tbody>
          {rows.map(a => <tr key={a.aluno_id} className="border-t border-border"><td className="p-3">{a.nome}</td><td className="p-3 whitespace-nowrap">{a.origem}</td>{aba === "instalados" ? <><td className="p-3">{a.plataforma_app}</td><td className="p-3">{dataAcessoApp(a.primeiro_acesso_app_em)}</td><td className="p-3">{dataAcessoApp(a.ultimo_acesso_app_em)}</td></> : <><td className="p-3">{a.ultimo_acesso_navegador_em ? "Usa pelo navegador" : "Nunca acessou o portal"}</td><td className="p-3">{dataAcessoApp(a.ultimo_acesso_navegador_em)}</td><td className="p-3">{whatsappAluno(a.telefone) ? <a className="text-primary underline" href={whatsappAluno(a.telefone) ?? undefined} target="_blank" rel="noopener noreferrer">{a.telefone}</a> : "—"}</td></>}</tr>)}
          {!rows.length && <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">Nenhum aluno encontrado.</td></tr>}
        </tbody></table></div>}
      </DialogContent>
    </Dialog>
  </>;
}