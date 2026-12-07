import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Gift, Loader2 } from "lucide-react";
import { bonusSemestralDisponivel } from "@/lib/corridaPreco";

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

/** Painel interno da promoção "7º mês de cortesia" do plano Semestral da corrida. */
export default function BonusSemestralCard({ podeEditar }: { podeEditar: boolean }) {
  const qc = useQueryClient();
  const [ativo, setAtivo] = useState(false);
  const [validoAte, setValidoAte] = useState("");
  const [vagas, setVagas] = useState("");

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

  useEffect(() => {
    if (!data) return;
    setAtivo(data.ativo);
    setValidoAte(data.valido_ate);
    setVagas(data.vagas_totais == null ? "" : String(data.vagas_totais));
  }, [data]);

  const utilizadas = Number(data?.vagas_utilizadas ?? 0);

  const salvar = useMutation({
    mutationFn: async (novo: { ativo: boolean; valido_ate: string; vagas_totais: number | null }) => {
      if (!data?.id) throw new Error("Promoção não encontrada.");
      const { error } = await supabase.from("corrida_campanha_itens").update(novo).eq("id", data.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Promoção do Semestral atualizada.");
      qc.invalidateQueries({ queryKey: ["corrida-bonus-semestral"] });
      qc.invalidateQueries({ queryKey: ["corrida-campanha-itens"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const onSalvar = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(validoAte)) {
      toast.error("Informe a data final da promoção.");
      return;
    }
    let total: number | null = null;
    if (vagas.trim() !== "") {
      const n = Number(vagas);
      if (!Number.isInteger(n) || n < 0) {
        toast.error("Informe um número inteiro de vagas ou deixe em branco para não limitar.");
        return;
      }
      if (n < utilizadas) {
        toast.error(`O total não pode ser menor que as ${utilizadas} vagas já utilizadas.`);
        return;
      }
      total = n;
    }
    salvar.mutate({ ativo, valido_ate: validoAte, vagas_totais: total });
  };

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
            <span className="font-bold text-lg">{utilizadas}</span>{" "}
            {data.vagas_totais == null ? "vendas pagas com o bônus · sem limite de vagas" : `de ${data.vagas_totais} vagas utilizadas`}
            <span className="text-muted-foreground">
              {" "}· válido até {data.valido_ate.split("-").reverse().join("/")}
            </span>
          </p>
          <p className="text-xs text-muted-foreground">
            Vale para pedidos do plano Semestral feitos no site enquanto estiver no ar. O valor cobrado não muda; o
            contrato ganha 1 mês a mais.
          </p>

          {podeEditar && (
            <div className="flex items-end gap-4 flex-wrap">
              <label className="flex items-center gap-2 text-sm">
                <Switch checked={ativo} onCheckedChange={setAtivo} aria-label="Promoção ligada" />
                Promoção ligada
              </label>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground" htmlFor="bonus-valido-ate">
                  Válida até
                </label>
                <Input
                  id="bonus-valido-ate"
                  type="date"
                  value={validoAte}
                  onChange={(e) => setValidoAte(e.target.value)}
                  className="w-44"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-muted-foreground" htmlFor="bonus-vagas">
                  Total de vagas (vazio = sem limite)
                </label>
                <Input
                  id="bonus-vagas"
                  type="number"
                  min={utilizadas}
                  value={vagas}
                  onChange={(e) => setVagas(e.target.value)}
                  className="w-32"
                />
              </div>
              <Button onClick={onSalvar} disabled={salvar.isPending}>
                {salvar.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Salvar
              </Button>
            </div>
          )}
        </>
      )}
    </Card>
  );
}
