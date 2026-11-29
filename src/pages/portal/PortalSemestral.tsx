import { useState } from "react";
import { ArrowLeft, Check, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { usePortalSemestral } from "@/hooks/usePortalSemestral";
import { nomeSemestral, prazoSemestral, type OpcaoSemestral } from "@/lib/portalSemestral";
import { formatarMoedaBr } from "@/lib/promo10Texto";

function Escolha({ opcao }: { opcao: OpcaoSemestral }) {
  return <div className="space-y-2 border border-border bg-card p-5">
    <p className="text-xs font-bold text-muted-foreground">SUA ESCOLHA</p>
    <p className="text-lg font-black">{nomeSemestral(opcao)}</p>
    <p className="text-sm">{opcao.frequencia} por semana</p>
    <p className="text-sm font-bold">{formatarMoedaBr(opcao.valor_mensal)}/mês · valor fixo por 6 meses</p>
  </div>;
}
export default function PortalSemestral() {
  const { data, opcoes, isLoading, error, refetch, enviar } = usePortalSemestral();
  const [codigo, setCodigo] = useState<string | null>(null);
  const [confirmada, setConfirmada] = useState<OpcaoSemestral | null>(null);
  const selecionada = opcoes.find(o => o.codigo === (codigo ?? data?.interesse?.codigo));
  const prazo = prazoSemestral(opcoes);
  const jaEnviado = !!selecionada && data?.interesse?.codigo === selecionada.codigo;
  const enviarInteresse = async () => {
    if (!selecionada) return;
    try { await enviar.mutateAsync(selecionada.codigo); setConfirmada(selecionada); } catch { /* erro mostrado abaixo */ }
  };
  return <div className="portal-semestral space-y-6 pb-28 pt-5">
    <Button asChild variant="ghost" className="min-h-11 px-0 font-bold"><Link to="/portal/home"><ArrowLeft />Voltar para a Home</Link></Button>
    {confirmada ? <>
      <Check className="h-12 w-12 text-primary" aria-hidden />
      <h1 className="text-2xl font-black">Recebemos o seu interesse</h1>
      <p className="text-sm leading-relaxed text-muted-foreground">A equipe FORTEM vai enviar o link de pagamento pelo seu WhatsApp. O plano começa assim que a primeira mensalidade for paga.</p>
      <Escolha opcao={confirmada} />
      <Button asChild className="min-h-11 w-full font-bold"><Link to="/portal/home">VOLTAR AO INÍCIO<ArrowRight /></Link></Button>
    </> : <>
      <h1 className="text-3xl font-black">Suas opções</h1>
      {isLoading ? <p role="status">Carregando suas opções...</p> : error ? <div role="alert" className="space-y-3"><p>{error.message}</p><Button variant="outline" onClick={() => refetch()}>Tentar novamente</Button></div> : !opcoes.length ? <p>Não há opções de Plano Semestral disponíveis para você neste momento.</p> : <>
        <ul className="space-y-3 border-y border-border py-5 text-sm font-semibold">
          {["Valor fixo por 6 meses", "Sem multa de cancelamento", "2 avaliações funcionais (1º e 6º mês)"].map(v => <li key={v} className="flex gap-3"><Check className="h-5 w-5 shrink-0 text-primary" />{v}</li>)}
        </ul>
        <p className="text-sm text-muted-foreground">Valores para alunos {data?.segmento === "wellhub" ? "Wellhub" : "TotalPass"}{prazo ? ` · condição válida até ${prazo}` : ""}</p>
        {data?.interesse && <p role="status" className="border-l-2 border-primary pl-3 text-sm">Interesse enviado. Sua escolha já está marcada abaixo.</p>}
        {["Start Semestral", "Pro Semestral"].map(nome => <section key={nome} className="space-y-3">
          <div className="flex flex-wrap items-center gap-3"><h2 className="text-xl font-black">{nome}</h2>{nome === "Pro Semestral" && <span className="border border-primary px-2 py-1 text-xs font-bold text-primary">MAIS COMPLETO</span>}</div>
          {nome === "Pro Semestral" && <p className="text-sm text-muted-foreground">Inclui horários fixos e 4 sessões de Recovery por mês.</p>}
          <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label={nome}>
            {opcoes.filter(o => nomeSemestral(o) === nome).map(o => <Button key={o.codigo} variant="outline" aria-pressed={selecionada?.codigo === o.codigo} onClick={() => setCodigo(o.codigo)} className={`h-auto min-h-24 justify-between whitespace-normal bg-card p-4 text-left ${selecionada?.codigo === o.codigo ? "portal-semestral-opcao-selecionada border-2" : "border-border"}`}>
              <span className="space-y-2"><span className="block text-sm">{o.frequencia} por semana · {o.frequencia === "2x" ? 8 : 12} treinos/mês</span><span className="block text-xl font-black">{formatarMoedaBr(o.valor_mensal)}<span className="text-xs font-medium">/mês</span></span></span>
              <span className="w-5 shrink-0">{selecionada?.codigo === o.codigo && <Check />}</span>
            </Button>)}
          </div>
        </section>)}
        <div className="space-y-4 border-t border-border pt-5">
          <p className="min-h-10 text-sm font-bold" aria-live="polite">{selecionada ? `Selecionado: ${nomeSemestral(selecionada)} · ${selecionada.frequencia} por semana · ${formatarMoedaBr(selecionada.valor_mensal)}/mês` : ""}</p>
          {enviar.error && <p role="alert" className="text-sm text-destructive">{enviar.error.message}</p>}
          <Button disabled={!selecionada || enviar.isPending || jaEnviado} onClick={enviarInteresse} className="min-h-12 w-full font-bold">{enviar.isPending ? "ENVIANDO..." : jaEnviado ? "Interesse enviado" : "TENHO INTERESSE"}<ArrowRight /></Button>
          <p className="text-sm leading-relaxed text-muted-foreground">Sem compromisso: a equipe FORTEM entra em contato pelo WhatsApp com o link de pagamento.</p>
        </div>
      </>}
    </>}
  </div>;
}