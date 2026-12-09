import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CAMPOS_PRECO_AVALIACAO,
  PRECOS_AVALIACAO_CHAVE,
  validarPrecosAvaliacao,
  type PrecosAvaliacaoFuncional,
} from "@/lib/portalAvaliacaoFuncional";

const PADRAO: PrecosAvaliacaoFuncional = {
  agregador: 250,
  start: 200,
  start_plus: 200,
  power: 180,
  pro: 150,
  vip: 150,
  max: 150,
  outros: 250,
  a_partir_de: 150,
};

function normalizarPrecos(raw: unknown): PrecosAvaliacaoFuncional {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const num = (k: keyof PrecosAvaliacaoFuncional): number => {
    const v = Number(obj[k]);
    return Number.isFinite(v) && v > 0 ? v : PADRAO[k];
  };
  return {
    agregador: num("agregador"),
    start: num("start"),
    start_plus: num("start_plus"),
    power: num("power"),
    pro: num("pro"),
    vip: num("vip"),
    max: num("max"),
    outros: num("outros"),
    a_partir_de: num("a_partir_de"),
  };
}

export function PrecosAvaliacaoPortalAdmin() {
  const qc = useQueryClient();
  const [valores, setValores] = useState<Record<keyof PrecosAvaliacaoFuncional, string>>(() => ({
    agregador: String(PADRAO.agregador),
    start: String(PADRAO.start),
    start_plus: String(PADRAO.start_plus),
    power: String(PADRAO.power),
    pro: String(PADRAO.pro),
    vip: String(PADRAO.vip),
    max: String(PADRAO.max),
    outros: String(PADRAO.outros),
    a_partir_de: String(PADRAO.a_partir_de),
  }));

  const cfgQ = useQuery({
    queryKey: ["admin-avaliacao-funcional-precos"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("sistema_config")
        .select("valor")
        .eq("chave", PRECOS_AVALIACAO_CHAVE)
        .maybeSingle();
      if (error) throw error;
      return normalizarPrecos(data?.valor);
    },
  });

  useEffect(() => {
    if (!cfgQ.data) return;
    setValores({
      agregador: String(cfgQ.data.agregador),
      start: String(cfgQ.data.start),
      start_plus: String(cfgQ.data.start_plus),
      power: String(cfgQ.data.power),
      pro: String(cfgQ.data.pro),
      vip: String(cfgQ.data.vip),
      max: String(cfgQ.data.max),
      outros: String(cfgQ.data.outros),
      a_partir_de: String(cfgQ.data.a_partir_de),
    });
  }, [cfgQ.data]);

  const salvarMut = useMutation({
    mutationFn: async () => {
      const convertido: PrecosAvaliacaoFuncional = {
        agregador: Number(valores.agregador.replace(",", ".")),
        start: Number(valores.start.replace(",", ".")),
        start_plus: Number(valores.start_plus.replace(",", ".")),
        power: Number(valores.power.replace(",", ".")),
        pro: Number(valores.pro.replace(",", ".")),
        vip: Number(valores.vip.replace(",", ".")),
        max: Number(valores.max.replace(",", ".")),
        outros: Number(valores.outros.replace(",", ".")),
        a_partir_de: Number(valores.a_partir_de.replace(",", ".")),
      };
      const erroValidacao = validarPrecosAvaliacao(convertido);
      if (erroValidacao) throw new Error(erroValidacao);

      const { error } = await supabase
        .from("sistema_config")
        .upsert(
          {
            chave: PRECOS_AVALIACAO_CHAVE,
            valor: convertido as unknown as Record<string, number>,
            descricao: "Preços da compra avulsa de Avaliação Funcional no portal do aluno por plano",
          },
          { onConflict: "chave" },
        );
      if (error) throw error;
      return convertido;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-avaliacao-funcional-precos"] });
      toast.success("Preços da Avaliação Funcional salvos.");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Não foi possível salvar os preços.");
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Preço da Avaliação Funcional no portal</CardTitle>
        <CardDescription>
          Valores cobrados quando o aluno compra uma Avaliação Funcional pelo portal sem crédito disponível.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {cfgQ.isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Carregando preços…
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {CAMPOS_PRECO_AVALIACAO.map((campo) => (
                <div key={campo.chave} className="space-y-1.5">
                  <Label htmlFor={`preco-aval-${campo.chave}`}>{campo.rotulo}</Label>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">R$</span>
                    <Input
                      id={`preco-aval-${campo.chave}`}
                      type="number"
                      min="1"
                      step="1"
                      value={valores[campo.chave]}
                      onChange={(e) => setValores((prev) => ({ ...prev, [campo.chave]: e.target.value }))}
                    />
                  </div>
                  {campo.ajuda && <p className="text-xs text-muted-foreground">{campo.ajuda}</p>}
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Button onClick={() => salvarMut.mutate()} disabled={salvarMut.isPending}>
                {salvarMut.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Salvar preços
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}