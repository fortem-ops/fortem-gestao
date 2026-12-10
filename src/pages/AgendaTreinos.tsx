import { useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { format, startOfWeek, addDays, addWeeks, isSameDay, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { CalendarIcon, Plus, Pencil, Users, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useSupabaseMutation } from "@/hooks/useSupabaseMutation";
import { useUserRoles } from "@/hooks/useUserRoles";
import {
  aplicarExcecaoNoSlot,
  cobrancaDoSlot,
  etiquetaCobranca,
  proximaOcorrenciaDiaSemana,
  resumoImpactoExclusao,
  rotuloAtividade,
  slotAindaVigente,
  slotValeEm,
  validarAtividade,
  validarCapacidadeExcecao,
  type CobrancaAtividade,
  type PreviaExclusaoHorario,
  type SlotComExcecao,
  type TreinoSlotExcecao,
} from "@/lib/treinoSlotExcecoes";
import type { TablesInsert } from "@/integrations/supabase/types";
import { contarFilaPorChave, type FilaEsperaItem } from "@/lib/filaEspera";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toastSuccess, toastError } from "@/lib/toast-helpers";
import { IncluirAlunoHorario, podeGerenciarAlunosHorario } from "@/components/agenda/IncluirAlunoHorario";
import { HistoricoHorarioTreino } from "@/components/agenda/HistoricoHorarioTreino";

import { useIsMobile } from "@/hooks/use-mobile";

const DIAS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

const DIAS_CURTOS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

type Slot = {
  id: string;
  dia_semana: number;
  horario_inicio: string;
  horario_fim: string;
  capacidade_maxima: number;
  instrutor_id: string | null;
  ativo: boolean;
  observacoes: string | null;
  modalidade: string | null;
  nome_atividade: string | null;
  cobranca: string;
  valor_avulso: number | null;
  data_unica: string | null;
  data_fim: string | null;
};

type RetornoExclusao = { ok: boolean; erro?: string } & Partial<PreviaExclusaoHorario>;

const ERROS_EXCLUSAO: Record<string, string> = {
  sem_permissao: "Apenas Admin e Coordenador podem excluir horários.",
  data_passada: "Escolha uma data de hoje em diante.",
  dia_invalido: "A data escolhida não cai no dia da semana deste horário.",
  data_obrigatoria: "Escolha a data da exclusão.",
  slot_invalido: "Horário não encontrado.",
};

const EXCECAO_COLS =
  "id, slot_id, data, horario_inicio, horario_fim, capacidade_maxima, instrutor_id, modalidade, observacoes, cancelado";

const hojeStr = () => format(new Date(), "yyyy-MM-dd");

type Profile = { user_id: string; full_name: string };

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.slice(0, 5).split(":").map(Number);
  return h * 60 + m;
}

function fromMinutes(min: number): string {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

type Horario = { inicio: string; fim: string };

export function SlotDialog({
  open,
  onOpenChange,
  slot,
  dataOrigem,
  profiles,
  podeExcluir,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  slot: Slot | null;
  dataOrigem?: string | null;
  profiles: Profile[];
  podeExcluir: boolean;
  onSaved: () => void;
}) {
  const isEdit = !!slot;
  const ehAvulsa = !!slot?.data_unica;
  const [confirmScopeOpen, setConfirmScopeOpen] = useState(false);
  const [excluirOpen, setExcluirOpen] = useState(false);
  const [dataExcecao, setDataExcecao] = useState(
    () => dataOrigem || (slot ? proximaOcorrenciaDiaSemana(slot.dia_semana) : ""),
  );
  const [form, setForm] = useState({
    dias: slot ? [slot.dia_semana] : [1],
    horario_inicio: slot?.horario_inicio?.slice(0, 5) ?? "07:00",
    horario_fim: slot?.horario_fim?.slice(0, 5) ?? "08:00",
    capacidade_maxima: slot?.capacidade_maxima ?? 8,
    instrutor_id: slot?.instrutor_id ?? "",
    observacoes: slot?.observacoes ?? "",
    modalidade: slot?.modalidade ?? "treino",
    nome_atividade: slot?.nome_atividade ?? "",
    cobranca: (slot ? cobrancaDoSlot(slot) : "creditos") as CobrancaAtividade,
    valor_avulso: slot?.valor_avulso != null ? String(slot.valor_avulso) : "",
    recorrencia: (slot?.data_unica ? "avulsa" : "semanal") as "semanal" | "avulsa",
    data_unica: slot?.data_unica ?? "",
  });
  const isCorridaForm = form.modalidade === "corrida";
  const valorAvulsoNum = form.valor_avulso.trim() === "" ? null : Number(form.valor_avulso.replace(",", "."));

  // Criação em lote: lista de horários
  const [horarios, setHorarios] = useState<Horario[]>(
    slot ? [{ inicio: slot.horario_inicio.slice(0, 5), fim: slot.horario_fim.slice(0, 5) }] : [],
  );
  const [novoInicio, setNovoInicio] = useState("07:00");
  const [duracaoMin, setDuracaoMin] = useState(60);
  const [serieDe, setSerieDe] = useState("07:30");
  const [serieAte, setSerieAte] = useState("09:30");
  const [serieIntervalo, setSerieIntervalo] = useState(30);

  const addHorarios = (novos: Horario[]) => {
    setHorarios((prev) => {
      const map = new Map(prev.map((h) => [`${h.inicio}|${h.fim}`, h]));
      novos.forEach((h) => map.set(`${h.inicio}|${h.fim}`, h));
      return Array.from(map.values()).sort((a, b) => toMinutes(a.inicio) - toMinutes(b.inicio));
    });
  };

  const handleAddUm = () => {
    if (duracaoMin <= 0) return toastError("Duração inválida");
    addHorarios([{ inicio: novoInicio, fim: fromMinutes(toMinutes(novoInicio) + duracaoMin) }]);
  };

  const handleGerarSerie = () => {
    const de = toMinutes(serieDe);
    const ate = toMinutes(serieAte);
    if (ate < de) return toastError("O horário final da série deve ser maior que o inicial");
    if (serieIntervalo <= 0 || duracaoMin <= 0) return toastError("Intervalo/duração inválidos");
    const novos: Horario[] = [];
    for (let t = de; t <= ate && novos.length < 40; t += serieIntervalo) {
      novos.push({ inicio: fromMinutes(t), fim: fromMinutes(t + duracaoMin) });
    }
    if (!novos.length) return toastError("Nenhum horário gerado");
    addHorarios(novos);
  };

  const removeHorario = (inicio: string, fim: string) =>
    setHorarios((prev) => prev.filter((h) => !(h.inicio === inicio && h.fim === fim)));

  const toggleDia = (i: number) => {
    if (isEdit) return;
    setForm((f) => ({
      ...f,
      dias: f.dias.includes(i) ? f.dias.filter((d) => d !== i) : [...f.dias, i].sort(),
    }));
  };

  const save = useSupabaseMutation({
    mutationFn: async (escopo?: "somente_dia" | "proximos") => {
      const base = {
        capacidade_maxima: form.capacidade_maxima,
        instrutor_id: form.instrutor_id || null,
        observacoes: form.observacoes || null,
        modalidade: form.modalidade,
      };
      const cobranca: CobrancaAtividade = isCorridaForm ? "creditos" : form.cobranca;
      // Nome e forma de participação valem para o horário inteiro (não entram na alteração de um só dia)
      const atividade = {
        nome_atividade: form.nome_atividade.trim() || null,
        cobranca,
        valor_avulso: cobranca === "venda_avulsa" ? valorAvulsoNum : null,
      };
      const erroAtividade = validarAtividade(
        {
          nome_atividade: form.nome_atividade,
          modalidade: form.modalidade,
          cobranca,
          valor_avulso: valorAvulsoNum,
          recorrencia: form.recorrencia,
          dias: form.dias,
          data_unica: form.data_unica,
        },
        hojeStr(),
        isEdit,
      );
      if (erroAtividade) throw new Error(erroAtividade);

      if (isEdit) {
        if (toMinutes(form.horario_fim) <= toMinutes(form.horario_inicio)) {
          throw new Error("Horário final deve ser maior que o inicial");
        }
        if (escopo === "somente_dia") {
          if (!dataExcecao) throw new Error("Escolha a data para aplicar a alteração.");
          const diaEscolhido = parseISO(dataExcecao).getDay();
          if (diaEscolhido !== slot!.dia_semana) {
            throw new Error(`A data escolhida precisa cair em ${DIAS[slot!.dia_semana]}.`);
          }
          const { count, error: errCount } = await supabase
            .from("treino_agendamentos")
            .select("id", { count: "exact", head: true })
            .eq("slot_id", slot!.id)
            .eq("data", dataExcecao)
            .in("status", ["agendado", "confirmado"]);
          if (errCount) throw errCount;
          const erroCap = validarCapacidadeExcecao(form.capacidade_maxima, count ?? 0);
          if (erroCap) throw new Error(erroCap);

          const { error } = await supabase.from("treino_slot_excecoes").upsert(
            {
              slot_id: slot!.id,
              data: dataExcecao,
              horario_inicio: form.horario_inicio,
              horario_fim: form.horario_fim,
              ...base,
              updated_at: new Date().toISOString(),
            },
            { onConflict: "slot_id,data" },
          );
          if (error) throw error;
          return { criados: 1, ignorados: [] as string[], escopo };
        }
        const { error } = await supabase
          .from("treino_slots")
          .update({
            ...base,
            ...atividade,
            horario_inicio: form.horario_inicio,
            horario_fim: form.horario_fim,
            dia_semana: form.dias[0],
          })
          .eq("id", slot!.id);
        if (error) throw error;
        return { criados: 1, ignorados: [] as string[], escopo: "proximos" as const };
      }

      const avulsa = form.recorrencia === "avulsa";
      const dias = avulsa ? [parseISO(form.data_unica).getDay()] : form.dias;
      if (horarios.length === 0) throw new Error("Adicione ao menos um horário");
      for (const h of horarios) {
        if (toMinutes(h.fim) <= toMinutes(h.inicio)) {
          throw new Error(`Horário inválido: ${h.inicio}–${h.fim} (fim deve ser maior que o início)`);
        }
      }

      // Pares (dia + horário) já existentes da mesma atividade são ignorados.
      // Horários encerrados não contam; avulsa só conflita com outra avulsa da mesma data.
      const { data: existentes, error: errSel } = await supabase
        .from("treino_slots")
        .select("dia_semana, horario_inicio, nome_atividade, data_unica, data_fim")
        .eq("modalidade", form.modalidade)
        .in("horario_inicio", horarios.map((h) => h.inicio))
        .in("dia_semana", dias);
      if (errSel) throw errSel;
      const ocupados = new Set(
        (existentes ?? [])
          .filter(
            (e) =>
              !e.data_fim &&
              (e.nome_atividade ?? "") === (atividade.nome_atividade ?? "") &&
              (avulsa ? e.data_unica === form.data_unica : !e.data_unica),
          )
          .map((e) => `${e.dia_semana}|${String(e.horario_inicio).slice(0, 5)}`),
      );

      const payloads: TablesInsert<"treino_slots">[] = [];
      const ignorados: string[] = [];
      for (const d of dias) {
        for (const h of horarios) {
          if (ocupados.has(`${d}|${h.inicio}`)) ignorados.push(`${DIAS_CURTOS[d]} ${h.inicio}`);
          else
            payloads.push({
              ...base,
              ...atividade,
              data_unica: avulsa ? form.data_unica : null,
              dia_semana: d,
              horario_inicio: h.inicio,
              horario_fim: h.fim,
            });
        }
      }

      if (payloads.length === 0) {
        throw new Error(
          `Já existem horários de ${atividade.nome_atividade ?? (isCorridaForm ? "Corrida" : "Treino")} em: ${ignorados.join(", ")}.`,
        );
      }

      const { error } = await supabase.from("treino_slots").insert(payloads);
      if (error) throw error;
      return { criados: payloads.length, ignorados, escopo: undefined };
    },
    onSuccess: ({ criados, ignorados, escopo }) => {
      const msg = isEdit
        ? escopo === "somente_dia" && dataExcecao
          ? `Horário atualizado somente para ${format(parseISO(dataExcecao), "dd/MM")}`
          : "Horário atualizado para este e os próximos dias"
        : `${criados} horário${criados === 1 ? "" : "s"} criado${criados === 1 ? "" : "s"}` +
          (ignorados.length ? ` · já existia em ${ignorados.join(", ")}` : "");
      toastSuccess(msg);
      setConfirmScopeOpen(false);
      onSaved();
      onOpenChange(false);
    },
  });

  const handleSalvarClick = () => {
    if (!isEdit) {
      save.mutate(undefined);
      return;
    }
    if (toMinutes(form.horario_fim) <= toMinutes(form.horario_inicio)) {
      toastError("Horário final deve ser maior que o inicial");
      return;
    }
    if (!Number.isFinite(form.capacidade_maxima) || form.capacidade_maxima < 1) {
      toastError("Capacidade máxima deve ser de pelo menos 1 vaga.");
      return;
    }
    // Atividade avulsa só tem uma data: não há o que perguntar
    if (ehAvulsa) {
      save.mutate("proximos");
      return;
    }
    setConfirmScopeOpen(true);
  };

  const dataExclusao = ehAvulsa ? (slot?.data_unica ?? "") : dataExcecao;
  const { data: previaExclusao, isFetching: carregandoPrevia } = useQuery({
    queryKey: ["treino-slot-previa-exclusao", slot?.id, dataExclusao],
    enabled: excluirOpen && !!slot && !!dataExclusao,
    queryFn: async () => {
      const consultar = async (escopo: "dia" | "proximos") => {
        const { data, error } = await supabase.rpc("fn_staff_excluir_horario_treino", {
          p_slot_id: slot!.id,
          p_data: dataExclusao,
          p_escopo: escopo,
          p_previa: true,
        });
        if (error) throw error;
        return data as unknown as RetornoExclusao;
      };
      const proximos = await consultar("proximos");
      const dia = ehAvulsa ? proximos : await consultar("dia");
      return { dia, proximos };
    },
  });

  const excluir = useSupabaseMutation({
    mutationFn: async (escopo: "dia" | "proximos") => {
      if (!dataExclusao) throw new Error(ERROS_EXCLUSAO.data_obrigatoria);
      const { data, error } = await supabase.rpc("fn_staff_excluir_horario_treino", {
        p_slot_id: slot!.id,
        p_data: dataExclusao,
        p_escopo: escopo,
        p_previa: false,
      });
      if (error) throw error;
      const res = data as unknown as RetornoExclusao;
      if (!res.ok) throw new Error(ERROS_EXCLUSAO[res.erro ?? ""] || "Não foi possível excluir o horário.");
      return { res, escopo };
    },
    onSuccess: ({ res, escopo }) => {
      const quando =
        ehAvulsa || !dataExclusao
          ? "Atividade excluída"
          : escopo === "dia"
            ? `Horário excluído somente em ${format(parseISO(dataExclusao), "dd/MM")}`
            : `Horário excluído a partir de ${format(parseISO(dataExclusao), "dd/MM")}`;
      const n = res.alunos ?? 0;
      toastSuccess(n > 0 ? `${quando} · ${n} aluno${n === 1 ? " avisado" : "s avisados"}` : quando);
      setExcluirOpen(false);
      onSaved();
      onOpenChange(false);
    },
    silent: true,
    onError: (e: unknown) => toastError(e instanceof Error ? e.message : String(e)),
  });

  const textoPrevia = (r?: RetornoExclusao) => {
    if (!r) return carregandoPrevia ? "Calculando o impacto…" : "";
    if (!r.ok) return ERROS_EXCLUSAO[r.erro ?? ""] || "Não foi possível calcular o impacto.";
    return resumoImpactoExclusao({
      agendamentos: r.agendamentos ?? 0,
      alunos: r.alunos ?? 0,
      com_credito: r.com_credito ?? 0,
      fixos: r.fixos ?? 0,
      fila: r.fila ?? 0,
    });
  };

  const dataExcecaoLabel = dataExcecao ? format(parseISO(dataExcecao), "dd/MM") : "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Editar horário" : "Novos horários"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label htmlFor="nome-atividade">Nome da atividade</Label>
            <Input
              id="nome-atividade"
              value={form.nome_atividade}
              maxLength={60}
              placeholder={isCorridaForm ? "Corrida" : "Treino"}
              onChange={(e) => setForm({ ...form, nome_atividade: e.target.value })}
            />
            <p className="text-xs text-muted-foreground mt-1.5">
              Opcional. Aparece na grade e no portal do aluno (ex.: Aulão de Mobilidade).
            </p>
          </div>
          {!isEdit && (
            <div>
              <Label>Esta atividade é…</Label>
              <div className="grid grid-cols-2 gap-2 mt-1.5" role="radiogroup" aria-label="Esta atividade é">
                {([
                  ["semanal", "Recorrente (toda semana)"],
                  ["avulsa", "Avulsa (um único dia)"],
                ] as const).map(([valor, rotulo]) => (
                  <button
                    key={valor}
                    type="button"
                    role="radio"
                    aria-checked={form.recorrencia === valor}
                    onClick={() => setForm({ ...form, recorrencia: valor })}
                    className={cn(
                      "px-3 py-2 rounded-md text-sm border transition-colors text-left",
                      form.recorrencia === valor
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background border-border hover:bg-muted",
                    )}
                  >
                    {rotulo}
                  </button>
                ))}
              </div>
            </div>
          )}
          {form.recorrencia === "avulsa" ? (
            <div>
              <Label htmlFor="data-unica-atividade">Data</Label>
              <Input
                id="data-unica-atividade"
                type="date"
                min={hojeStr()}
                disabled={isEdit}
                value={form.data_unica}
                onChange={(e) => setForm({ ...form, data_unica: e.target.value })}
              />
              {!isEdit && (
                <p className="text-xs text-muted-foreground mt-1.5">
                  Cada horário da lista será criado somente nesta data.
                </p>
              )}
            </div>
          ) : (
          <div>
            <Label>{isEdit ? "Dia da semana" : "Dias da semana"}</Label>
            <div className="flex flex-wrap gap-2 mt-1.5">
              {DIAS_CURTOS.map((d, i) => {
                const active = form.dias.includes(i);
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={isEdit}
                    onClick={() => toggleDia(i)}
                    className={cn(
                      "px-3 py-1.5 rounded-md text-sm border transition-colors",
                      active
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-background border-border hover:bg-muted",
                      isEdit && "opacity-60 cursor-not-allowed",
                    )}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
            {!isEdit && (
              <p className="text-xs text-muted-foreground mt-1.5">
                Cada horário da lista será criado em todos os dias selecionados.
              </p>
            )}
          </div>
          )}
          <div>
            <Label>Modalidade</Label>
            <Select value={form.modalidade} onValueChange={(v) => setForm({ ...form, modalidade: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="treino">Treino</SelectItem>
                <SelectItem value="corrida">Corrida</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground mt-1.5">
              Horários de Corrida não consomem créditos — exigem plano de Corrida ativo.
            </p>
          </div>
          <div>
            <Label>Como o aluno participa?</Label>
            {isCorridaForm ? (
              <p className="text-sm text-muted-foreground mt-1.5">
                Corrida segue a regra do plano de Corrida: não usa crédito e exige plano de Corrida ativo.
              </p>
            ) : (
              <>
                <Select
                  value={form.cobranca}
                  onValueChange={(v) => setForm({ ...form, cobranca: v as CobrancaAtividade })}
                >
                  <SelectTrigger aria-label="Como o aluno participa?"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="creditos">Usa créditos de treino</SelectItem>
                    <SelectItem value="livre">Livre (gratuito)</SelectItem>
                    <SelectItem value="venda_avulsa">Venda avulsa</SelectItem>
                  </SelectContent>
                </Select>
                {form.cobranca === "livre" && (
                  <p className="text-xs text-muted-foreground mt-1.5">
                    Não desconta crédito de nenhum aluno e não conta no limite de um treino por dia.
                  </p>
                )}
                {form.cobranca === "venda_avulsa" && (
                  <div className="mt-2">
                    <Label htmlFor="valor-avulso">Valor por aluno (R$)</Label>
                    <Input
                      id="valor-avulso"
                      type="number"
                      min={0.01}
                      step={0.01}
                      inputMode="decimal"
                      value={form.valor_avulso}
                      onChange={(e) => setForm({ ...form, valor_avulso: e.target.value })}
                    />
                    <p className="text-xs text-muted-foreground mt-1.5">
                      A compra pelo portal e a cobrança pela equipe chegam na próxima etapa. Até lá, o horário
                      aparece só na grade da equipe e não aceita marcações.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          {isEdit ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Início</Label>
                <Input type="time" value={form.horario_inicio} onChange={(e) => setForm({ ...form, horario_inicio: e.target.value })} />
              </div>
              <div>
                <Label>Fim</Label>
                <Input type="time" value={form.horario_fim} onChange={(e) => setForm({ ...form, horario_fim: e.target.value })} />
              </div>
            </div>
          ) : (
            <div className="space-y-3 rounded-lg border border-border p-3">
              <div>
                <Label>Duração de cada horário (min)</Label>
                <Input
                  type="number"
                  min={5}
                  step={5}
                  value={duracaoMin}
                  onChange={(e) => setDuracaoMin(Number(e.target.value))}
                />
              </div>

              <div className="grid grid-cols-[1fr_auto] gap-2 items-end">
                <div>
                  <Label>Adicionar horário</Label>
                  <Input type="time" value={novoInicio} onChange={(e) => setNovoInicio(e.target.value)} />
                </div>
                <Button type="button" variant="outline" onClick={handleAddUm}>
                  <Plus className="h-4 w-4 mr-1" /> Adicionar
                </Button>
              </div>

              <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 items-end">
                <div>
                  <Label className="text-xs">De</Label>
                  <Input type="time" value={serieDe} onChange={(e) => setSerieDe(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">Até</Label>
                  <Input type="time" value={serieAte} onChange={(e) => setSerieAte(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs">A cada (min)</Label>
                  <Input
                    type="number"
                    min={5}
                    step={5}
                    value={serieIntervalo}
                    onChange={(e) => setSerieIntervalo(Number(e.target.value))}
                  />
                </div>
                <Button type="button" variant="outline" onClick={handleGerarSerie}>Gerar</Button>
              </div>

              <div>
                <Label className="text-xs">Horários selecionados ({horarios.length})</Label>
                {horarios.length === 0 ? (
                  <p className="text-xs text-muted-foreground mt-1.5">
                    Nenhum horário adicionado ainda.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                    {horarios.map((h) => (
                      <Badge key={`${h.inicio}|${h.fim}`} variant="secondary" className="gap-1">
                        {h.inicio}–{h.fim}
                        <button
                          type="button"
                          className="ml-0.5 opacity-70 hover:opacity-100"
                          onClick={() => removeHorario(h.inicio, h.fim)}
                          aria-label={`Remover ${h.inicio}`}
                        >
                          ×
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
                {horarios.length > 0 && form.dias.length > 0 && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Serão criados até {horarios.length * form.dias.length} horários.
                  </p>
                )}
              </div>
            </div>
          )}

          <div>
            <Label>Capacidade máxima</Label>
            <Input type="number" min={1} value={form.capacidade_maxima}
              onChange={(e) => setForm({ ...form, capacidade_maxima: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Instrutor</Label>
            <Select value={form.instrutor_id || "none"} onValueChange={(v) => setForm({ ...form, instrutor_id: v === "none" ? "" : v })}>
              <SelectTrigger><SelectValue placeholder="Selecionar" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Sem instrutor definido</SelectItem>
                {profiles.map((p) => <SelectItem key={p.user_id} value={p.user_id}>{p.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Observações</Label>
            <Textarea value={form.observacoes} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} rows={2} />
          </div>
        </div>
        <DialogFooter className="gap-2">
          {isEdit && podeExcluir && (
            <Button
              type="button"
              variant="destructive"
              className="sm:mr-auto"
              onClick={() => setExcluirOpen(true)}
              disabled={save.isPending}
            >
              <Trash2 className="w-4 h-4 mr-1.5" /> Excluir horário
            </Button>
          )}
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={handleSalvarClick} disabled={save.isPending}>Salvar</Button>
        </DialogFooter>
      </DialogContent>
      {isEdit && podeExcluir && (
        <AlertDialog open={excluirOpen} onOpenChange={setExcluirOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{ehAvulsa ? "Excluir esta atividade?" : "Excluir este horário?"}</AlertDialogTitle>
              <AlertDialogDescription>
                Os alunos já marcados têm a marcação cancelada, o crédito devolvido e são avisados. O histórico de
                treinos já realizados é mantido. Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {!ehAvulsa && !dataOrigem && (
              <div className="space-y-1.5">
                <Label htmlFor="data-exclusao-slot">A partir de qual data? ({DIAS[slot!.dia_semana]})</Label>
                <Input
                  id="data-exclusao-slot"
                  type="date"
                  min={hojeStr()}
                  value={dataExcecao}
                  onChange={(e) => setDataExcecao(e.target.value)}
                />
              </div>
            )}
            <div className="space-y-2 text-sm">
              {ehAvulsa ? (
                <p>{textoPrevia(previaExclusao?.proximos)}</p>
              ) : (
                <>
                  <p>
                    <span className="font-medium">
                      Somente neste dia{dataExcecaoLabel ? ` (${dataExcecaoLabel})` : ""}:
                    </span>{" "}
                    {textoPrevia(previaExclusao?.dia)}
                  </p>
                  <p>
                    <span className="font-medium">Este e os próximos:</span> {textoPrevia(previaExclusao?.proximos)}
                  </p>
                </>
              )}
            </div>
            <AlertDialogFooter className="flex-col sm:flex-row gap-2">
              <AlertDialogCancel disabled={excluir.isPending}>Cancelar</AlertDialogCancel>
              {ehAvulsa ? (
                <Button
                  type="button"
                  variant="destructive"
                  disabled={excluir.isPending || !previaExclusao?.proximos.ok}
                  onClick={() => excluir.mutate("proximos")}
                >
                  Excluir
                </Button>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={excluir.isPending || !previaExclusao?.dia.ok}
                    onClick={() => excluir.mutate("dia")}
                  >
                    Somente neste dia{dataExcecaoLabel ? ` (${dataExcecaoLabel})` : ""}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={excluir.isPending || !previaExclusao?.proximos.ok}
                    onClick={() => excluir.mutate("proximos")}
                  >
                    Este e os próximos
                  </Button>
                </>
              )}
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      {isEdit && (
        <AlertDialog open={confirmScopeOpen} onOpenChange={setConfirmScopeOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Aplicar alteração em qual período?</AlertDialogTitle>
              <AlertDialogDescription>
                Escolha se a mudança vale somente para o dia escolhido ou para este e os próximos horários. Nome e
                forma de participação valem sempre para todos os dias.
              </AlertDialogDescription>
            </AlertDialogHeader>
            {!dataOrigem && (
              <div className="space-y-1.5">
                <Label htmlFor="data-excecao-slot">Data da alteração pontual ({DIAS[slot!.dia_semana]})</Label>
                <Input
                  id="data-excecao-slot"
                  type="date"
                  value={dataExcecao}
                  onChange={(e) => setDataExcecao(e.target.value)}
                />
              </div>
            )}
            <AlertDialogFooter className="flex-col sm:flex-row gap-2">
              <AlertDialogCancel disabled={save.isPending}>Cancelar</AlertDialogCancel>
              <Button
                type="button"
                variant="outline"
                disabled={save.isPending}
                onClick={() => save.mutate("somente_dia")}
              >
                Somente neste dia{dataExcecaoLabel ? ` (${dataExcecaoLabel})` : ""}
              </Button>
              <Button
                type="button"
                disabled={save.isPending}
                onClick={() => save.mutate("proximos")}
              >
                Este e os próximos
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </Dialog>
  );
}

const STATUS_STYLES: Record<string, string> = {
  agendado: "bg-blue-500/15 text-blue-500 border-blue-500/30",
  confirmado: "bg-emerald-500/15 text-emerald-500 border-emerald-500/30",
  cancelado: "bg-muted text-muted-foreground border-border",
  faltou: "bg-red-500/15 text-red-500 border-red-500/30",
  realizado: "bg-emerald-700/20 text-emerald-600 border-emerald-700/30",
};

const OCUPACAO_ATIVOS = new Set(["agendado", "confirmado", "realizado"]);

type AgendamentoRow = {
  id: string;
  slot_id: string;
  data: string;
  status: string;
  horario_inicio: string;
  aluno_id: string;
  alunos: { id: string; nome: string } | null;
};

type SelectedCell = {
  slot: SlotComExcecao<Slot>;
  data: Date;
} | null;

function SlotDetailSheet({
  selected,
  onClose,
  agendamentos,
  profileMap,
  canManageAlunos,
  onEdit,
  onRefetch,
}: {
  selected: SelectedCell;
  onClose: () => void;
  agendamentos: AgendamentoRow[];
  profileMap: Record<string, string>;
  canManageAlunos: boolean;
  onEdit: (s: Slot, dataStr?: string) => void;
  onRefetch: () => void;
}) {
  const dataStr = selected ? format(selected.data, "yyyy-MM-dd") : "";
  const listaBase = useMemo(
    () => (selected ? agendamentos.filter((a) => a.slot_id === selected.slot.id && a.data === dataStr) : []),
    [agendamentos, selected, dataStr],
  );
  const ativos = listaBase.filter((a) => OCUPACAO_ATIVOS.has(a.status));

  const updateStatus = useSupabaseMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("treino_agendamentos").update({ status }).eq("id", id);
      if (error) throw error;
    },
    successMessage: "Status atualizado",
    onSuccess: () => onRefetch(),
  });

  const excluirComEstorno = useSupabaseMutation({
    mutationFn: async ({ id, estornar }: { id: string; estornar: boolean }) => {
      const { data, error } = await supabase.rpc("fn_staff_excluir_treino_agendamento", {
        p_agendamento_id: id,
        p_estornar: estornar,
      });
      if (error) throw error;
      const res = data as { ok: boolean; erro?: string; credito_estornado?: boolean };
      if (!res.ok) throw new Error(res.erro || "Falha ao excluir");
      return res;
    },
    onSuccess: (res) => {
      toastSuccess(
        res.credito_estornado
          ? "Aluno removido do horário — reposição disponível para remarcar"
          : "Aluno removido do horário (sem crédito a repor)",
      );
      onRefetch();
    },
    onError: (e: unknown) => toastError(e instanceof Error ? e.message : String(e)),
  });


  if (!selected) return null;

  const ordered = [...listaBase].sort((a, b) => {
    const pa = OCUPACAO_ATIVOS.has(a.status) ? 0 : 1;
    const pb = OCUPACAO_ATIVOS.has(b.status) ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return (a.alunos?.nome ?? "").localeCompare(b.alunos?.nome ?? "");
  });

  return (
    <Sheet open={!!selected} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-left">
            {format(selected.data, "EEEE, d 'de' MMM", { locale: ptBR })}
          </SheetTitle>
          <div className="text-sm text-muted-foreground text-left flex items-center gap-2 flex-wrap">
            <span className="font-medium text-foreground">
              {selected.slot.horario_inicio.slice(0, 5)}
            </span>
            {selected.slot.instrutor_id && (
              <>· <span>{profileMap[selected.slot.instrutor_id] ?? "—"}</span></>
            )}
            <span>· {rotuloAtividade(selected.slot)}</span>
            {etiquetaCobranca(selected.slot) && (
              <Badge variant="outline" className="text-[10px]">{etiquetaCobranca(selected.slot)}</Badge>
            )}
            {selected.slot.temExcecao && (
              <Badge variant="secondary" className="text-[10px]">Alterado neste dia</Badge>
            )}
            <Badge variant="outline" className="ml-auto">
              <Users className="w-3 h-3 mr-1" />
              {ativos.length}/{selected.slot.capacidade_maxima}
            </Badge>
          </div>
        </SheetHeader>

        <div className="mt-3 flex justify-end">
          <Button variant="ghost" size="sm" onClick={() => onEdit(selected.slot, dataStr)}>
            <Pencil className="w-3.5 h-3.5 mr-1" /> Editar horário
          </Button>
        </div>

        {canManageAlunos && cobrancaDoSlot(selected.slot) === "venda_avulsa" && (
          <p className="mt-2 text-xs text-muted-foreground text-right">
            Atividade com venda avulsa: a inclusão de alunos com cobrança chega na próxima etapa.
          </p>
        )}
        {canManageAlunos && cobrancaDoSlot(selected.slot) !== "venda_avulsa" && (
          <div className="mt-2 flex justify-end">
            <IncluirAlunoHorario
              slotId={selected.slot.id}
              dataStr={dataStr}
              horarioInicio={selected.slot.horario_inicio}
              horarioFim={selected.slot.horario_fim}
              instrutorId={selected.slot.instrutor_id}
              lotado={ativos.length >= selected.slot.capacidade_maxima}
              alunosJaNoHorario={ativos.map((a) => a.aluno_id)}
              onIncluded={onRefetch}
            />
          </div>
        )}

        <div className="mt-4 space-y-2">
          {ordered.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">Nenhum aluno agendado neste horário.</p>
          ) : (
            ordered.map((a) => {
              const podeMarcar = ["agendado", "confirmado"].includes(a.status);
              return (
                <div key={a.id} className="flex items-center gap-2 p-2.5 rounded-lg border">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{a.alunos?.nome ?? "—"}</div>
                    <Badge variant="outline" className={cn("border text-[10px] mt-0.5", STATUS_STYLES[a.status])}>
                      {a.status}
                    </Badge>
                  </div>
                  {podeMarcar && (
                    <>
                      <Button size="sm" variant="outline"
                        onClick={() => updateStatus.mutate({ id: a.id, status: "realizado" })}>
                        Presente
                      </Button>
                      <Button size="sm" variant="outline"
                        onClick={() => updateStatus.mutate({ id: a.id, status: "faltou" })}>
                        Falta
                      </Button>
                    </>
                  )}
                  {canManageAlunos && a.status !== "cancelado" && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="icon" variant="ghost" className="text-destructive hover:text-destructive">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Remover aluno deste horário?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Escolha se deseja devolver o crédito de treino de <strong>{a.alunos?.nome}</strong> ao
                            remover deste horário. Esta ação não pode ser desfeita.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter className="flex-col sm:flex-row gap-2">
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            className="bg-secondary text-secondary-foreground hover:bg-secondary/80"
                            onClick={() => excluirComEstorno.mutate({ id: a.id, estornar: false })}
                          >
                            Remover sem devolver crédito
                          </AlertDialogAction>
                          <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={() => excluirComEstorno.mutate({ id: a.id, estornar: true })}
                          >
                            Remover e devolver crédito
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}

                </div>
              );
            })
          )}
        </div>

        <HistoricoHorarioTreino slotId={selected.slot.id} dataStr={dataStr} />
      </SheetContent>
    </Sheet>
  );
}

function WeeklyGrid({
  slots,
  profileMap,
  onEdit,
  canManageAlunos,
}: {
  slots: Slot[];
  profileMap: Record<string, string>;
  onEdit: (s: Slot, dataStr?: string) => void;
  canManageAlunos: boolean;
}) {
  const qc = useQueryClient();
  const [weekStart, setWeekStart] = useState<Date>(() => startOfWeek(new Date(), { weekStartsOn: 0 }));
  const [selected, setSelected] = useState<SelectedCell>(null);
  const isMobile = useIsMobile();
  const [viewMode, setViewMode] = useState<"dia" | "semana" | null>(null);
  const [selectedDayIdx, setSelectedDayIdx] = useState(() => new Date().getDay());
  const isWeek = (viewMode ?? (isMobile ? "dia" : "semana")) === "semana";

  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);
  const displayDays = isWeek ? weekDays : [weekDays[selectedDayIdx]];
  const goPrev = () => {
    if (isWeek) setWeekStart(addWeeks(weekStart, -1));
    else if (selectedDayIdx > 0) setSelectedDayIdx(selectedDayIdx - 1);
    else { setWeekStart(addWeeks(weekStart, -1)); setSelectedDayIdx(6); }
  };
  const goNext = () => {
    if (isWeek) setWeekStart(addWeeks(weekStart, 1));
    else if (selectedDayIdx < 6) setSelectedDayIdx(selectedDayIdx + 1);
    else { setWeekStart(addWeeks(weekStart, 1)); setSelectedDayIdx(0); }
  };
  const weekStartStr = format(weekStart, "yyyy-MM-dd");
  const weekEndStr = format(addDays(weekStart, 6), "yyyy-MM-dd");

  const { data: excecoes = [] } = useQuery({
    queryKey: ["treino-slot-excecoes-semana", weekStartStr, weekEndStr],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("treino_slot_excecoes")
        .select(EXCECAO_COLS)
        .gte("data", weekStartStr)
        .lte("data", weekEndStr);
      if (error) throw error;
      return (data ?? []) as TreinoSlotExcecao[];
    },
  });

  const excecoesMap = useMemo(() => {
    const m = new Map<string, TreinoSlotExcecao>();
    for (const e of excecoes) m.set(`${e.slot_id}|${e.data}`, e);
    return m;
  }, [excecoes]);

  // Índice: (dataStr + horario_inicio efetivo) -> slots com exceções aplicadas
  const { rows, slotIndex } = useMemo(() => {
    const horariosSet = new Set<string>();
    const m = new Map<string, SlotComExcecao<Slot>[]>();
    for (const d of weekDays) {
      const dia = d.getDay();
      const dataStr = format(d, "yyyy-MM-dd");
      for (const s of slots) {
        if (s.dia_semana !== dia) continue;
        const exc = excecoesMap.get(`${s.id}|${dataStr}`);
        // Avulsa de outra data, horário encerrado ou excluído neste dia não aparece
        if (!slotValeEm(s, dataStr, exc)) continue;
        const efetivo = aplicarExcecaoNoSlot(s, exc);
        horariosSet.add(efetivo.horario_inicio);
        const k = `${dataStr}|${efetivo.horario_inicio}`;
        const arr = m.get(k);
        if (arr) arr.push(efetivo);
        else m.set(k, [efetivo]);
      }
    }
    for (const arr of m.values()) {
      arr.sort(
        (a, b) =>
          (a.modalidade ?? "treino").localeCompare(b.modalidade ?? "treino") ||
          a.horario_fim.localeCompare(b.horario_fim),
      );
    }
    const r = Array.from(horariosSet)
      .map((horario_inicio) => ({ key: horario_inicio, horario_inicio }))
      .sort((a, b) => toMinutes(a.horario_inicio) - toMinutes(b.horario_inicio));
    return { rows: r, slotIndex: m };
  }, [slots, weekDays, excecoesMap]);


  const { data: agendamentos = [], refetch: refetchAg } = useQuery({
    queryKey: ["treino-agendamentos-semana", weekStartStr, weekEndStr],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("treino_agendamentos")
        .select("id, slot_id, data, status, horario_inicio, aluno_id, alunos:aluno_id(id, nome)")
        .gte("data", weekStartStr)
        .lte("data", weekEndStr);
      if (error) throw error;
      return (data ?? []) as AgendamentoRow[];
    },
  });

  const { data: filaSemana = [] } = useQuery({
    queryKey: ["treino-fila-espera-semana", weekStartStr, weekEndStr],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("portal_fila_espera")
        .select("tipo, slot_id, profissional_id, data, horario_inicio, status")
        .eq("tipo", "treino")
        .eq("status", "ativo")
        .gte("data", weekStartStr)
        .lte("data", weekEndStr);
      if (error) throw error;
      return (data ?? []) as Pick<FilaEsperaItem, "tipo" | "slot_id" | "profissional_id" | "data" | "horario_inicio" | "status">[];
    },
  });
  const contagemFila = useMemo(() => contarFilaPorChave(filaSemana), [filaSemana]);

  // ocupação por (slot_id + data)
  const ocupacao = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of agendamentos) {
      if (!OCUPACAO_ATIVOS.has(a.status)) continue;
      const k = `${a.slot_id}|${a.data}`;
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [agendamentos]);

  const today = new Date();
  const rangeLabel = `${format(weekStart, "d MMM", { locale: ptBR })} – ${format(addDays(weekStart, 6), "d MMM", { locale: ptBR })}`;

  return (
    <TooltipProvider delayDuration={150}>
      <div className="space-y-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-md border border-border overflow-hidden">
            <button
              onClick={() => setViewMode("dia")}
              className={cn("px-3 h-9 text-xs font-semibold", !isWeek ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground")}
            >
              Dia
            </button>
            <button
              onClick={() => setViewMode("semana")}
              className={cn("px-3 h-9 text-xs font-semibold border-l border-border", isWeek ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground")}
            >
              Semana
            </button>
          </div>
          <Button variant="outline" size="icon" onClick={goPrev} aria-label={isWeek ? "Semana anterior" : "Dia anterior"}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={goNext} aria-label={isWeek ? "Próxima semana" : "Próximo dia"}>
            <ChevronRight className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { setWeekStart(startOfWeek(new Date(), { weekStartsOn: 0 })); setSelectedDayIdx(new Date().getDay()); }}
          >
            Hoje
          </Button>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm">
                <CalendarIcon className="w-4 h-4 mr-2" />
                {isWeek ? rangeLabel : format(weekDays[selectedDayIdx], "EEE, d MMM", { locale: ptBR })}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={weekStart}
                onSelect={(d) => {
                  if (!d) return;
                  setWeekStart(startOfWeek(d, { weekStartsOn: 0 }));
                  setSelectedDayIdx(d.getDay());
                }}
                className="p-3 pointer-events-auto"
              />
            </PopoverContent>
          </Popover>
        </div>


        <Card className="p-3 overflow-x-auto">
          <div
            className={cn("grid", isWeek && "min-w-[820px]")}
            style={{
              gridTemplateColumns: `72px repeat(${displayDays.length}, minmax(96px, 1fr))`,
            }}
          >
          {/* Cabeçalho */}
          <div className="border-b border-border" />
          {displayDays.map((d, i) => {
            const isToday = isSameDay(d, today);
            return (
              <div
                key={`h-${i}`}
                className={cn(
                  "border-b border-border text-center py-1.5 text-xs",
                  isToday && "bg-primary/10",
                )}
              >
                <div className={cn("font-bold text-sm", isToday && "text-primary")}>{format(d, "d")}</div>
                <div className="uppercase text-[10px] text-muted-foreground tracking-wider">
                  {isWeek ? DIAS_CURTOS[d.getDay()] : format(d, "EEEE", { locale: ptBR })}
                </div>
              </div>
            );
          })}

          {/* Linhas */}
          {rows.length === 0 && (
            <div
              className="py-10 text-center text-sm text-muted-foreground"
              style={{ gridColumn: `span ${displayDays.length + 1}` }}
            >
              Nenhum horário cadastrado.
            </div>
          )}

          {rows.map((row) => (
            <div key={row.key} className="contents">
              <div className="border-t border-border/60 text-[11px] text-muted-foreground py-2 pr-2 text-right leading-tight">
                <div className="font-medium text-foreground">{row.horario_inicio.slice(0, 5)}</div>
              </div>
              {displayDays.map((d, di) => {
                const dia = d.getDay();
                const dataStr = format(d, "yyyy-MM-dd");
                const slotsDia = slotIndex.get(`${dataStr}|${row.horario_inicio}`) ?? [];
                if (slotsDia.length === 0) {
                  return (
                    <div key={`c-${row.key}-${di}`} className="border-t border-border/60 flex items-center justify-center text-muted-foreground/30">
                      ·
                    </div>
                  );
                }

                return (
                  <div key={`c-${row.key}-${di}`} className="border-t border-border/60 flex flex-col gap-0.5 p-0.5">
                    {slotsDia.map((slot) => {
                      const ocup = ocupacao.get(`${slot.id}|${dataStr}`) ?? 0;
                      const cheio = ocup >= slot.capacidade_maxima;
                      const inativo = !slot.ativo;
                      const isCorrida = slot.modalidade === "corrida";
                      const naFila = contagemFila[`treino:${slot.id}:${dataStr}`] ?? 0;
                      const agendadosDoSlot = agendamentos.filter(
                        (a) => a.slot_id === slot.id && a.data === dataStr && OCUPACAO_ATIVOS.has(a.status)
                      );

                      return (
                        <Tooltip key={slot.id} delayDuration={150}>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => setSelected({ slot, data: d })}
                              className={cn(
                                "rounded-md px-2 py-1.5 text-left transition-colors border w-full",
                                inativo && "opacity-40 bg-muted border-border",
                                !inativo && isCorrida && !cheio && "bg-orange-500/10 border-orange-500/30 hover:bg-orange-500/20",
                                !inativo && !isCorrida && !cheio && "bg-primary/10 border-primary/30 hover:bg-primary/20",
                                !inativo && cheio && "bg-amber-500/15 border-amber-500/40 hover:bg-amber-500/25",
                              )}
                            >
                              <div className="flex items-center gap-1 text-[11px] font-semibold">
                                <Users className="w-3 h-3" />
                                <span className={cn(cheio ? "text-amber-500" : isCorrida ? "text-orange-500" : "text-primary")}>
                                  {ocup}/{slot.capacidade_maxima}
                                </span>
                                <span className={cn("text-[9px] uppercase font-bold truncate", isCorrida ? "text-orange-500" : "text-primary")}>
                                  {rotuloAtividade(slot)}
                                </span>
                              </div>
                              {etiquetaCobranca(slot) && (
                                <div className="text-[9px] font-semibold text-emerald-600 dark:text-emerald-400 leading-tight mt-0.5">
                                  {etiquetaCobranca(slot)}
                                </div>
                              )}
                              {slot.instrutor_id && (
                                <div className="text-[10px] text-muted-foreground truncate leading-tight mt-0.5">
                                  {profileMap[slot.instrutor_id] ?? "—"}
                                </div>
                              )}
                              {slot.temExcecao && (
                                <div className="text-[9px] font-medium text-amber-600 dark:text-amber-400 leading-tight mt-0.5">
                                  Alterado neste dia
                                </div>
                              )}
                              {naFila > 0 && (
                                <div className="text-[9px] font-semibold text-amber-500 leading-tight mt-0.5">
                                  Fila: {naFila}
                                </div>
                              )}
                              {inativo && <div className="text-[9px] uppercase text-muted-foreground">off</div>}
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="top" sideOffset={6} className="max-w-[220px] p-0">
                            <div className="px-3 py-2">
                              <div className="text-xs font-medium mb-1">
                                {slot.horario_inicio.slice(0, 5)} · {DIAS[dia]}
                              </div>
                              {agendadosDoSlot.length === 0 ? (
                                <div className="text-xs text-muted-foreground">Nenhum aluno agendado.</div>
                              ) : (
                                <ul className="space-y-0.5">
                                  {agendadosDoSlot.map((a) => (
                                    <li key={a.id} className="text-xs flex items-center gap-1.5">
                                      <span className={cn("w-1.5 h-1.5 rounded-full", STATUS_STYLES[a.status]?.split(" ")[1]?.replace("text-", "bg-") || "bg-primary")} />
                                      <span className="truncate">{a.alunos?.nome ?? "—"}</span>
                                      <span className="text-[10px] text-muted-foreground capitalize">{a.status}</span>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      );
                    })}
                  </div>
                );
              })}

            </div>
          ))}
        </div>
      </Card>

      <SlotDetailSheet
        selected={selected}
        onClose={() => setSelected(null)}
        agendamentos={agendamentos}
        profileMap={profileMap}
        canManageAlunos={canManageAlunos}
        onEdit={(s, dataStr) => { setSelected(null); onEdit(s, dataStr); }}
        onRefetch={() => {
          refetchAg();
          qc.invalidateQueries({ queryKey: ["treino-agendamentos-dia"] });
          qc.invalidateQueries({ queryKey: ["historico-horario-treino"] });
        }}
      />
    </div>
    </TooltipProvider>
  );
}

function HorariosTab() {
  const qc = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Slot | null>(null);
  const [editingData, setEditingData] = useState<string | null>(null);
  const [view, setView] = useState<"grade" | "lista">("grade");
  const { data: roles } = useUserRoles();
  const canManageAlunos = podeGerenciarAlunosHorario(roles);

  const { data: slots = [], refetch } = useQuery({
    queryKey: ["treino-slots-admin"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("treino_slots")
        .select("*")
        .order("dia_semana")
        .order("horario_inicio");
      if (error) throw error;
      return data as Slot[];
    },
  });

  const { data: profiles = [] } = useQuery({
    queryKey: ["treino-slots-profiles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("user_id, full_name").order("full_name");
      if (error) throw error;
      return data as Profile[];
    },
  });

  const profileMap = useMemo(() => Object.fromEntries(profiles.map((p) => [p.user_id, p.full_name])), [profiles]);

  const toggleAtivo = useSupabaseMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) => {
      const { error } = await supabase.from("treino_slots").update({ ativo }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => refetch(),
  });

  // A lista mostra só horários que ainda acontecem (encerrados e avulsos passados ficam fora)
  const grouped = useMemo(() => {
    const hoje = hojeStr();
    const g: Record<number, Slot[]> = {};
    for (const s of slots) {
      if (!slotAindaVigente(s, hoje)) continue;
      (g[s.dia_semana] ??= []).push(s);
    }
    return g;
  }, [slots]);

  const openEdit = (s: Slot, dataStr?: string) => {
    setEditing(s);
    setEditingData(dataStr ?? null);
    setDialogOpen(true);
  };

  const handleSaved = () => {
    refetch();
    qc.invalidateQueries({ queryKey: ["treino-slot-excecoes-semana"] });
    qc.invalidateQueries({ queryKey: ["treino-slot-excecoes-dia"] });
    qc.invalidateQueries({ queryKey: ["treino-slots-dia"] });
    qc.invalidateQueries({ queryKey: ["treino-agendamentos-semana"] });
    qc.invalidateQueries({ queryKey: ["treino-agendamentos-dia"] });
    qc.invalidateQueries({ queryKey: ["treino-fila-espera-semana"] });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Tabs value={view} onValueChange={(v) => setView(v as "grade" | "lista")}>
          <TabsList>
            <TabsTrigger value="grade">Grade semanal</TabsTrigger>
            <TabsTrigger value="lista">Lista por dia</TabsTrigger>
          </TabsList>
        </Tabs>
        <Button onClick={() => { setEditing(null); setEditingData(null); setDialogOpen(true); }}>
          <Plus className="w-4 h-4 mr-2" /> Novo Horário
        </Button>
      </div>

      {slots.length === 0 && (
        <Card className="p-10 text-center text-muted-foreground">
          Nenhum horário cadastrado. Clique em "Novo Horário" para começar.
        </Card>
      )}

      {slots.length > 0 && view === "grade" && (
        <WeeklyGrid slots={slots} profileMap={profileMap} onEdit={openEdit} canManageAlunos={canManageAlunos} />
      )}

      {slots.length > 0 && view === "lista" && DIAS.map((diaNome, diaIdx) => {
        const list = grouped[diaIdx] || [];
        if (!list.length) return null;
        return (
          <Card key={diaIdx} className="p-4">
            <h3 className="font-semibold mb-3">{diaNome}</h3>
            <div className="space-y-2">
              {list.map((s) => (
                <div key={s.id} className={cn("flex items-center gap-3 p-3 rounded-lg border", !s.ativo && "opacity-60")}>
                  <div className="flex-1">
                    <div className="font-medium flex items-center gap-2">
                      {s.horario_inicio.slice(0, 5)}
                      {s.nome_atividade && <span className="font-normal">{s.nome_atividade}</span>}
                      {s.modalidade === "corrida" && (
                        <Badge variant="outline" className="bg-orange-500/15 text-orange-500 border-orange-500/30">
                          Corrida
                        </Badge>
                      )}
                      {etiquetaCobranca(s) && <Badge variant="outline">{etiquetaCobranca(s)}</Badge>}
                      {s.data_unica && (
                        <Badge variant="secondary">Só em {format(parseISO(s.data_unica), "dd/MM/yyyy")}</Badge>
                      )}
                      {s.data_fim && (
                        <Badge variant="secondary">Até {format(parseISO(s.data_fim), "dd/MM/yyyy")}</Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-3">
                      <span><Users className="w-3 h-3 inline mr-1" />{s.capacidade_maxima} vagas</span>
                      {s.instrutor_id && <span>Instrutor: {profileMap[s.instrutor_id] ?? "—"}</span>}
                    </div>
                    {s.observacoes && <div className="text-xs text-muted-foreground mt-1">{s.observacoes}</div>}
                  </div>
                  <Switch checked={s.ativo} onCheckedChange={(v) => toggleAtivo.mutate({ id: s.id, ativo: v })} />
                  <Button variant="ghost" size="icon" onClick={() => openEdit(s)}>
                    <Pencil className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        );
      })}

      {dialogOpen && (
        <SlotDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          slot={editing}
          dataOrigem={editingData}
          profiles={profiles}
          podeExcluir={canManageAlunos}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}


function AgendamentosTab() {
  const [data, setData] = useState<Date>(new Date());

  const dataStr = format(data, "yyyy-MM-dd");
  const diaSemana = data.getDay();

  const { data: slots = [] } = useQuery({
    queryKey: ["treino-slots-dia", diaSemana, dataStr],
    queryFn: async () => {
      const [slotsRes, excRes] = await Promise.all([
        supabase
          .from("treino_slots")
          .select("*")
          .eq("dia_semana", diaSemana)
          .eq("ativo", true)
          .order("horario_inicio"),
        supabase
          .from("treino_slot_excecoes")
          .select(EXCECAO_COLS)
          .eq("data", dataStr),
      ]);
      if (slotsRes.error) throw slotsRes.error;
      if (excRes.error) throw excRes.error;
      const excMap = new Map<string, TreinoSlotExcecao>(
        (excRes.data ?? []).map((e) => [e.slot_id, e as TreinoSlotExcecao]),
      );
      return ((slotsRes.data ?? []) as Slot[])
        .filter((s) => slotValeEm(s, dataStr, excMap.get(s.id)))
        .map((s) => aplicarExcecaoNoSlot(s, excMap.get(s.id)))
        .sort((a, b) => a.horario_inicio.localeCompare(b.horario_inicio));
    },
  });

  const { data: agendamentos = [], refetch } = useQuery({
    queryKey: ["treino-agendamentos-dia", dataStr],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("treino_agendamentos")
        .select("id, slot_id, status, horario_inicio, aluno_id, alunos:aluno_id(id, nome)")
        .eq("data", dataStr)
        .order("horario_inicio");
      if (error) throw error;
      return (data ?? []) as Omit<AgendamentoRow, "data">[];
    },
  });

  const updateStatus = useSupabaseMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const patch: { status: string; cancelado_em?: string; cancelado_por?: string } = { status };
      if (status === "cancelado") {
        patch.cancelado_em = new Date().toISOString();
        patch.cancelado_por = "staff";
      }
      const { error } = await supabase.from("treino_agendamentos").update(patch).eq("id", id);
      if (error) throw error;
    },
    successMessage: "Status atualizado",
    onSuccess: () => refetch(),
  });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline">
              <CalendarIcon className="w-4 h-4 mr-2" />
              {format(data, "PPP", { locale: ptBR })}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <Calendar mode="single" selected={data} onSelect={(d) => d && setData(d)} className="p-3 pointer-events-auto" />
          </PopoverContent>
        </Popover>
      </div>

      {slots.length === 0 && (
        <Card className="p-8 text-center text-muted-foreground">Nenhum horário ativo neste dia da semana.</Card>
      )}

      {slots.map((slot) => {
        const doSlot = agendamentos.filter((a) => a.slot_id === slot.id);
        const ativos = doSlot.filter((a) => ["agendado", "confirmado"].includes(a.status));
        return (
          <Card key={slot.id} className="p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold flex items-center gap-2">
                  {slot.horario_inicio.slice(0, 5)}
                  {slot.nome_atividade && <span className="font-normal">{slot.nome_atividade}</span>}
                  {etiquetaCobranca(slot) && <Badge variant="outline">{etiquetaCobranca(slot)}</Badge>}
                  {slot.temExcecao && (
                    <Badge variant="secondary" className="text-[10px]">Alterado neste dia</Badge>
                  )}
                </h3>
                <Badge variant="outline">{ativos.length} / {slot.capacidade_maxima} alunos</Badge>
              </div>
            {doSlot.length === 0 ? (
              <p className="text-sm text-muted-foreground">Sem agendamentos.</p>
            ) : (
              <div className="space-y-2">
                {doSlot.map((a) => (
                  <div key={a.id} className="flex items-center gap-2 p-2 rounded-lg border">
                    <div className="flex-1">
                      <div className="font-medium text-sm">{a.alunos?.nome ?? "—"}</div>
                      <div className="text-xs text-muted-foreground">{a.horario_inicio.slice(0, 5)}</div>
                    </div>
                    <Badge className={cn("border", STATUS_STYLES[a.status])} variant="outline">{a.status}</Badge>
                    {["agendado", "confirmado"].includes(a.status) && (
                      <>
                        <Button size="sm" variant="outline"
                          onClick={() => updateStatus.mutate({ id: a.id, status: "realizado" })}>
                          Presente
                        </Button>
                        <Button size="sm" variant="outline"
                          onClick={() => updateStatus.mutate({ id: a.id, status: "faltou" })}>
                          Falta
                        </Button>
                        <Button size="sm" variant="ghost"
                          onClick={() => updateStatus.mutate({ id: a.id, status: "cancelado" })}>
                          Cancelar
                        </Button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}

export default function AgendaTreinos() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Agenda de Treinos</h1>
        <p className="text-sm text-muted-foreground">Configure horários semanais e acompanhe os agendamentos dos alunos.</p>
      </div>

      <Tabs defaultValue="horarios">
        <TabsList>
          <TabsTrigger value="horarios">Horários</TabsTrigger>
          <TabsTrigger value="agendamentos">Agendamentos</TabsTrigger>
        </TabsList>
        <TabsContent value="horarios" className="mt-4"><HorariosTab /></TabsContent>
        <TabsContent value="agendamentos" className="mt-4"><AgendamentosTab /></TabsContent>
      </Tabs>
    </div>
  );
}
