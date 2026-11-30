import { useState, lazy, Suspense, type ComponentType } from "react";
import { isPlanilha5RMContent } from "@/lib/planilha5rm";

type MetodoEditorProps = {
  alunoId: string;
  alunoNome: string;
  onBack: () => void;
  initialTreinoId?: string;
  initial?: any;
  onSaved?: () => void;
};
const lz = (loader: () => Promise<Record<string, unknown>>, name: string) =>
  lazy(() => loader().then((m) => ({ default: m[name] as ComponentType<MetodoEditorProps> })));
// Métodos com shape próprio — cada um abre no seu editor dedicado.
const METODO_EDITORES: Record<string, ComponentType<MetodoEditorProps>> = {
  PLANILHA5RM: lz(() => import("./PrescricaoPlanilha5RMEditor"), "PrescricaoPlanilha5RMEditor"),
  PLANSTRONG50: lz(() => import("./PrescricaoPlanStrongEditor"), "PrescricaoPlanStrongEditor"),
  EASYSTRENGTH: lz(() => import("./PrescricaoEasyStrengthEditor"), "PrescricaoEasyStrengthEditor"),
  FOOLPROOF: lz(() => import("./PrescricaoFoolproofEditor"), "PrescricaoFoolproofEditor"),
  MILEDEEP1RM: lz(() => import("./PrescricaoMileDeep1RMEditor"), "PrescricaoMileDeep1RMEditor"),
  MILEDEEP5RM: lz(() => import("./PrescricaoMileDeep5RMEditor"), "PrescricaoMileDeep5RMEditor"),
  PTTP: lz(() => import("./PrescricaoPTTPEditor"), "PrescricaoPTTPEditor"),
  PTTP2: lz(() => import("./PrescricaoPTTP2Editor"), "PrescricaoPTTP2Editor"),
  XFAB: lz(() => import("./PrescricaoXFabEditor"), "PrescricaoXFabEditor"),
};
const TEMPLATE_FASE_METODO: Record<string, string> = {
  "Planilha 5RM": "PLANILHA5RM",
  "Plan Strong 50": "PLANSTRONG50",
  "Easy Strength": "EASYSTRENGTH",
};
function detectarMetodo(conteudo: unknown, templateFase?: string | null): string | null {
  if (isPlanilha5RMContent(conteudo)) return "PLANILHA5RM";
  const v = conteudo && typeof conteudo === "object" ? (conteudo as { variante?: unknown }).variante : undefined;
  if (typeof v === "string" && METODO_EDITORES[v]) return v;
  if (templateFase && TEMPLATE_FASE_METODO[templateFase]) return TEMPLATE_FASE_METODO[templateFase];
  return null;
}
import type { Json } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Save, Video, Printer, FileDown, Plus, X } from "lucide-react";
import { CATEGORY_LABELS, type WorkoutExercise } from "./workoutTemplates";
import { ExerciseSelector } from "./ExerciseSelector";
import { opcoesCategoriaTreino } from "@/lib/categoriasTreino";
import { useExerciseCategories, GRUPO_AQUECIMENTO } from "@/hooks/useExerciseCategories";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { exportWorkoutPDF } from "./exportWorkoutPDF";
import { PersonalizadoEditor } from "./PersonalizadoEditor";
import { isPersonalizadoContent } from "./personalizadoTypes";
import { Prescricao531Editor } from "./Prescricao531Editor";
import { isWendler531, type Wendler531Conteudo } from "@/lib/wendler531";
import { PrescricaoM102Editor } from "./PrescricaoM102Editor";
import type { M102Conteudo } from "@/lib/m102";
import { PrescribeOptionsDialog, toISODate, type PrescribeChoice } from "./PrescribeOptionsDialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface WorkoutData {
  aquecimento: WorkoutExercise[];
  treinos: { nome: string; exercicios: WorkoutExercise[] }[];
}

interface WorkoutDetailProps {
  treino?: {
    id: string;
    descricao: string;
    versao: number;
    status: string;
    conteudo: Json | null;
    created_at: string;
    template_fase?: string | null;
  };
  templateData?: WorkoutData;
  fase?: string;
  alunoId: string;
  /** Optional — needed for the printable PDF (uses the student's name in the header). */
  student?: { id: string; nome: string };
  onBack: () => void;
  onSaved?: () => void;
  readOnly?: boolean;
}

export function WorkoutDetail(props: WorkoutDetailProps) {
  const { treino, alunoId, student, onBack, onSaved } = props;

  // Se o treino salvo é Personalizado (shape novo), abre o editor dedicado.
  if (treino?.conteudo && isPersonalizadoContent(treino.conteudo)) {
    return (
      <PersonalizadoEditor
        initial={treino.conteudo.estrutura}
        initialName={treino.descricao}
        alunoId={alunoId}
        alunoNome={student?.nome}
        treinoId={treino.id}
        onBack={onBack}
        onSaved={onSaved}
      />
    );
  }

  // Métodos com shape próprio (Planilha 5RM, Plan Strong 50, Easy Strength,
  // Foolproof, Mile Deep, PTTP, PTTP2, X-FAB) abrem no editor dedicado.
  // Precisa vir ANTES do M102: X-FAB também tem `rm` como objeto e seria
  // confundido com M102 pelo palpite abaixo.
  const metodo = treino ? detectarMetodo(treino.conteudo, treino.template_fase) : null;
  if (treino && metodo) {
    const Editor = METODO_EDITORES[metodo];
    return (
      <Suspense fallback={<div className="py-8 text-center text-sm text-muted-foreground">Carregando...</div>}>
        <Editor
          alunoId={alunoId}
          alunoNome={student?.nome ?? ""}
          initialTreinoId={treino.id}
          initial={treino.conteudo}
          onBack={onBack}
          onSaved={onSaved}
        />
      </Suspense>
    );
  }

  // M102 usa shape próprio (rm/treinos[ordem,acessorios]/aquecimento objeto).
  // Precisa vir ANTES do fallback do 5-3-1 porque ambos têm `aquecimento` como objeto.
  const conteudoObj = treino?.conteudo && typeof treino.conteudo === "object"
    ? (treino.conteudo as { variante?: unknown; rm?: unknown })
    : undefined;
  const isM102 =
    treino?.template_fase === "M102" ||
    conteudoObj?.variante === "M102" ||
    (conteudoObj?.rm !== undefined && conteudoObj?.rm !== null && typeof conteudoObj.rm === "object");
  if (treino && isM102) {
    return (
      <PrescricaoM102Editor
        alunoId={alunoId}
        alunoNome={student?.nome ?? ""}
        initialTreinoId={treino.id}
        initial={treino.conteudo as unknown as M102Conteudo}
        onBack={onBack}
        onSaved={onSaved}
      />
    );
  }

  // 5-3-1 (Wendler): só quando marcado como tal.
  const is531 =
    (treino?.conteudo && isWendler531(treino.conteudo)) ||
    treino?.template_fase === "5-3-1";
  if (treino && is531) {
    return (
      <Prescricao531Editor
        alunoId={alunoId}
        alunoNome={student?.nome ?? ""}
        initialTreinoId={treino.id}
        initial={treino.conteudo as unknown as Wendler531Conteudo}
        onBack={onBack}
        onSaved={onSaved}
      />
    );
  }

  return <WorkoutDetailClassico {...props} />;
}

function WorkoutDetailClassico(props: WorkoutDetailProps) {
  const { treino, templateData, fase, alunoId, student, onBack, onSaved, readOnly } = props;
  const { user } = useAuth();
  const initialData: WorkoutData = treino?.conteudo
    ? (treino.conteudo as unknown as WorkoutData)
    : templateData || { aquecimento: [], treinos: [] };

  const [data, setData] = useState<WorkoutData>(initialData);
  const [descricao, setDescricao] = useState(treino?.descricao || fase || "");
  const [saving, setSaving] = useState(false);
  const [exportOpen, setExportOpen] = useState<null | "download" | "print">(null);
  const [weeks, setWeeks] = useState<number>(4);
  const [prescribeOpen, setPrescribeOpen] = useState(false);
  const { blocosAquecimento } = useExerciseCategories();
  const subsDoBloco = (sigla: string, atual?: string) => {
    const subs = blocosAquecimento.find(b => b.sigla === sigla)?.subcategorias ?? [];
    return atual && !subs.includes(atual) ? [atual, ...subs] : subs;
  };
  const pickCategoria = (tIdx: number, idx: number, cat: string) => {
    setData(prev => {
      const next = structuredClone(prev);
      const ex = next.treinos[tIdx].exercicios[idx] as WorkoutExercise & { exercicio_id?: string | null };
      if (ex.categoria === cat) return prev;
      ex.categoria = cat;
      ex.exercicio = "";
      ex.video_url = null;
      if ("exercicio_id" in ex) (ex as { exercicio_id?: string | null }).exercicio_id = null;
      return next;
    });
  };
  const pickSubcategoria = (idx: number, sub: string) => {
    setData(prev => {
      const next = structuredClone(prev);
      const ex = next.aquecimento[idx] as WorkoutExercise & { exercicio_id?: string | null };
      ex.subcategoria = sub;
      ex.exercicio = "";
      ex.video_url = null;
      if ("exercicio_id" in ex) (ex as { exercicio_id?: string | null }).exercicio_id = null;
      return next;
    });
  };

  const updateExercise = (
    section: "aquecimento" | "treino",
    treinoIdx: number,
    exIdx: number,
    field: string,
    value: string | number | string[],
  ) => {
    setData(prev => {
      const next = structuredClone(prev);
      if (section === "aquecimento") {
        (next.aquecimento[exIdx] as unknown as Record<string, unknown>)[field] = value;
      } else {
        (next.treinos[treinoIdx].exercicios[exIdx] as unknown as Record<string, unknown>)[field] = value;
      }
      return next;
    });
  };

  const toggleDia = (section: "aquecimento" | "treino", treinoIdx: number, exIdx: number, dia: string) => {
    setData(prev => {
      const next = structuredClone(prev);
      const target = section === "aquecimento"
        ? next.aquecimento[exIdx]
        : next.treinos[treinoIdx].exercicios[exIdx];
      const dias = new Set(target.dias || []);
      if (dias.has(dia)) dias.delete(dia); else dias.add(dia);
      target.dias = ["T1", "T2", "T3", "T4"].filter(d => dias.has(d));
      return next;
    });
  };

  const addAquecimento = (categoria: "LIB" | "MOB" | "ATI" | "PREV") => {
    setData(prev => {
      const next = structuredClone(prev);
      const maxOrdem = next.aquecimento.reduce((m, e) => Math.max(m, e.ordem || 0), 0);
      next.aquecimento.push({
        ordem: maxOrdem + 1,
        categoria,
        subcategoria: "",
        exercicio: "",
        series: 1,
        repeticoes: "",
        dias: ["T1", "T2", "T3", "T4"],
      });
      return next;
    });
  };

  const addForca = (treinoIdx: number, bloco: "A" | "B") => {
    setData(prev => {
      const next = structuredClone(prev);
      const list = next.treinos[treinoIdx].exercicios;
      const maxOrdem = list.reduce((m, e) => Math.max(m, e.ordem || 0), 0);
      const novo = {
        ordem: maxOrdem + 1,
        categoria: "",
        exercicio: "",
        series: 3,
        repeticoes: "",
      };
      if (bloco === "A") {
        const pos = Math.min(2, list.length);
        list.splice(pos, 0, novo);
      } else {
        list.push(novo);
      }
      return next;
    });
  };

  const removeExercise = (section: "aquecimento" | "treino", treinoIdx: number, exIdx: number) => {
    setData(prev => {
      const next = structuredClone(prev);
      if (section === "aquecimento") {
        next.aquecimento.splice(exIdx, 1);
      } else {
        next.treinos[treinoIdx].exercicios.splice(exIdx, 1);
      }
      return next;
    });
  };

  // Quando o usuário escolhe um exercício pelo seletor, atualiza nome + vídeo + limpa id antigo.
  const pickExercise = (
    section: "aquecimento" | "treino",
    treinoIdx: number,
    exIdx: number,
    nome: string,
    video?: string | null,
  ) => {
    setData(prev => {
      const next = structuredClone(prev);
      const target = section === "aquecimento"
        ? next.aquecimento[exIdx]
        : next.treinos[treinoIdx].exercicios[exIdx];
      target.exercicio = nome;
      target.video_url = video ?? null;
      // exercicio_id não é mais confiável após troca manual; deixa undefined.
      target.exercicio_id = undefined;
      return next;
    });
  };

  const handleSave = async (choice?: PrescribeChoice) => {
    if (!user) return;
    setSaving(true);
    try {
      if (treino) {
        const { error } = await supabase
          .from("treinos")
          .update({ conteudo: data as unknown as Json, descricao, updated_at: new Date().toISOString() })
          .eq("id", treino.id);
        if (error) throw error;
      } else {
        const mode = choice?.mode ?? "now";

        if (mode === "now") {
          const { error: archiveError } = await supabase
            .from("treinos")
            .update({ status: "arquivado", updated_at: new Date().toISOString() })
            .eq("aluno_id", alunoId)
            .eq("status", "atual");
          if (archiveError) throw archiveError;
        }

        const { data: ultimo } = await supabase
          .from("treinos")
          .select("versao")
          .eq("aluno_id", alunoId)
          .order("versao", { ascending: false })
          .limit(1)
          .maybeSingle();
        const proximaVersao = (ultimo?.versao || 0) + 1;

        const insertRow: Record<string, unknown> = {
          aluno_id: alunoId,
          autor_id: user.id,
          descricao,
          conteudo: data as unknown as Json,
          status: mode === "schedule" ? "aguardando" : "atual",
          versao: proximaVersao,
          template_fase: fase ?? descricao,
        };
        if (choice?.mode === "schedule") insertRow.data_inicio = toISODate(choice.date);

        const { error } = await supabase.from("treinos").insert(insertRow as never);
        if (error) throw error;
      }
      toast.success(
        choice?.mode === "schedule"
          ? `Treino programado para ${choice.date.toLocaleDateString("pt-BR")}.`
          : "Treino salvo com sucesso!",
      );
      setPrescribeOpen(false);
      onSaved?.();
      onBack();
    } catch (e: unknown) {
      toast.error("Erro ao salvar treino: " + (e instanceof Error ? e.message : ""));
    } finally {
      setSaving(false);
    }
  };


  const handleExport = async (mode: "download" | "print", weeksCount: number) => {
    let aluno = student as { id: string; nome: string } | undefined;
    if (!aluno) {
      const { data: a } = await supabase.from("alunos").select("*").eq("id", alunoId).maybeSingle();
      if (!a) {
        toast.error("Não foi possível carregar os dados do aluno.");
        return;
      }
      aluno = a;
    }
    // URL pública do treino para o QR Code — rota /treino/:id em modo somente leitura,
    // sem login, para o aluno conferir vídeos pelo celular durante o treino.
    const appUrl = treino?.id
      ? `${window.location.origin}/treino/${treino.id}`
      : `${window.location.origin}/alunos/${alunoId}`;
    if (treino?.id && weeksCount !== undefined) {
      await supabase
        .from("treinos")
        .update({ semanas: weeksCount } as never)
        .eq("id", treino.id);
    }
    await exportWorkoutPDF({
      student: aluno as Parameters<typeof exportWorkoutPDF>[0]["student"],
      descricao: descricao || "PLANILHA DE TREINO",
      templateFase: treino?.template_fase ?? fase ?? null,
      data,
      print: mode === "print",
      weeks: weeksCount,
      qrUrl: appUrl,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap print:hidden">
        <Button variant="ghost" size="icon" onClick={onBack}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <Input
          value={descricao}
          onChange={e => setDescricao(e.target.value)}
          className="max-w-sm font-heading font-semibold"
          placeholder="Descrição do treino"
          readOnly={readOnly}
        />
        <Button size="sm" variant="outline" onClick={() => setExportOpen("download")}>
          <FileDown className="w-3 h-3 mr-1" /> PDF
        </Button>
        <Button size="sm" variant="outline" onClick={() => setExportOpen("print")}>
          <Printer className="w-3 h-3 mr-1" /> Imprimir
        </Button>
        {!readOnly && (
          <Button
            size="sm"
            onClick={() => (treino ? handleSave() : setPrescribeOpen(true))}
            disabled={saving}
          >
            <Save className="w-3 h-3 mr-1" /> {saving ? "Salvando..." : "Salvar"}
          </Button>
        )}
      </div>

      {/* Aquecimento — separado por blocos LIB / MOB / ATI / PREV */}
      {(() => {
        const blocos: { key: "LIB" | "MOB" | "ATI" | "PREV"; label: string; items: { ex: WorkoutExercise; idx: number }[] }[] = [
          { key: "LIB", label: "LIBERAÇÃO", items: [] },
          { key: "MOB", label: "MOBILIDADE", items: [] },
          { key: "ATI", label: "ATIVAÇÃO", items: [] },
          { key: "PREV", label: "PREVENTIVO", items: [] },
        ];
        data.aquecimento.forEach((ex, idx) => {
          const bloco = blocos.find(b => b.key === ex.categoria);
          if (bloco) bloco.items.push({ ex, idx });
        });
        const DIAS = ["T1", "T2", "T3", "T4"];
        return (
          <div className="glass-card rounded-lg p-4 space-y-4">
            <h4 className="text-sm font-heading font-semibold text-primary">AQUECIMENTO</h4>
            {blocos.map(bloco => (
              <div key={bloco.key} className="space-y-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-primary/15 text-primary">
                    {bloco.key}
                  </span>
                  <span className="text-[11px] font-semibold text-muted-foreground tracking-wide">
                    {bloco.label}
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border text-muted-foreground">
                        <th className="text-left py-1 px-2 w-8">#</th>
                        <th className="text-left py-1 px-2 w-28">Subcategoria</th>
                        <th className="text-left py-1 px-2">Exercício</th>
                        <th className="text-center py-1 px-2 w-14">Séries</th>
                        <th className="text-center py-1 px-2 w-16">Rep.</th>
                        <th className="text-center py-1 px-2 w-36">Dias</th>
                        {!readOnly && <th className="w-8"></th>}
                      </tr>
                    </thead>
                    <tbody>
                      {bloco.items.map(({ ex, idx }, localIdx) => (
                        <tr key={idx} className="border-b border-border/50">
                          <td className="py-1 px-2 text-muted-foreground">{localIdx + 1}</td>
                          <td className="py-1 px-2">
                            {readOnly ? (
                              <span className="text-xs">{ex.subcategoria || "—"}</span>
                            ) : (
                              <Select
                                value={ex.subcategoria || ""}
                                onValueChange={val => pickSubcategoria(idx, val)}
                              >
                                <SelectTrigger className="h-7 text-xs w-full min-w-[120px]">
                                  <SelectValue placeholder="Subcategoria..." />
                                </SelectTrigger>
                                <SelectContent>
                                  {subsDoBloco(bloco.key, ex.subcategoria).map(sub => (
                                    <SelectItem key={sub} value={sub} className="text-xs">{sub}</SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            )}
                          </td>
                          <td className="py-1 px-2">
                            <div className="flex items-center gap-1">
                              <div className="flex-1 min-w-0">
                                <ExerciseSelector
                                  categoria={ex.categoria}
                                  grupoPreferido={GRUPO_AQUECIMENTO}
                                  subcategoria={ex.subcategoria || undefined}
                                  disabled={!ex.subcategoria}
                                  placeholder={ex.subcategoria ? `Buscar em ${ex.subcategoria}...` : "Escolha a subcategoria"}
                                  value={ex.exercicio}
                                  onChange={(val, video) => pickExercise("aquecimento", 0, idx, val, video)}
                                  readOnly={readOnly}
                                />
                              </div>
                              {ex.video_url && (
                                <a
                                  href={ex.video_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-primary shrink-0"
                                  title="Ver vídeo do exercício"
                                >
                                  <Video className="w-3 h-3" />
                                </a>
                              )}
                            </div>
                          </td>
                          <td className="py-1 px-2 text-center">
                            <Input
                              value={String(ex.series ?? "")}
                              onChange={e => updateExercise("aquecimento", 0, idx, "series", e.target.value)}
                              className="h-7 text-xs text-center bg-transparent border-none px-1 w-12 mx-auto"
                              readOnly={readOnly}
                            />
                          </td>
                          <td className="py-1 px-2 text-center">
                            <Input
                              value={ex.repeticoes}
                              onChange={e => updateExercise("aquecimento", 0, idx, "repeticoes", e.target.value)}
                              className="h-7 text-xs text-center bg-transparent border-none px-1 w-14 mx-auto"
                              readOnly={readOnly}
                            />
                          </td>
                          <td className="py-1 px-2">
                            <div className="flex items-center justify-center gap-0.5">
                              {DIAS.map(dia => {
                                const active = ex.dias?.includes(dia);
                                return (
                                  <button
                                    key={dia}
                                    type="button"
                                    disabled={readOnly}
                                    onClick={() => toggleDia("aquecimento", 0, idx, dia)}
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                                      active
                                        ? "bg-primary/20 text-primary"
                                        : "bg-muted/40 text-muted-foreground hover:bg-muted"
                                    } ${readOnly ? "cursor-default" : "cursor-pointer"}`}
                                  >
                                    {dia}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                          {!readOnly && (
                            <td className="py-1 px-1 text-center">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6 text-muted-foreground hover:text-destructive"
                                onClick={() => removeExercise("aquecimento", 0, idx)}
                                title="Remover exercício"
                              >
                                <X className="w-3 h-3" />
                              </Button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!readOnly && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs text-muted-foreground hover:text-primary"
                    onClick={() => addAquecimento(bloco.key)}
                  >
                    <Plus className="w-3 h-3 mr-1" /> Adicionar exercício
                  </Button>
                )}
              </div>
            ))}
          </div>
        );
      })()}

      {/* Treinos — divididos em Bloco A (ex 1-2) e Bloco B (do 3º em diante) */}
      {data.treinos.map((treino, tIdx) => {
        const blocoA = treino.exercicios.slice(0, 2).map((ex, i) => ({ ex, idx: i, num: i + 1 }));
        const blocoB = treino.exercicios.slice(2).map((ex, i) => ({ ex, idx: i + 2, num: i + 1 }));
        const renderBloco = (label: "A" | "B", items: { ex: WorkoutExercise; idx: number; num: number }[]) => (
          <div className="space-y-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-accent text-accent-foreground">
                BLOCO {label}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="text-left py-1 px-2 w-8">#</th>
                    <th className="text-left py-1 px-2 w-20">Cat.</th>
                    <th className="text-left py-1 px-2">Exercício</th>
                    <th className="text-center py-1 px-2 w-16">Séries</th>
                    <th className="text-center py-1 px-2 w-16">Rep.</th>
                    <th className="text-center py-1 px-2 w-16">KG</th>
                    {!readOnly && <th className="w-8"></th>}
                  </tr>
                </thead>
                <tbody>
                  {items.map(({ ex, idx, num }) => (
                    <tr key={idx} className="border-b border-border/50">
                      <td className="py-1 px-2 text-muted-foreground">{num}</td>
                      <td className="py-1 px-2">
                        {readOnly ? (
                          <span className="text-xs font-semibold">{ex.categoria || "—"}</span>
                        ) : (
                          <Select value={ex.categoria || ""} onValueChange={val => pickCategoria(tIdx, idx, val)}>
                            <SelectTrigger className="h-7 text-xs w-20 px-1 font-semibold">
                              <SelectValue placeholder="—" />
                            </SelectTrigger>
                            <SelectContent>
                              {opcoesCategoriaTreino(ex.categoria).map(o => (
                                <SelectItem key={o.codigo} value={o.codigo} className="text-xs">
                                  <span className="font-semibold">{o.codigo}</span>
                                  {o.nome !== o.codigo && <span className="text-muted-foreground"> · {o.nome}</span>}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </td>
                      <td className="py-1 px-2">
                        <div className="flex items-center gap-1">
                          <div className="flex-1 min-w-0">
                            <ExerciseSelector
                              categoria={ex.categoria}
                              value={ex.exercicio}
                              onChange={(val, video) => pickExercise("treino", tIdx, idx, val, video)}
                              readOnly={readOnly}
                            />
                          </div>
                          {ex.video_url && (
                            <a
                              href={ex.video_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary shrink-0"
                              title="Ver vídeo do exercício"
                            >
                              <Video className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="py-1 px-2 text-center">
                        <Input
                          value={String(ex.series ?? "")}
                          onChange={e => updateExercise("treino", tIdx, idx, "series", e.target.value)}
                          className="h-7 text-xs text-center bg-transparent border-none px-1 w-12 mx-auto"
                          readOnly={readOnly}
                        />
                      </td>
                      <td className="py-1 px-2 text-center">
                        <Input
                          value={ex.repeticoes}
                          onChange={e => updateExercise("treino", tIdx, idx, "repeticoes", e.target.value)}
                          className="h-7 text-xs text-center bg-transparent border-none px-1 w-14 mx-auto"
                          readOnly={readOnly}
                        />
                      </td>
                      <td className="py-1 px-2 text-center">
                        <Input
                          value={ex.kg || ""}
                          onChange={e => updateExercise("treino", tIdx, idx, "kg", e.target.value)}
                          className="h-7 text-xs text-center bg-transparent border-none px-1 w-14 mx-auto"
                          placeholder="—"
                          readOnly={readOnly}
                        />
                      </td>
                      {!readOnly && (
                        <td className="py-1 px-1 text-center">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-muted-foreground hover:text-destructive"
                            onClick={() => removeExercise("treino", tIdx, idx)}
                            title="Remover exercício"
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!readOnly && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs text-muted-foreground hover:text-primary"
                onClick={() => addForca(tIdx, label)}
              >
                <Plus className="w-3 h-3 mr-1" /> Adicionar exercício
              </Button>
            )}
          </div>
        );
        return (
          <div key={tIdx} className="glass-card rounded-lg p-4 space-y-4">
            <h4 className="text-sm font-heading font-semibold text-foreground">{treino.nome} — FORÇA</h4>
            {renderBloco("A", blocoA)}
            {renderBloco("B", blocoB)}
          </div>
        );
      })}


      <Dialog open={exportOpen !== null} onOpenChange={(o) => !o && setExportOpen(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{exportOpen === "print" ? "Imprimir treino" : "Exportar PDF"}</DialogTitle>
            <DialogDescription>
              Escolha quantas semanas devem aparecer na coluna Frequência (cada semana = 4 linhas T1–T4).
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="weeks-select">Semanas</Label>
            <Select value={String(weeks)} onValueChange={(v) => setWeeks(Number(v))}>
              <SelectTrigger id="weeks-select">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n} {n === 1 ? "semana" : "semanas"} ({n * 4} linhas)
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExportOpen(null)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                const mode = exportOpen;
                setExportOpen(null);
                if (mode) handleExport(mode, weeks);
              }}
            >
              {exportOpen === "print" ? "Imprimir" : "Gerar PDF"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <PrescribeOptionsDialog
        open={prescribeOpen}
        onOpenChange={setPrescribeOpen}
        onConfirm={(choice) => handleSave(choice)}
        saving={saving}
        title="Prescrever treino"
      />
    </div>
  );
}
