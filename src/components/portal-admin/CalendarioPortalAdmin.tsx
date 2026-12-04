import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface LinhaLink {
  aluno_id: string; nome: string | null; status_aluno: string | null; criado_em: string | null;
  integrado_em: string | null; ultimo_acesso_em: string | null; revogado_em: string | null; ativo: boolean;
}
const fmt = (s: string | null) => (s ? new Date(s).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }) : "—");

function lerLinhas(v: unknown): LinhaLink[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is LinhaLink => !!x && typeof x === "object" && typeof (x as LinhaLink).aluno_id === "string");
}

export function useLinksCalendarioPortal(alunoId: string | null) {
  const qc = useQueryClient();
  const chave = ["admin-calendario-portal", alunoId ?? "todos"];
  const lista = useQuery({
    queryKey: chave,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("fn_admin_calendario_aluno", { p_acao: "listar", ...(alunoId ? { p_aluno_id: alunoId } : {}) });
      if (error) throw error;
      return lerLinhas(data);
    },
  });
  const revogar = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("fn_admin_calendario_aluno", { p_acao: "revogar", p_aluno_id: id });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Link revogado"); void qc.invalidateQueries({ queryKey: ["admin-calendario-portal"] }); },
    onError: () => toast.error("Não foi possível revogar o link"),
  });
  return { lista, revogar };
}

function Situacao({ l }: { l: LinhaLink }) {
  if (!l.ativo) return <Badge variant="outline">Revogado</Badge>;
  if (l.status_aluno !== "ativo" && l.status_aluno !== "avulso") return <Badge variant="outline">Pausado (aluno não ativo)</Badge>;
  return <Badge>Ativo</Badge>;
}

/** Bloco da ficha do aluno (só admin). */
export function CalendarioPortalAlunoBloco({ alunoId }: { alunoId: string }) {
  const { lista, revogar } = useLinksCalendarioPortal(alunoId);
  const l = lista.data?.[0];
  return (
    <section className="mb-4 rounded-md border border-border bg-card p-4" aria-label="Calendário do portal">
      <h3 className="font-heading text-sm font-semibold">Calendário do portal</h3>
      {lista.isLoading ? <p className="text-xs text-muted-foreground">Carregando…</p>
        : !l ? <p className="text-xs text-muted-foreground">O aluno ainda não gerou link de calendário.</p>
        : <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <Situacao l={l} />
          <span>Criado: {fmt(l.criado_em)}</span>
          <span>Conectado: {fmt(l.integrado_em)}</span>
          <span>Último acesso: {fmt(l.ultimo_acesso_em)}</span>
          {l.ativo && <Button size="sm" variant="outline" disabled={revogar.isPending} onClick={() => revogar.mutate(l.aluno_id)}>Revogar link</Button>}
        </div>}
    </section>
  );
}

/** Lista de Configurações › Portal (só admin). */
export function CalendarioPortalLista() {
  const { lista, revogar } = useLinksCalendarioPortal(null);
  const linhas = lista.data ?? [];
  return (
    <div className="overflow-x-auto rounded-md border border-border">
      <table className="w-full text-sm">
        <thead className="bg-secondary/50 text-left text-xs text-muted-foreground"><tr>
          <th className="p-2">Aluno</th><th className="p-2">Situação</th><th className="p-2">Criado</th><th className="p-2">Último acesso</th><th className="p-2" />
        </tr></thead>
        <tbody>
          {lista.isLoading && <tr><td className="p-3 text-muted-foreground" colSpan={5}>Carregando…</td></tr>}
          {lista.isError && <tr><td className="p-3 text-destructive" colSpan={5}>Não foi possível carregar.</td></tr>}
          {!lista.isLoading && !lista.isError && linhas.length === 0 && <tr><td className="p-3 text-muted-foreground" colSpan={5}>Nenhum aluno gerou link.</td></tr>}
          {linhas.map((l) => (
            <tr key={l.aluno_id} className="border-t border-border">
              <td className="p-2">{l.nome ?? "—"}</td><td className="p-2"><Situacao l={l} /></td>
              <td className="p-2">{fmt(l.criado_em)}</td><td className="p-2">{fmt(l.ultimo_acesso_em)}</td>
              <td className="p-2 text-right">{l.ativo && <Button size="sm" variant="outline" disabled={revogar.isPending} onClick={() => revogar.mutate(l.aluno_id)}>Revogar</Button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
