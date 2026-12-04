import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useStudentPortal } from "@/contexts/StudentPortalContext";
import { lerRespostaCalendario, urlFeedAluno, type EstadoCalendario } from "@/lib/calendarioAlunoLink";

export type { EstadoCalendario };
type Acao = "consultar" | "confirmar" | "renovar" | "desativar";

export function usePortalCalendario() {
  const { student } = useStudentPortal();
  const qc = useQueryClient();
  const queryKey = ["portal-calendario", student?.id];
  // O link novo fica só na memória desta tela: o servidor guarda apenas o hash.
  const [novoToken, setNovoToken] = useState<string | null>(null);
  const chamar = async (acao: Acao) => {
    if (!student) throw new Error("Aluno não encontrado.");
    const { data, error } = await supabase.rpc("fn_portal_calendario", { p_acao: acao });
    if (error) throw error;
    return lerRespostaCalendario(data);
  };
  const estado = useQuery({
    queryKey,
    enabled: !!student,
    queryFn: async () => (await chamar("consultar")).estado,
    refetchInterval: (query) => query.state.data?.conectado && !query.state.data.integrado_em ? 30_000 : false,
    refetchOnWindowFocus: "always",
  });
  const alterar = useMutation({
    mutationFn: (acao: Exclude<Acao, "consultar">) => chamar(acao),
    onSuccess: (r, acao) => {
      qc.setQueryData(queryKey, r.estado);
      if (acao === "renovar") setNovoToken(r.token);
      if (acao === "desativar") setNovoToken(null);
    },
  });
  const url = urlFeedAluno(import.meta.env.VITE_SUPABASE_URL, novoToken);
  return { ...estado, alterar, novoLink: !!novoToken, feedHttpsUrl: url.https, feedWebcalUrl: url.webcal };
}
