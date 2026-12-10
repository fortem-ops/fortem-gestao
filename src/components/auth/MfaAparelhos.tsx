import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { carregarMfaEstado, codigoValido, removerMeuAparelho, type MfaFator } from "@/lib/mfa";
import { MfaCadastro } from "./MfaCadastro";

export function MfaAparelhosButton({ collapsed }: { collapsed: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="ghost" size={collapsed ? "icon" : "sm"} className="w-full justify-start text-muted-foreground" onClick={() => setOpen(true)}>
        <ShieldCheck className="h-4 w-4 mr-2 shrink-0" />
        {!collapsed && <span>Meus aparelhos 2FA</span>}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Verificação em duas etapas</DialogTitle></DialogHeader>
          {open && <MfaAparelhosConteudo />}
        </DialogContent>
      </Dialog>
    </>
  );
}

const dataBr = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");
const nomeAparelho = (i: number) => (i === 0 ? "Aparelho principal" : `Reserva ${i}`);

export function MfaAparelhosConteudo() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [adicionando, setAdicionando] = useState(false);
  const [excluindo, setExcluindo] = useState<MfaFator | null>(null);
  const { data } = useQuery({ queryKey: ["mfa-estado", user?.id], queryFn: carregarMfaEstado, enabled: !!user });
  const fatores = data?.fatores ?? [];
  const recarregar = () => void qc.invalidateQueries({ queryKey: ["mfa-estado"] });

  if (adicionando) {
    return <MfaCadastro nomeAparelho="Reserva" onConcluido={() => { setAdicionando(false); recarregar(); }} />;
  }
  if (excluindo) {
    const fica = fatores.find((f) => f.id !== excluindo.id);
    if (fica) {
      return (
        <ExcluirAparelho
          excluir={excluindo}
          fica={fica}
          nomeExcluir={nomeAparelho(fatores.indexOf(excluindo))}
          nomeFica={nomeAparelho(fatores.indexOf(fica))}
          onVoltar={() => setExcluindo(null)}
          onConcluido={() => { setExcluindo(null); recarregar(); }}
        />
      );
    }
  }
  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {fatores.map((f, i) => (
          <li key={f.id} className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm">
            <div className="min-w-0 flex-1">
              <p className="font-medium text-foreground">{nomeAparelho(i)}</p>
              <p className="text-xs text-muted-foreground">
                Desde {dataBr(f.created_at)}
                {f.last_challenged_at ? ` · Último uso ${dataBr(f.last_challenged_at)}` : ""}
              </p>
            </div>
            {fatores.length > 1 && (
              <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setExcluindo(f)}>
                <Trash2 className="h-4 w-4 mr-1" />
                Excluir
              </Button>
            )}
          </li>
        ))}
      </ul>
      {fatores.length < 2 ? (
        <>
          <Button className="w-full" variant="outline" onClick={() => setAdicionando(true)}>Adicionar aparelho reserva</Button>
          {fatores.length === 1 && (
            <p className="text-xs text-muted-foreground">Se perder este aparelho, peça a um admin para redefinir.</p>
          )}
        </>
      ) : (
        <p className="text-xs text-muted-foreground">
          Você já tem um aparelho reserva. Pode excluir o que não usa mais; se perder os dois, peça a um admin para redefinir.
        </p>
      )}
    </div>
  );
}

function ExcluirAparelho(p: {
  excluir: MfaFator; fica: MfaFator; nomeExcluir: string; nomeFica: string; onVoltar: () => void; onConcluido: () => void;
}) {
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: () => removerMeuAparelho({ excluirId: p.excluir.id, ficaId: p.fica.id, codigo }),
    onSuccess: () => { toast.success("Aparelho excluído."); p.onConcluido(); },
    onError: (e: Error) => { setErro(e.message); setCodigo(""); },
  });
  const confirmar = () => {
    if (!codigoValido(codigo) || mutation.isPending) return;
    setErro(null);
    mutation.mutate();
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-foreground">
        Excluir <strong>{p.nomeExcluir}</strong>? Ele deixa de gerar códigos válidos para entrar.
      </p>
      <p className="text-sm text-muted-foreground">
        Para confirmar, digite o código de 6 dígitos do aparelho que vai ficar ({p.nomeFica}, desde {dataBr(p.fica.created_at)}).
      </p>
      <Input
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="000000"
        value={codigo}
        onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
        onKeyDown={(e) => { if (e.key === "Enter") confirmar(); }}
        className="text-center text-lg tracking-[0.4em]"
        aria-label="Código do aparelho que vai ficar"
      />
      {erro && <p className="text-sm text-destructive">{erro}</p>}
      <div className="flex gap-2">
        <Button className="flex-1" variant="outline" onClick={p.onVoltar} disabled={mutation.isPending}>Voltar</Button>
        <Button className="flex-1" variant="destructive" onClick={confirmar} disabled={!codigoValido(codigo) || mutation.isPending}>
          {mutation.isPending ? "Excluindo..." : "Excluir aparelho"}
        </Button>
      </div>
    </div>
  );
}
