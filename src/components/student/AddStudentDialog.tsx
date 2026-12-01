import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { salvarNotasInternasAluno } from "@/lib/notasInternasAluno";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import StudentFormFields, { type StudentFormValues, getPlanDetails } from "./StudentFormFields";
import { isAutoRenewPlan } from "@/lib/planTipo";
import { isOrigemIndicacao, salvarIndicacaoDoFormulario, type IndicadorOpcao } from "@/lib/indicacoes";

interface AddStudentDialogProps {
  onStudentAdded: () => void;
}

export default function AddStudentDialog({ onStudentAdded }: AddStudentDialogProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [indicador, setIndicador] = useState<IndicadorOpcao | null>(null);

  const today = new Date().toISOString().split("T")[0];

  const defaultValues: StudentFormValues = {
    nome: "", email: "", telefone: "", data_nascimento: "",
    status: "ativo", frequencia_semanal: 3, observacoes: "",
    plano: undefined, plano_consultas: undefined,
    plano_valor: undefined, plano_data_inicio: today,
    professor_responsavel_id: undefined,
    consultor_id: undefined,
    origem_lead: undefined,
  };

  async function onSubmit(values: StudentFormValues) {
    if (isOrigemIndicacao(values.origem_lead) && !indicador) {
      toast.error("Informe quem indicou (campo Indicado por)");
      return;
    }
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { toast.error("Você precisa estar logado."); return; }

      const responsavelId = values.professor_responsavel_id || user.id;

      const { data: aluno, error } = await supabase.from("alunos").insert({
        nome: values.nome,
        email: values.email || null,
        telefone: values.telefone || null,
        data_nascimento: values.data_nascimento || null,
        status: values.status,
        frequencia_semanal: values.frequencia_semanal,
        responsavel_id: responsavelId,
        consultor_id: values.consultor_id || null,
      }).select("id").single();
      if (error) throw error;

      if (aluno && values.observacoes?.trim()) {
        const { error: notaErr } = await salvarNotasInternasAluno(aluno.id, {
          observacoes: values.observacoes.trim(),
        });
        if (notaErr) {
          toast.error(`Aluno cadastrado, mas as observações não foram salvas: ${notaErr.message}`);
        }
      }

      // Indicação antes do plano: com plano vigente o indicado seria recusado como "já ativo".
      if (aluno && isOrigemIndicacao(values.origem_lead)) {
        try {
          await salvarIndicacaoDoFormulario(aluno.id, values.origem_lead, indicador);
        } catch (e: any) {
          toast.error(`Aluno cadastrado, mas a indicação não foi registrada: ${e.message}`);
        }
      }

      const plan = getPlanDetails(values.plano, values.plano_consultas);
      if (plan && aluno) {
        const dataInicio = values.plano_data_inicio || today;
        let tipoFinal = plan.tipo;
        if (plan.tipo === "VIP") {
          const freq = values.frequencia_semanal;
          const sufixo = freq === 0 ? "Livre" : `${freq}x/semana`;
          tipoFinal = `VIP ${sufixo}`;
        }
        const { error: planError } = await supabase.from("planos").insert({
          aluno_id: aluno.id,
          tipo: tipoFinal,
          data_inicio: dataInicio,
          duracao_meses: plan.duracao_meses,
          servicos: plan.servicos,
          valor: values.plano_valor || 0,
          ativo: true,
          renovacao_automatica: isAutoRenewPlan(tipoFinal) || undefined,
        });
        if (planError) console.error("Erro ao criar plano:", planError);
      }

      // Pipeline: save metadata (origem) and place into "Novo lead" if no plan was created
      if (aluno) {
        if (values.origem_lead) {
          await supabase.from("pipeline_metadata").upsert({
            aluno_id: aluno.id,
            origem_lead: values.origem_lead,
            responsavel_comercial_id: values.consultor_id || responsavelId,
          }, { onConflict: "aluno_id" });
        }
        if (!plan) {
          await supabase.rpc("fn_move_pipeline", {
            _aluno_id: aluno.id,
            _to_stage_name: "Novo lead",
            _source: "manual",
            _notes: "Criado via cadastro de aluno",
            _moved_by: user.id,
          } as any);
        }
      }

      toast.success("Aluno cadastrado com sucesso!");
      setOpen(false);
      onStudentAdded();
    } catch (err: any) {
      toast.error(err.message || "Erro ao cadastrar aluno.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2"><Plus className="w-4 h-4" />Novo Aluno</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Cadastrar Novo Aluno</DialogTitle></DialogHeader>
        <StudentFormFields
          defaultValues={defaultValues}
          onSubmit={onSubmit}
          loading={loading}
          submitLabel="Cadastrar"
          onCancel={() => setOpen(false)}
          indicador={indicador}
          onIndicadorChange={setIndicador}
        />
      </DialogContent>
    </Dialog>
  );
}
