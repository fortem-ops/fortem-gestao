import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  formatarDataHoraCurta,
  formatarReaisAvaliacao,
  textoCreditosAvaliacao,
  textoUltimaAvaliacao,
  type ResumoAvaliacaoPortal,
} from "@/lib/portalAvaliacaoFuncional";
import { PortalAvaliacaoAgendar } from "./PortalAvaliacaoAgendar";

interface Props {
  studentId?: string;
  ultimaAvaliacaoData: string | null;
  carregandoAvaliacao: boolean;
}

export function PortalAvaliacaoFuncionalCard({
  studentId,
  ultimaAvaliacaoData,
  carregandoAvaliacao,
}: Props) {
  const [modalAberto, setModalAberto] = useState(false);

  const resumoQ = useQuery({
    queryKey: ["portal-avaliacao-resumo", studentId],
    enabled: !!studentId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("fn_portal_avaliacao_resumo");
      if (error) throw error;
      return data as unknown as ResumoAvaliacaoPortal;
    },
  });

  const resumo = resumoQ.data?.ok ? resumoQ.data : null;

  return (
    <section className="space-y-2">
      <p className="text-[13px] font-bold uppercase tracking-[0.08em] text-[#B1B3B3]">
        Avaliação Funcional
      </p>

      {carregandoAvaliacao || resumoQ.isLoading ? (
        <div aria-hidden className="h-[136px] animate-pulse border border-[#4A4B4B] bg-[#1A1A1A]" />
      ) : (
        <div className="space-y-3 border border-[#4A4B4B] bg-[#1A1A1A] p-5">
          <p className="text-sm text-[#B1B3B3]">{textoUltimaAvaliacao(ultimaAvaliacaoData)}</p>

          {resumo?.proxima_avaliacao ? (
            <p className="text-base font-bold text-foreground">
              Agendada para{" "}
              {formatarDataHoraCurta(
                resumo.proxima_avaliacao.data_especifica,
                resumo.proxima_avaliacao.horario_inicio,
              )}
            </p>
          ) : resumo?.reserva_pendente ? (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-foreground">
                Horário reservado:{" "}
                {formatarDataHoraCurta(
                  resumo.reserva_pendente.data_especifica,
                  resumo.reserva_pendente.horario_inicio,
                )}
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <a
                  href={`/pagamento/${resumo.reserva_pendente.token}`}
                  className="flex min-h-[44px] flex-1 items-center justify-center bg-[#C8282A] px-4 text-[13px] font-bold uppercase tracking-[0.08em] text-white"
                >
                  Concluir pagamento
                </a>
                <button
                  type="button"
                  onClick={() => setModalAberto(true)}
                  className="flex min-h-[44px] items-center justify-center border border-[#4A4B4B] px-4 text-[12px] font-bold uppercase tracking-[0.08em] text-foreground"
                >
                  Trocar horário
                </button>
              </div>
            </div>
          ) : resumo && resumo.creditos_disponiveis > 0 ? (
            <div className="space-y-3">
              <p className="text-base font-bold text-foreground">
                {textoCreditosAvaliacao(resumo.creditos_disponiveis, resumo.creditos_plano)}
              </p>
              <button
                type="button"
                onClick={() => setModalAberto(true)}
                className="flex min-h-[44px] w-full items-center justify-center bg-[#C8282A] px-4 text-[13px] font-bold uppercase tracking-[0.08em] text-white"
              >
                AGENDAR AVALIAÇÃO
              </button>
            </div>
          ) : resumo ? (
            <div className="space-y-3">
              <p className="text-base font-bold text-foreground">
                Avaliação Funcional: {formatarReaisAvaliacao(resumo.preco)}
              </p>
              <button
                type="button"
                onClick={() => setModalAberto(true)}
                className="flex min-h-[44px] w-full items-center justify-center bg-[#C8282A] px-4 text-[13px] font-bold uppercase tracking-[0.08em] text-white"
              >
                COMPRAR E AGENDAR
              </button>
              {resumo.eh_agregador && (
                <div className="border border-[#E73C3E]/50 bg-[#E73C3E]/10 px-3 py-2.5 text-xs text-foreground">
                  <span className="font-semibold">
                    Aluno FORTEM tem mais desconto: a partir de {formatarReaisAvaliacao(resumo.a_partir_de)}
                  </span>{" "}
                  <Link to="/planos" className="font-bold text-[#E73C3E] underline underline-offset-4">
                    Ver planos
                  </Link>
                </div>
              )}
            </div>
          ) : null}

          <div className="flex justify-end border-t border-[#4A4B4B]/60 pt-2">
            <Link
              to="/portal/avaliacoes"
              className="flex min-h-[44px] items-center text-xs font-semibold text-foreground"
            >
              Ver avaliações <ChevronRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}

      {resumo && (
        <PortalAvaliacaoAgendar open={modalAberto} onOpenChange={setModalAberto} resumo={resumo} />
      )}
    </section>
  );
}