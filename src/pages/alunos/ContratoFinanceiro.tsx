import { useState } from "react";
import { MensalidadesAtraso2027 } from "@/components/financeiro/ValorAtualizadoAtraso";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  AlertTriangle,
  ChevronDown,
  CreditCard,
  FileX,
  Loader2,
  CheckCircle,
  Calendar,
  Link as LinkIcon,
  Undo2,
  ReceiptText,
  Trash2,
  Pencil,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useUserRoles } from "@/hooks/useUserRoles";
import { useToast } from "@/hooks/use-toast";
import { toast as sonnerToast } from "sonner";
import { RescisaoDialog } from "@/components/contratos/RescisaoDialog";
import { AlterarDadosVendaDialog } from "@/components/financeiro/AlterarDadosVendaDialog";
import { AlterarTipoCobrancaDialog } from "@/components/financeiro/AlterarTipoCobrancaDialog";
import { HistoricoVendas } from "@/components/student/venda/HistoricoVendas";
import { ComprasLoja } from "@/components/student/venda/ComprasLoja";
import {
  LABEL_PLANO,
  LABEL_PAGAMENTO,
  LABEL_STATUS,
  type Contrato,
} from "@/lib/contratos-calc";
import {
  FORMAS_RECEBIMENTO,
  getFormaRecebimento,
  labelFormaPagamento,
  validarBaixaCartao,
} from "@/lib/formasRecebimento";
import { propagarBaixaParaVenda } from "@/lib/baixaVenda";
import { confirmarBaixaReservadaPix } from "@/lib/pixAutReserva";
import { calcularValoresContrato, type VendaVinculada } from "@/lib/contratoValores";
import { EstornarCobrancaDialog } from "@/components/financeiro/EstornarCobrancaDialog";
import { ComprovanteEstornoDialog } from "@/components/financeiro/ComprovanteEstornoDialog";
import { CamposCartaoBaixa } from "@/components/financeiro/CamposCartaoBaixa";
import { useEstornosDoContrato, useMeuNome, type EstornoRegistro } from "@/hooks/useEstorno";
import type { ComprovanteEstornoDados } from "@/lib/estornoPdf";
import { ultimoDiaDoMes, novaDataFimValida } from "@/lib/reativarContrato";
import { rotuloVigenciaNovo } from "@/lib/vigenciaLabels";
import { PagarCartaoDialog } from "@/components/pagamentos/PagarCartaoDialog";
import { invalidarPagamentos } from "@/hooks/useCartoesCobranca";
import { podeCobrarPrimeiroCiclo } from "@/lib/cobrarMensalidade";
import {
  podeAbrirEdicaoDadosVenda,
  podeEditarFormaCobranca,
} from "@/lib/edicaoCobranca";




interface Props {
  alunoId: string;
}

const fmt = (n: number) =>
  n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fmtDate = (d: string | null) =>
  d ? new Date(d + "T00:00:00").toLocaleDateString("pt-BR") : "—";

const STATUS_ATIVOS = ["ativo", "inadimplente", "suspenso"] as const;
const STATUS_COB: Record<string, string> = {
  pago: "Pago", pendente: "Pendente", atrasado: "Atrasado",
  cancelado: "Cancelado", estornado: "Estornado", isento: "Isento",
};

export default function ContratoFinanceiro({ alunoId }: Props) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: roles } = useUserRoles();
  const { data: alunoNome = "" } = useQuery({
    queryKey: ["aluno-nome", alunoId],
    queryFn: async () => {
      const { data } = await supabase.from("alunos").select("nome").eq("id", alunoId).maybeSingle();
      return data?.nome ?? "";
    },
  });
  const podeCancelar = !!(roles?.isAdmin || roles?.isCoordAdmin);

  const [rescContrato, setRescContrato] = useState<Contrato | null>(null);
  const [posCancelamento, setPosCancelamento] = useState<{ multa: any | null } | null>(null);
  const [baixaOpen, setBaixaOpen] = useState(false);
  const [baixaCobranca, setBaixaCobranca] = useState<any | null>(null);
  const [baixaData, setBaixaData] = useState(new Date().toISOString().split("T")[0]);
  const [baixaForma, setBaixaForma] = useState<string>("dinheiro");
  const [baixaBandeira, setBaixaBandeira] = useState<string>("");
  const [baixaParcelas, setBaixaParcelas] = useState<number>(1);
  const [baixaLoading, setBaixaLoading] = useState(false);
  const [excluirCobranca, setExcluirCobranca] = useState<any | null>(null);
  const [excluirLoading, setExcluirLoading] = useState(false);
  const [reativarContrato, setReativarContrato] = useState<Contrato | null>(null);
  const [reativarData, setReativarData] = useState(ultimoDiaDoMes());
  const [reativarMotivo, setReativarMotivo] = useState("");
  const [reativarLoading, setReativarLoading] = useState(false);

  async function confirmarReativacao() {
    if (!reativarContrato) return;
    setReativarLoading(true);
    const { error } = await supabase.rpc("fn_reativar_contrato" as any, {
      _contrato_id: reativarContrato.id,
      _nova_data_fim: reativarData,
      _motivo: reativarMotivo || null,
    });
    setReativarLoading(false);
    if (error) {
      sonnerToast.error("Não foi possível reativar", { description: error.message });
      return;
    }
    sonnerToast.success("Contrato reativado", { description: `Novo término: ${fmtDate(reativarData)}` });
    setReativarContrato(null);
    qc.invalidateQueries({ queryKey: ["contratos-aluno", alunoId] });
    qc.invalidateQueries({ queryKey: ["aluno_display_status", alunoId] });
    qc.invalidateQueries({ queryKey: ["planos"] });
    qc.invalidateQueries();
  }

  const { data: contratos = [], isLoading } = useQuery({
    queryKey: ["contratos-aluno", alunoId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contratos")
        .select("*")
        .eq("aluno_id", alunoId)
        .order("data_inicio", { ascending: true });
      if (error) throw error;
      return (data ?? []) as unknown as Contrato[];
    },
  });

  const { data: vendasPlano = [] } = useQuery({
    queryKey: ["vendas-planos-contratos", alunoId],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("vendas")
        .select("id, plano_id, valor_final, parcelas, tipo_cobranca, created_at, origem, status_pagamento")
        .eq("aluno_id", alunoId)
        .eq("tipo", "plano")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as (VendaVinculada & { id: string; plano_id: string | null })[];
    },
  });

  const vendaPorPlano = new Map<string, VendaVinculada>();
  for (const venda of vendasPlano) {
    if (venda.plano_id && !vendaPorPlano.has(venda.plano_id)) {
      vendaPorPlano.set(venda.plano_id, venda);
    }
  }

  const ativos = contratos
    .filter((c) => (STATUS_ATIVOS as readonly string[]).includes(c.status))
    .sort((a, b) => (a.data_inicio ?? "").localeCompare(b.data_inicio ?? ""));
  const historico = contratos.filter(
    (c) => !(STATUS_ATIVOS as readonly string[]).includes(c.status),
  );
  const historicoIds = historico.map((c) => c.id);

  // Todas as cobranças dos contratos encerrados/cancelados (pagas, canceladas, em aberto e multa).
  const { data: cobrancasHistorico = [] } = useQuery({
    queryKey: ["cobrancas-historico", alunoId, historicoIds.join(",")],
    enabled: historicoIds.length > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cobrancas")
        .select("*")
        .in("contrato_id", historicoIds)
        .order("data_vencimento", { ascending: true });
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });

  // Multas de cancelamento ainda em aberto (numero_ciclo 999 = cobrança fora do ciclo).
  const multasAbertas = cobrancasHistorico.filter(
    (cb) => cb.numero_ciclo === 999 && (cb.status === "pendente" || cb.status === "atrasado"),
  );

  // Mensalidades pagas de todos os contratos (fallback quando não há venda registrada).
  const { data: pagasContratos = [] } = useQuery({
    queryKey: ["cobrancas-historico", alunoId, "pagas"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cobrancas")
        .select("id, numero_ciclo, valor, data_vencimento, data_pagamento, descricao")
        .eq("aluno_id", alunoId)
        .eq("status", "pago")
        .order("data_vencimento", { ascending: false });
      if (error) throw error;
      return (data ?? []) as any[];
    },
  });

  if (isLoading) {
    return (
      <div className="flex justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!contratos.length) {
    return (
      <div className="space-y-6">
        <Card className="p-8 text-center text-muted-foreground">
          <FileX className="h-10 w-10 mx-auto mb-3 opacity-50" />
          Nenhum contrato cadastrado para este aluno.
        </Card>
        <Card className="p-5">
          <h3 className="font-medium mb-3">Histórico de Pagamentos</h3>
          <HistoricoVendas alunoId={alunoId} />
          <div className="mt-6 text-left">
            <ComprasLoja alunoId={alunoId} />
          </div>
        </Card>
      </div>
    );
  }

  const handleCancelar = async (payload: {
    dataCancelamento: string;
    valorMulta: number;
    tratamento: "estorno" | "nova_cobranca";
    vencimentoMulta?: string;
  }) => {
    const alvo = rescContrato;
    if (!alvo) return;
    const hoje = new Date().toISOString().split("T")[0];
    const isImediato = payload.dataCancelamento <= hoje;
    const motivo = isImediato
      ? "Solicitação do aluno"
      : `Cancelamento agendado para ${payload.dataCancelamento}`;

    const falhar = (etapa: string, err: any) => {
      toast({ title: `Erro ao cancelar (${etapa})`, description: err?.message ?? String(err), variant: "destructive" });
      qc.invalidateQueries({ queryKey: ["contratos-aluno", alunoId] });
      qc.invalidateQueries({ queryKey: ["cobrancas-historico", alunoId] });
    };

    const { error } = await supabase
      .from("contratos")
      .update({
        status: isImediato ? "cancelado" : alvo.status,
        motivo_cancelamento: motivo,
        data_cancelamento: payload.dataCancelamento,
        data_fim: payload.dataCancelamento,
      })
      .eq("id", alvo.id);
    if (error) return falhar("contrato", error);

    // Cancela cobranças pendentes posteriores à data efetiva
    const { error: eCob } = await supabase
      .from("cobrancas")
      .update({ status: "cancelado" })
      .eq("contrato_id", alvo.id)
      .eq("status", "pendente")
      .gt("data_vencimento", payload.dataCancelamento);
    if (eCob) return falhar("cobranças futuras", eCob);

    if (isImediato) {
      const { error: eCic } = await supabase
        .from("ciclos_credito")
        .update({ status: "cancelado" })
        .eq("contrato_id", alvo.id)
        .eq("status", "ativo");
      if (eCic) return falhar("créditos", eCic);
    }

    // Espelha APENAS no plano vinculado a este contrato.
    if (alvo.plano_id) {
      const { error: ePl } = await supabase
        .from("planos")
        .update({
          renovacao_automatica: false,
          data_fim: payload.dataCancelamento,
          ativo: isImediato ? false : true,
        } as any)
        .eq("id", alvo.plano_id);
      if (ePl) return falhar("plano", ePl);
    }

    // Tratamento da multa (numero_ciclo 999 = cobrança fora do ciclo)
    let multa: any = null;
    if (payload.valorMulta > 0) {
      const estorno = payload.tratamento === "estorno";
      const { data, error: eMulta } = await supabase
        .from("cobrancas")
        .insert({
          contrato_id: alvo.id,
          aluno_id: alunoId,
          numero_ciclo: 999,
          valor: Math.abs(payload.valorMulta),
          data_vencimento: estorno ? hoje : (payload.vencimentoMulta ?? hoje),
          status: "pendente",
          forma_pagamento: alvo.forma_pagamento,
          meio_registro: "manual_admin",
          descricao: estorno ? "Saldo de cancelamento" : "Multa de cancelamento",
        } as any)
        .select()
        .single();
      if (eMulta) return falhar("multa — o contrato foi cancelado, mas a cobrança da multa não foi criada", eMulta);
      multa = data;
    }

    toast({
      title: isImediato ? "Contrato cancelado" : "Cancelamento agendado",
      description: isImediato
        ? "Cobranças futuras e créditos foram suspensos."
        : `Efetivação em ${new Date(payload.dataCancelamento + "T00:00:00").toLocaleDateString("pt-BR")}.`,
    });
    setPosCancelamento({ multa });
    qc.invalidateQueries({ queryKey: ["contratos-aluno", alunoId] });
    qc.invalidateQueries({ queryKey: ["cobrancas-contrato", alvo.id] });
    qc.invalidateQueries({ queryKey: ["cobrancas-historico", alunoId] });
    qc.invalidateQueries({ queryKey: ["ciclo-ativo", alvo.id] });
    qc.invalidateQueries({ queryKey: ["plano-aluno", alunoId] });
    qc.invalidateQueries({ queryKey: ["plano", alunoId] });
    setRescContrato(null);
  };

  const handleBaixa = async () => {
    if (!baixaCobranca) return;
    const forma = getFormaRecebimento(baixaForma);
    if (!forma) return;
    const erroCartao = validarBaixaCartao(baixaForma, baixaBandeira, baixaParcelas);
    if (erroCartao) {
      toast({ title: "Dados incompletos", description: erroCartao, variant: "destructive" });
      return;
    }
    setBaixaLoading(true);
    try {
      if (!(await confirmarBaixaReservadaPix([baixaCobranca.id]))) return;
      const { error } = await supabase
        .from("cobrancas")
        .update({
          status: "pago",
          data_pagamento: baixaData,
          forma_pagamento: forma.value,
          gateway: forma.gateway,
          bandeira: forma.exigeBandeira ? baixaBandeira : null,
          parcelas_cartao: forma.permiteParcelas ? baixaParcelas : null,
          meio_registro: "manual_admin",
          // Cobrança estornada: o recebimento manual não pode herdar a
          // transação de cartão já estornada (o histórico fica em pagamentos_rede).
          ...(baixaCobranca.status === "estornado" ? { tid: null } : {}),
        })
        .eq("id", baixaCobranca.id);

      if (error) throw error;

      await supabase
        .from("inadimplencias")
        .update({ status: "regularizada", data_regularizacao: baixaData })
        .eq("cobranca_id", baixaCobranca.id)
        .eq("status", "aberta");

      // Propaga a baixa para a venda vinculada: status sempre vira "pago";
      // a forma só é sobrescrita quando ainda está "a definir".
      await propagarBaixaParaVenda(baixaCobranca.id, forma);


      toast({ title: "Baixa registrada", description: `Cobrança de ${fmt(Number(baixaCobranca.valor))} recebida via ${forma.label}.` });
      setBaixaOpen(false);
      const contratoId = baixaCobranca.contrato_id;
      setBaixaCobranca(null);
      qc.invalidateQueries({ queryKey: ["cobrancas-contrato", contratoId] });
      qc.invalidateQueries({ queryKey: ["contratos-aluno", alunoId] });
      qc.invalidateQueries({ queryKey: ["inadimplencias-contrato", contratoId] });
      qc.invalidateQueries({ queryKey: ["inadimplencias-aluno", alunoId] });
      qc.invalidateQueries({ queryKey: ["vendas-aluno", alunoId] });
      qc.invalidateQueries({ queryKey: ["inadimplencias", "abertas"] });
      qc.invalidateQueries({ queryKey: ["cobrancas-historico", alunoId] });
    } catch (e: any) {
      toast({ title: "Erro", description: e.message, variant: "destructive" });
    } finally {
      setBaixaLoading(false);
    }
  };

  const handleExcluir = async () => {
    if (!excluirCobranca) return;
    setExcluirLoading(true);
    try {
      // Remove inadimplências ligadas a esta cobrança (registro da cobrança errada)
      await supabase.from("inadimplencias").delete().eq("cobranca_id", excluirCobranca.id);
      const { error } = await supabase.from("cobrancas").delete().eq("id", excluirCobranca.id);
      if (error) throw error;
      toast({
        title: "Cobrança excluída",
        description: `Cobrança de ${fmt(Number(excluirCobranca.valor))} (venc. ${fmtDate(excluirCobranca.data_vencimento)}) removida.`,
      });
      const contratoId = excluirCobranca.contrato_id;
      setExcluirCobranca(null);
      qc.invalidateQueries({ queryKey: ["cobrancas-historico", alunoId] });
      qc.invalidateQueries({ queryKey: ["cobrancas-contrato", contratoId] });
      qc.invalidateQueries({ queryKey: ["inadimplencias-contrato", contratoId] });
      qc.invalidateQueries({ queryKey: ["inadimplencias-aluno", alunoId] });
      qc.invalidateQueries({ queryKey: ["inadimplencias", "abertas"] });
    } catch (e: any) {
      toast({ title: "Erro ao excluir", description: e.message, variant: "destructive" });
    } finally {
      setExcluirLoading(false);
    }
  };

  const pedirBaixa = (c: any) => {
    setBaixaCobranca(c);
    setBaixaData(new Date().toISOString().split("T")[0]);
    setBaixaForma("dinheiro");
    setBaixaBandeira("");
    setBaixaParcelas(1);

    setBaixaOpen(true);
  };

  const hojeStr = new Date().toISOString().split("T")[0];

  return (
    <div className="space-y-6">
      {/* Contratos ativos (vigente + adicionais/futuros) */}
      {ativos.length > 0 ? (
        ativos.map((c, idx) => {
          let rotulo: { label: string; variant: "default" | "secondary" | "outline" } | null = null;
          if ((c.data_inicio ?? "") > hojeStr) {
            const inicioBr = new Date(c.data_inicio + "T00:00:00").toLocaleDateString("pt-BR");
            rotulo = { label: `Aguarda início (${inicioBr})`, variant: "secondary" };
          } else if (ativos.length > 1) {
            if (idx === 0) rotulo = { label: "Vigente", variant: "default" };
            else rotulo = { label: "Adicional", variant: "secondary" };
          }
          return (
            <ContratoAtivoCard
              key={c.id}
              contrato={c}
              venda={c.plano_id ? vendaPorPlano.get(c.plano_id) : undefined}
              rotulo={rotulo}
              podeCancelar={podeCancelar}
              isAdmin={!!roles?.isAdmin}
              alunoNome={alunoNome}
              onCancelar={() => setRescContrato(c)}
              onPedirBaixa={pedirBaixa}
            />
          );
        })
      ) : (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Sem contrato ativo</AlertTitle>
          <AlertDescription>Este aluno não possui contrato em vigência.</AlertDescription>
        </Alert>
      )}

      {/* Multa de cancelamento em aberto: aviso permanente até a baixa */}
      {multasAbertas.length > 0 && (
        <Alert className="border-orange-500/40">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Multa de cancelamento pendente</AlertTitle>
          <AlertDescription className="space-y-3">
            {multasAbertas.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-2">
                <p>
                  Multa de <strong>{fmt(Number(m.valor))}</strong>, vencimento em{" "}
                  <strong>{fmtDate(m.data_vencimento)}</strong>. Nada foi cobrado no cartão.
                </p>
                {podeCancelar && (
                  <Button size="sm" onClick={() => pedirBaixa(m)}>
                    <CheckCircle className="h-4 w-4 mr-1" /> Dar baixa na multa
                  </Button>
                )}
              </div>
            ))}
          </AlertDescription>
        </Alert>
      )}

      {posCancelamento && (
        <Alert className="border-orange-500/40">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Próximos passos do cancelamento</AlertTitle>
          <AlertDescription className="space-y-2">
            {posCancelamento.multa ? (
              <>
                <p>
                  Multa de <strong>{fmt(Number(posCancelamento.multa.valor))}</strong> gerada como cobrança pendente,
                  vencimento em <strong>{fmtDate(posCancelamento.multa.data_vencimento)}</strong>. Nada foi cobrado no cartão.
                </p>
                <p>Envie o valor ao aluno (Pix, link ou maquininha) e registre o pagamento quando receber.</p>
                <div className="flex gap-2">
                  {podeCancelar && (
                    <Button size="sm" onClick={() => pedirBaixa(posCancelamento.multa)}>
                      <CheckCircle className="h-4 w-4 mr-1" /> Registrar pagamento da multa
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => setPosCancelamento(null)}>Fechar</Button>
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <p>Contrato cancelado sem multa a cobrar. Cobranças futuras foram canceladas.</p>
                <Button size="sm" variant="ghost" onClick={() => setPosCancelamento(null)}>Fechar</Button>
              </div>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Histórico */}
      {historico.length > 0 && (
        <Collapsible>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" className="w-full justify-between">
              <span>Histórico de contratos ({historico.length})</span>
              <ChevronDown className="h-4 w-4" />
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="space-y-2 mt-2">
            {historico.map((c) => {
              const venda = c.plano_id ? vendaPorPlano.get(c.plano_id) : undefined;
              const valores = calcularValoresContrato(c, venda);
              const todas = cobrancasHistorico.filter((cb) => cb.contrato_id === c.id);
              const abertas = todas.filter((cb) => ["pendente", "atrasado", "estornado"].includes(cb.status));
              const multaAberta = abertas.some((cb) => cb.numero_ciclo === 999);
              return (
              <Card key={c.id} className="p-3 text-sm space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2 items-center">
                    <Badge className={LABEL_STATUS[c.status]?.color ?? "bg-gray-500"}>
                      {LABEL_STATUS[c.status]?.label ?? c.status}
                    </Badge>
                    <span>{LABEL_PLANO[c.plano_tipo] ?? c.plano_tipo}</span>
                    <span className="text-muted-foreground">
                      {fmtDate(c.data_inicio)} → {fmtDate(c.data_fim)}
                    </span>
                    {multaAberta && (
                      <Badge variant="outline" className="border-destructive text-destructive">Multa pendente</Badge>
                    )}
                    {abertas.length > 0 && !multaAberta && (
                      <Badge variant="outline" className="border-destructive text-destructive">
                        {abertas.length} cobrança(s) em aberto
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {podeCancelar && c.status === "encerrado" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setReativarData(ultimoDiaDoMes());
                          setReativarMotivo("");
                          setReativarContrato(c);
                        }}
                      >
                        Reativar contrato
                      </Button>
                    )}
                    <span className="font-medium">
                      {valores.recorrente ? `${fmt(valores.parcela)}/mês` : `${fmt(valores.total)} total`}
                    </span>
                  </div>
                </div>
                {todas.length > 0 && (
                  <ul className="space-y-1 border-t pt-2">
                    {todas.map((cb) => {
                      const aberta = ["pendente", "atrasado", "estornado"].includes(cb.status);
                      return (
                      <li key={cb.id} className="flex flex-wrap items-center justify-between gap-2">
                        <span className={cb.status === "cancelado" ? "text-muted-foreground line-through" : ""}>
                          {cb.numero_ciclo === 999 ? (cb.descricao ?? "Multa de cancelamento") : `Mensalidade ${cb.numero_ciclo}`}
                          {" · "}Venc. {fmtDate(cb.data_vencimento)} · {fmt(Number(cb.valor))} ·{" "}
                          {STATUS_COB[cb.status] ?? cb.status}
                          {cb.status === "pago" && cb.data_pagamento ? ` em ${fmtDate(cb.data_pagamento)}` : ""}
                        </span>
                        {podeCancelar && aberta && (
                          <div className="flex items-center gap-1.5">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs gap-1 border-green-600 text-green-700 hover:bg-green-50"
                              onClick={() => pedirBaixa(cb)}
                            >
                              <CheckCircle className="h-3 w-3" />
                              Dar baixa
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs gap-1 border-destructive text-destructive hover:bg-destructive/10"
                              onClick={() => setExcluirCobranca(cb)}
                            >
                              <Trash2 className="h-3 w-3" />
                              Excluir
                            </Button>
                          </div>
                        )}
                      </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
              );
            })}
          </CollapsibleContent>
        </Collapsible>
      )}

      {/* Histórico de Pagamentos (vendas) */}
      <Card className="p-5">
        <h3 className="font-medium mb-3">Histórico de Pagamentos</h3>
        {vendasPlano.length === 0 && pagasContratos.length > 0 && (
          <div className="mb-4 space-y-1 text-sm">
            <p className="text-xs text-muted-foreground mb-2">
              Mensalidades pagas (contrato sem venda registrada no sistema)
            </p>
            {pagasContratos.map((cb) => (
              <div key={cb.id} className="flex justify-between border-b py-1">
                <span>
                  {cb.numero_ciclo === 999 ? (cb.descricao ?? "Multa de cancelamento") : `Mensalidade ${cb.numero_ciclo}`}
                  {" · "}pago em {fmtDate(cb.data_pagamento ?? cb.data_vencimento)}
                </span>
                <span className="font-medium">{fmt(Number(cb.valor))}</span>
              </div>
            ))}
            <div className="flex justify-between pt-1 font-medium">
              <span>Total pago</span>
              <span>{fmt(pagasContratos.reduce((s, cb) => s + Number(cb.valor), 0))}</span>
            </div>
          </div>
        )}
        <HistoricoVendas alunoId={alunoId} />
        <div className="mt-6">
          <ComprasLoja alunoId={alunoId} />
        </div>
      </Card>


        <Dialog open={!!reativarContrato} onOpenChange={(o) => !o && setReativarContrato(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reativar contrato</DialogTitle>
              <DialogDescription>
                O contrato e o plano voltam a ficar ativos até a nova data. Nenhuma cobrança é criada ou alterada.
                Término atual: {fmtDate(reativarContrato?.data_fim ?? null)}.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="reativar-data">Nova data de término</Label>
                <Input id="reativar-data" type="date" value={reativarData} onChange={(e) => setReativarData(e.target.value)} />
                {!novaDataFimValida(reativarData, reativarContrato?.data_fim ?? null) && (
                  <p className="text-xs text-destructive">A data precisa ser depois do término atual.</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="reativar-motivo">Motivo (opcional)</Label>
                <Input id="reativar-motivo" value={reativarMotivo} onChange={(e) => setReativarMotivo(e.target.value)} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setReativarContrato(null)} disabled={reativarLoading}>Voltar</Button>
              <Button
                onClick={confirmarReativacao}
                disabled={reativarLoading || !novaDataFimValida(reativarData, reativarContrato?.data_fim ?? null)}
              >
                {reativarLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Confirmar reativação
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

      {/* Dialog de rescisão */}
      {rescContrato && (
        <RescisaoDialog
          contrato={rescContrato}
          open={!!rescContrato}
          onOpenChange={(v) => !v && setRescContrato(null)}
          onConfirmar={handleCancelar}
          alunoNome={alunoNome}
        />
      )}

      {/* Dialog de baixa manual */}
      <Dialog open={baixaOpen} onOpenChange={setBaixaOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar pagamento manual</DialogTitle>
            <DialogDescription>
              Cobrança de <strong>{fmt(Number(baixaCobranca?.valor))}</strong> com vencimento em{" "}
              <strong>{fmtDate(baixaCobranca?.data_vencimento)}</strong>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label htmlFor="baixa-data" className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" /> Data do pagamento
              </Label>
              <Input
                id="baixa-data"
                type="date"
                value={baixaData}
                onChange={(e) => setBaixaData(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="baixa-forma">Forma de recebimento</Label>
              <Select value={baixaForma} onValueChange={setBaixaForma}>
                <SelectTrigger id="baixa-forma">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {FORMAS_RECEBIMENTO.map((f) => (
                    <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Como o valor entrou de fato. Substitui a forma "a definir" da venda.
              </p>
            </div>
            <CamposCartaoBaixa
              forma={baixaForma}
              bandeira={baixaBandeira}
              onBandeiraChange={setBaixaBandeira}
              parcelas={baixaParcelas}
              onParcelasChange={setBaixaParcelas}
              idPrefix="baixa"
            />

          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBaixaOpen(false)} disabled={baixaLoading}>
              Cancelar
            </Button>
            <Button
              onClick={handleBaixa}
              disabled={baixaLoading || !baixaData || Boolean(validarBaixaCartao(baixaForma, baixaBandeira, baixaParcelas))}
              className="bg-green-600 hover:bg-green-700 text-white gap-1"
            >
              {baixaLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
              Confirmar pagamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog de exclusão de cobrança errada */}
      <Dialog open={!!excluirCobranca} onOpenChange={(v) => !v && setExcluirCobranca(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir cobrança</DialogTitle>
            <DialogDescription>
              Tem certeza? A cobrança de <strong>{fmt(Number(excluirCobranca?.valor))}</strong> com
              vencimento em <strong>{fmtDate(excluirCobranca?.data_vencimento)}</strong> será removida
              definitivamente, junto com a inadimplência ligada a ela. Use apenas para cobranças
              lançadas por engano — se o aluno pagou, use "Dar baixa".
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExcluirCobranca(null)} disabled={excluirLoading}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleExcluir}
              disabled={excluirLoading}
              className="gap-1"
            >
              {excluirLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Excluir cobrança
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium text-sm">{value}</div>
    </div>
  );
}

interface ContratoAtivoCardProps {
  contrato: Contrato;
  venda?: VendaVinculada;
  rotulo: { label: string; variant: "default" | "secondary" | "outline" } | null;
  podeCancelar: boolean;
  isAdmin: boolean;
  alunoNome: string;
  onCancelar: () => void;
  onPedirBaixa: (cobranca: any) => void;
}

function ContratoAtivoCard({ contrato, venda, rotulo, podeCancelar, isAdmin, alunoNome, onCancelar, onPedirBaixa }: ContratoAtivoCardProps) {
  const [alterarOpen, setAlterarOpen] = useState(false);
  const [tipoCobOpen, setTipoCobOpen] = useState(false);
  const { toast } = useToast();
  const [copiandoLink, setCopiandoLink] = useState(false);
  const [estornoCobranca, setEstornoCobranca] = useState<any | null>(null);
  const [comprovante, setComprovante] = useState<ComprovanteEstornoDados | null>(null);
  const [cobrarOpen, setCobrarOpen] = useState(false);
  const qcCard = useQueryClient();
  const vendaInfo = venda as (VendaVinculada & { id?: string; origem?: string | null; status_pagamento?: string | null }) | undefined;
  const vendaCobravel =
    vendaInfo?.id && vendaInfo.origem === "manual" && vendaInfo.tipo_cobranca === "recorrencia" &&
    ["pendente", "falha"].includes(vendaInfo.status_pagamento ?? "")
      ? vendaInfo
      : null;

  const { data: contratoDoc } = useQuery({
    queryKey: ["contrato-documento", contrato.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("contratos_documentos")
        .select("id, aceite")
        .eq("contrato_id", contrato.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  async function copiarLinkAceite() {
    if (!contratoDoc?.id) return;
    setCopiandoLink(true);
    try {
      const { data, error } = await (supabase as any).rpc("fn_criar_link_contrato", {
        p_contrato_documento_id: contratoDoc.id,
      });
      if (error) throw error;
      if (!data?.ok || !data?.token) {
        throw new Error(data?.motivo ?? "Não foi possível gerar o link.");
      }
      await navigator.clipboard.writeText(`${window.location.origin}/contrato/${data.token}`);
      toast({ title: "Link copiado! Válido por 7 dias." });
    } catch (e: any) {
      toast({
        title: "Erro ao gerar link",
        description: e?.message ?? "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setCopiandoLink(false);
    }
  }


  const { data: cobrancas = [] } = useQuery({
    queryKey: ["cobrancas-contrato", contrato.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cobrancas")
        .select("*")
        .eq("contrato_id", contrato.id)
        .order("data_vencimento", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const { data: ciclo } = useQuery({
    queryKey: ["ciclo-ativo", contrato.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("ciclos_credito")
        .select("*")
        .eq("contrato_id", contrato.id)
        .eq("status", "ativo")
        .maybeSingle();
      return data;
    },
  });

  const { data: inadimplencias = [] } = useQuery({
    queryKey: ["inadimplencias-contrato", contrato.id],
    queryFn: async () => {
      const { data } = await supabase
        .from("inadimplencias")
        .select("*")
        .eq("contrato_id", contrato.id)
        .eq("status", "aberta");
      return data ?? [];
    },
  });

  const proxCob = cobrancas.find((c) => c.status === "pendente");

  // Estornos já confirmados (selo na linha e reabertura do comprovante)
  const { data: estornosPorCobranca = {} } = useEstornosDoContrato(
    cobrancas.map((c: any) => c.id),
  );
  const { data: meuNome } = useMeuNome();

  const abrirComprovante = (c: any, registro: EstornoRegistro) => {
    setComprovante({
      aluno_nome: alunoNome,
      numero_ciclo: c.numero_ciclo,
      valor_estornado: registro.valor,
      valor_original: Number(c.valor),
      integral: c.status === "estornado",
      tid: registro.tid,
      nsu: registro.nsu,
      authorization_code: registro.authorization_code,
      return_code: registro.return_code,
      return_message: registro.return_message,
      motivo: registro.motivo ?? "—",
      executado_em: registro.created_at,
      executado_por_nome: registro.executado_por_nome ?? "Administrador",
    });
  };

  // Cobranças com tentativa automática de cartão recusada e ainda não quitadas
  const cobrancasRecusadas = cobrancas.filter(
    (c: any) => Number(c.tentativas ?? 0) > 0 && c.status !== "pago",
  );

  // A venda vinculada define total, parcelas e modalidade. Sem venda, usamos
  // a modalidade do contrato; cobranças existentes continuam sendo a fonte
  // mais precisa para contratos legados sem uma venda vinculada.
  const valores = (() => {
    const calculados = calcularValoresContrato(contrato, venda);
    if (venda) return calculados;
    const somaCob = cobrancas.reduce((s, c: any) => s + (Number(c.valor) || 0), 0);
    if (cobrancas.length > 0 && somaCob > 0) {
      return {
        ...calculados,
        total: somaCob,
        parcela: somaCob / cobrancas.length,
        quantidadeParcelas: cobrancas.length,
      };
    }
    return calculados;
  })();


  return (
    <div className="space-y-4">
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2 items-center">
              {rotulo && (
                <Badge variant={rotulo.variant}>{rotulo.label}</Badge>
              )}
              <Badge className={LABEL_STATUS[contrato.status]?.color ?? "bg-gray-500"}>
                {LABEL_STATUS[contrato.status]?.label ?? contrato.status}
              </Badge>
              <Badge variant="outline">{LABEL_PLANO[contrato.plano_tipo] ?? contrato.plano_tipo}</Badge>
              <Badge variant="outline">
                {rotuloVigenciaNovo(contrato.vigencia_tipo, contrato.plano_tipo) ??
                  (contrato.vigencia_tipo === "anual"
                  ? "Anual"
                  : contrato.vigencia_tipo === "semestral"
                    ? "Semestral"
                    : "Mensal")}

              </Badge>
              <Badge variant="outline">{LABEL_PAGAMENTO[contrato.forma_pagamento]}</Badge>
            </div>
            <div className="text-sm text-muted-foreground">
              Início {fmtDate(contrato.data_inicio)} · Fim {fmtDate(contrato.data_fim)}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {contratoDoc?.id &&
              (contratoDoc.aceite ? (
                <span className="text-xs text-emerald-500 font-medium">Contrato assinado</span>
              ) : (
                <Button variant="outline" size="sm" onClick={copiarLinkAceite} disabled={copiandoLink}>
                  {copiandoLink ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <LinkIcon className="h-4 w-4 mr-2" />
                  )}
                  Copiar link de aceite
                </Button>
              ))}
            {podeAbrirEdicaoDadosVenda(podeCancelar, cobrancas.map((c) => c.status)) && (
              <Button variant="outline" size="sm" onClick={() => setAlterarOpen(true)}>
                Alterar dados da venda
              </Button>
            )}
            {podeCancelar && !cobrancas.some((c) => ["pago", "estornado", "isento"].includes(c.status) || c.tid) && (
              <Button variant="outline" size="sm" onClick={() => setTipoCobOpen(true)}>
                Alterar tipo de cobrança
              </Button>
            )}
            {podeCancelar && (
              <Button variant="destructive" size="sm" onClick={onCancelar}>
                Cancelar contrato
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">

          {valores.recorrente && valores.meses === 1 ? (
            <Info label="Valor mensal" value={fmt(valores.parcela)} />
          ) : (
            <>
              <Info label="Valor total do contrato" value={fmt(valores.total)} />
              <Info
                label={valores.recorrente ? "Valor mensal" : "Valor da parcela"}
                value={fmt(valores.parcela)}
              />
            </>
          )}
          <Info
            label="Próxima cobrança"
            value={proxCob ? `${fmtDate(proxCob.data_vencimento)} · ${fmt(Number(proxCob.valor))}` : "—"}
          />
          {contrato.plano_tipo === "corrida" ? (
            <div className="col-span-2">
              <div className="text-xs text-muted-foreground">Créditos</div>
              <div className="font-medium text-sm">Sem controle de créditos</div>
            </div>
          ) : (
            <>
              <Info
                label="Créditos do ciclo"
                value={ciclo ? `${ciclo.creditos_usados}/${ciclo.creditos_liberados}` : "—"}
              />
              <Info
                label="Créditos contrato"
                value={contrato.creditos_total != null ? String(contrato.creditos_total) : "—"}
              />
            </>
          )}

        </div>
        <MensalidadesAtraso2027 contratoId={contrato.id} />
      </Card>

      {inadimplencias.length > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Inadimplências em aberto</AlertTitle>
          <AlertDescription>
            <ul className="mt-2 space-y-1">
              {inadimplencias.map((i) => {
                const dias = Math.floor(
                  (Date.now() - new Date(i.data_vencimento + "T00:00:00").getTime()) /
                    86400000,
                );
                return (
                  <li key={i.id} className="flex justify-between gap-3 text-sm">
                    <span>
                      Venc. {fmtDate(i.data_vencimento)} · {dias} dia(s) em atraso
                    </span>
                    <span className="font-semibold">{fmt(Number(i.valor))}</span>
                  </li>
                );
              })}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      {cobrancasRecusadas.length > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Mensalidade recusada no cartão</AlertTitle>
          <AlertDescription>
            <ul className="mt-2 space-y-1">
              {cobrancasRecusadas.map((c: any) => (
                <li key={c.id} className="flex justify-between gap-3 text-sm">
                  <span>
                    Venc. {fmtDate(c.data_vencimento)} · {c.tentativas}ª tentativa ·{" "}
                    {c.motivo_recusa ?? "motivo não informado"}
                    {c.tentativas >= 3 && " · tentativas automáticas esgotadas"}
                  </span>
                  <span className="font-semibold">{fmt(Number(c.valor))}</span>
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}



      <Card className="p-5">
        <h3 className="font-medium flex items-center gap-2 mb-3">
          <CreditCard className="h-4 w-4" /> Cobranças
        </h3>
        {cobrancas.length === 0 ? (
          <div className="text-sm text-muted-foreground">Nenhuma cobrança registrada.</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8 text-center">#</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Pgto</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Recebido via</TableHead>
                <TableHead>TID</TableHead>
                {podeCancelar && <TableHead className="text-right">Ação</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {cobrancas.map((c, idx) => {
                const estornos = estornosPorCobranca[c.id] ?? [];
                const totalEstornado = estornos.reduce((s, e) => s + e.valor, 0);
                const estornoParcial =
                  totalEstornado > 0 &&
                  c.status !== "estornado" &&
                  totalEstornado < Number(c.valor) - 0.001;
                // Estornada por inteiro e recebida de novo por baixa manual.
                const estornoRecebidoDeNovo =
                  totalEstornado > 0 &&
                  c.status === "pago" &&
                  totalEstornado >= Number(c.valor) - 0.001;
                const podeEstornar =
                  isAdmin && (c.gateway === "rede" || (c.gateway === "inter_pix" && !!c.origem)) && !!c.tid &&
                  (c.status === "pago" || estornoParcial) &&
                  totalEstornado < Number(c.valor) - 0.001;

                return (
                <TableRow key={c.id} className={c.status === "pago" ? "opacity-60" : ""}>
                  <TableCell className="text-center text-xs text-muted-foreground font-mono">{idx + 1}</TableCell>
                  <TableCell className="whitespace-nowrap">{fmtDate(c.data_vencimento)}</TableCell>
                  <TableCell className="whitespace-nowrap">{c.data_pagamento ? fmtDate(c.data_pagamento) : "—"}</TableCell>
                  <TableCell className="whitespace-nowrap font-medium">{fmt(Number(c.valor))}</TableCell>
                  <TableCell>
                    <Badge
                      className={
                        c.status === "pago"
                          ? "bg-green-600 hover:bg-green-600"
                          : c.status === "atrasado"
                          ? "bg-red-600 hover:bg-red-600"
                          : c.status === "cancelado"
                          ? "bg-gray-500 hover:bg-gray-500"
                          : c.status === "estornado"
                          ? "bg-orange-600 hover:bg-orange-600"
                          : "bg-yellow-500 hover:bg-yellow-500 text-black"
                      }
                    >
                      {c.status === "pago" ? "Pago" :
                       c.status === "pendente" ? "Pendente" :
                       c.status === "atrasado" ? "Atrasado" :
                       c.status === "cancelado" ? "Cancelado" :
                       c.status === "estornado" ? "Estornado" :
                       c.status}
                    </Badge>
                    {estornoParcial && (
                      <Badge
                        variant="outline"
                        className="mt-1 block w-fit border-orange-500 text-orange-600"
                      >
                        Estorno parcial {fmt(totalEstornado)} de {fmt(Number(c.valor))}
                      </Badge>
                    )}
                    {estornoRecebidoDeNovo && (
                      <Badge
                        variant="outline"
                        className="mt-1 block w-fit border-muted-foreground/40 text-muted-foreground"
                      >
                        Estornado e recebido novamente
                      </Badge>
                    )}

                    {Number((c as any).tentativas ?? 0) > 0 && (c as any).status !== "pago" && (
                      <Badge
                        variant="outline"
                        className="mt-1 block w-fit border-destructive text-destructive"
                        title={(c as any).motivo_recusa ?? "Cobrança recusada"}
                      >
                        Recusada ({(c as any).tentativas}x)
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-xs">
                    {podeEditarFormaCobranca(c.status, podeCancelar) ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 gap-1 px-2 text-xs"
                        onClick={() => setAlterarOpen(true)}
                        aria-label={`Alterar forma de pagamento da cobrança ${idx + 1}`}
                      >
                        {labelFormaPagamento(c.forma_pagamento)}
                        <Pencil className="h-3 w-3" />
                      </Button>
                    ) : (
                      labelFormaPagamento(c.forma_pagamento)
                    )}
                  </TableCell>

                  <TableCell className="text-xs font-mono text-muted-foreground">
                    {c.tid ?? "—"}
                  </TableCell>
                  {podeCancelar && (
                    <TableCell className="text-right">
                      <div className="flex flex-wrap justify-end gap-1">
                        {(c.status === "pendente" || c.status === "atrasado" || c.status === "estornado") && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs gap-1 border-green-600 text-green-700 hover:bg-green-50"
                            onClick={() => onPedirBaixa(c)}
                          >
                            <CheckCircle className="h-3 w-3" />
                            Dar baixa
                          </Button>
                        )}
                        {vendaCobravel && podeCobrarPrimeiroCiclo({
                          isAdmin,
                          status: c.status,
                          numeroCiclo: c.numero_ciclo,
                          formaContrato: contrato.forma_pagamento,
                          tentativas: Number((c as any).tentativas ?? 0),
                        }) && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs gap-1"
                            onClick={() => setCobrarOpen(true)}
                          >
                            <CreditCard className="h-3 w-3" />
                            Cobrar
                          </Button>
                        )}
                        {podeEstornar && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs gap-1 border-orange-500 text-orange-600 hover:bg-orange-50"
                            onClick={() => setEstornoCobranca(c)}
                          >
                            <Undo2 className="h-3 w-3" />
                            Estornar
                          </Button>
                        )}
                        {estornos.length > 0 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs gap-1"
                            onClick={() => abrirComprovante(c, estornos[estornos.length - 1])}
                          >
                            <ReceiptText className="h-3 w-3" />
                            Comprovante
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
                );
              })}
            </TableBody>

          </Table>
        )}
      </Card>

      <AlterarDadosVendaDialog
        open={alterarOpen}
        onOpenChange={setAlterarOpen}
        contratoId={contrato.id}
        cobrancas={cobrancas}
      />
      <AlterarTipoCobrancaDialog
        open={tipoCobOpen}
        onOpenChange={setTipoCobOpen}
        contrato={contrato}
        cobrancas={cobrancas}
      />

      {estornoCobranca && (
        <EstornarCobrancaDialog
          open={!!estornoCobranca}
          onOpenChange={(o) => !o && setEstornoCobranca(null)}
          cobranca={estornoCobranca}
          alunoNome={alunoNome}
          onEstornado={(comp) => {
            setEstornoCobranca(null);
            setComprovante({
              aluno_nome: alunoNome,
              numero_ciclo: comp.numero_ciclo,
              valor_estornado: Number(comp.valor_estornado),
              valor_original: Number(comp.valor_original),
              total_estornado: Number(comp.total_estornado),
              integral: comp.integral,
              tid: comp.tid,
              nsu: comp.nsu,
              authorization_code: comp.authorization_code,
              return_code: comp.return_code,
              return_message: comp.return_message,
              motivo: comp.motivo,
              executado_em: comp.executado_em,
              executado_por_nome: meuNome || "Administrador",
            });
          }}
        />
      )}

      {vendaCobravel && cobrarOpen && (
        <PagarCartaoDialog
          open={cobrarOpen}
          onOpenChange={setCobrarOpen}
          vendaId={vendaCobravel.id!}
          alunoId={contrato.aluno_id as string}
          valor={Number(cobrancas.find((x: any) => x.numero_ciclo === 1)?.valor ?? 0)}
          recorrencia
          parcelasTotais={Number(vendaCobravel.parcelas ?? 12)}
          onSuccess={() => {
            setCobrarOpen(false);
            invalidarPagamentos(qcCard);
          }}
        />
      )}

      <ComprovanteEstornoDialog
        dados={comprovante}
        open={!!comprovante}
        onOpenChange={(o) => !o && setComprovante(null)}
      />
    </div>
  );
}
