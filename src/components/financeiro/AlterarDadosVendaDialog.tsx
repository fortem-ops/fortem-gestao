import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Loader2, Save } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useUserRoles } from "@/hooks/useUserRoles";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  cobrancaFoiAlterada,
  montarPayloadEdicaoCobranca,
  opcoesFormaPagamentoCobranca,
  podeEditarFormaCobranca,
  type CobrancaEdicaoDados,
  type LinhaEdicaoCobranca,
} from "@/lib/edicaoCobranca";

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  contratoId: string;
  cobrancas: CobrancaEdicaoDados[];
}

const statusBadgeClass = (status: string) =>
  status === "pago"
    ? "bg-green-600 hover:bg-green-600"
    : status === "atrasado"
      ? "bg-red-600 hover:bg-red-600"
      : status === "cancelado"
        ? "bg-gray-500 hover:bg-gray-500"
        : "bg-yellow-500 hover:bg-yellow-500 text-black";

const statusLabel = (status: string) =>
  status === "pago"
    ? "Pago"
    : status === "pendente"
      ? "Pendente"
      : status === "atrasado"
        ? "Atrasado"
        : status === "cancelado"
          ? "Cancelado"
          : status;

const emAberto = (status: string) => status === "pendente" || status === "atrasado";

export function AlterarDadosVendaDialog({ open, onOpenChange, contratoId, cobrancas }: Props) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const [linhas, setLinhas] = useState<LinhaEdicaoCobranca[]>([]);
  const [saving, setSaving] = useState(false);
  const [motivo, setMotivo] = useState("");
  const { data: roles } = useUserRoles();
  const editavel = (status: string) => emAberto(status) || (status === "pago" && !!roles?.isCoordAdmin);
  const mudou = cobrancaFoiAlterada;

  useEffect(() => {
    if (!open) return;
    setMotivo("");
    setLinhas(
      cobrancas.map((c) => ({
        id: c.id,
        status: c.status,
        data_vencimento: c.data_vencimento ?? "",
        valor: c.valor != null ? Number(c.valor).toFixed(2) : "",
        forma_pagamento: c.forma_pagamento ?? "pendente",
        origData: c.data_vencimento ?? "",
        origValor: c.valor != null ? Number(c.valor).toFixed(2) : "",
        origForma: c.forma_pagamento ?? "pendente",
      })),
    );
  }, [open, cobrancas]);

  const erroLinha = (l: LinhaEdicaoCobranca): string | null => {
    if (!editavel(l.status)) return null;
    if (!l.data_vencimento) return "Informe o vencimento.";
    if (l.valor.trim() === "") return "Informe o valor.";
    const n = Number(l.valor);
    if (Number.isNaN(n)) return "Valor inválido.";
    if (n < 0) return "Valor não pode ser negativo.";
    return null;
  };

  const pagasAlteradas = linhas.filter((l) => l.status === "pago" && editavel(l.status) && mudou(l));
  const faltaMotivo = pagasAlteradas.length > 0 && motivo.trim().length < 3;
  const temErro = linhas.some((l) => erroLinha(l) !== null);

  const update = (id: string, patch: Partial<LinhaEdicaoCobranca>) =>
    setLinhas((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));

  const handleSalvar = async () => {
    if (temErro || faltaMotivo) return;
    const alteradas = linhas.filter(
      (l) =>
        editavel(l.status) && mudou(l),
    );
    if (!alteradas.length) {
      onOpenChange(false);
      return;
    }
    setSaving(true);
    try {
      const hoje = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
      for (const l of alteradas) {
        const novoStatus = l.status === "pago"
          ? undefined
          : l.data_vencimento >= hoje ? "pendente" : "atrasado";
        const { error } = await supabase
          .from("cobrancas")
          .update(montarPayloadEdicaoCobranca(l, novoStatus))
          .eq("id", l.id);
        if (error) throw error;
        if (novoStatus === "pendente") {
          const { error: erroInadimplencia } = await supabase
            .from("inadimplencias")
            .delete()
            .eq("cobranca_id", l.id);
          if (erroInadimplencia) throw erroInadimplencia;
        }
      }
      if (pagasAlteradas.length) {
        const { error } = await supabase.rpc("fn_registrar_motivo_edicao_cobranca", {
          p_cobranca_ids: pagasAlteradas.map((l) => l.id),
          p_motivo: motivo.trim(),
        });
        if (error) throw error;
      }
      qc.invalidateQueries({ queryKey: ["cobrancas-contrato", contratoId] });
      qc.invalidateQueries({ queryKey: ["inadimplentes"] });
      toast({ title: "Dados da venda atualizados" });
      onOpenChange(false);
    } catch (e: unknown) {
      toast({
        title: "Erro ao salvar",
        description: e instanceof Error ? e.message : "Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Alterar dados da venda</DialogTitle>
          <DialogDescription>
            Edite vencimento, valor e forma de pagamento das cobranças deste contrato.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[55vh] overflow-y-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-8 text-center">#</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Forma de pagamento</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {linhas.map((l, idx) => {
                const erro = erroLinha(l);
                const bloqueado = !editavel(l.status);
                return (
                  <TableRow key={l.id} className={bloqueado ? "opacity-60" : ""}>
                    <TableCell className="text-center text-xs text-muted-foreground font-mono">
                      {idx + 1}
                    </TableCell>
                    <TableCell>
                      <Input
                        type="date"
                        className="h-8"
                        value={l.data_vencimento}
                        disabled={bloqueado}
                        onChange={(e) => update(l.id, { data_vencimento: e.target.value })}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.01"
                        min="0"
                        className="h-8"
                        value={l.valor}
                        disabled={bloqueado}
                        onChange={(e) => update(l.id, { valor: e.target.value })}
                      />
                      {erro && <p className="text-xs text-destructive mt-1">{erro}</p>}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={l.forma_pagamento}
                        onValueChange={(formaPagamento) => update(l.id, { forma_pagamento: formaPagamento })}
                        disabled={!podeEditarFormaCobranca(l.status, !!roles?.isCoordAdmin)}
                      >
                        <SelectTrigger
                          className="h-8 min-w-48"
                          aria-label={`Forma de pagamento da cobrança ${idx + 1}`}
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {opcoesFormaPagamentoCobranca(l.forma_pagamento).map((forma) => (
                            <SelectItem key={forma.value} value={forma.value}>
                              {forma.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Badge className={statusBadgeClass(l.status)}>{statusLabel(l.status)}</Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        {pagasAlteradas.length > 0 && (
          <div className="space-y-2 rounded-md border border-border p-3">
            <p className="text-xs rounded px-2 py-1 status-warning">
              Parcela já paga: isto corrige só o registro. Nada é cobrado nem estornado no cartão ou Pix, e ela continua Paga.
            </p>
            <label className="text-sm font-medium">Motivo da alteração</label>
            <Textarea rows={2} value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Obrigatório para alterar parcelas pagas" />
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Cancelar
          </Button>
          <Button onClick={handleSalvar} disabled={saving || temErro || faltaMotivo} className="gap-1">
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Salvar alterações
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
