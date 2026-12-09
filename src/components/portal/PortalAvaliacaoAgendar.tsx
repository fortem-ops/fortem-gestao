import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar, Loader2, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import {
  formatarReaisAvaliacao,
  urlWhatsappAvaliacao,
  type HorarioAvaliacaoPortal,
  type ResumoAvaliacaoPortal,
} from "@/lib/portalAvaliacaoFuncional";

type OpcaoPagamento = "pix" | "cartao_1x" | "cartao_2x";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resumo: ResumoAvaliacaoPortal;
}

interface RespostaRpc {
  ok?: boolean;
  erro?: string;
  token?: string;
}

function extrairResposta(raw: unknown): RespostaRpc {
  return raw && typeof raw === "object" ? (raw as RespostaRpc) : {};
}

export function PortalAvaliacaoAgendar({ open, onOpenChange, resumo }: Props) {
  const qc = useQueryClient();
  const temCredito = resumo.creditos_disponiveis > 0;
  const [selecionado, setSelecionado] = useState<HorarioAvaliacaoPortal | null>(null);
  const [pagamento, setPagamento] = useState<OpcaoPagamento>("pix");
  const avisouSemHorarioRef = useRef(false);

  const horariosQ = useQuery({
    queryKey: ["portal-avaliacao-horarios", resumo.tem_responsavel],
    enabled: open && resumo.tem_responsavel,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("fn_portal_avaliacao_horarios");
      if (error) throw error;
      return (data ?? []) as HorarioAvaliacaoPortal[];
    },
  });

  const horarios = useMemo(() => horariosQ.data ?? [], [horariosQ.data]);
  const semHorario = !resumo.tem_responsavel || (!horariosQ.isLoading && horarios.length === 0);

  useEffect(() => {
    if (!open) {
      setSelecionado(null);
      avisouSemHorarioRef.current = false;
      return;
    }
    if (semHorario && !avisouSemHorarioRef.current) {
      avisouSemHorarioRef.current = true;
      void supabase.rpc("fn_portal_avaliacao_sem_horario");
    }
  }, [open, semHorario]);

  const grupos = useMemo(() => {
    const mapa = new Map<string, HorarioAvaliacaoPortal[]>();
    for (const h of horarios) {
      const lista = mapa.get(h.data_especifica) ?? [];
      lista.push(h);
      mapa.set(h.data_especifica, lista);
    }
    return Array.from(mapa.entries());
  }, [horarios]);

  const agendarMut = useMutation({
    mutationFn: async (h: HorarioAvaliacaoPortal) => {
      const { data, error } = await supabase.rpc("fn_portal_avaliacao_agendar", {
        p_agenda_servico_id: h.agenda_id,
        p_data: h.data_especifica,
      });
      if (error) throw error;
      const r = extrairResposta(data);
      if (!r.ok) throw new Error(r.erro ?? "erro");
      return h;
    },
    onSuccess: (h) => {
      qc.invalidateQueries({ queryKey: ["portal-avaliacao-resumo"] });
      qc.invalidateQueries({ queryKey: ["portal-avaliacao-horarios"] });
      qc.invalidateQueries({ queryKey: ["portal-home-creditos-all"] });
      qc.invalidateQueries({ queryKey: ["portal-home-consumos"] });
      qc.invalidateQueries({ queryKey: ["portal-servicos-futuros"] });
      const dia = format(parseISO(`${h.data_especifica}T12:00:00`), "dd/MM", { locale: ptBR });
      toast.success(`Avaliação Funcional agendada para ${dia} às ${h.horario_inicio.slice(0, 5)}.`);
      onOpenChange(false);
    },
    onError: (err: Error) => {
      const msg =
        err.message === "sem_vaga"
          ? "Esse horário acabou de ser ocupado. Escolha outro."
          : err.message === "sem_creditos"
            ? "Você não tem mais crédito disponível para agendar."
            : "Não foi possível agendar agora. Tente novamente.";
      toast.error(msg);
      qc.invalidateQueries({ queryKey: ["portal-avaliacao-horarios"] });
    },
  });

  const comprarMut = useMutation({
    mutationFn: async (h: HorarioAvaliacaoPortal) => {
      const parcelas = pagamento === "cartao_2x" ? 2 : 1;
      const { data, error } = await supabase.rpc("fn_portal_avaliacao_comprar", {
        p_agenda_servico_id: h.agenda_id,
        p_data: h.data_especifica,
        p_parcelas: parcelas,
      });
      if (error) throw error;
      const r = extrairResposta(data);
      if (!r.ok || !r.token) throw new Error(r.erro ?? "erro");
      return r.token;
    },
    onSuccess: (token) => {
      window.location.assign(`/pagamento/${token}`);
    },
    onError: (err: Error) => {
      const msg =
        err.message === "sem_vaga"
          ? "Esse horário acabou de ser reservado. Escolha outro."
          : "Não foi possível iniciar o pagamento agora. Tente novamente.";
      toast.error(msg);
      qc.invalidateQueries({ queryKey: ["portal-avaliacao-horarios"] });
    },
  });

  const carregando = agendarMut.isPending || comprarMut.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[85vh] overflow-y-auto border-[#4A4B4B] bg-[#1A1A1A] text-foreground sm:max-w-md"
        style={{ fontFamily: "Archivo, sans-serif" }}
      >
        <DialogHeader>
          <DialogTitle className="text-base font-black uppercase tracking-[0.06em]">
            {temCredito ? "Agendar Avaliação Funcional" : "Comprar e agendar Avaliação"}
          </DialogTitle>
          {resumo.responsavel_nome && (
            <p className="text-xs text-[#B1B3B3]">Com {resumo.responsavel_nome}</p>
          )}
        </DialogHeader>

        {horariosQ.isLoading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-[#B1B3B3]">
            <Loader2 className="h-4 w-4 animate-spin" /> Buscando horários livres…
          </div>
        ) : semHorario ? (
          <div className="space-y-4 py-2">
            <p className="text-sm text-foreground">Sem horários com seu professor. Fale com a equipe</p>
            <a
              href={urlWhatsappAvaliacao("sem_horario")}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] w-full items-center justify-center gap-2 bg-[#C8282A] px-4 text-[13px] font-bold uppercase tracking-[0.08em] text-white"
            >
              <MessageCircle className="h-4 w-4" /> Falar no WhatsApp
            </a>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-3">
              {grupos.map(([dataIso, lista]) => (
                <div key={dataIso} className="space-y-1.5">
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.06em] text-[#B1B3B3]">
                    <Calendar className="h-3.5 w-3.5" />
                    {format(parseISO(`${dataIso}T12:00:00`), "EEEE, dd/MM", { locale: ptBR })}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {lista.map((h) => {
                      const ativo =
                        selecionado?.agenda_id === h.agenda_id &&
                        selecionado?.data_especifica === h.data_especifica;
                      return (
                        <button
                          key={`${h.agenda_id}-${h.data_especifica}-${h.horario_inicio}`}
                          type="button"
                          onClick={() => setSelecionado(h)}
                          className={`min-h-[40px] border px-3 text-sm font-bold ${
                            ativo
                              ? "border-[#E73C3E] bg-[#C8282A] text-white"
                              : "border-[#4A4B4B] bg-transparent text-foreground"
                          }`}
                        >
                          {h.horario_inicio.slice(0, 5)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {!temCredito && (
              <div className="space-y-2 border-t border-[#4A4B4B] pt-3">
                <p className="text-xs font-bold uppercase tracking-[0.06em] text-[#B1B3B3]">
                  Forma de pagamento · {formatarReaisAvaliacao(resumo.preco)}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "pix", label: "Pix", sub: formatarReaisAvaliacao(resumo.preco) },
                      { id: "cartao_1x", label: "Cartão 1x", sub: formatarReaisAvaliacao(resumo.preco) },
                      {
                        id: "cartao_2x",
                        label: "Cartão 2x",
                        sub: `2x ${formatarReaisAvaliacao(resumo.preco / 2)}`,
                      },
                    ] as const
                  ).map((op) => (
                    <button
                      key={op.id}
                      type="button"
                      onClick={() => setPagamento(op.id)}
                      className={`min-h-[44px] border px-2 py-1.5 text-center text-xs ${
                        pagamento === op.id
                          ? "border-[#E73C3E] bg-[#C8282A]/20 font-bold text-foreground"
                          : "border-[#4A4B4B] text-[#B1B3B3]"
                      }`}
                    >
                      <div>{op.label}</div>
                      <div className="text-[11px]">{op.sub}</div>
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-[#B1B3B3]">
                  O horário fica reservado por 2 horas enquanto você conclui o pagamento.
                </p>
              </div>
            )}

            <button
              type="button"
              disabled={!selecionado || carregando}
              onClick={() => {
                if (!selecionado) return;
                if (temCredito) agendarMut.mutate(selecionado);
                else comprarMut.mutate(selecionado);
              }}
              className="flex min-h-[44px] w-full items-center justify-center bg-[#C8282A] px-4 text-[13px] font-bold uppercase tracking-[0.08em] text-white disabled:opacity-40"
            >
              {carregando ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : temCredito ? (
                "Confirmar agendamento"
              ) : (
                `Ir para pagamento (${formatarReaisAvaliacao(resumo.preco)})`
              )}
            </button>

            <a
              href={urlWhatsappAvaliacao("outro_horario")}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] w-full items-center justify-center gap-2 border border-[#4A4B4B] px-4 text-xs font-bold uppercase tracking-[0.06em] text-foreground"
            >
              <MessageCircle className="h-4 w-4" /> Nenhum horário serve? Falar com a equipe
            </a>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}