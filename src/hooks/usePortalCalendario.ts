import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useStudentPortal } from "@/contexts/StudentPortalContext";

export type EstadoCalendario = { token: string; integrado_em: string | null; primeiro_acesso_em: string | null };

function lerEstado(value: unknown): EstadoCalendario {
  if (!value || typeof value !== "object" || !("token" in value) || typeof value.token !== "string") {
    throw new Error("Não foi possível consultar o calendário.");
  }
  return {
    token: value.token,
    integrado_em: "integrado_em" in value && typeof value.integrado_em === "string" ? value.integrado_em : null,
    primeiro_acesso_em: "primeiro_acesso_em" in value && typeof value.primeiro_acesso_em === "string" ? value.primeiro_acesso_em : null,
  };
}

export function usePortalCalendario() {
  const { student } = useStudentPortal();
  const qc = useQueryClient();
  const queryKey = ["portal-calendario", student?.id];
  const consultar = async (acao: "consultar" | "confirmar" | "renovar") => {
    if (!student) throw new Error("Aluno não encontrado.");
    const { data, error } = await supabase.rpc("fn_portal_calendario", { p_acao: acao });
    if (error) throw error;
    return lerEstado(data);
  };
  const estado = useQuery({
    queryKey,
    enabled: !!student,
    queryFn: () => consultar("consultar"),
    refetchInterval: (query) => query.state.data?.integrado_em ? false : 30_000,
    refetchOnWindowFocus: "always",
  });
  const alterar = useMutation({
    mutationFn: (acao: "confirmar" | "renovar") => consultar(acao),
    onSuccess: (data) => qc.setQueryData(queryKey, data),
  });
  const feedHttpsUrl = estado.data?.token
    ? `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/agenda-ics?token=${estado.data.token}`
    : "";
  return { ...estado, alterar, feedHttpsUrl, feedWebcalUrl: feedHttpsUrl.replace(/^https?:\/\//, "webcal://") };
}