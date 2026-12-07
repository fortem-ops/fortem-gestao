import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { bonusSemestralDisponivel } from "@/lib/corridaPreco";

/**
 * Estado da promoção "7º mês de cortesia" do Semestral da /corrida para as telas públicas.
 * Enquanto carrega (ou se a leitura falhar) vale como desligada: nunca anunciar sem confirmar.
 */
export function useBonusSemestral() {
  const { data } = useQuery({
    queryKey: ["corrida-bonus-semestral-publico"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("corrida_campanha_itens")
        .select("ativo, valido_ate, vagas_totais, vagas_utilizadas")
        .eq("tipo", "bonus_semestral")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  return { disponivel: bonusSemestralDisponivel(data ?? null) };
}
