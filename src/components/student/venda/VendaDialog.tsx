import { NOVA_VENDA_R1, filtrarPlanosLegadoR1, opcoesPlanosVisiveis, OPCOES_PLANOS_R1 } from "@/lib/novaVendaAbas";
import { planoBaseAtivoDe, sugerirVarianteCorrida } from "@/lib/corridaPlanoBase";
import { useState, useEffect, ReactNode } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { queryPlanoPrincipalAtivo } from "@/lib/planoPrincipal";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { inicioSugeridoRenovacao } from "@/lib/renovacaoAntecipada";
import { VendaProdutos } from "./VendaProdutos";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ShoppingCart, Calendar, Repeat, Zap, Check, ArrowLeft, Activity, Infinity as InfinityIcon, CalendarIcon } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatBRL, type Frequencia } from "@/lib/vendas";
import { filtrarLegadoVendavel } from "@/lib/vendas2027";
import { useAuth } from "@/contexts/AuthContext";
import { calcularTotaisVenda, type TipoCobranca } from "@/lib/vendas-calc";
import { cn } from "@/lib/utils";
import { gerarDocumentoContrato } from "@/lib/contratosDocumentos";
import { PaymentFields } from "./PaymentFields";
import { TipoCobrancaSection } from "./TipoCobrancaSection";
import { PagamentoStep, type Modalidade, type Canal } from "./PagamentoStep";
import { ServicosPlanoStep } from "./ServicosPlanoStep";
import { Venda2027Steps } from "./Venda2027Steps";
import { VendaSemestral, useItensSemestral, CHAVE_SEMESTRAL } from "./VendaSemestral";
import { VendaRetroativaSection } from "./VendaRetroativaSection";
import { BANDEIRAS_PADRAO, type Bandeira } from "@/types/adquirente";
import { formaExigeBandeira, formaPermiteParcelas, formaRecebimentoDaModalidade, validarBaixaCartao } from "@/lib/formasRecebimento";
import { semItensAgregadora } from "@/lib/semestral";
import { PagarCartaoDialog } from "@/components/pagamentos/PagarCartaoDialog";
import { useUserRoles } from "@/hooks/useUserRoles";
import { invalidatePlanoCaches } from "@/lib/planoCache";
import {
  getRegrasServicosPorPlano,
  planoTemEtapaServicos,
  montarServicosInclusos,
  requerEscolhaServico,
  mapModalidadeParaContrato,
  type OpcaoConsulta,
  type ServicosInclusos,
} from "@/lib/vendas-servicos";


type Props = {
  alunoId: string; alunoNome: string; open: boolean; onOpenChange: (v: boolean) => void;
  /** Renovação antecipada (só admin): início sugerido hoje, editável para passado ou futuro. */
  renovacaoAntecipada?: boolean;
};

const FREQ_OPTIONS: { value: Frequencia; label: string; desc: string }[] = [
  { value: "1x", label: "1x por semana", desc: "4 sessões/mês · 52 sessões/ano" },
  { value: "2x", label: "2x por semana", desc: "8 sessões/mês · 104 sessões/ano" },
  { value: "3x", label: "3x por semana", desc: "12 sessões/mês · 156 sessões/ano" },
  { value: "livre", label: "Livre", desc: "Acesso ilimitado no período" },
];


const LABEL_PLANO_BASE: Record<string, string> = {
  start: "Start", start_plus: "Start+", power: "Power", pro: "Pro", max: "Max",
};

function StepIndicator({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="flex items-center justify-between gap-2 mb-6 px-1">
      {steps.map((label, i) => {
        const n = i + 1;
        const active = n === current;
        const done = n < current;
        return (
          <div key={label} className="flex items-center gap-2 flex-1">
            <div
              className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 transition",
                done && "bg-primary text-primary-foreground",
                active && "bg-primary text-primary-foreground ring-4 ring-primary/20",
                !active && !done && "bg-muted text-muted-foreground"
              )}
            >
              {done ? <Check className="w-4 h-4" /> : n}
            </div>
            <span className={cn("text-sm font-medium", active ? "text-foreground" : "text-muted-foreground")}>{label}</span>
            {i < steps.length - 1 && <div className={cn("h-px flex-1 mx-2", done ? "bg-primary" : "bg-border")} />}
          </div>
        );
      })}
    </div>
  );
}

function RadioCard({
  selected, onClick, icon, title, subtitle, right, children,
}: {
  selected: boolean; onClick: () => void; icon?: ReactNode; title: ReactNode; subtitle?: ReactNode; right?: ReactNode; children?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full text-left flex items-start gap-3 rounded-xl border px-4 py-3 transition-all",
        selected ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "border-border hover:border-primary/40"
      )}
    >
      {icon && <div className={cn("mt-0.5 shrink-0", selected ? "text-primary" : "text-muted-foreground")}>{icon}</div>}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className={cn("font-medium", selected ? "text-foreground" : "text-foreground/90")}>{title}</span>
          {right}
        </div>
        {subtitle && <div className="text-xs text-muted-foreground mt-0.5">{subtitle}</div>}
        {children && <div className="mt-2">{children}</div>}
      </div>
    </button>
  );
}

const PLANO_STEPS_FULL = ["Frequência", "Plano", "Serviços", "Resumo", "Pagamento"];
const PLANO_STEPS_BASE = ["Frequência", "Plano", "Resumo", "Pagamento"];


export function VendaDialog({ alunoId, alunoNome, open, onOpenChange, renovacaoAntecipada = false }: Props) {
  const qc = useQueryClient();
  const { data: roles } = useUserRoles();
  const isCoordAdmin = !!roles?.isCoordAdmin;
  const isAdmin = !!roles?.isAdmin;
  const { user: userAtual } = useAuth();
  const { data: isProfessor = false } = useQuery({
    queryKey: ["venda-is-professor", userAtual?.id],
    queryFn: async () => {
      const { data } = await supabase.rpc("has_role", { _user_id: userAtual!.id, _role: "professor" });
      return !!data;
    },
    enabled: !!userAtual && open,
    staleTime: 5 * 60_000,
  });
  // Venda 2027: admin, coordenador e professor (consultores) — mesma regra de fn_venda_2027_criar.
  const podeVender2027 = isCoordAdmin || isProfessor;
  const [modo2027, setModo2027] = useState(false);
  useEffect(() => { if (!open) setModo2027(false); }, [open]);

  const [tab, setTab] = useState<"planos" | "servicos" | "produtos">("planos");
  // Nova Venda R1: opção escolhida na aba Planos (Start/Power/Pro/Consultoria = 2027; demais = fluxo legado).
  const [opcaoPlano, setOpcaoPlano] = useState("");
  useEffect(() => { if (!open) setOpcaoPlano(""); }, [open]);
  useEffect(() => { setOpcaoPlano(""); }, [tab]);
  const opcaoR1 = OPCOES_PLANOS_R1.find((o) => o.chave === opcaoPlano);
  // Plano Semestral: o grupo só aparece quando o servidor devolve itens para este aluno.
  const { data: itensSemestral = [] } = useItensSemestral(alunoId, open && podeVender2027);

  // Plano wizard
  const [pStep, setPStep] = useState(1);
  const [frequencia, setFrequencia] = useState<Frequencia | "">("");
  const [atividadeSel, setAtividadeSel] = useState<"treinamento_funcional" | "corrida">("treinamento_funcional");
  const [planoId, setPlanoId] = useState<string>("");
  const [mostrarTodasCorrida, setMostrarTodasCorrida] = useState(false);

  // Servico wizard
  const [sStep, setSStep] = useState(1);
  const [servicoId, setServicoId] = useState<string>("");

  // Resumo
  const [statusPagamento, setStatusPagamento] = useState<"pendente" | "pago">("pendente");
  const [observacoes, setObservacoes] = useState("");
  const [desconto, setDesconto] = useState(0);
  const [formaPagamento, setFormaPagamento] = useState<string | null>(null);
  const [parcelas, setParcelas] = useState(1);
  const [dataInicio, setDataInicio] = useState<Date>(new Date());

  // Venda retroativa / ajuste de valor na Corrida (exclusivo admin)
  const hojeStr = format(new Date(), "yyyy-MM-dd");
  const [retroAberto, setRetroAberto] = useState(false);
  const [valorManual, setValorManual] = useState("");
  const [dataVendaRetro, setDataVendaRetro] = useState(hojeStr);
  const [bandeiraRetro, setBandeiraRetro] = useState<Bandeira>("visa");
  const [dataPagRetro, setDataPagRetro] = useState(hojeStr);
  const [motivoRetro, setMotivoRetro] = useState("");

  // Novo: tipo de cobrança / pagamento (Plano)
  const [tipoCobranca, setTipoCobranca] = useState<TipoCobranca | null>(null);
  const [aluno2025, setAluno2025] = useState(false);
  const [modalidade, setModalidade] = useState<Modalidade | null>(null);
  const [canalCartao, setCanalCartao] = useState<Canal | null>(null);

  // Cartão dialog (REDE)
  const [cartaoDialog, setCartaoDialog] = useState<{ vendaId: string; valor: number; recorrencia: boolean; parcelasTotais: number; servicosInclusos: ServicosInclusos | null } | null>(null);

  // Serviços bônus do plano
  const [opcaoServicoId, setOpcaoServicoId] = useState<string | null>(null);
  const [opcaoServico, setOpcaoServico] = useState<OpcaoConsulta | null>(null);

  // Modo do contrato em relação ao plano vigente
  const [modoContrato, setModoContrato] = useState<"substituir" | "renovacao" | "adicional">("substituir");


  const reset = () => {
    setPStep(1); setFrequencia(""); setAtividadeSel("treinamento_funcional"); setPlanoId("");
    setSStep(1); setServicoId("");
    setStatusPagamento("pendente"); setObservacoes("");
    setDesconto(0); setFormaPagamento(null); setParcelas(1);
    setDataInicio(new Date());
    const h = format(new Date(), "yyyy-MM-dd");
    setRetroAberto(false); setValorManual(""); setDataVendaRetro(h);
    setBandeiraRetro("visa"); setDataPagRetro(h); setMotivoRetro("");
    setTipoCobranca(null); setModalidade(null); setCanalCartao(null);
    setOpcaoServicoId(null); setOpcaoServico(null);
    setModoContrato("substituir");
    // aluno2025 preservado pelo fetch abaixo
  };



  useEffect(() => { if (!open) reset(); }, [open]);
  useEffect(() => { reset(); }, [tab]);

  // Preload aluno_2025 do aluno
  const { data: alunoInfo } = useQuery({
    queryKey: ["aluno-2025-flag", alunoId],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("alunos").select("aluno_2025").eq("id", alunoId).maybeSingle();
      return data || { aluno_2025: false };
    },
    enabled: open,
  });
  useEffect(() => {
    if (alunoInfo) setAluno2025(!!alunoInfo.aluno_2025);
  }, [alunoInfo]);

  // Plano vigente do aluno (para definir Renovação/Adicional/Substituir)
  const { data: planoVigente } = useQuery({
    queryKey: ["plano-vigente-venda", alunoId],
    queryFn: async () => {
      const { data } = await queryPlanoPrincipalAtivo(
        alunoId,
        "id, tipo, data_inicio, data_fim, duracao_meses, renovacao_automatica",
      );
      return data || null;
    },
    enabled: open && tab === "planos",
  });

  // Plano de Corrida vigente (para sugerir renovação antecipada na Corrida)
  const { data: planoCorridaVigente } = useQuery({
    queryKey: ["plano-corrida-vigente-venda", alunoId],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("planos")
        .select("id, tipo, data_inicio, data_fim, duracao_meses, renovacao_automatica")
        .eq("aluno_id", alunoId)
        .eq("ativo", true)
        .eq("atividade", "corrida")
        .order("data_fim", { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle();
      return data || null;
    },
    enabled: open && tab === "planos",
  });

  // Contratos ativos do aluno — usados para sugerir a variante de Corrida
  const { data: contratosAtivos = [] } = useQuery({
    queryKey: ["contratos-ativos-venda", alunoId],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("contratos")
        .select("id, plano_tipo, status")
        .eq("aluno_id", alunoId)
        .eq("status", "ativo");
      return data || [];
    },
    enabled: open && tab === "planos",
  });

  // Plano base mais relevante entre os contratos ativos (ignora Corrida)
  const planoBaseAtivo: string | null = planoBaseAtivoDe(
    (contratosAtivos as any[]).map((c) => c.plano_tipo),
  );

  // Calcula término do vigente (data_fim ou início + duração)
  const fimVigente = (() => {
    if (!planoVigente) return null;
    if (planoVigente.data_fim) return new Date(planoVigente.data_fim + "T00:00:00");
    const d = new Date(planoVigente.data_inicio + "T00:00:00");
    d.setMonth(d.getMonth() + (planoVigente.duracao_meses || 1));
    return d;
  })();

  const fimCorridaVigente = (() => {
    if (!planoCorridaVigente) return null;
    if (planoCorridaVigente.data_fim) return new Date(planoCorridaVigente.data_fim + "T00:00:00");
    const d = new Date(planoCorridaVigente.data_inicio + "T00:00:00");
    d.setMonth(d.getMonth() + (planoCorridaVigente.duracao_meses || 1));
    return d;
  })();

  const { data: planos = [], isLoading: lp } = useQuery({
    queryKey: ["planos-catalogo-ativos"],
    queryFn: async () => {
      const { data } = await semItensAgregadora((supabase as any).from("planos_catalogo").select("*").eq("ativo", true)).order("valor");
      // Aba de planos atuais: só itens legados vendáveis hoje; os 2027 vendem em "Planos 2027".
      return filtrarLegadoVendavel<any>(data || [], format(new Date(), "yyyy-MM-dd"));
    },
    enabled: open,
  });

  const { data: servicos = [], isLoading: ls } = useQuery({
    queryKey: ["servicos-catalogo-ativos"],
    queryFn: async () => {
      const { data } = await (supabase as any)
        .from("servicos_catalogo")
        .select("*")
        .eq("ativo", true)
        .or("codigo.is.null,codigo.neq.avaliacao_funcional_portal")
        .order("nome");
      return filtrarLegadoVendavel<any>(data || [], format(new Date(), "yyyy-MM-dd"));
    },
    enabled: open,
  });

  const modoCorrida = atividadeSel === "corrida";
  const planosFiltrados = NOVA_VENDA_R1
    ? (opcaoR1?.tipo === "legado" ? filtrarPlanosLegadoR1<any>(planos, opcaoR1.chave) : [])
    : modoCorrida
    ? planos.filter((p: any) => p.atividade === "corrida")
    : planos.filter((p: any) => p.frequencia === frequencia && p.atividade !== "corrida");
  const planoSelecionado = planos.find((p: any) => p.id === planoId);
  const servicoSelecionado = servicos.find((s: any) => s.id === servicoId);

  const planoEhCorrida = planoSelecionado?.atividade === "corrida";

  // Pré-seleciona a variante de Corrida correspondente ao plano base ativo
  useEffect(() => {
    if (!modoCorrida || planoId || planosFiltrados.length === 0) return;
    const sug = sugerirVarianteCorrida<any>(planosFiltrados, planoBaseAtivo);
    if (sug) setPlanoId(sug.id);
  }, [modoCorrida, planoId, planosFiltrados.length, planoBaseAtivo]);

  // Modo do contrato: Corrida com plano vigente sugere renovação; demais mantêm o comportamento atual
  useEffect(() => {
    if (planoEhCorrida) setModoContrato(planoCorridaVigente ? "renovacao" : "adicional");
    else if (planoVigente) setModoContrato("renovacao");
    else setModoContrato("substituir");
  }, [planoVigente?.id, planoCorridaVigente?.id, planoEhCorrida]);

  // Ajusta data de início conforme o modo de contrato:
  // - renovacao (Corrida) → data de término da Corrida vigente
  // - renovacao (demais)  → dia seguinte ao fim do plano vigente
  // - adicional / substituir → hoje
  useEffect(() => {
    if (planoEhCorrida && modoContrato === "renovacao" && fimCorridaVigente) {
      setDataInicio(new Date(fimCorridaVigente));
    } else if (modoContrato === "renovacao" && renovacaoAntecipada) {
      setDataInicio(inicioSugeridoRenovacao());
    } else if (modoContrato === "renovacao" && fimVigente) {
      const proxima = new Date(fimVigente);
      proxima.setDate(proxima.getDate() + 1);
      setDataInicio(proxima);
    } else {
      setDataInicio(new Date());
    }
  }, [modoContrato, fimVigente?.getTime(), fimCorridaVigente?.getTime(), planoEhCorrida, renovacaoAntecipada]);

  const isAgregadora = /gympass|wellhub|total\s?pass/i.test(planoSelecionado?.nome || "");

  // Agregadoras: início sempre no dia 1 do mês corrente
  useEffect(() => {
    if (!isAgregadora) return;
    const hoje = new Date();
    setDataInicio(new Date(hoje.getFullYear(), hoje.getMonth(), 1));
  }, [isAgregadora, modoContrato, fimVigente?.getTime()]);

  const valorCatalogoCorrida = Number(planoSelecionado?.valor || 0);
  const valorManualNum = valorManual.trim() === "" ? null : Number(valorManual.replace(",", "."));
  const valorManualValido =
    isAdmin && planoEhCorrida && !isAgregadora &&
    valorManualNum !== null && Number.isFinite(valorManualNum) && valorManualNum > valorCatalogoCorrida;
  const erroValorManual =
    isAdmin && planoEhCorrida && !isAgregadora &&
    valorManualNum !== null && (!Number.isFinite(valorManualNum) || valorManualNum < valorCatalogoCorrida)
      ? "Valor cobrado não pode ser menor que o catálogo (use desconto)"
      : null;
  const valorPlanoEfetivo = valorManualValido && valorManualNum !== null ? valorManualNum : valorCatalogoCorrida;
  const modoRetroativoCorrida =
    isAdmin && planoEhCorrida && !isAgregadora && (valorManualValido || dataVendaRetro < hojeStr);
  const formaRecRetro = formaRecebimentoDaModalidade(modalidade, canalCartao);
  const jaPagoRetroEfetivo =
    modoRetroativoCorrida &&
    statusPagamento === "pago" &&
    modalidade !== null &&
    modalidade !== "pendente" &&
    !(modalidade === "cartao_credito" && (tipoCobranca === "recorrencia" || canalCartao === "online"));
  const erroBaixaRetro =
    jaPagoRetroEfetivo ? validarBaixaCartao(formaRecRetro, bandeiraRetro, parcelas || 1) : null;

  const totaisPlano = planoSelecionado
    ? calcularTotaisVenda({
        valorPlano: valorPlanoEfetivo,
        desconto: valorManualValido ? 0 : desconto,
        periodoMeses: planoSelecionado.periodo_meses || 1,
        tipoCobranca,
        aluno2025,
      })
    : null;

  const venderServico = useMutation({
    mutationFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const valor = Number(servicoSelecionado.valor || 0);
      const valorFinal = Math.max(0, valor - (desconto || 0));
      const { error } = await (supabase as any).from("vendas").insert({
        aluno_id: alunoId,
        tipo: "servico",
        catalogo_id: servicoSelecionado.id,
        nome_snapshot: servicoSelecionado.nome,
        valor,
        desconto: desconto || 0,
        valor_final: valorFinal,
        forma_pagamento: formaPagamento,
        parcelas: parcelas || 1,
        vendedor_id: user?.id,
        status_pagamento: statusPagamento,
        observacoes: observacoes.trim() || null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Venda registrada com sucesso");
      qc.invalidateQueries({ queryKey: ["vendas-aluno", alunoId] });
      qc.invalidateQueries({ queryKey: ["creditos-aluno", alunoId] });
      invalidatePlanoCaches(qc, alunoId);
      onOpenChange(false);
    },
    onError: (e: any) => toast.error(e.message),
  });

  const regraServicos = getRegrasServicosPorPlano(planoSelecionado?.nome);
  const hasServicos = !!regraServicos;
  const servicosInclusos: ServicosInclusos = montarServicosInclusos(regraServicos, opcaoServico);
  const planoSteps = hasServicos ? PLANO_STEPS_FULL : PLANO_STEPS_BASE;
  const displayStep = hasServicos ? pStep : (pStep < 4 ? pStep : pStep - 1);

  // Cria créditos de serviços para vendas não recorrentes (recorrência usa a RPC).
  // Regra permanente: sempre amarrar ao `vendaId` via `origem_id`.
  // Usamos inserção condicional porque o índice único `idx_creditos_unicos_por_venda`
  // é parcial (WHERE ativo = true AND origem_id IS NOT NULL) e o Supabase JS client
  // não consegue usar ON CONFLICT em índices parciais.
  const criarCreditosServicos = async (svc: ServicosInclusos, vendaId: string) => {
    if (!vendaId) throw new Error("vendaId obrigatório para criar créditos de serviço");
    const linhas: { atividade: string; quantidade_inicial: number }[] = [];
    if (svc.avaliacao_funcional > 0) linhas.push({ atividade: "Avaliação Funcional", quantidade_inicial: svc.avaliacao_funcional });
    if (svc.nutricao > 0) linhas.push({ atividade: "Nutrição", quantidade_inicial: svc.nutricao });
    if (svc.reabilitacao > 0) linhas.push({ atividade: "Reabilitação", quantidade_inicial: svc.reabilitacao });
    if (!linhas.length) return;

    for (const linha of linhas) {
      // Verificar se já existe para evitar duplicata (índice parcial não suporta ON CONFLICT via JS client)
      const { data: existente } = await (supabase as any)
        .from("creditos_aluno")
        .select("id")
        .eq("aluno_id", alunoId)
        .eq("atividade", linha.atividade)
        .eq("origem_tipo", "plano")
        .eq("origem_id", vendaId)
        .eq("ativo", true)
        .maybeSingle();

      if (existente) continue;

      const { error } = await (supabase as any)
        .from("creditos_aluno")
        .insert({
          aluno_id: alunoId,
          origem_tipo: "plano",
          origem_id: vendaId,
          ativo: true,
          ...linha,
        });
      if (error) throw error;
    }
  };


  // Atualiza o registro `planos` criado pelo trigger `fn_processar_venda`
  // (linkado a `vendas.plano_id`) refletindo a venda. Não insere novo plano —
  // o trigger já criou um placeholder. Honra o modo de contrato escolhido.
  const atualizarPlanoDaVenda = async (params: {
    planoId: string;
    nome: string;
    valor: number;
    dataInicio: Date;
    duracaoMeses: number;
    svc: ServicosInclusos;
    formaPagamento: string | null;
    parcelas: number;
    recorrencia: boolean;
    modo: "substituir" | "renovacao" | "adicional";
  }) => {
    const inicio = format(params.dataInicio, "yyyy-MM-dd");
    const fimDate = new Date(params.dataInicio);
    fimDate.setMonth(fimDate.getMonth() + params.duracaoMeses);
    const fim = format(fimDate, "yyyy-MM-dd");

    const servicosArr: string[] = [];
    if (params.svc.avaliacao_funcional > 0) servicosArr.push(`${params.svc.avaliacao_funcional} Avaliação Funcional`);
    if (params.svc.nutricao > 0) servicosArr.push(`${params.svc.nutricao} Consultas Nutrição`);
    if (params.svc.reabilitacao > 0) servicosArr.push(`${params.svc.reabilitacao} Consultas Reabilitação`);

    // Substituir: desativa demais planos ativos do aluno (mantém o novo) e
    // desativa créditos vinculados a esses planos para limpar a tabela
    // "Serviços e Créditos Contratados".
    if (params.modo === "substituir") {
      const { data: outrosPlanos } = await (supabase as any)
        .from("planos")
        .select("id")
        .eq("aluno_id", alunoId)
        .eq("ativo", true)
        .neq("id", params.planoId);
      const outrosIds = (outrosPlanos ?? []).map((p: any) => p.id);
      if (outrosIds.length > 0) {
        const hoje = format(new Date(), "yyyy-MM-dd");
        await (supabase as any)
          .from("planos")
          .update({ ativo: false, data_fim: hoje })
          .in("id", outrosIds);
        const { data: vendasDosPlanos } = await (supabase as any)
          .from("vendas")
          .select("id")
          .in("plano_id", outrosIds);
        const vendasIds = (vendasDosPlanos ?? []).map((v: any) => v.id);
        if (vendasIds.length > 0) {
          await (supabase as any)
            .from("creditos_aluno")
            .update({ ativo: false })
            .eq("aluno_id", alunoId)
            .eq("origem_tipo", "plano")
            .in("origem_id", vendasIds);
        }
      }
    }

    // Renovação: desativa planos principais anteriores JÁ VENCIDOS para não
    // acumular registros ativos concorrentes (origem do "plano sumido").
    if (params.modo === "renovacao") {
      const hoje = format(new Date(), "yyyy-MM-dd");
      const { data: vencidos } = await (supabase as any)
        .from("planos")
        .select("id")
        .eq("aluno_id", alunoId)
        .eq("ativo", true)
        .eq("atividade", "treinamento_funcional")
        .neq("id", params.planoId)
        .lt("data_fim", hoje);
      const vencidosIds = (vencidos ?? []).map((p: any) => p.id);
      if (vencidosIds.length > 0) {
        await (supabase as any).from("planos").update({ ativo: false }).in("id", vencidosIds);
      }
    }


    await (supabase as any).from("planos").update({
      tipo: params.nome,
      valor: params.valor,
      data_inicio: inicio,
      data_fim: fim,
      duracao_meses: params.duracaoMeses,
      servicos: servicosArr,
      ativo: true,
      renovacao_automatica: params.recorrencia,
      forma_pagamento_padrao: params.formaPagamento,
      parcelas_padrao: params.parcelas || 1,
    }).eq("id", params.planoId);
  };

  const tipoCobrancaSel = tipoCobranca;
  const modalidadeSel = modalidade;
  const canalCartaoSel = canalCartao;
  const descontoSel = desconto;
  const parcelasSel = parcelas;
  const totaisPlanoSel = totaisPlano;
  const venderPlano = useMutation({
    mutationFn: async () => {
      const agreg = isAgregadora;
      const tipoCobranca: TipoCobranca | null = agreg ? "tradicional" : tipoCobrancaSel;
      const modalidade: Modalidade | null = agreg ? "dinheiro" : modalidadeSel;
      const canalCartao = agreg ? null : canalCartaoSel;
      const desconto = agreg || valorManualValido ? 0 : descontoSel;
      const parcelas = agreg ? 1 : parcelasSel;
      const totaisPlano = agreg
        ? { subtotalPlano: 0, taxaMensal: 0, total: 0, mensalEstimado: 0 } as any
        : totaisPlanoSel;
      if (!planoSelecionado || !tipoCobranca || !modalidade || !totaisPlano) {
        throw new Error("Dados de pagamento incompletos");
      }
      if (modalidade === "cartao_credito" && tipoCobranca === "tradicional" && !canalCartao) {
        throw new Error("Selecione o canal do cartão (maquininha ou online)");
      }
      if (hasServicos && requerEscolhaServico(regraServicos) && !opcaoServico) {
        throw new Error("Selecione a opção de serviços incluídos no plano");
      }
      if (erroValorManual) throw new Error(erroValorManual);
      if (modoRetroativoCorrida) {
        if (!motivoRetro.trim()) throw new Error("Informe o motivo da venda retroativa ou do ajuste de valor");
        if (jaPagoRetroEfetivo && erroBaixaRetro) throw new Error(erroBaixaRetro);
      }

      const { data: { user } } = await supabase.auth.getUser();
      const valor = agreg ? 0 : valorPlanoEfetivo;
      const valorFinal = totaisPlano.subtotalPlano;
      const formaPgto = mapForma(modalidade, canalCartao);
      const canal = agreg ? "manual" : modalidade === "cartao_credito"
        ? (tipoCobranca === "recorrencia" ? "online" : canalCartao)
        : modalidade === "pix_automatico" || modalidade === "boleto" || modalidade === "pix_avista"
          ? "online"
          : modalidade === "debito" ? "maquininha"
          : modalidade === "dinheiro" ? "manual"
          : null;

      // status inicial
      const cartaoOnline =
        modalidade === "cartao_credito" && (tipoCobranca === "recorrencia" || canalCartao === "online");
      const initialStatus: "pendente" | "pago" = agreg || jaPagoRetroEfetivo ? "pago"
        : modalidade === "pendente" ? "pendente"
        : cartaoOnline ? "pendente"  // será atualizado pelo PagarCartaoDialog
        : statusPagamento;

      const { data: vendaIns, error } = await (supabase as any).from("vendas").insert({
        aluno_id: alunoId,
        tipo: "plano",
        catalogo_id: planoSelecionado.id,
        nome_snapshot: planoSelecionado.nome,
        valor,
        desconto: desconto || 0,
        valor_final: valorFinal,
        forma_pagamento: formaPgto,
        parcelas: parcelas || 1,
        vendedor_id: user?.id,
        status_pagamento: initialStatus,
        observacoes: (observacoes.trim() || (agreg ? "Adesão via plataforma (sem cobrança ao aluno)" : "")) || null,
        data_venda: modoRetroativoCorrida && dataVendaRetro ? dataVendaRetro : format(dataInicio, "yyyy-MM-dd"),
        tipo_cobranca: tipoCobranca,
        taxa_mensal: totaisPlano.taxaMensal,
        modalidade_pagamento: modalidade,
        canal_pagamento: canal,
      }).select("id, plano_id").single();
      if (error) throw error;

      try {
      // Atualiza flag aluno_2025 se mudou
      if (tipoCobranca === "recorrencia" && aluno2025 !== !!alunoInfo?.aluno_2025) {
        await (supabase as any).from("alunos").update({ aluno_2025: aluno2025 }).eq("id", alunoId);
      }

      // Recorrência sem cartão online → criar contrato + N cobranças via RPC
      // (N = periodo_meses do plano; cartão online é tratado pela edge function rede-cobrar-cartao após aprovação)
      if (tipoCobranca === "recorrencia" && modalidade !== "cartao_credito") {
        const periodo = Math.max(1, Number(planoSelecionado.periodo_meses) || 1);
        const valorMensal = totaisPlano.subtotalPlano / periodo;
        const primeiraPaga = modalidade === "dinheiro" || modalidade === "pix_avista" || modalidade === "debito";
        const formaContrato = mapModalidadeParaContrato(modalidade, canalCartao);
        const { error: rpcErr } = await (supabase as any).rpc("fn_criar_contrato_recorrencia", {
          p_venda_id: vendaIns?.id,
          p_aluno_id: alunoId,
          p_plano_id: planoSelecionado.id,
          p_valor_mensal: valorMensal,
          p_taxa_mensal: totaisPlano.taxaMensal,
          p_data_inicio: format(dataInicio, "yyyy-MM-dd"),
          p_forma_pagamento: formaContrato,
          p_cartao_token_id: null,
          p_primeira_paga: primeiraPaga,
          p_servicos_inclusos: servicosInclusos,
        });
        if (rpcErr) throw rpcErr;
      }

      // Tradicional (à vista/parcelado, sem recorrência automática) → criar
      // contrato + ciclo de crédito + cobranças via RPC. A trigger
      // fn_auto_criar_contrato_ciclo ignora planos com renovacao_automatica=false,
      // então o contrato precisa ser criado explicitamente aqui.
      // Exceção: cartão online (tratado pela edge function rede-cobrar-cartao após aprovação).
      if (tipoCobranca !== "recorrencia" && !cartaoOnline) {
        const formaContrato = mapModalidadeParaContrato(modalidade, canalCartao);
        const { error: rpcTradErr } = modoRetroativoCorrida
          ? await (supabase as any).rpc("fn_criar_contrato_tradicional_retroativa", {
              p: {
                venda_id: vendaIns?.id,
                aluno_id: alunoId,
                plano_id: planoSelecionado.id,
                data_inicio: format(dataInicio, "yyyy-MM-dd"),
                data_venda: dataVendaRetro || format(dataInicio, "yyyy-MM-dd"),
                forma_pagamento: formaContrato,
                parcelas: parcelas || 1,
                servicos_inclusos: servicosInclusos,
                desconto: desconto || 0,
                valor_plano_override: valorManualValido && valorManualNum !== null ? valorManualNum : null,
                motivo: motivoRetro.trim(),
                ja_pago: jaPagoRetroEfetivo,
                forma_recebimento: jaPagoRetroEfetivo ? formaRecRetro : null,
                bandeira: jaPagoRetroEfetivo && formaExigeBandeira(formaRecRetro) ? bandeiraRetro : null,
                parcelas_cartao: jaPagoRetroEfetivo && formaPermiteParcelas(formaRecRetro) ? (parcelas || 1) : null,
                data_pagamento: jaPagoRetroEfetivo ? dataPagRetro : null,
              },
            })
          : await (supabase as any).rpc("fn_criar_contrato_tradicional", {
              p_venda_id: vendaIns?.id,
              p_aluno_id: alunoId,
              p_plano_id: planoSelecionado.id,
              p_valor_total: valorFinal,
              p_parcelas: parcelas || 1,
              p_forma_pagamento: formaContrato,
              p_data_inicio: format(dataInicio, "yyyy-MM-dd"),
              p_status_pagamento: initialStatus,
              p_servicos_inclusos: servicosInclusos,
            });
        if (rpcTradErr) throw rpcTradErr;
      }
      // Créditos de serviços incluídos: criar sempre que houver, tanto em
      // tradicional quanto em recorrência. O trigger não cria mais o bônus
      // hard-coded do Start+, então não há duplicação.
      if (hasServicos && vendaIns?.id) {
        await criarCreditosServicos(servicosInclusos, vendaIns.id);
      }

      // Atualiza o registro `planos` criado pelo trigger refletindo a venda.
      const periodoMeses = Math.max(1, Number(planoSelecionado.periodo_meses) || 1);
      if (vendaIns?.plano_id) {
        await atualizarPlanoDaVenda({
          planoId: vendaIns.plano_id,
          nome: planoSelecionado.nome,
          valor: valor,
          dataInicio,
          duracaoMeses: periodoMeses,
          svc: servicosInclusos,
          formaPagamento: formaPgto,
          parcelas: parcelas || 1,
          recorrencia: agreg || tipoCobranca === "recorrencia",
          modo: planoEhCorrida ? "adicional" : (planoVigente ? modoContrato : "substituir"),
        });
      }
      } catch (posVendaErr) {
        // Se a criação do contrato/cobranças falhar, desfaz a venda recém-inserida
        // (fn_cleanup_on_venda_delete remove também o plano criado pelo gatilho).
        if (vendaIns?.id) {
          await (supabase as any).from("vendas").delete().eq("id", vendaIns.id);
        }
        throw posVendaErr;
      }

      // Gerar documento de contrato automaticamente
      if (vendaIns?.plano_id) {
        const { data: contratoVinc } = await (supabase as any)
          .from('contratos')
          .select('id')
          .eq('plano_id', vendaIns.plano_id)
          .eq('status', 'ativo')
          .maybeSingle();

        if (contratoVinc?.id) {
          await gerarDocumentoContrato({
            alunoId,
            contratoId: contratoVinc.id,
            planoNome: planoSelecionado.nome,
            tipoCobranca: tipoCobranca!,
            valorFinal: totaisPlano!.total,
            catalogoId: planoSelecionado.id,
          });
        }
      }



      const periodoPlano = Math.max(1, Number(planoSelecionado.periodo_meses) || 1);
      const valorCartaoOnline = tipoCobranca === "recorrencia"
        ? totaisPlano.mensalEstimado
        : valorFinal;
      return { vendaId: vendaIns?.id as string, cartaoOnline, valorFinal: valorCartaoOnline, periodoPlano };
    },
    onSuccess: ({ vendaId, cartaoOnline, valorFinal, periodoPlano }) => {
      qc.invalidateQueries({ queryKey: ["vendas-aluno", alunoId] });
      qc.invalidateQueries({ queryKey: ["creditos-aluno", alunoId] });
      qc.invalidateQueries({ queryKey: ["creditos_resumo", alunoId] });
      qc.invalidateQueries({ queryKey: ["creditos_aluno_lista", alunoId] });
      qc.invalidateQueries({ queryKey: ["aluno-2025-flag", alunoId] });
      qc.invalidateQueries({ queryKey: ["contratos"] });
      qc.invalidateQueries({ queryKey: ["contratos", alunoId] });
      qc.invalidateQueries({ queryKey: ["cobrancas"] });
      qc.invalidateQueries({ queryKey: ["ciclos_credito"] });
      qc.invalidateQueries({ queryKey: ["plano-vigente-venda", alunoId] });
      qc.invalidateQueries({ queryKey: ["contratos-ativos-venda", alunoId] });
      invalidatePlanoCaches(qc, alunoId);

      if (cartaoOnline && vendaId) {
        toast.success("Venda registrada — informe os dados do cartão");
        setCartaoDialog({
          vendaId,
          valor: valorFinal,
          recorrencia: tipoCobranca === "recorrencia",
          parcelasTotais: tipoCobranca === "recorrencia" ? periodoPlano : 1,
          servicosInclusos,
        });
      } else {
        toast.success("Venda registrada com sucesso");
        onOpenChange(false);
      }
    },
    onError: (e: any) => toast.error(e.message),
  });


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-primary" /> {renovacaoAntecipada ? "Renovação antecipada" : "Nova Venda"} — {alunoNome}
          </DialogTitle>
        </DialogHeader>
        {renovacaoAntecipada && (
          <p className="text-sm text-muted-foreground">
            Escolha o plano da renovação. A data de início já vem com hoje e pode ser mudada para antes ou depois. Na cobrança, escolha online (cartão ou Pix), pendente ou baixa manual (maquininha ou dinheiro).
          </p>
        )}

        {!NOVA_VENDA_R1 && podeVender2027 && (
          <div className="grid grid-cols-2 gap-2" role="tablist" aria-label="Catálogo">
            <Button type="button" variant={!modo2027 ? "default" : "outline"} size="sm" onClick={() => setModo2027(false)}>
              Planos atuais
            </Button>
            <Button type="button" variant={modo2027 ? "default" : "outline"} size="sm" onClick={() => setModo2027(true)}>
              Planos 2027
            </Button>
          </div>
        )}
        {!NOVA_VENDA_R1 && podeVender2027 && modo2027 && (
          <Venda2027Steps alunoId={alunoId} temPlanoAtivo={!!planoVigente} onDone={() => onOpenChange(false)} />
        )}

        <Tabs value={tab} onValueChange={(v) => setTab(v as any)} className={cn(!NOVA_VENDA_R1 && podeVender2027 && modo2027 && "hidden")}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="planos">Planos</TabsTrigger>
            <TabsTrigger value="servicos">Serviços</TabsTrigger>
            <TabsTrigger value="produtos">Produtos</TabsTrigger>
          </TabsList>

          {/* ============= PLANOS ============= */}
          <TabsContent value="planos" className="mt-6">
            {NOVA_VENDA_R1 && (
              <div className="space-y-4 mb-4">
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Plano">
                  {opcoesPlanosVisiveis(podeVender2027).map((o) => (
                    <button
                      key={o.chave}
                      type="button"
                      role="radio"
                      aria-checked={opcaoPlano === o.chave}
                      onClick={() => {
                        reset();
                        setOpcaoPlano(o.chave);
                        if (o.tipo === "legado") {
                          setAtividadeSel(o.tipo === "legado" && o.corrida ? "corrida" : "treinamento_funcional");
                          setPStep(2);
                        }
                      }}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-sm transition-all",
                        opcaoPlano === o.chave ? "border-primary bg-primary/10 text-foreground ring-2 ring-primary/20" : "border-border hover:border-primary/40",
                      )}
                    >
                      {o.label}
                    </button>
                  ))}
                  {itensSemestral.length > 0 && (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={opcaoPlano === CHAVE_SEMESTRAL}
                      onClick={() => { reset(); setOpcaoPlano(CHAVE_SEMESTRAL); }}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-sm transition-all",
                        opcaoPlano === CHAVE_SEMESTRAL ? "border-primary bg-primary/10 text-foreground ring-2 ring-primary/20" : "border-border hover:border-primary/40",
                      )}
                    >
                      Plano Semestral
                    </button>
                  )}
                </div>
                {!opcaoR1 && opcaoPlano !== CHAVE_SEMESTRAL && <p className="text-sm text-muted-foreground">Escolha o plano.</p>}
                {opcaoPlano === CHAVE_SEMESTRAL && itensSemestral.length > 0 && (
                  <VendaSemestral alunoId={alunoId} itens={itensSemestral} onDone={() => onOpenChange(false)} />
                )}
                {opcaoR1?.tipo === "2027" && (
                  <Venda2027Steps
                    key={opcaoR1.familia}
                    alunoId={alunoId}
                    temPlanoAtivo={!!planoVigente}
                    familiaFixa={opcaoR1.familia}
                    ocultarServicos
                    onDone={() => onOpenChange(false)}
                  />
                )}
              </div>
            )}
            {(!NOVA_VENDA_R1 || opcaoR1?.tipo === "legado") && (<>
            {!NOVA_VENDA_R1 && <StepIndicator steps={planoSteps} current={displayStep} />}

            {lp ? <Skeleton className="h-40 w-full" /> : (
              <>
                {pStep === 1 && !NOVA_VENDA_R1 && (
                  <div className="space-y-2">
                    {FREQ_OPTIONS.map((f) => (
                      <RadioCard
                        key={f.value}
                        selected={!modoCorrida && frequencia === f.value}
                        onClick={() => { setAtividadeSel("treinamento_funcional"); setPlanoId(""); setFrequencia(f.value); }}
                        icon={f.value === "livre" ? <InfinityIcon className="w-5 h-5" /> : <Repeat className="w-5 h-5" />}
                        title={f.label}
                        subtitle={f.desc}
                      />
                    ))}
                    <RadioCard
                      selected={modoCorrida}
                      onClick={() => { setAtividadeSel("corrida"); setFrequencia(""); setPlanoId(""); }}
                      icon={<Activity className="w-5 h-5" />}
                      title={NOVA_VENDA_R1 ? "Corrida" : "Corrida — plano adicional"}
                      subtitle="Contrato paralelo ao plano principal, sem controle de créditos."
                    />
                    <div className="flex justify-end pt-4">
                      <Button disabled={!frequencia && !modoCorrida} onClick={() => setPStep(2)}>Continuar</Button>
                    </div>
                  </div>
                )}

                {pStep === 2 && (
                  <div className="space-y-2">
                    {modoCorrida && (
                      <div className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs text-foreground/90 mb-2">
                        {planoBaseAtivo
                          ? <>Sugerido pelo plano ativo: <strong>{LABEL_PLANO_BASE[planoBaseAtivo]}</strong>. Você pode trocar manualmente.</>
                          : <>Aluno sem plano base ativo — sugerido <strong>Corrida - Sem Plano</strong>. Você pode trocar manualmente.</>}
                      </div>
                    )}
                    {planosFiltrados.length === 0 ? (
                      <div className="text-center py-8 space-y-3">
                        <p className="text-sm text-muted-foreground">
                          {modoCorrida
                            ? <>Nenhum plano de <strong>Corrida</strong> ativo no catálogo.</>
                            : <>Nenhum plano ativo com frequência <strong>{frequencia}</strong>.</>}
                        </p>
                        <Button variant="outline" size="sm" onClick={() => setPStep(1)}>Voltar</Button>
                      </div>
                    ) : (
                      (() => {
                        // Agrupar por nome (Start, Start+, Power, Pro, Max)
                        const grupos = new Map<string, any[]>();
                        for (const p of planosFiltrados) {
                          const arr = grupos.get(p.nome) || [];
                          arr.push(p);
                          grupos.set(p.nome, arr);
                        }
                        let lista = Array.from(grupos.entries()).map(([nome, variantes]) => {
                          const ordenadas = [...variantes].sort((a, b) => (a.periodo_meses || 0) - (b.periodo_meses || 0));
                          // Menor valor MENSAL equivalente entre os períodos (valor / meses)
                          const menorMensal = Math.min(
                            ...variantes.map((v) => (Number(v.valor) || 0) / Math.max(1, Number(v.periodo_meses) || 1)),
                          );
                          return { nome, variantes: ordenadas, menorMensal, cor: ordenadas[0]?.cor };
                        }).sort((a, b) => a.menorMensal - b.menorMensal);

                        // Corrida: mostrar apenas a faixa sugerida até a equipe pedir para trocar
                        let ocultouOutras = false;
                        if (modoCorrida && !mostrarTodasCorrida) {
                          const compat = planosFiltrados.filter(
                            (p: any) => (p.plano_base_requerido ?? null) === planoBaseAtivo,
                          );
                          const nomeSugerido =
                            (planosFiltrados.find((p: any) => p.id === planoId)?.nome) ??
                            compat[0]?.nome ??
                            lista[0]?.nome;
                          const sugerida = lista.filter((g) => g.nome === nomeSugerido);
                          if (sugerida.length > 0 && sugerida.length < lista.length) {
                            ocultouOutras = true;
                            lista = sugerida;
                          }
                        }

                        const cards = lista.map((g) => {
                          const selectedVariante = g.variantes.find((v) => v.id === planoId);
                          const isOpen = !!selectedVariante || (modoCorrida && lista.length === 1);
                          return (
                            <div key={g.nome} className="space-y-2">
                              <RadioCard
                                selected={!!selectedVariante}
                                onClick={() => {
                                  if (selectedVariante) return;
                                  setPlanoId(g.variantes[0].id);
                                }}
                                icon={<span className="inline-block w-4 h-4 rounded-full mt-1" style={{ background: g.cor || "#999" }} />}
                                title={g.nome}
                                subtitle={
                                  <span className="flex flex-wrap gap-2 mt-1">
                                    {g.variantes.map((v) => (
                                      <Badge key={v.id} variant="outline" className="gap-1">
                                        <Calendar className="w-3 h-3" />{v.periodo_meses} {v.periodo_meses === 1 ? "mês" : "meses"}
                                      </Badge>
                                    ))}
                                  </span>
                                }
                                right={
                                  <span className="text-right">
                                    <span className="block text-[10px] uppercase tracking-wide text-muted-foreground">a partir de</span>
                                    <span className="text-base font-semibold text-primary">{formatBRL(g.menorMensal)}/mês</span>
                                  </span>
                                }
                              />
                              {isOpen && g.variantes.length > 1 && (
                                <div className="flex flex-wrap gap-2 pl-4">
                                  {g.variantes.map((v) => (
                                    <button
                                      key={v.id}
                                      type="button"
                                      onClick={() => setPlanoId(v.id)}
                                      className={cn(
                                        "rounded-lg border px-3 py-1.5 text-xs transition",
                                        planoId === v.id
                                          ? "border-primary bg-primary/10 text-primary font-medium"
                                          : "border-border hover:border-primary/40"
                                      )}
                                    >
                                      {v.periodo_meses} {v.periodo_meses === 1 ? "mês" : "meses"} · {formatBRL(v.valor)} · {formatBRL(Number(v.valor) / Math.max(1, Number(v.periodo_meses)))}/mês
                                    </button>
                                  ))}
                                </div>
                              )}
                              {isOpen && g.variantes.length === 1 && (
                                <div className="pl-4 text-xs text-muted-foreground">
                                  {g.variantes[0].ilimitado ? "Ilimitado" : `${g.variantes[0].quantidade_creditos} créditos`} · {formatBRL(g.variantes[0].valor)}
                                </div>
                              )}
                            </div>
                          );
                        });

                        return (
                          <>
                            {cards}
                            {ocultouOutras && (
                              <button
                                type="button"
                                onClick={() => setMostrarTodasCorrida(true)}
                                className="text-xs text-muted-foreground underline underline-offset-2 hover:text-primary transition"
                              >
                                Trocar plano de Corrida
                              </button>
                            )}
                          </>
                        );
                      })()

                    )}
                    <div className="flex justify-between pt-4">
                      <Button variant="outline" onClick={() => { if (NOVA_VENDA_R1) { reset(); setOpcaoPlano(""); } else setPStep(1); }}><ArrowLeft className="w-4 h-4 mr-1" />Voltar</Button>
                      <Button disabled={!planoId} onClick={() => setPStep(hasServicos ? 3 : 4)}>Continuar</Button>
                    </div>
                  </div>
                )}

                {pStep === 3 && planoSelecionado && hasServicos && regraServicos && (
                  <div className="space-y-4">
                    <ServicosPlanoStep
                      nomePlano={planoSelecionado.nome}
                      regra={regraServicos}
                      opcaoSelecionadaId={opcaoServicoId}
                      onOpcaoChange={(opc) => { setOpcaoServicoId(opc?.id ?? null); setOpcaoServico(opc); }}
                    />

                    <div className="flex justify-between pt-2">
                      <Button variant="outline" onClick={() => setPStep(2)}><ArrowLeft className="w-4 h-4 mr-1" />Voltar</Button>
                      <Button
                        disabled={requerEscolhaServico(regraServicos) && !opcaoServicoId}
                        onClick={() => setPStep(4)}
                      >Continuar</Button>
                    </div>
                  </div>
                )}

                {pStep === 4 && planoSelecionado && (

                  <div className="space-y-4">
                    <div className="rounded-xl border border-border bg-card p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="inline-block w-4 h-4 rounded-full" style={{ background: planoSelecionado.cor || "#999" }} />
                          <h4 className="font-heading font-semibold text-lg">{planoSelecionado.nome}</h4>
                        </div>
                        {valorManualValido && valorManualNum !== null ? (
                          <div className="text-right">
                            <div className="text-xs text-muted-foreground">Catálogo {formatBRL(valorCatalogoCorrida)} → Cobrado</div>
                            <span className="text-2xl font-bold text-primary">{formatBRL(valorManualNum)}</span>
                          </div>
                        ) : (
                          <span className="text-2xl font-bold text-primary">{formatBRL(planoSelecionado.valor)}</span>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div><span className="text-muted-foreground">Aluno:</span> <span className="font-medium">{alunoNome}</span></div>
                        <div><span className="text-muted-foreground">{planoEhCorrida ? "Atividade:" : "Frequência:"}</span> <span className="font-medium">{planoEhCorrida ? "Corrida" : (frequencia || planoSelecionado.frequencia)}</span></div>
                        <div><span className="text-muted-foreground">Período:</span> <span className="font-medium">{planoSelecionado.periodo_meses} {planoSelecionado.periodo_meses === 1 ? "mês" : "meses"}</span></div>
                        <div><span className="text-muted-foreground">Créditos:</span> <span className="font-medium">{planoEhCorrida ? "Sem controle de créditos" : planoSelecionado.ilimitado ? "Ilimitado" : `${planoSelecionado.quantidade_creditos}`}</span></div>
                      </div>
                    </div>

                    {planoEhCorrida ? (
                      planoCorridaVigente ? (
                        <div className="rounded-xl border border-warning/40 bg-warning/5 p-4 space-y-3">
                          <div className="text-sm">
                            <div className="font-medium text-foreground">Aluno já possui plano de Corrida vigente</div>
                            <div className="text-xs text-muted-foreground">
                              {planoCorridaVigente.tipo} · até {fimCorridaVigente ? format(fimCorridaVigente, "dd/MM/yyyy", { locale: ptBR }) : "—"}
                            </div>
                          </div>
                          <div className="grid gap-2">
                            <RadioCard
                              selected={modoContrato === "renovacao"}
                              onClick={() => setModoContrato("renovacao")}
                              title="Renovação"
                              subtitle="Mantém a Corrida atual ativa até o fim. O novo contrato inicia na data de término."
                            />
                            <RadioCard
                              selected={modoContrato === "adicional"}
                              onClick={() => setModoContrato("adicional")}
                              title="Novo contrato (adicional)"
                              subtitle="Mantém o plano atual e cria um contrato independente com data de início livre."
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-xl border border-primary/40 bg-primary/5 p-4 text-sm">
                          <div className="font-medium text-foreground">{NOVA_VENDA_R1 ? "Corrida" : "Plano adicional"}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">
                            {NOVA_VENDA_R1 ? "Não substitui o plano atual do aluno." : "Este plano é adicional e não substitui o plano atual do aluno."}
                          </div>
                        </div>
                      )
                    ) : planoVigente && (
                      <div className="rounded-xl border border-warning/40 bg-warning/5 p-4 space-y-3">
                        <div className="text-sm">
                          <div className="font-medium text-foreground">Aluno já possui plano vigente</div>
                          <div className="text-xs text-muted-foreground">
                            {planoVigente.tipo} · até {fimVigente ? format(fimVigente, "dd/MM/yyyy", { locale: ptBR }) : "—"}
                          </div>
                        </div>
                        <div className="grid gap-2">
                          <RadioCard
                            selected={modoContrato === "renovacao"}
                            onClick={() => setModoContrato("renovacao")}
                            title="Renovação"
                            subtitle="Mantém o plano atual ativo até o fim. O novo contrato começa no dia seguinte ao término."
                          />
                          <RadioCard
                            selected={modoContrato === "adicional"}
                            onClick={() => setModoContrato("adicional")}
                            title="Novo contrato (adicional)"
                            subtitle="Mantém o plano atual e cria um contrato independente com data de início livre."
                          />
                          <RadioCard
                            selected={modoContrato === "substituir"}
                            onClick={() => setModoContrato("substituir")}
                            title="Substituir plano atual"
                            subtitle="Encerra o plano vigente imediatamente e ativa o novo no lugar."
                          />
                        </div>
                      </div>
                    )}



                    <div className="space-y-2">
                      <Label>Data de Início do Plano</Label>
                      {isAgregadora ? (
                        <>
                          <Button variant="outline" disabled className="w-full justify-start text-left font-normal">
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {format(dataInicio, "dd/MM/yyyy", { locale: ptBR })}
                          </Button>
                          <p className="text-xs text-muted-foreground">Plano de plataforma: renova todo dia 1.</p>
                        </>
                      ) : (
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !dataInicio && "text-muted-foreground")}>
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {dataInicio ? format(dataInicio, "dd/MM/yyyy", { locale: ptBR }) : <span>Selecione a data</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <CalendarComponent
                            mode="single"
                            selected={dataInicio}
                            onSelect={(d) => d && setDataInicio(d)}
                            initialFocus
                            locale={ptBR}
                            className={cn("p-3 pointer-events-auto")}
                          />
                        </PopoverContent>
                      </Popover>
                      )}
                    </div>

                    {isAgregadora ? (
                      <div className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm">
                        Sem cobrança ao aluno — a plataforma paga depois. Valor: <strong>R$ 0,00</strong>
                      </div>
                    ) : (
                    <TipoCobrancaSection
                      valorPlano={Number(planoSelecionado.valor || 0)}
                      periodoMeses={planoSelecionado.periodo_meses || 1}
                      desconto={valorManualValido ? 0 : desconto}
                      onDescontoChange={setDesconto}
                      tipoCobranca={tipoCobranca}
                      onTipoCobrancaChange={setTipoCobranca}
                      aluno2025={aluno2025}
                      onAluno2025Change={setAluno2025}
                      canTogglesAluno2025={isCoordAdmin}
                    />
                    )}

                    {isAdmin && planoEhCorrida && !isAgregadora && (
                      <div className="space-y-2">
                        <VendaRetroativaSection
                          aberto={retroAberto}
                          onToggle={() => setRetroAberto((v) => !v)}
                          valorCatalogoRef={valorCatalogoCorrida}
                          valorManual={valorManual}
                          onValorManualChange={(v) => {
                            setValorManual(v);
                            if (v.trim() !== "") setDesconto(0);
                          }}
                          dataVenda={dataVendaRetro}
                          onDataVendaChange={(d) => {
                            setDataVendaRetro(d);
                            if (d) {
                              setDataInicio(new Date(`${d}T12:00:00`));
                              setDataPagRetro(d);
                            }
                          }}
                          motivoRetro={motivoRetro}
                          onMotivoRetroChange={setMotivoRetro}
                        />
                        {erroValorManual && <p className="text-xs text-destructive">{erroValorManual}</p>}
                      </div>
                    )}

                    {!isAgregadora && tipoCobranca === "recorrencia" && (
                      <div className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs text-foreground/90">
                        {(() => {
                          const periodo = Number(planoSelecionado.periodo_meses) || 1;
                          const outras = Math.max(0, periodo - 1);
                          if (periodo === 1) {
                            return <>Será criado um <strong>contrato mensal</strong> com cobrança automática. A 1ª mensalidade é cobrada agora.</>;
                          }
                          return <>Será criado um <strong>contrato de {periodo} meses</strong> com cobranças automáticas mensais. A 1ª mensalidade é cobrada agora; as outras {outras} ficam agendadas como pendentes.</>;
                        })()}
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label>Observações (opcional)</Label>
                      <Textarea value={observacoes} onChange={(e) => setObservacoes(e.target.value)} rows={3} placeholder="Notas internas sobre essa venda..." />
                    </div>

                    <div className="flex justify-between pt-2">
                      <Button variant="outline" onClick={() => setPStep(hasServicos ? 3 : 2)}><ArrowLeft className="w-4 h-4 mr-1" />Voltar</Button>
                      {isAgregadora ? (
                        <Button disabled={venderPlano.isPending} onClick={() => venderPlano.mutate()}>
                          {venderPlano.isPending ? "Salvando..." : "Concluir adesão"}
                        </Button>
                      ) : (
                        <Button
                          disabled={
                            !tipoCobranca ||
                            !!erroValorManual ||
                            (modoRetroativoCorrida && !motivoRetro.trim())
                          }
                          onClick={() => setPStep(5)}
                        >
                          Continuar para Pagamento
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {pStep === 5 && planoSelecionado && tipoCobranca && totaisPlano && (

                  <div className="space-y-4">
                    <PagamentoStep
                      tipoCobranca={tipoCobranca}
                      total={totaisPlano.total}
                      mensalEstimado={totaisPlano.mensalEstimado}
                      periodoMeses={planoSelecionado.periodo_meses || 1}
                      modalidade={modalidade}
                      onModalidadeChange={(m) => {
                        setModalidade(m);
                        if (m !== "cartao_credito") setCanalCartao(null);
                      }}
                      canalCartao={canalCartao}
                      onCanalCartaoChange={setCanalCartao}
                      parcelas={parcelas}
                      onParcelasChange={setParcelas}
                    />

                    {modalidade && modalidade !== "pendente" && !(modalidade === "cartao_credito" && tipoCobranca === "tradicional" && canalCartao === "online") && (
                      <div className="space-y-2">
                        <Label>Status do pagamento</Label>
                        <Select value={statusPagamento} onValueChange={(v) => setStatusPagamento(v as any)}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="pendente">Pendente</SelectItem>
                            <SelectItem value="pago">Já recebido</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    )}

                    {jaPagoRetroEfetivo && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-border bg-muted/20 p-3">
                        <div className="space-y-1">
                          <Label htmlFor="venda-corrida-data-pagamento">Data do pagamento</Label>
                          <Input
                            id="venda-corrida-data-pagamento"
                            type="date"
                            value={dataPagRetro}
                            onChange={(e) => setDataPagRetro(e.target.value)}
                          />
                        </div>
                        {formaExigeBandeira(formaRecRetro) && (
                          <div className="space-y-1">
                            <Label>Bandeira</Label>
                            <Select value={bandeiraRetro} onValueChange={(v) => setBandeiraRetro(v as Bandeira)}>
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {BANDEIRAS_PADRAO.map((b) => (
                                  <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}
                        {erroBaixaRetro && <p className="text-xs text-destructive sm:col-span-2">{erroBaixaRetro}</p>}
                      </div>
                    )}

                    <div className="flex justify-between pt-2">
                      <Button variant="outline" onClick={() => setPStep(4)}><ArrowLeft className="w-4 h-4 mr-1" />Voltar</Button>
                      <Button
                        disabled={
                          venderPlano.isPending ||
                          !modalidade ||
                          (modalidade === "cartao_credito" && tipoCobranca === "tradicional" && !canalCartao) ||
                          !!erroBaixaRetro
                        }
                        onClick={() => venderPlano.mutate()}
                      >
                        {modalidade === "cartao_credito" && (tipoCobranca === "recorrencia" || canalCartao === "online")
                          ? "Avançar para dados do cartão"
                          : "Confirmar venda"}
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
            </>)}
          </TabsContent>

          {/* ============= SERVIÇOS ============= */}
          <TabsContent value="produtos" className="mt-6">
            {tab === "produtos" && <VendaProdutos alunoId={alunoId} onDone={() => onOpenChange(false)} />}
          </TabsContent>

          <TabsContent value="servicos" className="mt-6">
            <StepIndicator steps={["Serviço", "Resumo"]} current={sStep} />

            {ls ? <Skeleton className="h-40 w-full" /> : (
              <>
                {sStep === 1 && (
                  <div className="space-y-2">
                    {servicos.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-6">Nenhum serviço ativo. Cadastre em Administração &gt; Serviços.</p>
                    ) : servicos.map((s: any) => (
                      <RadioCard
                        key={s.id}
                        selected={servicoId === s.id}
                        onClick={() => setServicoId(s.id)}
                        icon={<Activity className="w-5 h-5" />}
                        title={s.nome}
                        subtitle={
                          <span className="flex flex-wrap gap-2 mt-1">
                            <Badge variant="outline">{s.atividade}</Badge>
                            <Badge variant="outline" className="gap-1"><Zap className="w-3 h-3" />{s.quantidade_sessoes} sessões</Badge>
                          </span>
                        }
                        right={<span className="text-base font-semibold text-primary">{formatBRL(s.valor)}</span>}
                      />
                    ))}
                    <div className="flex justify-end pt-4">
                      <Button disabled={!servicoId} onClick={() => setSStep(2)}>Continuar</Button>
                    </div>
                  </div>
                )}

                {sStep === 2 && servicoSelecionado && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-border bg-card p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h4 className="font-heading font-semibold text-lg">{servicoSelecionado.nome}</h4>
                        <span className="text-2xl font-bold text-primary">{formatBRL(servicoSelecionado.valor)}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div><span className="text-muted-foreground">Aluno:</span> <span className="font-medium">{alunoNome}</span></div>
                        <div><span className="text-muted-foreground">Atividade:</span> <span className="font-medium">{servicoSelecionado.atividade}</span></div>
                        <div><span className="text-muted-foreground">Sessões:</span> <span className="font-medium">{servicoSelecionado.quantidade_sessoes}</span></div>
                      </div>
                    </div>

                    <PaymentFields
                      valorBase={Number(servicoSelecionado.valor || 0)}
                      desconto={desconto}
                      onDescontoChange={setDesconto}
                      formaPagamentoSlug={formaPagamento}
                      onFormaPagamentoChange={setFormaPagamento}
                      parcelas={parcelas}
                      onParcelasChange={setParcelas}
                    />

                    <div className="space-y-2">
                      <Label>Status do pagamento</Label>
                      <Select value={statusPagamento} onValueChange={(v) => setStatusPagamento(v as any)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pendente">Pendente</SelectItem>
                          <SelectItem value="pago">Pago</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Observações (opcional)</Label>
                      <Textarea value={observacoes} onChange={(e) => setObservacoes(e.target.value)} rows={3} />
                    </div>

                    <div className="flex justify-between pt-2">
                      <Button variant="outline" onClick={() => setSStep(1)}><ArrowLeft className="w-4 h-4 mr-1" />Voltar</Button>
                      <Button disabled={venderServico.isPending} onClick={() => venderServico.mutate()}>
                        Confirmar venda
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>

        {cartaoDialog && (
          <PagarCartaoDialog
            open={!!cartaoDialog}
            onOpenChange={(o) => {
              if (!o) {
                setCartaoDialog(null);
                onOpenChange(false);
              }
            }}
            vendaId={cartaoDialog.vendaId}
            alunoId={alunoId}
            valor={cartaoDialog.valor}
            recorrencia={cartaoDialog.recorrencia}
            parcelasTotais={cartaoDialog.parcelasTotais}
            servicosInclusos={cartaoDialog.servicosInclusos}

            onSuccess={() => {
              qc.invalidateQueries({ queryKey: ["vendas-aluno", alunoId] });
              qc.invalidateQueries({ queryKey: ["contratos"] });
              qc.invalidateQueries({ queryKey: ["contratos", alunoId] });
              qc.invalidateQueries({ queryKey: ["cobrancas"] });
              qc.invalidateQueries({ queryKey: ["creditos-aluno", alunoId] });
              qc.invalidateQueries({ queryKey: ["creditos_resumo", alunoId] });
              qc.invalidateQueries({ queryKey: ["creditos_aluno_lista", alunoId] });
              invalidatePlanoCaches(qc, alunoId);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function mapForma(modalidade: Modalidade, canal: Canal | null): string {
  switch (modalidade) {
    case "cartao_credito":
      return canal === "maquininha" ? "cartao_credito_maquininha" : "cartao_credito";
    case "pix_automatico": return "pix_automatico";
    case "boleto": return "boleto";
    case "debito": return "debito";
    case "dinheiro": return "dinheiro";
    case "pix_avista": return "pix";
    case "pendente": return "pendente";
  }
}
