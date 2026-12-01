import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface NotasInternasAluno {
  aluno_id: string;
  observacoes: string | null;
  motivo_perda: string | null;
}

export async function buscarNotasInternasLote(
  alunoIds: string[],
): Promise<Record<string, NotasInternasAluno>> {
  if (alunoIds.length === 0) return {};
  const { data, error } = await supabase
    .from("alunos_notas_internas")
    .select("aluno_id,observacoes,motivo_perda")
    .in("aluno_id", alunoIds);
  if (error) throw error;
  const map: Record<string, NotasInternasAluno> = {};
  for (const row of data ?? []) {
    map[row.aluno_id] = row;
  }
  return map;
}

export async function buscarNotasInternasAluno(
  alunoId: string,
): Promise<NotasInternasAluno | null> {
  const { data, error } = await supabase
    .from("alunos_notas_internas")
    .select("aluno_id,observacoes,motivo_perda")
    .eq("aluno_id", alunoId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function salvarNotasInternasAluno(
  alunoId: string,
  campos: { observacoes?: string | null; motivo_perda?: string | null },
) {
  return supabase
    .from("alunos_notas_internas")
    .upsert({ aluno_id: alunoId, ...campos }, { onConflict: "aluno_id" });
}

export function useNotasInternasAluno(alunoId: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: ["alunos-notas-internas", alunoId],
    enabled: Boolean(alunoId) && enabled,
    queryFn: () => buscarNotasInternasAluno(alunoId!),
  });
}