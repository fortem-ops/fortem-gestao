import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Gift, Loader2 } from "lucide-react";
import { BONUS_SEM_VALIDADE, bonusSemestralDisponivel } from "@/lib/corridaPreco";

type BonusRow = {
  id: string;
  tipo: string;
  valor: number;
  isento: boolean;
  rota: string | null;
  tier: string | null;
  nivel: string | null;
  prova_nome: string | null;
  distancia: string | null;
  descricao: string | null;
  condicao: string | null;
  ativo: boolean;
  valido_ate: string;
  vagas_totais: number | null;
  vagas_utilizadas: number;
};

/**
 * Painel interno da promoção "7º mês de cortesia" do plano Semestral da corrida.
 * Só liga e desliga: a promoção não tem data de término nem limite de vagas.
 */
export default function BonusSemestralCard({ podeEditar }: { podeEditar: boolean }) {
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["corrida-bonus-semestral"],
    staleTime: 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("corrida_campanha_itens")
        .select("*")
        .eq("tipo", "bonus_semestral")
        .maybeSingle();
      if (error) throw error;
      return data as BonusRow | null;
    },
  });

  const concedidos = Number(data?.vagas_utilizadas ?? 0);

  const salvar = useMutation({
    mutationFn: async (ativo: boolean) => {
      if (!data?.id) throw new Error("Promoção não encontrada.");
      const { error } = await supabase
        .from("corrida_campanha_itens")
        .update({ ativo, valido_ate: BONUS_SEM_VALIDADE, vagas_totais: null })
        .eq("id", data.id);
      if (error) throw error;
      return ativo;
    },
    onSuccess: (ativo) => {
      toast.success(ativo ? "Promoção do Semestral ligada." : "Promoção do Semestral desligada.");
      qc.invalidateQueries({ queryKey: ["corrida-bonus-semestral"] });
      qc.invalidateQueries({ queryKey: ["corrida-campanha-itens"] });
      qc.invalidateQueries({ queryKey: ["corrida-bonus-semestral-publico"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const disponivel = bonusSemestralDisponivel(data);

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        <Gift className="w-5 h-5 text-primary" />
        <h2 className="font-semibold">Semestral: 7º mês de cortesia</h2>
        {data && (
          <span className="text-xs rounded-full bg-muted px-2 py-0.5 text-muted-foreground">
            {disponivel ? "No ar" : "Fora do ar"}
          </span>
        )}
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : !data ? (
        <p className="text-sm text-muted-foreground">Promoção não encontrada.</p>
      ) : (
        <>
          <p className="text-sm">
            <span className="font-bold text-lg">{concedidos}</span> vendas pagas com o 7º mês
            <span className="text-muted-foreground"> · sem data de término · sem limite de vagas</span>
          </p>
          <p className="text-xs text-muted-foreground">
            Vale para o plano Semestral de quem não tem plano de treino (Prospect e Sem Plano), em pedidos feitos
            enquanto estiver ligada. O valor cobrado não muda; o contrato ganha 1 mês a mais. Desligada, a página
            volta para a chamada neutra.
          </p>

          {podeEditar && (
            <label className="flex items-center gap-2 text-sm">
              <Switch
                checked={data.ativo}
                disabled={salvar.isPending}
                onCheckedChange={(v) => salvar.mutate(v)}
                aria-label="Promoção ligada"
              />
              {salvar.isPending && <Loader2 className="w-4 h-4 animate-spin" />}
              Promoção ligada
            </label>
          )}
        </>
      )}
    </Card>
  );
}
