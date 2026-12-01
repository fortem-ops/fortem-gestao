import { useEffect, useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useRelatorioTrocaTreino } from "@/hooks/useRelatorioTrocaTreino";
import type { Json } from "@/integrations/supabase/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Dumbbell, Library, ArrowLeft, Flame, ListChecks, Video, AlertTriangle, Search, X, Check, Sparkles, Trash2, Pencil, Copy, Lock, Construction } from "lucide-react";
import { WORKOUT_TEMPLATES, CATEGORY_LABELS, type WorkoutTemplate, type WorkoutExercise } from "@/components/student/workout/workoutTemplates";
import { CODE_TO_GRUPO, CODE_TO_SUBCATEGORIA, resolverAlvo, itemCasaAlvo, categoriaEhFolha, type TaxonomiaGrupo } from "@/lib/exerciseMapping";
import { useExerciseCategories, GRUPO_AQUECIMENTO } from "@/hooks/useExerciseCategories";
import { useUserRoles } from "@/hooks/useUserRoles";

import { getYouTubeEmbedUrl } from "@/lib/youtube";
import { toast } from "sonner";
import { PersonalizadoEditor } from "@/components/student/workout/PersonalizadoEditor";
import { emptyPersonalizado, type PersonalizadoConteudo } from "@/components/student/workout/personalizadoTypes";
import { Prescricao531Editor } from "@/components/student/workout/Prescricao531Editor";
import { PrescricaoPlanilha5RMEditor } from "@/components/student/workout/PrescricaoPlanilha5RMEditor";
import { PrescricaoM102Editor } from "@/components/student/workout/PrescricaoM102Editor";
import { PrescricaoXFabEditor } from "@/components/student/workout/PrescricaoXFabEditor";
import { PrescricaoPTTPEditor } from "@/components/student/workout/PrescricaoPTTPEditor";
import { PTTP_LABEL } from "@/lib/pttp";
import { PrescricaoPTTP2Editor } from "@/components/student/workout/PrescricaoPTTP2Editor";
import { PTTP2_LABEL } from "@/lib/pttp2";
import { PrescricaoFoolproofEditor } from "@/components/student/workout/PrescricaoFoolproofEditor";
import { FOOLPROOF_LABEL } from "@/lib/foolproof";
import { PrescricaoEasyStrengthEditor } from "@/components/student/workout/PrescricaoEasyStrengthEditor";
import { EASY_STRENGTH_LABEL } from "@/lib/easyStrength";
import { PrescricaoMileDeep1RMEditor } from "@/components/student/workout/PrescricaoMileDeep1RMEditor";
import { MILEDEEP1RM_LABEL } from "@/lib/mileDeep1RM";
import { PrescricaoMileDeep5RMEditor } from "@/components/student/workout/PrescricaoMileDeep5RMEditor";
import { MILEDEEP5RM_LABEL } from "@/lib/mileDeep5RM";
import { PrescricaoPlanStrongEditor } from "@/components/student/workout/PrescricaoPlanStrongEditor";
import { Select531AlunoDialog } from "@/components/student/workout/Select531AlunoDialog";
import { AlunoDeficitsAlert } from "@/components/student/workout/AlunoDeficitsAlert";
import { hasTreinoAtual, prescribeFaseInicial } from "@/lib/workoutImport";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface GroupSelection { grupo: string; categoria?: string; subcategoria: string }
interface BankExercise {
  id: string;
  nome: string;
  grupos: GroupSelection[];
  video_url: string | null;
  video_path: string | null;
}

interface Escolha {
  id: string;
  template_fase: string;
  treino_nome: string;
  ordem: number;
  exercicio_id: string | null;
  categoria_override: string | null;
  subcategoria_override: string | null;
  series_override: number | null;
  repeticoes_override: string | null;
  dias_override: string[] | null;
}

type OverridePatch = {
  categoria_override?: string | null;
  subcategoria_override?: string | null;
  series_override?: number | null;
  repeticoes_override?: string | null;
  dias_override?: string[] | null;
};

const DAY_OPTIONS = ["T1", "T2", "T3", "T4"] as const;

const PHASE_GROUPS = [
  { label: "Fases", filter: (t: WorkoutTemplate) => /^Fase \d/.test(t.fase) },
  { label: "Métodos", filter: (t: WorkoutTemplate) => ["Personalizado", "Planilha 5RM", "5-3-1"].includes(t.fase) },
  { label: "Corrida", filter: (t: WorkoutTemplate) => t.fase.startsWith("Corrida") },
];

/** Sub-agrupamentos da seção "Métodos" (ordem fixa). */
const METODO_SUBGRUPOS: Array<{ label: string; fases: string[] }> = [
  { label: "Não precisa de 1RM", fases: ["Personalizado"] },
  { label: "Descobrir 5RM", fases: ["Planilha 5RM", PTTP_LABEL] },
  { label: "Descobrir 1RM", fases: [PTTP2_LABEL] },
  {
    label: "Precisa de 1RM",
    fases: [
      FOOLPROOF_LABEL,
      "5-3-1",
      "Plan Strong 50",
      "M102",
      "X-FAB Hipertrofia",
      EASY_STRENGTH_LABEL,
      MILEDEEP1RM_LABEL,
      MILEDEEP5RM_LABEL,
    ],
  },
];

/** Estrutura inicial do "Personalizado 2": 4 Treinos × 2 Blocos (Principais/Acessórios). */
function emptyPersonalizado2(): PersonalizadoConteudo {
  return {
    aquecimento: { LIB: [], MOB: [], ATI: [], PREV: [] },
    treinos: [1, 2, 3, 4].map((n) => ({
      nome: `Treino ${n}`,
      blocos: [
        { nome: "Bloco 1 (Principais)", exercicios: [] },
        { nome: "Bloco 2 (Acessórios)", exercicios: [] },
      ],
    })),
    observacoes: "",
  };
}

/** Converte um WorkoutTemplate (estrutura fixa) em PersonalizadoConteudo editável. */
function seedFromWorkoutTemplate(template: WorkoutTemplate): PersonalizadoConteudo {
  return {
    aquecimento: { LIB: [], MOB: [], ATI: [], PREV: [] },
    treinos: template.treinos.map((t) => ({
      nome: t.nome,
      blocos: [
        {
          nome: "Bloco 1 (Principais)",
          exercicios: t.exercicios.map((ex) => ({
            tipo: "simples" as const,
            categoria: ex.categoria,
            exercicio: ex.exercicio,
            series: ex.series,
            repeticoes: String(ex.repeticoes ?? ""),
          })),
        },
      ],
    })),
    observacoes: "",
  };
}

function findBankMatch(ex: WorkoutExercise, bank: BankExercise[]): BankExercise | null {
  if (ex.exercicio?.trim()) {
    const nameLower = ex.exercicio.trim().toLowerCase();
    const exact = bank.find((b) => b.nome.trim().toLowerCase() === nameLower);
    if (exact) return exact;
  }
  return null;
}

function getCandidatesForCode(
  categoria: string,
  bank: BankExercise[],
  subOverride?: string,
  tree: TaxonomiaGrupo[] = [],
  grupoPreferido?: string,
): BankExercise[] {
  const alvo = resolverAlvo(categoria, tree, { grupoPreferido });
  if (!alvo.grupo && !alvo.categoria && !alvo.subcategoria) return [];
  return bank.filter((ex) => ex.grupos.some((g) => itemCasaAlvo(g, alvo, subOverride)));
}


function ExercisePicker({
  categoria,
  bank,
  currentId,
  onSelect,
  onClear,
  canEdit,
  triggerLabel,
  subcategoriaOverride,
  onPreviewVideo,
  grupoPreferido,
}: {
  categoria: string;
  bank: BankExercise[];
  currentId?: string;
  onSelect: (ex: BankExercise) => void;
  onClear?: () => void;
  canEdit: boolean;
  triggerLabel: React.ReactNode;
  subcategoriaOverride?: string;
  onPreviewVideo?: (ex: BankExercise) => void;
  grupoPreferido?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const { tree } = useExerciseCategories();
  const alvo = useMemo(() => resolverAlvo(categoria, tree, { grupoPreferido }), [categoria, tree, grupoPreferido]);
  const candidates = useMemo(
    () => bank.filter((ex) => ex.grupos.some((g) => itemCasaAlvo(g, alvo, subcategoriaOverride))),
    [bank, alvo, subcategoriaOverride],
  );
  const filtered = useMemo(() => {
    if (!query) return candidates;
    const q = query.toLowerCase();
    return candidates.filter((c) => c.nome.toLowerCase().includes(q));
  }, [candidates, query]);

  // Quando não há subcategoria fixa, agrupar candidatos por subcategoria
  // (dentro do alvo resolvido) para facilitar a navegação visual.
  const grupoAlvo = alvo.label || categoria;
  const catFolha = useMemo(
    () =>
      categoriaEhFolha(
        tree
          .find((g) => g.nome === alvo.grupo)
          ?.categorias.find((c) => c.nome === alvo.categoria),
      ),
    [tree, alvo.grupo, alvo.categoria],
  );
  const shouldGroup = !subcategoriaOverride && !catFolha;

  const grouped = useMemo(() => {
    if (!shouldGroup) return null;
    const map = new Map<string, BankExercise[]>();
    for (const ex of filtered) {
      const sub = ex.grupos.find((g) => itemCasaAlvo(g, alvo))?.subcategoria || "—";
      const arr = map.get(sub) || [];
      arr.push(ex);
      map.set(sub, arr);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([sub, items]) => [sub, items.sort((x, y) => x.nome.localeCompare(y.nome))] as const);
  }, [filtered, shouldGroup, alvo]);


  if (!canEdit) {
    return <>{triggerLabel}</>;
  }

  const renderItem = (ex: BankExercise) => {
    const hasVideo = !!(ex.video_url || ex.video_path);
    const isSelected = ex.id === currentId;
    return (
      <div
        key={ex.id}
        className="w-full flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-accent/50 transition-colors"
      >
        <button
          onClick={() => { onSelect(ex); setOpen(false); }}
          className="flex-1 flex items-start gap-2 px-2 py-2 text-sm text-left min-w-0"
        >
          {isSelected && <Check className="w-4 h-4 text-success shrink-0 mt-0.5" />}
          <span className="break-words leading-snug">{ex.nome}</span>
        </button>
        {hasVideo && onPreviewVideo && (
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onPreviewVideo(ex); }}
            className="shrink-0 inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-semibold text-primary border border-primary/30 hover:bg-primary/10"
            aria-label="Ver demonstração"
            title="Ver demonstração antes de escolher"
          >
            <Video className="w-4 h-4" />
            Demo
          </button>
        )}
        {hasVideo && !onPreviewVideo && (
          <Video className="w-3 h-3 text-primary shrink-0 mr-2" />
        )}
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button className="text-left hover:underline decoration-dotted underline-offset-2">
          {triggerLabel}
        </button>
      </DialogTrigger>
      <DialogContent className="w-[calc(100vw-1rem)] sm:w-[calc(100vw-2rem)] max-w-[1200px] h-[calc(100vh-2rem)] max-h-[calc(100vh-2rem)] p-0 gap-0 overflow-hidden flex flex-col">
        <DialogHeader className="px-4 py-3 border-b border-border shrink-0">
          <DialogTitle className="text-base">Selecionar exercício</DialogTitle>
        </DialogHeader>
        <div className="p-3 border-b border-border shrink-0">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Buscar em ${subcategoriaOverride || grupoAlvo}...`}
              className="h-10 pl-9 text-sm"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <div className="px-3 py-8 text-sm text-muted-foreground text-center">
              {candidates.length === 0
                ? "Nenhum exercício cadastrado nesta categoria."
                : `Nenhum resultado para "${query}".`}
            </div>
          ) : grouped ? (
            grouped.map(([sub, items]) => (
              <div key={sub}>
                <div className="sticky top-0 z-10 bg-popover/95 backdrop-blur px-3 py-2 text-xs uppercase tracking-wide text-muted-foreground border-b border-border font-semibold">
                  {sub} · {items.length}
                </div>
                {items.map(renderItem)}
              </div>
            ))
          ) : (
            filtered.map(renderItem)
          )}
        </div>
        {currentId && onClear && (
          <div className="border-t border-border p-2 shrink-0">
            <Button
              variant="ghost"
              size="sm"
              className="w-full h-9 text-sm text-destructive hover:text-destructive"
              onClick={() => { onClear(); setOpen(false); }}
            >
              <X className="w-3 h-3 mr-1" /> Remover escolha
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function ExerciseRow({
  ex,
  bank,
  showDays,
  onOpenVideo,
  templateFase,
  treinoNome,
  escolha,
  onSaveChoice,
  onClearChoice,
  onSaveOverride,
  canEdit,
  aquecimentoBloco,
}: {
  ex: WorkoutExercise;
  bank: BankExercise[];
  showDays?: boolean;
  onOpenVideo: (b: BankExercise) => void;
  templateFase: string;
  treinoNome: string;
  escolha?: Escolha;
  onSaveChoice: (ex: BankExercise) => void;
  onClearChoice: () => void;
  onSaveOverride: (patch: OverridePatch) => void;
  canEdit: boolean;
  aquecimentoBloco?: string;
}) {
  const { tree } = useExerciseCategories();
  /** Subcategorias do alvo resolvido (categoria quando existir, senão grupo inteiro). */
  const grupoAquecimento = aquecimentoBloco ? GRUPO_AQUECIMENTO : undefined;
  const subsDoAlvo = (valor: string, grupoPreferido?: string): string[] => {
    const a = resolverAlvo(valor, tree, { grupoPreferido });
    const g = tree.find((x) => x.nome === a.grupo);
    if (a.categoria) {
      const c = g?.categorias.find((x) => x.nome === a.categoria);
      // Categoria folha: o 3º nível repete o nome e não deve ser exibido.
      if (categoriaEhFolha(c)) return [];
      return c?.subcategorias ?? [];
    }
    return Array.from(
      new Set(
        (g?.categorias ?? []).flatMap((c) => (categoriaEhFolha(c) ? [] : c.subcategorias)),
      ),
    );
  };




  // (valores efetivos declarados abaixo, junto com a lógica de subcategoria)

  // Para aquecimento (LIB/MOB/ATI), o select "Categoria" carrega a subcategoria
  // (o grupo é fixo pelo bloco). Default = ex.subcategoria do template, e o
  // override é gravado em `categoria_override` (legado).
  // Para linhas de força/principais, agora também temos um seletor de subcategoria
  // dedicado, gravado em `subcategoria_override`. Default = subcategoria derivada
  // do código (CODE_TO_SUBCATEGORIA) ou ex.subcategoria do template.
  const defaultSubcategoria = ex.subcategoria;
  const effSubcategoriaAquec = aquecimentoBloco
    ? (escolha?.categoria_override ?? defaultSubcategoria ?? "")
    : undefined;

  const effCategoria = escolha?.categoria_override ?? ex.categoria;
  const effSeries = escolha?.series_override ?? ex.series;
  const effReps = escolha?.repeticoes_override ?? ex.repeticoes;
  const effDias = escolha?.dias_override ?? ex.dias ?? [];

  // Para força/principais: subcategoria efetiva (override > derivada do código > template)
  const grupoForca = !aquecimentoBloco ? CODE_TO_GRUPO[effCategoria.toUpperCase()] : undefined;
  const subcategoriasGrupo = !aquecimentoBloco ? subsDoAlvo(effCategoria) : [];

  const defaultSubForca = !aquecimentoBloco
    ? (CODE_TO_SUBCATEGORIA[effCategoria.toUpperCase()] ?? defaultSubcategoria ?? "")
    : "";
  const effSubcategoriaForca = !aquecimentoBloco
    ? (escolha?.subcategoria_override ?? defaultSubForca)
    : "";

  // Subcategoria efetiva passada ao picker (filtro) — válida para ambos os casos.
  const effSubcategoria = aquecimentoBloco ? effSubcategoriaAquec : effSubcategoriaForca;

  // Local state for text inputs (commit on blur / Enter)
  const [seriesInput, setSeriesInput] = useState(String(effSeries ?? ""));
  const [repsInput, setRepsInput] = useState(String(effReps ?? ""));
  useEffect(() => { setSeriesInput(String(effSeries ?? "")); }, [effSeries]);
  useEffect(() => { setRepsInput(String(effReps ?? "")); }, [effReps]);

  const escolhaEx = escolha?.exercicio_id ? bank.find((b) => b.id === escolha.exercicio_id) : null;
  const match = escolhaEx || findBankMatch(ex, bank);
  const candidatesCount = getCandidatesForCode(
    aquecimentoBloco ?? effCategoria,
    bank,
    effSubcategoria || undefined,
    tree,
    grupoAquecimento,
  ).length;

  const hasVideo = match && (match.video_url || match.video_path);
  const isSlotVazio = !ex.exercicio && !escolhaEx;


  const commitSeries = () => {
    const trimmed = seriesInput.trim();
    const num = trimmed === "" ? null : Number(trimmed);
    if (num !== null && (Number.isNaN(num) || num < 0)) {
      setSeriesInput(String(effSeries ?? ""));
      return;
    }
    const newVal = num;
    const oldVal = escolha?.series_override ?? Number(ex.series);
    if (newVal === oldVal || (newVal === Number(ex.series) && escolha?.series_override == null)) return;
    onSaveOverride({ series_override: newVal });
  };

  const commitReps = () => {
    const trimmed = repsInput.trim();
    const newVal = trimmed === "" ? null : trimmed;
    const oldVal = escolha?.repeticoes_override ?? String(ex.repeticoes ?? "");
    if (newVal === oldVal || (newVal === String(ex.repeticoes ?? "") && escolha?.repeticoes_override == null)) return;
    onSaveOverride({ repeticoes_override: newVal });
  };

  const toggleDia = (dia: string) => {
    const current = effDias;
    const next = current.includes(dia) ? current.filter((d) => d !== dia) : [...current, dia];
    next.sort();
    onSaveOverride({ dias_override: next });
  };

  return (
    <TableRow>
      <TableCell className="font-mono text-xs text-muted-foreground">{ex.ordem}</TableCell>
      <TableCell>
        {aquecimentoBloco ? (
          canEdit ? (
            <select
              value={effSubcategoria || ""}
              onChange={(e) => {
                const v = e.target.value;
                onSaveOverride({
                  categoria_override: !v || v === (defaultSubcategoria ?? "") ? null : v,
                });
              }}
              className="bg-background border border-input rounded px-1.5 py-0.5 text-xs focus:outline-none focus:ring-1 focus:ring-ring max-w-[180px]"
            >
              {!effSubcategoria && <option value="">Selecione...</option>}
              {subsDoAlvo(aquecimentoBloco, GRUPO_AQUECIMENTO).map((sub) => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
          ) : (
            <Badge variant="outline" className="text-xs">
              {effSubcategoria || "—"}
            </Badge>
          )
        ) : canEdit ? (
          <div className="flex flex-col gap-1">
            <select
              value={effCategoria}
              onChange={(e) => {
                const v = e.target.value;
                // Ao trocar o código, limpa override de subcategoria para reusar o default do novo grupo.
                onSaveOverride({
                  categoria_override: v === ex.categoria ? null : v,
                  subcategoria_override: null,
                });
              }}
              className="bg-background border border-input rounded px-1.5 py-0.5 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-ring"
            >
              {Object.keys(CATEGORY_LABELS).map((code) => (
                <option key={code} value={code}>{code}</option>
              ))}
            </select>
            {subcategoriasGrupo.length > 0 && (
              <select
                value={effSubcategoriaForca || ""}
                onChange={(e) => {
                  const v = e.target.value;
                  onSaveOverride({
                    subcategoria_override: !v || v === defaultSubForca ? null : v,
                  });
                }}
                title={`Subcategoria (${grupoForca})`}
                className="bg-background border border-input rounded px-1.5 py-0.5 text-[10px] focus:outline-none focus:ring-1 focus:ring-ring max-w-[180px]"
              >
                <option value="">— qualquer —</option>
                {subcategoriasGrupo.map((sub) => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            <Badge variant="outline" className="text-xs w-fit">{effCategoria}</Badge>
            {effSubcategoriaForca && (
              <span className="text-[10px] text-muted-foreground">{effSubcategoriaForca}</span>
            )}
          </div>
        )}
      </TableCell>
      <TableCell className="text-sm">
        {!isSlotVazio ? (
          <div className="flex items-center gap-2 flex-wrap">
            <ExercisePicker
              categoria={aquecimentoBloco ?? effCategoria}
              grupoPreferido={grupoAquecimento}
              subcategoriaOverride={effSubcategoria || undefined}
              bank={bank}
              currentId={escolhaEx?.id}
              canEdit={canEdit && candidatesCount > 0}
              onSelect={(b) => onSaveChoice(b)}
              onClear={escolhaEx ? onClearChoice : undefined}
              onPreviewVideo={(b) => onOpenVideo(b)}
              triggerLabel={<span>{match?.nome || ex.exercicio}</span>}
            />
            {escolhaEx && (
              <Badge variant="outline" className="text-[10px] border-success/40 text-success">
                escolhido
              </Badge>
            )}
            {match ? (
              hasVideo ? (
                <button
                  onClick={() => onOpenVideo(match)}
                  className="text-primary hover:text-primary/80"
                  aria-label="Ver vídeo"
                >
                  <Video className="w-3.5 h-3.5" />
                </button>
              ) : (
                <Badge variant="outline" className="text-[10px] border-warning/40 text-warning gap-1">
                  <AlertTriangle className="w-3 h-3" /> sem vídeo
                </Badge>
              )
            ) : (
              <Badge variant="outline" className="text-[10px] border-destructive/40 text-destructive">
                não cadastrado
              </Badge>
            )}
          </div>
        ) : (
          <ExercisePicker
            categoria={aquecimentoBloco ?? effCategoria}
            grupoPreferido={grupoAquecimento}
            subcategoriaOverride={effSubcategoria || undefined}
            bank={bank}
            canEdit={canEdit && candidatesCount > 0}
            onSelect={(b) => onSaveChoice(b)}
            onPreviewVideo={(b) => onOpenVideo(b)}
            triggerLabel={
              <span className="text-muted-foreground italic text-xs">
                {candidatesCount > 0
                  ? `A definir — ${candidatesCount} opções no Banco`
                  : aquecimentoBloco && !effSubcategoria
                    ? "Escolha uma subcategoria"
                    : "A definir"}
              </span>
            }
          />
        )}
      </TableCell>
      <TableCell className="text-center text-sm">
        {canEdit ? (
          <Input
            value={seriesInput}
            onChange={(e) => setSeriesInput(e.target.value)}
            onBlur={commitSeries}
            onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
            inputMode="numeric"
            className="h-7 w-14 mx-auto text-center text-xs px-1"
          />
        ) : (
          effSeries
        )}
      </TableCell>
      <TableCell className="text-center text-sm">
        {canEdit ? (
          <Input
            value={repsInput}
            onChange={(e) => setRepsInput(e.target.value)}
            onBlur={commitReps}
            onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
            className="h-7 w-20 mx-auto text-center text-xs px-1"
          />
        ) : (
          effReps
        )}
      </TableCell>
      {showDays && (
        <TableCell className="text-center">
          <div className="flex gap-1 justify-center flex-wrap">
            {DAY_OPTIONS.map((d) => {
              const active = effDias.includes(d);
              if (!canEdit) {
                return active ? (
                  <Badge key={d} variant="secondary" className="text-[10px] px-1.5 py-0">{d}</Badge>
                ) : null;
              }
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => toggleDia(d)}
                  className={`text-[10px] px-1.5 py-0.5 rounded border transition-colors ${
                    active
                      ? "bg-primary/15 border-primary/40 text-primary"
                      : "bg-transparent border-border text-muted-foreground hover:bg-accent/40"
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>
        </TableCell>
      )}
    </TableRow>
  );
}



function ExerciseTable({
  exercicios,
  bank,
  showDays,
  onOpenVideo,
  templateFase,
  treinoNome,
  escolhasMap,
  onSaveChoice,
  onClearChoice,
  onSaveOverride,
  canEdit,
  aquecimentoBloco,
}: {
  exercicios: WorkoutExercise[];
  bank: BankExercise[];
  showDays?: boolean;
  onOpenVideo: (b: BankExercise) => void;
  templateFase: string;
  treinoNome: string;
  escolhasMap: Map<string, Escolha>;
  onSaveChoice: (ex: WorkoutExercise, treino: string, b: BankExercise) => void;
  onClearChoice: (ex: WorkoutExercise, treino: string) => void;
  onSaveOverride: (ex: WorkoutExercise, treino: string, patch: OverridePatch) => void;
  canEdit: boolean;
  aquecimentoBloco?: string;
}) {
  if (exercicios.length === 0) {
    return <p className="text-sm text-muted-foreground italic">Sem exercícios cadastrados.</p>;
  }
  return (
    <div className="rounded-lg border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">#</TableHead>
            <TableHead className="w-24">Categoria</TableHead>
            <TableHead>Exercício</TableHead>
            <TableHead className="w-20 text-center">Séries</TableHead>
            <TableHead className="w-24 text-center">Reps</TableHead>
            {showDays && <TableHead className="w-36 text-center">Dias</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {exercicios.map((ex, i) => {
            const key = `${templateFase}|${treinoNome}|${ex.ordem}`;
            return (
              <ExerciseRow
                key={i}
                ex={ex}
                bank={bank}
                showDays={showDays}
                onOpenVideo={onOpenVideo}
                templateFase={templateFase}
                treinoNome={treinoNome}
                escolha={escolhasMap.get(key)}
                onSaveChoice={(b) => onSaveChoice(ex, treinoNome, b)}
                onClearChoice={() => onClearChoice(ex, treinoNome)}
                onSaveOverride={(patch) => onSaveOverride(ex, treinoNome, patch)}
                canEdit={canEdit}
                aquecimentoBloco={aquecimentoBloco}
              />
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

function TemplateDetail({
  template,
  bank,
  onBack,
  onOpenVideo,
  escolhasMap,
  onSaveChoice,
  onClearChoice,
  onSaveOverride,
  canEdit,
  alunoId,
  alunoNome,
  onPrescrever,
  prescrevendo,
}: {
  template: WorkoutTemplate;
  bank: BankExercise[];
  onBack: () => void;
  onOpenVideo: (b: BankExercise) => void;
  escolhasMap: Map<string, Escolha>;
  onSaveChoice: (ex: WorkoutExercise, treino: string, b: BankExercise) => void;
  onClearChoice: (ex: WorkoutExercise, treino: string) => void;
  onSaveOverride: (ex: WorkoutExercise, treino: string, patch: OverridePatch) => void;
  canEdit: boolean;
  alunoId?: string;
  alunoNome?: string;
  onPrescrever?: () => void;
  prescrevendo?: boolean;
}) {
  const { blocosAquecimento } = useExerciseCategories();
  // Blocos = categorias do grupo "Aquecimento" + eventuais códigos legados
  // presentes no template que ainda não têm categoria correspondente.
  const blocks = useMemo(() => {
    const doBanco = blocosAquecimento.map((b) => b.sigla);
    const noTemplate = Array.from(
      new Set(template.aquecimento.map((e) => (e.categoria || "").toUpperCase()).filter(Boolean)),
    );
    return [...doBanco, ...noTemplate.filter((c) => !doBanco.includes(c))];
  }, [blocosAquecimento, template.aquecimento]);
  const blockLabels = useMemo(() => {
    const map: Record<string, string> = {
      LIB: "Liberação",
      MOB: "Mobilidade",
      ATI: "Ativação",
      PREV: "Preventivo",
    };
    for (const b of blocosAquecimento) map[b.sigla] = b.categoria;
    return map;
  }, [blocosAquecimento]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Voltar
        </Button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold">{template.fase}</h2>
          <p className="text-sm text-muted-foreground">
            Frequência: {template.frequencia}
            {alunoNome ? ` · Aluno: ${alunoNome}` : ""}
          </p>
        </div>
        {onPrescrever && (
          <Button size="sm" onClick={onPrescrever} disabled={prescrevendo}>
            {prescrevendo ? "Prescrevendo..." : "Prescrever para o aluno"}
          </Button>
        )}
        {!canEdit && (
          <Badge variant="outline" className="text-xs">Somente leitura</Badge>
        )}
      </div>

      {alunoId && <AlunoDeficitsAlert alunoId={alunoId} />}


      {template.aquecimento.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Flame className="h-5 w-5 text-warning" /> Aquecimento
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {blocks.map(block => {
              const items = template.aquecimento.filter(e => (e.categoria || "").toUpperCase() === block);
              if (items.length === 0) return null;
              return (
                <div key={block} className="space-y-2">
                  <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    {blockLabels[block] ?? block} ({block})
                  </h4>
                  <ExerciseTable
                    exercicios={items}
                    bank={bank}
                    showDays
                    onOpenVideo={onOpenVideo}
                    templateFase={template.fase}
                    treinoNome="__aquecimento__"
                    escolhasMap={escolhasMap}
                    onSaveChoice={onSaveChoice}
                    onClearChoice={onClearChoice}
                        onSaveOverride={onSaveOverride}
                    canEdit={canEdit}
                    aquecimentoBloco={block}
                  />
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ListChecks className="h-5 w-5 text-primary" /> Treinos
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue={template.treinos[0]?.nome}>
            <TabsList className="flex-wrap h-auto">
              {template.treinos.map(t => (
                <TabsTrigger key={t.nome} value={t.nome}>{t.nome}</TabsTrigger>
              ))}
            </TabsList>
            {template.treinos.map(t => {
              const block1 = t.exercicios.filter(e => e.ordem <= 2);
              const block2 = t.exercicios.filter(e => e.ordem >= 3);
              return (
                <TabsContent key={t.nome} value={t.nome} className="space-y-4 mt-4">
                  {block1.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Bloco 1 (Principais)</h4>
                      <ExerciseTable
                        exercicios={block1}
                        bank={bank}
                        onOpenVideo={onOpenVideo}
                        templateFase={template.fase}
                        treinoNome={t.nome}
                        escolhasMap={escolhasMap}
                        onSaveChoice={onSaveChoice}
                        onClearChoice={onClearChoice}
                        onSaveOverride={onSaveOverride}
                        canEdit={canEdit}
                      />
                    </div>
                  )}
                  {block2.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Bloco 2 (Acessórios)</h4>
                      <ExerciseTable
                        exercicios={block2}
                        bank={bank}
                        onOpenVideo={onOpenVideo}
                        templateFase={template.fase}
                        treinoNome={t.nome}
                        escolhasMap={escolhasMap}
                        onSaveChoice={onSaveChoice}
                        onClearChoice={onClearChoice}
                        onSaveOverride={onSaveOverride}
                        canEdit={canEdit}
                      />
                    </div>
                  )}
                </TabsContent>
              );
            })}
          </Tabs>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Legenda de Categorias</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
              <div key={key} className="flex items-center gap-2">
                <Badge variant="outline" className="font-mono">{key}</Badge>
                <span className="text-muted-foreground">{label}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function BancoTreinos() {
  const { user } = useAuth();
  const abrirRelatorio = useRelatorioTrocaTreino();
  const queryClient = useQueryClient();

  // Papéis vêm do hook global (mesma chave de cache ["user-roles", uid]),
  // evitando colisão de formato no React Query.
  const { data: rolesInfo } = useUserRoles();
  const canEdit = !!rolesInfo?.isCoordAdmin;


  const [selected, setSelected] = useState<WorkoutTemplate | null>(null);
  /** Aluno vinculado à planilha aberta (assimetrias + prescrição). */
  const [alunoCtx, setAlunoCtx] = useState<{ id: string; nome: string } | null>(null);
  /** Template aguardando escolha de aluno. */
  const [pendingTemplate, setPendingTemplate] = useState<WorkoutTemplate | null>(null);
  const [prescrevendo, setPrescrevendo] = useState(false);
  const [confirmPrescrever, setConfirmPrescrever] = useState<
    { template: WorkoutTemplate; aluno: { id: string; nome: string } } | null
  >(null);
  const [videoPreview, setVideoPreview] = useState<{ nome: string; src: string; kind: "youtube" | "file" } | null>(null);
  const [personalizadoOpen, setPersonalizadoOpen] = useState<
    | null
    | { mode: "new"; variante?: "personalizado" | "personalizado2" }
    | { mode: "new"; variante: "corrida"; templateFase: string; seed: PersonalizadoConteudo }
    | { mode: "edit"; id: string; nome: string; conteudo: PersonalizadoConteudo }
  >(null);
  const [select531Open, setSelect531Open] = useState(false);
  const [editor531, setEditor531] = useState<{ alunoId: string; alunoNome: string } | null>(null);
  const [selectM102Open, setSelectM102Open] = useState(false);
  const [editorM102, setEditorM102] = useState<{ alunoId: string; alunoNome: string } | null>(null);
  const [selectPSOpen, setSelectPSOpen] = useState(false);
  const [editorPS, setEditorPS] = useState<{ alunoId: string; alunoNome: string } | null>(null);
  const [select5RMOpen, setSelect5RMOpen] = useState(false);
  const [editor5RM, setEditor5RM] = useState<{ alunoId: string; alunoNome: string } | null>(null);

  const [selectXFabOpen, setSelectXFabOpen] = useState(false);
  const [editorXFab, setEditorXFab] = useState<{ alunoId: string; alunoNome: string } | null>(null);
  const [selectPTTPOpen, setSelectPTTPOpen] = useState(false);
  const [editorPTTP, setEditorPTTP] = useState<{ alunoId: string; alunoNome: string } | null>(null);
  const [selectPTTP2Open, setSelectPTTP2Open] = useState(false);
  const [selectFoolproofOpen, setSelectFoolproofOpen] = useState(false);
  const [editorFoolproof, setEditorFoolproof] = useState<{ alunoId: string; alunoNome: string } | null>(null);
  const [selectEasyStrengthOpen, setSelectEasyStrengthOpen] = useState(false);
  const [editorEasyStrength, setEditorEasyStrength] = useState<{ alunoId: string; alunoNome: string } | null>(null);
  const [selectMileDeep1RMOpen, setSelectMileDeep1RMOpen] = useState(false);
  const [editorMileDeep1RM, setEditorMileDeep1RM] = useState<{ alunoId: string; alunoNome: string } | null>(null);
  const [selectMileDeep5RMOpen, setSelectMileDeep5RMOpen] = useState(false);
  const [editorMileDeep5RM, setEditorMileDeep5RM] = useState<{ alunoId: string; alunoNome: string } | null>(null);
  const [editorPTTP2, setEditorPTTP2] = useState<{ alunoId: string; alunoNome: string } | null>(null);

  const { data: modelosPersonalizados = [], refetch: refetchModelos } = useQuery({
    queryKey: ["banco-treinos-personalizados-all"],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("banco_treinos_personalizados")
        .select("id, nome, conteudo, criado_por, updated_at")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    staleTime: 30_000,
  });

  const { data: autoresMap = {} } = useQuery({
    queryKey: ["banco-treinos-autores", modelosPersonalizados.map((m) => m.criado_por).join(",")],
    enabled: modelosPersonalizados.length > 0,
    queryFn: async () => {
      const ids = Array.from(new Set(modelosPersonalizados.map((m) => m.criado_por).filter(Boolean)));
      if (ids.length === 0) return {} as Record<string, string>;
      const { data } = await supabase.from("profiles").select("user_id, full_name").in("user_id", ids);
      const map: Record<string, string> = {};
      (data || []).forEach((p) => { map[p.user_id] = p.full_name || "Professor"; });
      return map;
    },
    staleTime: 5 * 60_000,
  });

  const modelosPorAutor = useMemo(() => {
    const corridaNomes = new Set(
      WORKOUT_TEMPLATES.filter((t) => t.fase.startsWith("Corrida")).map((t) => t.fase),
    );
    const visiveis = modelosPersonalizados.filter((m) => !corridaNomes.has(m.nome));
    const groups = new Map<string, typeof modelosPersonalizados>();
    visiveis.forEach((m) => {
      const arr = groups.get(m.criado_por) || [];
      arr.push(m);
      groups.set(m.criado_por, arr);
    });
    const result: { autorId: string; titulo: string; isMine: boolean; modelos: typeof modelosPersonalizados }[] = [];
    if (user?.id && groups.has(user.id)) {
      result.push({ autorId: user.id, titulo: "Meus Modelos", isMine: true, modelos: groups.get(user.id) ?? [] });
    }
    Array.from(groups.entries())
      .filter(([id]) => id !== user?.id)
      .sort((a, b) => (autoresMap[a[0]] || "").localeCompare(autoresMap[b[0]] || ""))
      .forEach(([id, modelos]) => {
        result.push({ autorId: id, titulo: `Modelos ${autoresMap[id] || "Professor"}`, isMine: false, modelos });
      });
    return result;
  }, [modelosPersonalizados, autoresMap, user?.id]);

  const handleDeleteModelo = async (id: string) => {
    if (!confirm("Excluir este modelo personalizado?")) return;
    const { error } = await supabase.from("banco_treinos_personalizados").delete().eq("id", id);
    if (error) {
      toast.error("Falha ao excluir: " + error.message);
      return;
    }
    toast.success("Modelo excluído");
    refetchModelos();
  };

  const handleDuplicateModelo = async (m: { nome: string; conteudo: unknown }) => {
    if (!user) return;
    const { error } = await supabase.from("banco_treinos_personalizados").insert({
      nome: `${m.nome} (cópia)`,
      conteudo: (m.conteudo ?? {}) as NonNullable<Json>,
      criado_por: user.id,
    });
    if (error) {
      toast.error("Falha ao duplicar: " + error.message);
      return;
    }
    toast.success("Modelo duplicado em Meus Modelos");
    refetchModelos();
  };




  const { data: bank = [] } = useQuery({
    queryKey: ["exercicios-bank-templates"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("exercicios_personalizados")
        .select("id, nome, grupos, video_url, video_path, ordem")
        .order("ordem", { ascending: true })
        .order("nome", { ascending: true });
      if (error) throw error;
      return (data || []).map((r) => ({
        id: r.id,
        nome: r.nome,
        grupos: (r.grupos as unknown as GroupSelection[]) || [],
        video_url: r.video_url,
        video_path: r.video_path,
      })) as BankExercise[];
    },
    staleTime: 60_000,
  });

  const { data: escolhas = [] } = useQuery({
    queryKey: ["banco-treinos-escolhas"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("banco_treinos_escolhas")
        .select("id, template_fase, treino_nome, ordem, exercicio_id, categoria_override, subcategoria_override, series_override, repeticoes_override, dias_override");
      if (error) throw error;
      return (data || []) as Escolha[];
    },
    staleTime: 60_000,
  });

  const escolhasMap = useMemo(() => {
    const m = new Map<string, Escolha>();
    escolhas.forEach((e) => m.set(`${e.template_fase}|${e.treino_nome}|${e.ordem}`, e));
    return m;
  }, [escolhas]);

  const saveMutation = useMutation({
    mutationFn: async (payload: {
      template_fase: string;
      treino_nome: string;
      ordem: number;
      categoria: string;
      exercicio_id: string;
    }) => {
      if (!user) throw new Error("Não autenticado");
      const { error } = await supabase
        .from("banco_treinos_escolhas")
        .upsert(
          { ...payload, escolhido_por: user.id },
          { onConflict: "template_fase,treino_nome,ordem" },
        );
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["banco-treinos-escolhas"] });
      toast.success("Escolha salva no template");
    },
    onError: (e: unknown) => toast.error((e instanceof Error ? e.message : "") || "Falha ao salvar"),
  });

  const clearMutation = useMutation({
    mutationFn: async (payload: { template_fase: string; treino_nome: string; ordem: number }) => {
      const { error } = await supabase
        .from("banco_treinos_escolhas")
        .delete()
        .match(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["banco-treinos-escolhas"] });
      toast.success("Escolha removida");
    },
    onError: (e: unknown) => toast.error((e instanceof Error ? e.message : "") || "Falha ao remover"),
  });

  const overrideMutation = useMutation({
    mutationFn: async (payload: {
      template_fase: string;
      treino_nome: string;
      ordem: number;
      categoria: string;
      patch: OverridePatch;
    }) => {
      if (!user) throw new Error("Não autenticado");
      const { template_fase, treino_nome, ordem, categoria, patch } = payload;
      const { error } = await supabase
        .from("banco_treinos_escolhas")
        .upsert(
          {
            template_fase,
            treino_nome,
            ordem,
            categoria,
            escolhido_por: user.id,
            ...patch,
          },
          { onConflict: "template_fase,treino_nome,ordem" },
        );
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["banco-treinos-escolhas"] });
    },
    onError: (e: unknown) => toast.error((e instanceof Error ? e.message : "") || "Falha ao salvar alteração"),
  });

  const handleSaveChoice = (template: WorkoutTemplate, ex: WorkoutExercise, treino: string, b: BankExercise) => {
    saveMutation.mutate({
      template_fase: template.fase,
      treino_nome: treino,
      ordem: ex.ordem,
      categoria: ex.categoria,
      exercicio_id: b.id,
    });
  };

  const handleClearChoice = (template: WorkoutTemplate, ex: WorkoutExercise, treino: string) => {
    clearMutation.mutate({
      template_fase: template.fase,
      treino_nome: treino,
      ordem: ex.ordem,
    });
  };

  const handleSaveOverride = (template: WorkoutTemplate, ex: WorkoutExercise, treino: string, patch: OverridePatch) => {
    overrideMutation.mutate({
      template_fase: template.fase,
      treino_nome: treino,
      ordem: ex.ordem,
      categoria: ex.categoria,
      patch,
    });
  };


  const handleOpenVideo = async (ex: BankExercise) => {
    if (ex.video_url) {
      const embed = getYouTubeEmbedUrl(ex.video_url);
      if (embed) {
        setVideoPreview({ nome: ex.nome, src: embed, kind: "youtube" });
      } else {
        window.open(ex.video_url, "_blank", "noopener,noreferrer");
      }
      return;
    }
    if (ex.video_path) {
      const { data, error } = await supabase.storage
        .from("exercicios-videos")
        .createSignedUrl(ex.video_path, 60 * 60);
      if (error || !data) {
        toast.error("Falha ao carregar vídeo");
        return;
      }
      setVideoPreview({ nome: ex.nome, src: data.signedUrl, kind: "file" });
    }
  };

  const renderVideoModal = () => (
    <Dialog open={!!videoPreview} onOpenChange={(o) => !o && setVideoPreview(null)}>
      <DialogContent className="w-[calc(100vw-1rem)] sm:w-[calc(100vw-2rem)] max-w-[1400px] h-[calc(100vh-2rem)] max-h-[calc(100vh-2rem)] p-0 gap-0 overflow-hidden flex flex-col bg-black">
        <DialogHeader className="px-4 py-3 border-b border-border/40 bg-background shrink-0">
          <DialogTitle className="text-base pr-8 truncate">{videoPreview?.nome}</DialogTitle>
        </DialogHeader>
        {videoPreview && (
          <div className="flex-1 w-full bg-black flex items-center justify-center overflow-hidden">
            {videoPreview.kind === "youtube" ? (
              <iframe
                src={`${videoPreview.src}${videoPreview.src.includes("?") ? "&" : "?"}autoplay=1&rel=0`}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                title={videoPreview.nome}
              />
            ) : (
              <video
                src={videoPreview.src}
                controls
                autoPlay
                controlsList="nodownload"
                className="w-full h-full object-contain bg-black"
              />
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );

  function abrirTemplate(template: WorkoutTemplate) {
    if (template.fase === "Personalizado") {
      setPersonalizadoOpen({ mode: "new", variante: "personalizado" });
      return;
    }
    if (template.fase.startsWith("Corrida")) {
      const existing = modelosPersonalizados.find((m) => m.nome === template.fase);
      if (existing) {
        setPersonalizadoOpen({
          mode: "edit",
          id: existing.id,
          nome: existing.nome,
          conteudo: (existing.conteudo as unknown) as PersonalizadoConteudo,
        });
      } else if (!canEdit) {
        toast.info("Aguardando configuração", {
          description: "Esta base de Corrida ainda não foi configurada por um coordenador.",
        });
      } else {
        setPersonalizadoOpen({
          mode: "new",
          variante: "corrida",
          templateFase: template.fase,
          seed: seedFromWorkoutTemplate(template),
        });
      }
      return;
    }
    setSelected(template);
  }

  async function iniciarPrescricao(template: WorkoutTemplate, aluno: { id: string; nome: string }) {
    if (!user?.id) return;
    try {
      const existe = await hasTreinoAtual(aluno.id);
      if (existe) {
        setConfirmPrescrever({ template, aluno });
        return;
      }
    } catch {
      setConfirmPrescrever({ template, aluno });
      return;
    }
    await handlePrescrever(template, aluno);
  }

  async function handlePrescrever(template: WorkoutTemplate, aluno: { id: string; nome: string }) {
    if (!user?.id) return;
    setPrescrevendo(true);
    try {
      await prescribeFaseInicial(template.fase, aluno.id, user.id, `${template.fase} — Prescrito pelo Banco de Treinos`);
      toast.success("Treino prescrito", { description: `${template.fase} → ${aluno.nome}` });
      await abrirRelatorio(aluno.id);
    } catch (err) {
      toast.error("Não foi possível prescrever", { description: (err as Error).message });
    } finally {
      setPrescrevendo(false);
    }
  }

  if (editor531) {
    return (
      <Prescricao531Editor
        alunoId={editor531.alunoId}
        alunoNome={editor531.alunoNome}
        onBack={() => setEditor531(null)}
        onSaved={() => { void abrirRelatorio(editor531.alunoId); }}
      />
    );
  }

  if (editorM102) {
    return (
      <PrescricaoM102Editor
        alunoId={editorM102.alunoId}
        alunoNome={editorM102.alunoNome}
        onBack={() => setEditorM102(null)}
        onSaved={() => { void abrirRelatorio(editorM102.alunoId); }}
      />
    );
  }

  if (editorPS) {
    return (
      <PrescricaoPlanStrongEditor
        alunoId={editorPS.alunoId}
        alunoNome={editorPS.alunoNome}
        onBack={() => setEditorPS(null)}
        onSaved={() => { void abrirRelatorio(editorPS.alunoId); }}
      />
    );
  }

  if (editor5RM) {
    return (
      <PrescricaoPlanilha5RMEditor
        alunoId={editor5RM.alunoId}
        alunoNome={editor5RM.alunoNome}
        onBack={() => setEditor5RM(null)}
        onSaved={() => { void abrirRelatorio(editor5RM.alunoId); }}
      />
    );
  }

  if (editorXFab) {
    return (
      <PrescricaoXFabEditor
        alunoId={editorXFab.alunoId}
        alunoNome={editorXFab.alunoNome}
        onBack={() => setEditorXFab(null)}
        onSaved={() => { void abrirRelatorio(editorXFab.alunoId); }}
      />
    );
  }

  if (editorPTTP) {
    return (
      <PrescricaoPTTPEditor
        alunoId={editorPTTP.alunoId}
        alunoNome={editorPTTP.alunoNome}
        onBack={() => setEditorPTTP(null)}
        onSaved={() => { void abrirRelatorio(editorPTTP.alunoId); }}
      />
    );
  }

  if (editorEasyStrength) {
    return (
      <PrescricaoEasyStrengthEditor
        alunoId={editorEasyStrength.alunoId}
        alunoNome={editorEasyStrength.alunoNome}
        onBack={() => setEditorEasyStrength(null)}
        onSaved={() => { void abrirRelatorio(editorEasyStrength.alunoId); }}
      />
    );
  }

  if (editorMileDeep1RM) {
    return (
      <PrescricaoMileDeep1RMEditor
        alunoId={editorMileDeep1RM.alunoId}
        alunoNome={editorMileDeep1RM.alunoNome}
        onBack={() => setEditorMileDeep1RM(null)}
        onSaved={() => { void abrirRelatorio(editorMileDeep1RM.alunoId); }}
      />
    );
  }

  if (editorMileDeep5RM) {
    return (
      <PrescricaoMileDeep5RMEditor
        alunoId={editorMileDeep5RM.alunoId}
        alunoNome={editorMileDeep5RM.alunoNome}
        onBack={() => setEditorMileDeep5RM(null)}
        onSaved={() => { void abrirRelatorio(editorMileDeep5RM.alunoId); }}
      />
    );
  }

  if (editorFoolproof) {
    return (
      <PrescricaoFoolproofEditor
        alunoId={editorFoolproof.alunoId}
        alunoNome={editorFoolproof.alunoNome}
        onBack={() => setEditorFoolproof(null)}
        onSaved={() => { void abrirRelatorio(editorFoolproof.alunoId); }}
      />
    );
  }

  if (editorPTTP2) {
    return (
      <PrescricaoPTTP2Editor
        alunoId={editorPTTP2.alunoId}
        alunoNome={editorPTTP2.alunoNome}
        onBack={() => setEditorPTTP2(null)}
        onSaved={() => { void abrirRelatorio(editorPTTP2.alunoId); }}
      />
    );
  }


  if (personalizadoOpen) {
    const isP2 = personalizadoOpen.mode === "new" && personalizadoOpen.variante === "personalizado2";
    const isCorrida = personalizadoOpen.mode === "new" && personalizadoOpen.variante === "corrida";
    const isCorridaEdit =
      personalizadoOpen.mode === "edit" && personalizadoOpen.nome?.startsWith("Corrida");
    const isCorridaCard = isCorrida || isCorridaEdit;
    const initialData =
      personalizadoOpen.mode === "edit"
        ? personalizadoOpen.conteudo
        : isCorrida
          ? (personalizadoOpen as { seed: PersonalizadoConteudo }).seed
          : isP2
            ? emptyPersonalizado2()
            : emptyPersonalizado();
    const initialName =
      personalizadoOpen.mode === "edit"
        ? personalizadoOpen.nome
        : isCorrida
          ? (personalizadoOpen as { templateFase: string }).templateFase
          : isP2
            ? "Modelo Personalizado 2"
            : "Modelo Personalizado";
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        {alunoCtx && (
          <div className="mb-3">
            <p className="text-sm text-muted-foreground mb-2">Aluno: {alunoCtx.nome}</p>
            <AlunoDeficitsAlert alunoId={alunoCtx.id} />
          </div>
        )}
        <PersonalizadoEditor
          initial={initialData}
          initialName={initialName}
          modeloId={personalizadoOpen.mode === "edit" ? personalizadoOpen.id : undefined}
          onBack={() => { setPersonalizadoOpen(null); setAlunoCtx(null); }}
          onSaved={() => { refetchModelos(); }}
          readOnly={isCorridaCard && !canEdit}
        />
      </div>
    );
  }

  if (selected) {
    return (
      <div className="container mx-auto p-6 max-w-6xl">
        <TemplateDetail
          template={selected}
          bank={bank}
          onBack={() => { setSelected(null); setAlunoCtx(null); }}
          onOpenVideo={handleOpenVideo}
          escolhasMap={escolhasMap}
          onSaveChoice={(ex, treino, b) => handleSaveChoice(selected, ex, treino, b)}
          onClearChoice={(ex, treino) => handleClearChoice(selected, ex, treino)}
          onSaveOverride={(ex, treino, patch) => handleSaveOverride(selected, ex, treino, patch)}
          canEdit={canEdit && !alunoCtx}
          alunoId={alunoCtx?.id}
          alunoNome={alunoCtx?.nome}
          onPrescrever={alunoCtx ? () => iniciarPrescricao(selected, alunoCtx) : undefined}
          prescrevendo={prescrevendo}
        />
        <AlertDialog open={!!confirmPrescrever} onOpenChange={(o) => !o && setConfirmPrescrever(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Substituir o treino atual?</AlertDialogTitle>
              <AlertDialogDescription>
                {confirmPrescrever?.aluno.nome} já possui um treino em andamento. Ao prescrever
                {confirmPrescrever ? ` "${confirmPrescrever.template.fase}"` : ""}, o treino atual será arquivado.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  const alvo = confirmPrescrever;
                  setConfirmPrescrever(null);
                  if (alvo) void handlePrescrever(alvo.template, alvo.aluno);
                }}
              >
                Substituir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        {renderVideoModal()}
      </div>
    );
  }

  const renderMetodoCard = (template: WorkoutTemplate) => {
    const isUnderConstruction = false;
    const is531 = template.fase === "5-3-1";
    const isM102Sintetico = template.fase === "M102";
    const isPSSintetico = template.fase === "Plan Strong 50";
    const is5RMSintetico = template.fase === "Planilha 5RM";
    const isXFabSintetico = template.fase === "X-FAB Hipertrofia";
    const isPTTPSintetico = template.fase === PTTP_LABEL;
    const isPTTP2Sintetico = template.fase === PTTP2_LABEL;
    const isFoolproofSintetico = template.fase === FOOLPROOF_LABEL;
    const isEasyStrengthSintetico = template.fase === EASY_STRENGTH_LABEL;
    const isMD1Sintetico = template.fase === MILEDEEP1RM_LABEL;
    const isMD5Sintetico = template.fase === MILEDEEP5RM_LABEL;
    const isDinamicoPorAluno = is531 || isM102Sintetico || isPSSintetico || is5RMSintetico || isXFabSintetico || isPTTPSintetico || isPTTP2Sintetico || isFoolproofSintetico || isEasyStrengthSintetico || isMD1Sintetico || isMD5Sintetico;
    return (
      <Card
        key={template.fase}
        className={`transition-colors group ${
          isUnderConstruction
            ? "cursor-not-allowed opacity-70"
            : "cursor-pointer hover:border-primary"
        }`}
        onClick={() => {
          if (isUnderConstruction) {
            toast.info("Em Construção", { description: "Este modelo ainda não está disponível." });
            return;
          }
          if (is531) {
            setSelect531Open(true);
            return;
          }
          if (isM102Sintetico) {
            setSelectM102Open(true);
            return;
          }
          if (isPSSintetico) {
            setSelectPSOpen(true);
            return;
          }
          if (is5RMSintetico) {
            setSelect5RMOpen(true);
            return;
          }
          if (isXFabSintetico) {
            setSelectXFabOpen(true);
            return;
          }
          if (isPTTPSintetico) {
            setSelectPTTPOpen(true);
            return;
          }
          if (isPTTP2Sintetico) {
            setSelectPTTP2Open(true);
            return;
          }
          if (isFoolproofSintetico) {
            setSelectFoolproofOpen(true);
            return;
          }
          if (isEasyStrengthSintetico) {
            setSelectEasyStrengthOpen(true);
            return;
          }
          if (isMD1Sintetico) {
            setSelectMileDeep1RMOpen(true);
            return;
          }
          if (isMD5Sintetico) {
            setSelectMileDeep5RMOpen(true);
            return;
          }
          setAlunoCtx(null);
          setPendingTemplate(template);
        }}
      >
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="p-2 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
              {isUnderConstruction
                ? <Construction className="h-5 w-5 text-warning" />
                : (template.fase === "Personalizado" || isDinamicoPorAluno)
                  ? <Sparkles className="h-5 w-5 text-primary" />
                  : <Dumbbell className="h-5 w-5 text-primary" />}
            </div>
            {isUnderConstruction ? (
              <Badge variant="outline" className="border-warning/40 text-warning bg-warning/10">
                Em Construção
              </Badge>
            ) : (
              <Badge variant="outline">{template.frequencia}</Badge>
            )}
          </div>
          <CardTitle className="text-lg mt-3">{template.fase}</CardTitle>
        </CardHeader>
        <CardContent>
          {is531 ? (
            <p className="text-sm text-muted-foreground">
              Prescrição por aluno · 4 semanas · carga em % do 1RM
            </p>
          ) : isM102Sintetico ? (
            <p className="text-sm text-muted-foreground">
              Prescrição por aluno · 11 semanas + teste · carga por tier em % do 1RM
            </p>
          ) : isPSSintetico ? (
            <p className="text-sm text-muted-foreground">
              Prescrição por aluno · 1-6 meses · orçamento de volume (NL) por zona
            </p>
          ) : is5RMSintetico ? (
            <p className="text-sm text-muted-foreground">
              Prescrição por aluno · 4 semanas · cargas anotadas manualmente
            </p>
          ) : isXFabSintetico ? (
            <p className="text-sm text-muted-foreground">
              Prescrição por aluno · 3 treinos/semana · 12 sessões por par
            </p>
          ) : isPTTPSintetico ? (
            <p className="text-sm text-muted-foreground">
              Prescrição por aluno · 3-5 treinos/semana · progressão pelo resultado de cada sessão
            </p>
          ) : isPTTP2Sintetico ? (
            <p className="text-sm text-muted-foreground">
              Prescrição por aluno · 3 treinos/semana · progressão automática por sessão
            </p>
          ) : isFoolproofSintetico ? (
            <p className="text-sm text-muted-foreground">
              Prescrição por aluno · frequência livre · incremento fixo a partir do 1RM
            </p>
          ) : isEasyStrengthSintetico ? (
            <p className="text-sm text-muted-foreground">
              Prescrição por aluno · 2-3 sessões/semana · tabela fixa de 9 semanas
            </p>
          ) : isMD1Sintetico ? (
            <p className="text-sm text-muted-foreground">
              Prescrição por aluno · 2 sessões/semana · 12 semanas · faixas de % do 1RM
            </p>
          ) : isMD5Sintetico ? (
            <p className="text-sm text-muted-foreground">
              Prescrição por aluno · até 4 sessões/semana · 12 semanas · faixas de % do 5RM
            </p>
          ) : (
            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{template.treinos.length} treinos</span>
              <span>
                {template.treinos.reduce((acc, t) => acc + t.exercicios.length, 0)} exercícios
              </span>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  const renderMetodoCompacto = (template: WorkoutTemplate) => {
    const is531 = template.fase === "5-3-1";
    const isM102Sintetico = template.fase === "M102";
    const isPSSintetico = template.fase === "Plan Strong 50";
    const is5RMSintetico = template.fase === "Planilha 5RM";
    const isXFabSintetico = template.fase === "X-FAB Hipertrofia";
    const isPTTPSintetico = template.fase === PTTP_LABEL;
    const isPTTP2Sintetico = template.fase === PTTP2_LABEL;
    const isFoolproofSintetico = template.fase === FOOLPROOF_LABEL;
    const isEasyStrengthSintetico = template.fase === EASY_STRENGTH_LABEL;
    const isMD1Sintetico = template.fase === MILEDEEP1RM_LABEL;
    const isMD5Sintetico = template.fase === MILEDEEP5RM_LABEL;
    const isDinamicoPorAluno = is531 || isM102Sintetico || isPSSintetico || is5RMSintetico || isXFabSintetico || isPTTPSintetico || isPTTP2Sintetico || isFoolproofSintetico || isEasyStrengthSintetico || isMD1Sintetico || isMD5Sintetico;
    const descricao = is531
      ? "Prescrição por aluno · 4 semanas · carga em % do 1RM"
      : isM102Sintetico
        ? "Prescrição por aluno · 11 semanas + teste · carga por tier em % do 1RM"
        : isPSSintetico
          ? "Prescrição por aluno · 1-6 meses · orçamento de volume (NL) por zona"
          : is5RMSintetico
            ? "Prescrição por aluno · 4 semanas · cargas anotadas manualmente"
            : isXFabSintetico
              ? "Prescrição por aluno · 3 treinos/semana · 12 sessões por par"
              : isPTTPSintetico
                ? "Prescrição por aluno · 3-5 treinos/semana · progressão pelo resultado de cada sessão"
                : isPTTP2Sintetico
                  ? "Prescrição por aluno · 3 treinos/semana · progressão automática por sessão"
                  : isFoolproofSintetico
                    ? "Prescrição por aluno · frequência livre · incremento fixo a partir do 1RM"
                    : isEasyStrengthSintetico
                      ? "Prescrição por aluno · 2-3 sessões/semana · tabela fixa de 9 semanas"
                      : isMD1Sintetico
                        ? "Prescrição por aluno · 2 sessões/semana · 12 semanas · faixas de % do 1RM"
                        : isMD5Sintetico
                          ? "Prescrição por aluno · até 4 sessões/semana · 12 semanas · faixas de % do 5RM"
                          : `${template.treinos.length} treinos · ${template.treinos.reduce((acc, treino) => acc + treino.exercicios.length, 0)} exercícios`;

    const abrirMetodo = () => {
      if (is531) return setSelect531Open(true);
      if (isM102Sintetico) return setSelectM102Open(true);
      if (isPSSintetico) return setSelectPSOpen(true);
      if (is5RMSintetico) return setSelect5RMOpen(true);
      if (isXFabSintetico) return setSelectXFabOpen(true);
      if (isPTTPSintetico) return setSelectPTTPOpen(true);
      if (isPTTP2Sintetico) return setSelectPTTP2Open(true);
      if (isFoolproofSintetico) return setSelectFoolproofOpen(true);
      if (isEasyStrengthSintetico) return setSelectEasyStrengthOpen(true);
      if (isMD1Sintetico) return setSelectMileDeep1RMOpen(true);
      if (isMD5Sintetico) return setSelectMileDeep5RMOpen(true);
      setAlunoCtx(null);
      setPendingTemplate(template);
    };

    return (
      <Tooltip key={template.fase}>
        <TooltipTrigger asChild>
          <Card
            className="group min-w-0 cursor-pointer transition-colors hover:border-primary"
            onClick={abrirMetodo}
          >
            <CardContent className="flex h-14 min-w-0 items-center gap-2.5 p-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 transition-colors group-hover:bg-primary/20">
                {template.fase === "Personalizado" || isDinamicoPorAluno
                  ? <Sparkles className="h-5 w-5 text-primary" />
                  : <Dumbbell className="h-5 w-5 text-primary" />}
              </div>
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">
                {template.fase}
              </span>
              <Badge variant="outline" className="shrink-0 px-1.5 py-0 text-[10px] font-medium">
                {template.frequencia}
              </Badge>
            </CardContent>
          </Card>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={6} className="max-w-xs">
          {descricao}
        </TooltipContent>
      </Tooltip>
    );
  };

  return (
    <div className="container mx-auto p-6 max-w-[1600px] animate-fade-in">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-primary/10">
          <Library className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Banco de Treinos</h1>
          <p className="text-sm text-muted-foreground">
            Modelos base — clique em um exercício para escolher do Banco de Exercícios
          </p>
        </div>
      </div>

      <div className="space-y-8">
        {PHASE_GROUPS.map(group => {
          let items = WORKOUT_TEMPLATES.filter(group.filter);
          if (group.label === "Métodos") {
            // 5-3-1 e M102 são per-aluno e não vivem em WORKOUT_TEMPLATES.
            const synthetic531: WorkoutTemplate = {
              fase: "5-3-1",
              frequencia: "2-5x",
              aquecimento: [],
              treinos: [],
            };
            const syntheticM102: WorkoutTemplate = {
              fase: "M102",
              frequencia: "4x",
              aquecimento: [],
              treinos: [],
            };
            const syntheticPS: WorkoutTemplate = {
              fase: "Plan Strong 50",
              frequencia: "1-4 lev.",
              aquecimento: [],
              treinos: [],
            };
            const synthetic5RM: WorkoutTemplate = {
              fase: "Planilha 5RM",
              frequencia: "2-4x",
              aquecimento: [],
              treinos: [],
            };
            const syntheticXFab: WorkoutTemplate = {
              fase: "X-FAB Hipertrofia",
              frequencia: "3x",
              aquecimento: [],
              treinos: [],
            };
            const syntheticPTTP: WorkoutTemplate = {
              fase: PTTP_LABEL,
              frequencia: "3-5x",
              aquecimento: [],
              treinos: [],
            };
            const syntheticPTTP2: WorkoutTemplate = {
              fase: PTTP2_LABEL,
              frequencia: "3x",
              aquecimento: [],
              treinos: [],
            };
            const syntheticFoolproof: WorkoutTemplate = {
              fase: FOOLPROOF_LABEL,
              frequencia: "2-6x",
              aquecimento: [],
              treinos: [],
            };
            const syntheticEasyStrength: WorkoutTemplate = {
              fase: EASY_STRENGTH_LABEL,
              frequencia: "2-3x",
              aquecimento: [],
              treinos: [],
            };
            const syntheticMD1: WorkoutTemplate = {
              fase: MILEDEEP1RM_LABEL,
              frequencia: "2x",
              aquecimento: [],
              treinos: [],
            };
            const syntheticMD5: WorkoutTemplate = {
              fase: MILEDEEP5RM_LABEL,
              frequencia: "4x",
              aquecimento: [],
              treinos: [],
            };
            items = [...items, synthetic531, syntheticM102, syntheticPS, synthetic5RM, syntheticXFab, syntheticPTTP, syntheticPTTP2, syntheticFoolproof, syntheticEasyStrength, syntheticMD1, syntheticMD5];
          }
          if (group.label === "Métodos") {
            return (
              <section key={group.label}>
                <h2 className="text-lg font-semibold mb-3 text-muted-foreground uppercase tracking-wide">
                  {group.label}
                </h2>
                <TooltipProvider delayDuration={200}>
                  {METODO_SUBGRUPOS.map((sub) => {
                    const subItems = sub.fases
                      .map((f) => items.find((t) => t.fase === f))
                      .filter((t): t is WorkoutTemplate => !!t);
                    if (subItems.length === 0) return null;
                    return (
                      <div
                        key={sub.label}
                        className="border-t border-border/50 pb-3 pt-3"
                      >
                        <h3 className="mb-2 text-[11px] font-semibold uppercase leading-4 text-muted-foreground">
                          {sub.label}
                        </h3>
                        <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                          {subItems.map(renderMetodoCompacto)}
                        </div>
                      </div>
                    );
                  })}
                </TooltipProvider>
              </section>
            );
          }
          if (items.length === 0) return null;
          return (
            <section key={group.label}>
              <h2 className="text-lg font-semibold mb-3 text-muted-foreground uppercase tracking-wide">
                {group.label}
              </h2>
              <TooltipProvider delayDuration={200}>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">

                  {items.map(renderMetodoCompacto)}
                </div>
              </TooltipProvider>
            </section>
          );
        })}

        {modelosPorAutor.map((grupo) => (
          <section key={grupo.autorId}>
            <h2 className="text-lg font-semibold mb-3 text-muted-foreground uppercase tracking-wide">
              {grupo.titulo}
            </h2>
            <TooltipProvider delayDuration={200}>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {grupo.modelos.map((m) => {
                  const conteudo = (m.conteudo as unknown) as PersonalizadoConteudo;
                  const isOwner = m.criado_por === user?.id;
                  const canManage = isOwner || canEdit;
                  return (
                    <Tooltip key={m.id}>
                      <TooltipTrigger asChild>
                        <Card className="group min-w-0 transition-colors hover:border-primary">
                          <CardContent className="flex h-14 min-w-0 items-center gap-2 p-2.5">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 transition-colors group-hover:bg-primary/20">
                              <Sparkles className="h-5 w-5 text-primary" />
                            </div>
                            <button
                              type="button"
                              className="min-w-0 flex-1 truncate text-left text-sm font-semibold hover:text-primary"
                              onClick={() => setPersonalizadoOpen({ mode: "edit", id: m.id, nome: m.nome, conteudo })}
                            >
                              {m.nome}
                            </button>
                            <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100">
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-7 w-7"
                                title="Duplicar em Meus Modelos"
                                onClick={() => handleDuplicateModelo({ nome: m.nome, conteudo: m.conteudo })}
                              >
                                <Copy className="h-3.5 w-3.5" />
                              </Button>
                              {canManage && (
                                <>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-7 w-7"
                                    title="Editar modelo"
                                    onClick={() => setPersonalizadoOpen({ mode: "edit", id: m.id, nome: m.nome, conteudo })}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-7 w-7 text-destructive"
                                    title="Excluir modelo"
                                    onClick={() => handleDeleteModelo(m.id)}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      </TooltipTrigger>
                      <TooltipContent side="top" sideOffset={6} className="max-w-xs">
                        {conteudo?.treinos?.length || 0} treinos · atualizado {new Date(m.updated_at).toLocaleDateString("pt-BR")}
                      </TooltipContent>
                    </Tooltip>
                  );
                })}
              </div>
            </TooltipProvider>
          </section>
        ))}
      </div>

      {renderVideoModal()}
      <Select531AlunoDialog
        open={select531Open}
        onOpenChange={setSelect531Open}
        title="Escolha o aluno para prescrever 5-3-1"
        onSelect={(a) => setEditor531({ alunoId: a.id, alunoNome: a.nome })}
      />
      <Select531AlunoDialog
        open={selectM102Open}
        onOpenChange={setSelectM102Open}
        title="Escolha o aluno para prescrever M102"
        onSelect={(a) => setEditorM102({ alunoId: a.id, alunoNome: a.nome })}
      />
      <Select531AlunoDialog
        open={selectPSOpen}
        onOpenChange={setSelectPSOpen}
        title="Escolha o aluno para prescrever Plan Strong 50"
        onSelect={(a) => setEditorPS({ alunoId: a.id, alunoNome: a.nome })}
      />
      <Select531AlunoDialog
        open={select5RMOpen}
        onOpenChange={setSelect5RMOpen}
        title="Escolha o aluno para prescrever a Planilha 5RM"
        onSelect={(a) => setEditor5RM({ alunoId: a.id, alunoNome: a.nome })}
      />
      <Select531AlunoDialog
        open={selectXFabOpen}
        onOpenChange={setSelectXFabOpen}
        title="Escolha o aluno para prescrever X-FAB Hipertrofia"
        onSelect={(a) => setEditorXFab({ alunoId: a.id, alunoNome: a.nome })}
      />
      <Select531AlunoDialog
        open={selectPTTPOpen}
        onOpenChange={setSelectPTTPOpen}
        title="Escolha o aluno para prescrever Power to the People"
        onSelect={(a) => setEditorPTTP({ alunoId: a.id, alunoNome: a.nome })}
      />
      <Select531AlunoDialog
        open={selectPTTP2Open}
        onOpenChange={setSelectPTTP2Open}
        title="Escolha o aluno para prescrever Power to the People 2.0"
        onSelect={(a) => setEditorPTTP2({ alunoId: a.id, alunoNome: a.nome })}
      />
      <Select531AlunoDialog
        open={selectFoolproofOpen}
        onOpenChange={setSelectFoolproofOpen}
        title="Escolha o aluno para prescrever Foolproof"
        onSelect={(a) => setEditorFoolproof({ alunoId: a.id, alunoNome: a.nome })}
      />
      <Select531AlunoDialog
        open={selectEasyStrengthOpen}
        onOpenChange={setSelectEasyStrengthOpen}
        title="Escolha o aluno para prescrever Easy Strength"
        onSelect={(a) => setEditorEasyStrength({ alunoId: a.id, alunoNome: a.nome })}
      />
      <Select531AlunoDialog
        open={selectMileDeep1RMOpen}
        onOpenChange={setSelectMileDeep1RMOpen}
        title={`Escolha o aluno para prescrever ${MILEDEEP1RM_LABEL}`}
        onSelect={(a) => setEditorMileDeep1RM({ alunoId: a.id, alunoNome: a.nome })}
      />
      <Select531AlunoDialog
        open={selectMileDeep5RMOpen}
        onOpenChange={setSelectMileDeep5RMOpen}
        title={`Escolha o aluno para prescrever ${MILEDEEP5RM_LABEL}`}
        onSelect={(a) => setEditorMileDeep5RM({ alunoId: a.id, alunoNome: a.nome })}
      />
      <Select531AlunoDialog
        open={!!pendingTemplate}
        onOpenChange={(o) => { if (!o) setPendingTemplate(null); }}
        title={pendingTemplate ? `Escolha o aluno — ${pendingTemplate.fase}` : "Escolha o aluno"}
        allowSkip={canEdit}
        onSkip={() => {
          const t = pendingTemplate;
          setPendingTemplate(null);
          setAlunoCtx(null);
          if (t) abrirTemplate(t);
        }}
        onSelect={(a) => {
          const t = pendingTemplate;
          setPendingTemplate(null);
          setAlunoCtx({ id: a.id, nome: a.nome });
          if (t) abrirTemplate(t);
        }}
      />
    </div>
  );
}
