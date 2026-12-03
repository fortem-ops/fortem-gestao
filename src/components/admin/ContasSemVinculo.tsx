import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, Link2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export interface ContaSemVinculoItem {
  user_id: string;
  full_name: string;
  email: string;
}

interface Props {
  contas: readonly ContaSemVinculoItem[];
  onAddRole: (userId: string, name: string) => void;
  onDelete: (userId: string) => void;
  deleting: boolean;
  onLinked: () => void;
}

export function ContasSemVinculo({ contas, onAddRole, onDelete, deleting, onLinked }: Props) {
  const [aberto, setAberto] = useState(false);
  const [alvo, setAlvo] = useState<ContaSemVinculoItem | null>(null);
  const [busca, setBusca] = useState("");

  const { data: alunosSemLogin = [], isLoading } = useQuery({
    queryKey: ["alunos-sem-user-id", busca],
    enabled: !!alvo,
    queryFn: async () => {
      let q = supabase
        .from("alunos")
        .select("id, nome, email, status")
        .is("user_id", null)
        .eq("is_equipe", false)
        .order("nome")
        .limit(25);
      const termo = busca.trim();
      if (termo) q = q.ilike("nome", `%${termo}%`);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });

  const linkMutation = useMutation({
    mutationFn: async (alunoId: string) => {
      if (!alvo) throw new Error("Conta não selecionada");
      const { data, error } = await supabase.functions.invoke("admin-users", {
        body: { action: "link-aluno", user_id: alvo.user_id, aluno_id: alunoId },
      });
      if (error) throw error;
      if (data && typeof data === "object" && "error" in data && data.error) {
        throw new Error(String(data.error));
      }
    },
    onSuccess: () => {
      toast.success("Conta vinculada ao aluno");
      setAlvo(null);
      setBusca("");
      onLinked();
    },
    onError: (e: unknown) => {
      toast.error(e instanceof Error ? e.message : "Erro ao vincular conta");
    },
  });

  if (contas.length === 0) return null;

  return (
    <div className="border rounded-lg bg-card">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 text-left text-sm font-medium"
      >
        <span className="flex items-center gap-2">
          {aberto ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          Contas sem vínculo
          <Badge variant="secondary" className="text-xs">{contas.length}</Badge>
        </span>
        <span className="text-xs text-muted-foreground">Contas sem papel de equipe nem vínculo com aluno</span>
      </button>

      {aberto && (
        <div className="border-t divide-y">
          {contas.map((c) => (
            <div key={c.user_id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-foreground">{c.full_name}</p>
                <p className="text-xs text-muted-foreground">{c.email || "—"}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <Button size="sm" variant="outline" onClick={() => { setAlvo(c); setBusca(""); }}>
                  <Link2 className="w-4 h-4 mr-1" />
                  Vincular a um aluno
                </Button>
                <Button size="sm" variant="ghost" onClick={() => onAddRole(c.user_id, c.full_name)}>
                  <Plus className="w-4 h-4 mr-1" />
                  Dar papel da equipe
                </Button>
                <Button size="sm" variant="ghost" disabled={deleting} onClick={() => onDelete(c.user_id)} title="Excluir conta">
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={!!alvo} onOpenChange={(o) => !o && setAlvo(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Vincular {alvo?.full_name} a um aluno</DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">{alvo?.email || "Sem e-mail"}</p>
          <Input
            placeholder="Buscar aluno pelo nome..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
          <div className="max-h-64 overflow-y-auto divide-y border rounded-md">
            {isLoading && <p className="p-3 text-xs text-muted-foreground">Buscando...</p>}
            {!isLoading && alunosSemLogin.length === 0 && (
              <p className="p-3 text-xs text-muted-foreground">Nenhuma ficha sem vínculo encontrada.</p>
            )}
            {alunosSemLogin.map((a) => (
              <div key={a.id} className="p-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{a.nome}</p>
                  <p className="text-xs text-muted-foreground truncate">{a.email || "Sem e-mail"} · {a.status}</p>
                </div>
                <Button size="sm" disabled={linkMutation.isPending} onClick={() => linkMutation.mutate(a.id)}>
                  Vincular
                </Button>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}