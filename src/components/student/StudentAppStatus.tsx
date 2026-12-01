import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { situacaoApp } from "@/components/dashboard/appAlunoDados";
import { Smartphone } from "lucide-react";

export function StudentAppStatus({ alunoId }: { alunoId: string }) {
  const acesso = useQuery({
    queryKey: ["aluno-app-acesso", alunoId], staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("portal_acessos_app").select("*").eq("aluno_id", alunoId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  return <div className="flex items-center gap-2 text-sm text-muted-foreground py-3">
    <Smartphone className="h-4 w-4 shrink-0" />
    {acesso.isPending ? "Consultando acesso ao app..." : acesso.isError ? "Não foi possível consultar o acesso ao app." : situacaoApp(acesso.data)}
  </div>;
}