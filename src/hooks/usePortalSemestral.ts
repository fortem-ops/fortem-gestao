import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useStudentPortal } from "@/contexts/StudentPortalContext";
import { supabase } from "@/integrations/supabase/client";
import { estadoSemestralSchema, opcoesVigentes } from "@/lib/portalSemestral";
import { z } from "zod";

async function chamar(acao: "portal_ofertas" | "portal_interesse", codigo?: string): Promise<unknown> {
  const { data, error } = await supabase.functions.invoke("promo10-publico", { body: { acao, codigo } });
  if (error) throw new Error("Não foi possível carregar suas opções. Tente novamente.");
  const resultado = z.object({ ok: z.boolean(), motivo: z.string().optional() }).safeParse(data);
  if (!resultado.success || !resultado.data.ok) {
    throw new Error(resultado.success && resultado.data.motivo === "ja_contatado"
      ? "A equipe já está acompanhando sua escolha. Fale com a FORTEM para alterar."
      : "Esta condição não está disponível no momento. Tente novamente.");
  }
  return data;
}
export function usePortalSemestral() {
  const { student } = useStudentPortal();
  const qc = useQueryClient();
  const queryKey = ["portal-semestral", student?.id];
  const estado = useQuery({ queryKey, enabled: !!student, queryFn: async () => estadoSemestralSchema.parse(await chamar("portal_ofertas")),
    refetchOnWindowFocus: "always", refetchInterval: 60_000, retry: false });
  const enviar = useMutation({
    mutationFn: (codigo: string) => chamar("portal_interesse", codigo),
    onSuccess: () => qc.invalidateQueries({ queryKey }),
  });
  return { ...estado, opcoes: opcoesVigentes(estado.data), enviar };
}