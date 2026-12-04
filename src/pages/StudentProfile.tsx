import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useUserRoles } from "@/hooks/useUserRoles";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Trash2, DollarSign, RefreshCw } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { StudentSummary } from "@/components/student/StudentSummary";
import { StudentAppStatus } from "@/components/student/StudentAppStatus";
import { StudentFinanceiro } from "@/components/student/StudentFinanceiro";
import { StudentWorkouts } from "@/components/student/StudentWorkouts";
import { StudentFrequencia } from "@/components/student/StudentFrequencia";
import { StudentHistory } from "@/components/student/StudentHistory";
import { StudentPlan } from "@/components/student/StudentPlan";
import { StudentRegistros, REGISTROS_SUBTABS, type RegistroSubTab } from "@/components/student/StudentRegistros";
import { StudentFacial } from "@/components/student/StudentFacial";

import EditStudentDialog from "@/components/student/EditStudentDialog";
import { VendaDialog } from "@/components/student/venda/VendaDialog";
import { StudentPipelinePanel } from "@/components/pipeline/StudentPipelinePanel";
import { ConvertToProspectDialog } from "@/components/leads/ConvertToProspectDialog";
import { StudentClubePanel } from "@/components/clube/StudentClubePanel";
import { StudentPlanoFinanceiro, PLANO_FIN_SUBTABS, type PlanoFinSubTab } from "@/components/student/StudentPlanoFinanceiro";
import { getDisplayStatus } from "@/lib/studentStatus";
import { selecionarPlanoExibicao, planoDataFim } from "@/lib/planoPrincipal";
import type { AlunoLicenca } from "@/lib/licencas";
import { CalendarioPortalAlunoBloco } from "@/components/portal-admin/CalendarioPortalAdmin";
import { addMonths } from "date-fns";



export default function StudentProfile() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [deleting, setDeleting] = useState(false);
  const [vendaOpen, setVendaOpen] = useState(false);
  const [reativarOpen, setReativarOpen] = useState(false);
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: roles } = useUserRoles();
  const podeVerComercial = !!roles?.isCoordAdmin;
  const validTabs = [
    "resumo",
    ...(podeVerComercial ? ["pipeline","clube","plano"] : []),
    "treinos","frequencia","registros","facial",
  ];
  const LEGACY_TAB_MAP: Record<string, RegistroSubTab> = {
    avaliacoes: "avaliacoes",
    relatorios: "relatorios",
    observacoes: "observacoes",
    tarefas: "tarefas",
    uploads: "uploads",
  };
  const rawTab = searchParams.get("tab");
  const LEGACY_PLANO_MAP: Record<string, PlanoFinSubTab> = { financeiro: "carteira", contrato: "cobrancas" };
  const legacyPlanoSub = rawTab ? LEGACY_PLANO_MAP[rawTab] : undefined;
  const tabParam = legacyPlanoSub ? "plano" : rawTab;
  const planoSubParam = searchParams.get("sub") as PlanoFinSubTab | null;
  const planoSub: PlanoFinSubTab =
    legacyPlanoSub ?? (planoSubParam && PLANO_FIN_SUBTABS.includes(planoSubParam) ? planoSubParam : "servicos");
  const legacySub = tabParam ? LEGACY_TAB_MAP[tabParam] : undefined;
  const tabValue = legacySub
    ? "registros"
    : tabParam && validTabs.includes(tabParam)
      ? tabParam
      : "resumo";
  const subParam = searchParams.get("sub") as RegistroSubTab | null;
  const subValue: RegistroSubTab =
    legacySub ?? (subParam && REGISTROS_SUBTABS.includes(subParam) ? subParam : "tarefas");
  useEffect(() => {
    if (searchParams.get("venda") === "1") {
      setVendaOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("venda");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);


  const { data: isAdmin } = useQuery({
    queryKey: ["is-admin", user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data } = await supabase.rpc("is_admin", { _user_id: user.id });
      return !!data;
    },
    enabled: !!user,
  });

  async function handleDelete() {
    if (!id) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from("alunos").delete().eq("id", id);
      if (error) throw error;
      toast.success("Aluno excluído com sucesso!");
      navigate("/alunos");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir aluno.");
    } finally {
      setDeleting(false);
    }
  }

  const { data: student, isLoading, refetch } = useQuery({
    queryKey: ["aluno", id],
    queryFn: async () => {
      if (!id) return null;
      const { data, error } = await supabase
        .from("alunos")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  const { data: responsavelNome } = useQuery({
    queryKey: ["aluno-responsavel-nome", student?.responsavel_id],
    queryFn: async () => {
      if (!student?.responsavel_id) return null;
      const { data } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("user_id", student.responsavel_id)
        .maybeSingle();
      return data?.full_name || null;
    },
    enabled: !!student?.responsavel_id,
  });


  const { data: statusInfo } = useQuery({
    queryKey: ["aluno_display_status", id],
    queryFn: async () => {
      if (!id) return null;
      const { data: planos } = await supabase
        .from("planos").select("*").eq("aluno_id", id).eq("ativo", true)
        .order("created_at", { ascending: false });
      // O aluno pode ter mais de um plano ativo (ex.: plano principal + Corrida).
      // Seleção determinística: principal vigente → Corrida vigente → mais recente.
      const { plano, corridaOnly } = selecionarPlanoExibicao(planos ?? []);
      const planEnd = planoDataFim(plano);
      let licencas: AlunoLicenca[] = [];
      if (plano?.id) {
        const { data } = await supabase.from("aluno_licencas")
          .select("*").eq("aluno_id", id).eq("plano_id", plano.id);
        licencas = (data as unknown as AlunoLicenca[]) || [];
      }
      return { planEnd, licencas, planTipo: plano?.tipo ?? null, corridaOnly };
    },
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-8 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!student) {
    return <div className="text-center py-20 text-muted-foreground">Aluno não encontrado</div>;
  }

  const displayStatus = getDisplayStatus(
    student.status,
    statusInfo?.planEnd ?? null,
    statusInfo?.licencas ?? [],
    statusInfo?.planTipo ?? null,
    { corridaOnly: statusInfo?.corridaOnly },
  );

  const podeReativar = displayStatus.key === "encerrado";

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/alunos")}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-heading font-bold text-foreground">{student.nome}</h1>
            <Badge variant="outline" className={displayStatus.className}>{displayStatus.label}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {student.email || "Sem email"} · {student.frequencia_semanal === 5 ? "Livre" : `${student.frequencia_semanal}x/semana`} · Prof. responsável: {responsavelNome || "—"}
          </p>
        </div>
        <EditStudentDialog student={student} onStudentUpdated={() => refetch()} />
        {podeReativar && (
          <Button variant="outline" size="sm" onClick={() => setReativarOpen(true)} className="gap-1">
            <RefreshCw className="w-4 h-4" />
            Reativar como Prospect
          </Button>
        )}
        <Button variant="default" size="sm" onClick={() => setVendaOpen(true)} className="gap-1">
          <DollarSign className="w-4 h-4" />
          Nova venda
        </Button>
        <ConvertToProspectDialog
          alunoId={student.id}
          open={reativarOpen}
          onOpenChange={setReativarOpen}
          title={`Reativar ${student.nome} como Prospect`}
          description="Revise os dados e atualize a anamnese antes de retornar o ex-aluno ao funil de prospects."
          confirmLabel="Reativar como Prospect"
          successMessage="Ex-aluno reativado como Prospect"
          movementNote="Reativação de ex-aluno"
          onConverted={() => {
            refetch();
            queryClient.invalidateQueries({ queryKey: ["aluno_display_status", id] });
            queryClient.invalidateQueries({ queryKey: ["trajetoria_aluno", id] });
            queryClient.invalidateQueries({ queryKey: ["prospect_anamnese", id] });
          }}
        />
        <VendaDialog
          alunoId={student.id}
          alunoNome={student.nome}
          open={vendaOpen}
          onOpenChange={setVendaOpen}
        />
        {isAdmin && (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="icon" title="Excluir aluno">
                <Trash2 className="w-4 h-4" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Excluir aluno</AlertDialogTitle>
                <AlertDialogDescription>
                  Tem certeza que deseja excluir <strong>{student.nome}</strong>? Esta ação é irreversível e todos os dados associados serão removidos.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} disabled={deleting} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  {deleting ? "Excluindo..." : "Excluir"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}
      </div>

      <Tabs
        value={tabValue}
        onValueChange={(v) =>
          setSearchParams(v === "registros" ? { tab: v, sub: subValue } : v === "plano" ? { tab: v, sub: planoSub } : { tab: v }, { replace: true })
        }
        className="w-full"
      >
        <TabsList className="bg-secondary/50 border border-border w-full justify-start overflow-x-auto">
          <TabsTrigger value="resumo">Resumo</TabsTrigger>
          {podeVerComercial && <>
            <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
            <TabsTrigger value="clube">Clube FORTEM</TabsTrigger>
            <TabsTrigger value="plano">Plano & Financeiro</TabsTrigger>
          </>}
          <TabsTrigger value="treinos">Treinos</TabsTrigger>
          <TabsTrigger value="frequencia">Frequência</TabsTrigger>
          <TabsTrigger value="registros">Registros</TabsTrigger>
          <TabsTrigger value="facial">Facial</TabsTrigger>
        </TabsList>

        <TabsContent value="resumo"><StudentAppStatus alunoId={student.id} />{isAdmin && <CalendarioPortalAlunoBloco alunoId={student.id} />}<StudentSummary student={student} /></TabsContent>
        {podeVerComercial && <>
          <TabsContent value="pipeline"><StudentPipelinePanel student={student} onChanged={() => refetch()} /></TabsContent>
          <TabsContent value="clube"><StudentClubePanel student={student} /></TabsContent>
          <TabsContent value="plano">
            <StudentPlanoFinanceiro
              student={student}
              sub={planoSub}
              onSubChange={(s) => setSearchParams({ tab: "plano", sub: s }, { replace: true })}
            />
          </TabsContent>
        </>}
        <TabsContent value="treinos"><StudentWorkouts student={student} /></TabsContent>
        <TabsContent value="frequencia"><StudentFrequencia student={student} /></TabsContent>
        <TabsContent value="registros">
          <StudentRegistros
            student={student}
            value={subValue}
            onValueChange={(s) => setSearchParams({ tab: "registros", sub: s }, { replace: true })}
          />
        </TabsContent>
        <TabsContent value="facial"><StudentFacial student={student} /></TabsContent>

      </Tabs>
    </div>
  );
}
