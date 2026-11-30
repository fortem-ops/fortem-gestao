import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import type { WorkoutExercise } from "@/components/student/workout/workoutTemplates";
import { Activity, ExternalLink, PlayCircle } from "lucide-react";
import { isYouTubeUrl, getYouTubeEmbedUrl } from "@/lib/youtube";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  isWendler531,
  computeWave,
  trainingMax,
  acessorioKg,
  roundToNearest2_5,
  LEVANTAMENTO_EXERCICIO_BASE,
  type Wendler531Conteudo,
} from "@/lib/wendler531";
import {
  isXFabContent,
  XFAB_LEV_BASE,
  XFAB_PARES,
  XFAB_TREINOS,
  type XFabConteudo,
  type XFabTreinoOrdem,
} from "@/lib/xfab";
import {
  isPTTPContent,
  alvoPTTP,
  PTTP_LABEL,
  PTTP_LEV_BASE,
  type PTTPConteudo,
} from "@/lib/pttp";
import {
  isPTTP2Content,
  alvoPTTP2,
  PTTP2_LABEL,
  PTTP2_LEV_BASE,
  PTTP2_FASE_ESQUEMA,
  type PTTP2Conteudo,
} from "@/lib/pttp2";
import {
  isFoolproofContent,
  alvoFP,
  alvoHipertrofiaFP,
  cicloConcluidoFP,
  FOOLPROOF_LABEL,
  FP_LEV_BASE,
  FP_FASE_ESQUEMA,
  fpSlots,
  fpAuxiliaresDoSlot,
  fpLevantamentosDoSlot,
  type FoolproofConteudo,
} from "@/lib/foolproof";
import {
  isEasyStrengthContent,
  EASY_STRENGTH_LABEL,
  ES_LEV_BASE,
  ES_NIVEL_LABEL,
  ES_NIVEIS,
  ES_TOTAL_SEMANAS,
  esSlots,
  kgES,
  planoES,
  type EasyStrengthConteudo,
} from "@/lib/easyStrength";
import {
  isMileDeep1RMContent,
  MD1_FAIXAS,
  MILEDEEP1RM_LABEL,
  levantamentosDoParMD1,
  planoMD1,
  type MileDeep1RMConteudo,
} from "@/lib/mileDeep1RM";
import {
  isMileDeep5RMContent,
  MD5_FAIXAS,
  MILEDEEP5RM_LABEL,
  planoMD5,
  type MileDeep5RMConteudo,
} from "@/lib/mileDeep5RM";
import {
  MD_LEV_BASE,
  MD_TOTAL_SEMANAS,
  tabelaMD,
  type MDAuxiliar,
  type MDBlocoId,
  type MDFaixas,
  type MDPlanoSemana,
} from "@/lib/mileDeepShared";

import {
  isM102,
  slotStatus,
  testSession,
  rmForLevantamento,
  kgFor,
  pairOf,
  M102_SLOT_LEVANTAMENTOS,
  M102_LEV_BASE,
  type M102Conteudo,
  type M102Slot,
} from "@/lib/m102";
import {
  isPlanStrong50,
  statusLevantamento,
  totalSessoes,
  PS_LEV_LABEL,
  PS_LEV_BASE,
  PS_FASE_LABEL,
  type PlanStrong50Conteudo,
} from "@/lib/planStrong";

interface WorkoutData {
  aquecimento: WorkoutExercise[];
  treinos: { nome: string; exercicios: WorkoutExercise[] }[];
}

interface TreinoRow {
  id: string;
  descricao: string;
  versao: number;
  status: string;
  conteudo: Json | null;
  aluno_id: string;
  created_at: string;
  template_fase: string | null;
}

interface AlunoRow {
  id: string;
  nome: string;
}

const WARMUP_LABELS: Record<string, { label: string; tone: string }> = {
  LIB: { label: "LIBERAÇÃO", tone: "bg-red-600 text-white" },
  MOB: { label: "MOBILIDADE", tone: "bg-zinc-900 text-white" },
  ATI: { label: "ATIVAÇÃO", tone: "bg-zinc-300 text-zinc-900" },
};

/**
 * Public, read-only workout view — no authentication required.
 * Reached via QR code printed in the workout PDF so students can watch
 * the exercise videos on their phones during training.
 */
export default function PublicWorkout() {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [treino, setTreino] = useState<TreinoRow | null>(null);
  const [aluno, setAluno] = useState<AlunoRow | null>(null);
  const [videoOpen, setVideoOpen] = useState<{ url: string; title: string } | null>(null);

  useEffect(() => {
    document.title = "Treino — Fortem";
  }, []);

  useEffect(() => {
    let cancelled = false;
    if (!id) {
      setError("Treino não encontrado.");
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const { data: t, error: tErr } = await supabase
          .from("treinos")
          .select("id, descricao, versao, status, conteudo, aluno_id, created_at, template_fase")
          .eq("id", id)
          .maybeSingle();
        if (tErr) throw tErr;
        if (!t) {
          if (!cancelled) {
            setError("Treino não encontrado ou não está mais disponível.");
            setLoading(false);
          }
          return;
        }
        const { data: a } = await supabase
          .from("alunos")
          .select("id, nome")
          .eq("id", t.aluno_id)
          .maybeSingle();
        if (cancelled) return;
        setTreino(t as TreinoRow);
        setAluno((a as AlunoRow) || null);
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Erro ao carregar.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const is531 =
    treino?.template_fase === "5-3-1" || isWendler531(treino?.conteudo ?? null);
  const isM102Treino =
    treino?.template_fase === "M102" || isM102(treino?.conteudo ?? null);
  const isPSTreino =
    treino?.template_fase === "Plan Strong 50" || isPlanStrong50(treino?.conteudo ?? null);
  const isXFabTreino =
    treino?.template_fase === "X-FAB Hipertrofia" || isXFabContent(treino?.conteudo ?? null);
  const isFoolproofTreino =
    treino?.template_fase === FOOLPROOF_LABEL || isFoolproofContent(treino?.conteudo ?? null);
  const isEasyStrengthTreino =
    treino?.template_fase === EASY_STRENGTH_LABEL ||
    isEasyStrengthContent(treino?.conteudo ?? null);
  const isMileDeep1RMTreino =
    treino?.template_fase === MILEDEEP1RM_LABEL ||
    isMileDeep1RMContent(treino?.conteudo ?? null);
  const isMileDeep5RMTreino =
    treino?.template_fase === MILEDEEP5RM_LABEL ||
    isMileDeep5RMContent(treino?.conteudo ?? null);
  const isPTTP2Treino =
    treino?.template_fase === PTTP2_LABEL || isPTTP2Content(treino?.conteudo ?? null);
  const isPTTPTreino =
    !isPTTP2Treino &&
    (treino?.template_fase === PTTP_LABEL || isPTTPContent(treino?.conteudo ?? null));

  const data = useMemo<WorkoutData | null>(() => {
    if (
      !treino?.conteudo ||
      is531 ||
      isM102Treino ||
      isPSTreino ||
      isXFabTreino ||
      isPTTPTreino ||
      isPTTP2Treino ||
      isFoolproofTreino ||
      isEasyStrengthTreino ||
      isMileDeep1RMTreino ||
      isMileDeep5RMTreino
    )
      return null;
    return treino.conteudo as unknown as WorkoutData;
  }, [treino, is531, isM102Treino, isPSTreino, isXFabTreino, isPTTPTreino, isPTTP2Treino, isFoolproofTreino, isEasyStrengthTreino, isMileDeep1RMTreino, isMileDeep5RMTreino]);

  const mileDeep1RMData = useMemo<MileDeep1RMConteudo | null>(() => {
    if (!treino?.conteudo || !isMileDeep1RMTreino) return null;
    return treino.conteudo as unknown as MileDeep1RMConteudo;
  }, [treino, isMileDeep1RMTreino]);

  const mileDeep5RMData = useMemo<MileDeep5RMConteudo | null>(() => {
    if (!treino?.conteudo || !isMileDeep5RMTreino) return null;
    return treino.conteudo as unknown as MileDeep5RMConteudo;
  }, [treino, isMileDeep5RMTreino]);


  const xfabData = useMemo<XFabConteudo | null>(() => {
    if (!treino?.conteudo || !isXFabTreino) return null;
    return treino.conteudo as unknown as XFabConteudo;
  }, [treino, isXFabTreino]);

  const pttpData = useMemo<PTTPConteudo | null>(() => {
    if (!treino?.conteudo || !isPTTPTreino) return null;
    return treino.conteudo as unknown as PTTPConteudo;
  }, [treino, isPTTPTreino]);

  const pttp2Data = useMemo<PTTP2Conteudo | null>(() => {
    if (!treino?.conteudo || !isPTTP2Treino) return null;
    return treino.conteudo as unknown as PTTP2Conteudo;
  }, [treino, isPTTP2Treino]);


  const foolproofData = useMemo<FoolproofConteudo | null>(() => {
    if (!treino?.conteudo || !isFoolproofTreino) return null;
    return treino.conteudo as unknown as FoolproofConteudo;
  }, [treino, isFoolproofTreino]);

  const easyStrengthData = useMemo<EasyStrengthConteudo | null>(() => {
    if (!treino?.conteudo || !isEasyStrengthTreino) return null;
    return treino.conteudo as unknown as EasyStrengthConteudo;
  }, [treino, isEasyStrengthTreino]);

  const wendlerData = useMemo<Wendler531Conteudo | null>(() => {
    if (!treino?.conteudo || !is531) return null;
    return treino.conteudo as unknown as Wendler531Conteudo;
  }, [treino, is531]);

  const m102Data = useMemo<M102Conteudo | null>(() => {
    if (!treino?.conteudo || !isM102Treino) return null;
    return treino.conteudo as unknown as M102Conteudo;
  }, [treino, isM102Treino]);

  const psData = useMemo<PlanStrong50Conteudo | null>(() => {
    if (!treino?.conteudo || !isPSTreino) return null;
    return treino.conteudo as unknown as PlanStrong50Conteudo;
  }, [treino, isPSTreino]);

  const openVideo = (url: string, title: string) => {
    if (isYouTubeUrl(url)) {
      setVideoOpen({ url, title });
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-4 space-y-4 max-w-2xl mx-auto">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (
    error ||
    !treino ||
    (!data && !wendlerData && !m102Data && !psData && !xfabData && !pttpData && !pttp2Data && !foolproofData && !easyStrengthData && !mileDeep1RMData && !mileDeep5RMData)
  ) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="text-center space-y-3 max-w-sm">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-muted flex items-center justify-center">
            <Activity className="w-6 h-6 text-muted-foreground" />
          </div>
          <h1 className="text-lg font-heading font-semibold">Treino indisponível</h1>
          <p className="text-sm text-muted-foreground">{error || "Não foi possível carregar este treino."}</p>
        </div>
      </div>
    );
  }

  if (wendlerData) {
    return (
      <Wendler531Public
        treino={treino}
        aluno={aluno}
        data={wendlerData}
      />
    );
  }

  if (m102Data) {
    return <M102Public treino={treino} aluno={aluno} data={m102Data} />;
  }

  if (psData) {
    return <PlanStrongPublic treino={treino} aluno={aluno} data={psData} />;
  }

  if (xfabData) {
    return <XFabPublic treino={treino} aluno={aluno} data={xfabData} />;
  }

  if (foolproofData) {
    return <FoolproofPublic treino={treino} aluno={aluno} data={foolproofData} />;
  }

  if (easyStrengthData) {
    return <EasyStrengthPublic treino={treino} aluno={aluno} data={easyStrengthData} />;
  }

  if (mileDeep1RMData) {
    return (
      <MileDeepPublic
        treino={treino}
        aluno={aluno}
        titulo={MILEDEEP1RM_LABEL}
        refLabel="1RM"
        aquecimento={mileDeep1RMData.aquecimento}
        sessoes={mileDeep1RMData.pares.map((par, i) => ({
          slot: par.slot,
          titulo: `Treino ${i + 1} · Par ${i + 1}`,
          ordem: par.ordem,
          faixas: MD1_FAIXAS,
          plano: planoMD1(par, 1),
          auxiliares: par.auxiliares,
          levantamentos: levantamentosDoParMD1(par).map((l) => ({
            nome: l.levantamento,
            rm: l.rm1,
          })),
        }))}
      />
    );
  }

  if (mileDeep5RMData) {
    return (
      <MileDeepPublic
        treino={treino}
        aluno={aluno}
        titulo={MILEDEEP5RM_LABEL}
        refLabel="5RM"
        aquecimento={mileDeep5RMData.aquecimento}
        sessoes={mileDeep5RMData.sessoes.map((s, i) => ({
          slot: s.slot,
          titulo: `Treino ${i + 1} · ${s.levantamento}`,
          ordem: s.ordem,
          faixas: MD5_FAIXAS,
          plano: planoMD5(s, 1),
          auxiliares: s.auxiliares,
          levantamentos: [{ nome: s.levantamento, rm: s.rm5 }],
        }))}
      />
    );
  }

  if (pttp2Data) {
    return <PTTP2Public treino={treino} aluno={aluno} data={pttp2Data} />;
  }

  if (pttpData) {
    return <PTTPPublic treino={treino} aluno={aluno} data={pttpData} />;
  }


  // Group warm-up by category
  const warmupBlocks = (["LIB", "MOB", "ATI"] as const)
    .map((key) => ({
      key,
      ...WARMUP_LABELS[key],
      items: data!.aquecimento.filter((ex) => ex.categoria === key),
    }))
    .filter((b) => b.items.length > 0);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="font-heading font-bold text-sm leading-tight truncate">
                {treino.descricao || "Treino"}
              </h1>
              {aluno && (
                <p className="text-[11px] text-muted-foreground truncate">
                  {aluno.nome} • v{treino.versao}
                </p>
              )}
            </div>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground shrink-0">
            Somente leitura
          </span>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-4 space-y-6 pb-12">
        {/* Aquecimento */}
        {warmupBlocks.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-primary">
              Aquecimento
            </h2>
            {warmupBlocks.map((bloco) => (
              <div key={bloco.key} className="rounded-xl border border-border overflow-hidden">
                <div className={`px-3 py-2 ${bloco.tone} flex items-center gap-2`}>
                  <span className="text-[10px] font-bold tracking-wider">{bloco.key}</span>
                  <span className="text-[11px] font-semibold opacity-90">{bloco.label}</span>
                </div>
                <ul className="divide-y divide-border">
                  {bloco.items.map((ex, idx) => (
                    <li key={idx} className="px-3 py-2.5 flex items-start gap-3">
                      <span className="text-[11px] text-muted-foreground tabular-nums w-5 pt-0.5">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium leading-snug">{ex.exercicio}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {ex.repeticoes}
                          {ex.dias && ex.dias.length > 0 && (
                            <span className="ml-2">• {ex.dias.join(", ")}</span>
                          )}
                        </p>
                      </div>
                      {ex.video_url && (
                        <button
                          onClick={() => openVideo(ex.video_url!, ex.exercicio)}
                          className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-primary/10 text-primary text-[11px] font-medium hover:bg-primary/20 transition-colors"
                          aria-label={`Ver vídeo de ${ex.exercicio}`}
                        >
                          <PlayCircle className="w-3.5 h-3.5" />
                          Vídeo
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )}

        {/* Treinos de força */}
        {data!.treinos.map((tr, tIdx) => {
          const blocoA = tr.exercicios.slice(0, 2);
          const blocoB = tr.exercicios.slice(2, 5);
          const renderBloco = (label: string, items: WorkoutExercise[]) => (
            <div className="rounded-xl border border-border overflow-hidden">
              <div className="px-3 py-2 bg-muted flex items-center gap-2">
                <span className="text-[10px] font-bold tracking-wider text-foreground">
                  BLOCO {label}
                </span>
              </div>
              <ul className="divide-y divide-border">
                {items.map((ex, idx) => (
                  <li key={idx} className="px-3 py-2.5 flex items-start gap-3">
                    <span className="text-[11px] text-muted-foreground tabular-nums w-5 pt-0.5">
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-accent/50 text-accent-foreground">
                          {ex.categoria}
                        </span>
                        <p className="text-sm font-medium leading-snug">{ex.exercicio}</p>
                      </div>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        {ex.series} séries × {ex.repeticoes}
                        {ex.kg && <span className="ml-2">• {ex.kg} kg</span>}
                      </p>
                    </div>
                    {ex.video_url && (
                      <button
                        onClick={() => openVideo(ex.video_url!, ex.exercicio)}
                        className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-primary/10 text-primary text-[11px] font-medium hover:bg-primary/20 transition-colors"
                        aria-label={`Ver vídeo de ${ex.exercicio}`}
                      >
                        <PlayCircle className="w-3.5 h-3.5" />
                        Vídeo
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          );
          return (
            <section key={tIdx} className="space-y-3">
              <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-destructive">
                {tr.nome} — Força
              </h2>
              {blocoA.length > 0 && renderBloco("A", blocoA)}
              {blocoB.length > 0 && renderBloco("B", blocoB)}
            </section>
          );
        })}

        <footer className="pt-4 text-center">
          <p className="text-[10px] text-muted-foreground">
            Fortem Gestão Técnica • Visualização do aluno
          </p>
        </footer>
      </main>

      {/* YouTube modal */}
      <Dialog open={videoOpen !== null} onOpenChange={(o) => !o && setVideoOpen(null)}>
        <DialogContent className="max-w-2xl p-0 overflow-hidden">
          <DialogHeader className="p-4 pb-2">
            <DialogTitle className="text-sm">{videoOpen?.title}</DialogTitle>
          </DialogHeader>
          {videoOpen && (
            <div className="aspect-video w-full bg-black">
              <iframe
                src={getYouTubeEmbedUrl(videoOpen.url) || videoOpen.url}
                title={videoOpen.title}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}
          {videoOpen && (
            <div className="p-3 border-t border-border">
              <a
                href={videoOpen.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
              >
                <ExternalLink className="w-3 h-3" /> Abrir no YouTube
              </a>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Layout dedicado 5-3-1 (Wendler) — 4 semanas × N dias
// ─────────────────────────────────────────────────────────────

function Wendler531Public({
  treino,
  aluno,
  data,
}: {
  treino: TreinoRow;
  aluno: AlunoRow | null;
  data: Wendler531Conteudo;
}) {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="font-heading font-bold text-sm leading-tight truncate">
                5-3-1 · {treino.descricao || "Prescrição"}
              </h1>
              {aluno && (
                <p className="text-[11px] text-muted-foreground truncate">
                  {aluno.nome} · v{treino.versao} · TM {data.percentual_training_max}%
                </p>
              )}
            </div>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground shrink-0">
            Somente leitura
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-6 pb-12">
        {/* Aquecimento global */}
        {data.aquecimento && (["LIB", "MOB", "ATI", "PREV"] as const).some(
          (k) => (data.aquecimento?.[k]?.length ?? 0) > 0,
        ) && (
          <section className="space-y-2">
            <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-primary">
              AQUECIMENTO
            </h2>
            <div className="rounded-xl border border-border overflow-hidden divide-y divide-border">
              {(["LIB", "MOB", "ATI", "PREV"] as const).map((k) => {
                const items = data.aquecimento?.[k] ?? [];
                if (!items.length) return null;
                return (
                  <div key={k} className="px-3 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      {k}
                    </p>
                    <ul className="space-y-0.5">
                      {items.map((ex, i) => (
                        <li key={i} className="text-xs flex items-center justify-between gap-2">
                          <span className="truncate">{ex.exercicio || "—"}</span>
                          <span className="flex items-center gap-2 shrink-0">
                            <span className="text-muted-foreground tabular-nums">{ex.repeticoes}</span>
                            {ex.video_url && (
                              <a
                                href={ex.video_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary"
                              >
                                <PlayCircle className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {data.dias.map((dia) => {
          const nomeDia = dia.levantamentos.map((l) => l.levantamento).join(" + ") || "—";
          return (
            <section key={dia.ordem} className="space-y-3">
              <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-destructive">
                TREINO {dia.ordem} — {nomeDia}
              </h2>

              {/* Levantamentos principais */}
              {dia.levantamentos.map((lev) => {
                const wave = computeWave(lev.rm_1, data.percentual_training_max);
                const tm = roundToNearest2_5(
                  trainingMax(lev.rm_1, data.percentual_training_max),
                );
                return (
                  <div
                    key={lev.levantamento}
                    className="rounded-xl border border-border overflow-hidden"
                  >
                    <div className="px-3 py-2 bg-muted flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[11px] font-bold tracking-wider text-foreground shrink-0">
                          {lev.levantamento.toUpperCase()}
                        </span>
                        <span className="text-[11px] text-muted-foreground truncate">
                          {LEVANTAMENTO_EXERCICIO_BASE[lev.levantamento].nome}
                        </span>
                        {LEVANTAMENTO_EXERCICIO_BASE[lev.levantamento].video_url && (
                          <a
                            href={LEVANTAMENTO_EXERCICIO_BASE[lev.levantamento].video_url!}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary shrink-0"
                          >
                            <PlayCircle className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                      <span className="text-[10px] text-muted-foreground tabular-nums shrink-0">
                        1RM {lev.rm_1}kg · TM {tm}kg
                      </span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-border">
                      {wave.map((sem) => (
                        <div key={sem.semana} className="p-2">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                            Semana {sem.semana}
                            {sem.semana === 4 && " · Deload"}
                          </p>
                          <ul className="space-y-0.5">
                            {sem.series.map((s, i) => (
                              <li
                                key={i}
                                className={`text-[11px] tabular-nums flex justify-between ${
                                  s.tipo === "aquecimento"
                                    ? "text-muted-foreground"
                                    : "font-semibold"
                                }`}
                              >
                                <span>{s.reps} × {s.pct}%</span>
                                <span>{s.kg}kg</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}

              {/* Acessórios */}
              {dia.acessorios.length > 0 && (
                <div className="rounded-xl border border-border overflow-hidden">
                  <div className="px-3 py-2 bg-accent/50 text-[11px] font-bold tracking-wider text-accent-foreground">
                    ACESSÓRIOS
                  </div>
                  <div className="divide-y divide-border">
                    <div className="grid grid-cols-[1fr_1fr_40px_80px_50px_60px] gap-2 px-3 py-1.5 text-[10px] uppercase text-muted-foreground">
                      <span>Vinc.</span>
                      <span>Exercício</span>
                      <span className="text-center">Sem</span>
                      <span className="text-center">Séries×Reps</span>
                      <span className="text-right">%</span>
                      <span className="text-right">Kg</span>
                    </div>
                    {dia.acessorios.flatMap((acc, idx) => {
                      const rmVinc =
                        dia.levantamentos.find((l) => l.levantamento === acc.vinculado_a)?.rm_1 ?? 0;
                      return acc.semanas.map((s) => (
                        <div
                          key={`${idx}-${s.semana}`}
                          className="grid grid-cols-[1fr_1fr_40px_80px_50px_60px] gap-2 px-3 py-1.5 text-xs tabular-nums items-center"
                        >
                          <span className="text-muted-foreground truncate">{acc.vinculado_a}</span>
                          <span className="truncate flex items-center gap-1">
                            {acc.exercicio || "—"}
                            {acc.video_url && (
                              <a href={acc.video_url} target="_blank" rel="noopener noreferrer" className="text-primary">
                                <PlayCircle className="w-3 h-3" />
                              </a>
                            )}
                          </span>
                          <span className="text-center">{s.semana}</span>
                          <span className="text-center">{s.series}×{s.reps}</span>
                          <span className="text-right">{s.percentual}%</span>
                          <span className="text-right font-semibold">
                            {acessorioKg(rmVinc, data.percentual_training_max, s.percentual)}kg
                          </span>
                        </div>
                      ));
                    })}
                  </div>
                </div>
              )}

              {/* Auxiliares */}
              {dia.auxiliares.length > 0 && (
                <div className="rounded-xl border border-border overflow-hidden">
                  <div className="px-3 py-2 bg-muted/60 text-[11px] font-bold tracking-wider text-foreground">
                    AUXILIARES
                  </div>
                  <div className="divide-y divide-border">
                    <div className="grid grid-cols-[1fr_80px_80px_80px] gap-2 px-3 py-1.5 text-[10px] uppercase text-muted-foreground">
                      <span>Exercício</span>
                      <span className="text-center">Séries</span>
                      <span className="text-center">Reps</span>
                      <span className="text-right">Kg</span>
                    </div>
                    {dia.auxiliares.map((aux, i) => (
                      <div
                        key={i}
                        className="grid grid-cols-[1fr_80px_80px_80px] gap-2 px-3 py-1.5 text-xs tabular-nums items-center"
                      >
                        <span className="truncate flex items-center gap-1">
                          {aux.exercicio || "—"}
                          {aux.video_url && (
                            <a href={aux.video_url} target="_blank" rel="noopener noreferrer" className="text-primary">
                              <PlayCircle className="w-3 h-3" />
                            </a>
                          )}
                        </span>
                        <span className="text-center">{aux.series}</span>
                        <span className="text-center">{aux.reps}</span>
                        <span className="text-right">{aux.kg || "—"}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          );
        })}

        <footer className="pt-4 text-center">
          <p className="text-[10px] text-muted-foreground">
            Fortem Gestão Técnica · 5-3-1 (Wendler) · Onda de 4 semanas
          </p>
        </footer>
      </main>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// M102 · visão pública somente leitura
// ─────────────────────────────────────────────────────────────

function M102Public({
  treino,
  aluno,
  data,
}: {
  treino: TreinoRow;
  aluno: AlunoRow | null;
  data: M102Conteudo;
}) {
  const slots: M102Slot[] = ["T1", "T2", "T3", "T4"];
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="font-heading font-bold text-sm leading-tight truncate">
                M102 · {treino.descricao || "Prescrição"}
              </h1>
              {aluno && (
                <p className="text-[11px] text-muted-foreground truncate">
                  {aluno.nome} · v{treino.versao} · % Inicial {data.percentualInicial}%
                </p>
              )}
            </div>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground shrink-0">
            Somente leitura
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-6 pb-12">
        <section className="rounded-xl border border-border p-4">
          <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-primary mb-2">
            1RM de referência
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div><span className="text-muted-foreground">Terra:</span> <span className="font-semibold tabular-nums">{data.rm.terra} kg</span></div>
            <div><span className="text-muted-foreground">Agach.:</span> <span className="font-semibold tabular-nums">{data.rm.agachamento} kg</span></div>
            <div><span className="text-muted-foreground">Remada:</span> <span className="font-semibold tabular-nums">{data.rm.remada} kg</span></div>
            <div><span className="text-muted-foreground">Supino:</span> <span className="font-semibold tabular-nums">{data.rm.supino} kg</span></div>
          </div>
          <p className="text-[11px] text-muted-foreground mt-3 italic">
            A prescrição de cada sessão (tier, %, reps, kg) é calculada ao vivo no portal do aluno conforme as sessões concluídas.
          </p>
        </section>

        {data.aquecimento && (["LIB", "MOB", "ATI", "PREV"] as const).some(
          (k) => (data.aquecimento?.[k]?.length ?? 0) > 0,
        ) && (
          <section className="rounded-xl border border-border overflow-hidden">
            <div className="px-3 py-2 bg-muted/60">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Aquecimento
              </p>
            </div>
            <div className="p-3 space-y-2">
              {(["LIB", "MOB", "ATI", "PREV"] as const).map((k) => {
                const items = data.aquecimento?.[k] ?? [];
                if (!items.length) return null;
                return (
                  <div key={k}>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      {k}
                    </p>
                    <ul className="space-y-1">
                      {items.map((ex, i) => (
                        <li key={i} className="flex justify-between items-center text-xs border-l-2 border-primary/40 pl-2">
                          <span className="truncate">{ex.exercicio || "—"}</span>
                          <span className="text-muted-foreground tabular-nums">{ex.repeticoes}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {slots.map((slot) => {
          const lifts = M102_SLOT_LEVANTAMENTOS[slot];
          const treinoDia = data.treinos.find((t) => `T${t.ordem}` === slot);
          return (
            <section key={slot} className="rounded-xl border border-border overflow-hidden">
              <div className="px-3 py-2 bg-muted/60">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  {slot} · Treino
                </p>
                <p className="text-sm font-semibold">
                  {lifts.map((l) => l.levantamento).join(" + ")}
                </p>
              </div>
              <div className="p-3 space-y-2 text-xs">
                {lifts.map(({ levantamento }) => {
                  const rm = rmForLevantamento(data.rm, levantamento);
                  const base = M102_LEV_BASE[levantamento];
                  return (
                    <div key={levantamento} className="flex justify-between items-center border-l-2 border-primary/50 pl-2">
                      <span className="truncate"><span className="font-semibold">{levantamento}</span> <span className="text-muted-foreground">· {base.nome}</span></span>
                      <span className="text-muted-foreground tabular-nums">1RM {rm} kg</span>
                    </div>
                  );
                })}
                {treinoDia && treinoDia.acessorios.length > 0 && (
                  <div className="pt-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      Acessórios
                    </p>
                    <ul className="space-y-1">
                      {treinoDia.acessorios.map((acc, i) => (
                        <li key={i} className="flex justify-between border-l-2 border-primary/30 pl-2 gap-2">
                          <span className="truncate">{acc.exercicio || "—"} <span className="text-muted-foreground">· {acc.series} × {acc.reps}</span></span>
                          <span className="tabular-nums">{acc.kg || "—"}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// X-FAB Hipertrofia · visão pública somente leitura
// ─────────────────────────────────────────────────────────────

function XFabPublic({
  treino,
  aluno,
  data,
}: {
  treino: TreinoRow;
  aluno: AlunoRow | null;
  data: XFabConteudo;
}) {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="font-heading font-bold text-sm leading-tight truncate">
                X-FAB Hipertrofia · {treino.descricao || "Prescrição"}
              </h1>
              {aluno && (
                <p className="text-[11px] text-muted-foreground truncate">
                  {aluno.nome} · v{treino.versao} · 3 treinos/semana
                </p>
              )}
            </div>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground shrink-0">
            Somente leitura
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-6 pb-12">
        <section className="rounded-xl border border-border p-4">
          <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-primary mb-2">
            1RM de referência
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div><span className="text-muted-foreground">Terra:</span> <span className="font-semibold tabular-nums">{data.rm.terra} kg</span></div>
            <div><span className="text-muted-foreground">Press:</span> <span className="font-semibold tabular-nums">{data.rm.press} kg</span></div>
            <div><span className="text-muted-foreground">Agach.:</span> <span className="font-semibold tabular-nums">{data.rm.agachamento} kg</span></div>
            <div><span className="text-muted-foreground">Supino:</span> <span className="font-semibold tabular-nums">{data.rm.supino} kg</span></div>
          </div>
          <p className="text-[11px] text-muted-foreground mt-3 italic">
            A sessão de cada par (1 a 12) é calculada ao vivo no portal do aluno conforme as sessões concluídas.
          </p>
        </section>

        {data.aquecimento && (["LIB", "MOB", "ATI", "PREV"] as const).some(
          (k) => (data.aquecimento?.[k]?.length ?? 0) > 0,
        ) && (
          <section className="rounded-xl border border-border overflow-hidden">
            <div className="px-3 py-2 bg-muted/60">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Aquecimento
              </p>
            </div>
            <div className="p-3 space-y-2">
              {(["LIB", "MOB", "ATI", "PREV"] as const).map((k) => {
                const items = data.aquecimento?.[k] ?? [];
                if (!items.length) return null;
                return (
                  <div key={k}>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      {k}
                    </p>
                    <ul className="space-y-1">
                      {items.map((ex, i) => (
                        <li key={i} className="flex justify-between items-center text-xs border-l-2 border-primary/40 pl-2">
                          <span className="truncate">{ex.exercicio || "—"}</span>
                          <span className="text-muted-foreground tabular-nums">{ex.repeticoes}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {([1, 2, 3] as XFabTreinoOrdem[]).map((ordem) => {
          const estrutura = XFAB_TREINOS[ordem];
          const treinoDia = data.treinos?.find((t) => t.ordem === ordem);
          return (
            <section key={ordem} className="rounded-xl border border-border overflow-hidden">
              <div className="px-3 py-2 bg-muted/60">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  T{ordem} · Treino
                </p>
                <p className="text-sm font-semibold">
                  {estrutura.pares
                    .map((par) => XFAB_PARES[par].map((l) => XFAB_LEV_BASE[l].label).join(" + "))
                    .join(" | ")}
                </p>
              </div>
              <div className="p-3 space-y-2 text-xs">
                {estrutura.pares.map((par, bi) => (
                  <div key={par}>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      Bloco {bi + 1} · Par {par}
                    </p>
                    <ul className="space-y-1">
                      {XFAB_PARES[par].map((lev) => {
                        const base = XFAB_LEV_BASE[lev];
                        return (
                          <li key={lev} className="flex justify-between items-center border-l-2 border-primary/50 pl-2 gap-2">
                            <span className="truncate">
                              <span className="font-semibold">{base.label}</span>{" "}
                              <span className="text-muted-foreground">· {base.nome}</span>
                            </span>
                            <span className="text-muted-foreground tabular-nums shrink-0">
                              {base.comRM1 ? `1RM ${rmXFabLabel(data, lev)} kg` : "alvo em RM"}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
                {(treinoDia?.blocosAuxiliares ?? []).map((bloco, bi) => (
                  <div key={bi} className="pt-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      Bloco {bi + 3} · Auxiliares
                    </p>
                    <ul className="space-y-1">
                      {bloco.map((ex, ei) => (
                        <li key={ei} className="flex justify-between border-l-2 border-primary/30 pl-2 gap-2">
                          <span className="truncate">
                            <span className="font-semibold">{ex.categoria}</span>{" "}
                            <span className="text-muted-foreground">· {ex.exercicio || "—"}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}

function rmXFabLabel(data: XFabConteudo, lev: keyof typeof XFAB_LEV_BASE): number {
  switch (lev) {
    case "Terra": return data.rm.terra;
    case "Press": return data.rm.press;
    case "Agachamento": return data.rm.agachamento;
    case "Supino": return data.rm.supino;
    default: return 0;
  }
}

// ─────────────────────────────────────────────────────────────
// Power to the People · visão pública somente leitura
// ─────────────────────────────────────────────────────────────

function PTTPPublic({
  treino,
  aluno,
  data,
}: {
  treino: TreinoRow;
  aluno: AlunoRow | null;
  data: PTTPConteudo;
}) {
  const blocosAq = Object.keys(data.aquecimento ?? {});
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="font-heading font-bold text-sm leading-tight truncate">
                {PTTP_LABEL} · {treino.descricao || "Prescrição"}
              </h1>
              {aluno && (
                <p className="text-[11px] text-muted-foreground truncate">
                  {aluno.nome} · v{treino.versao} · {data.frequencia} treinos/semana
                </p>
              )}
            </div>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground shrink-0">
            Somente leitura
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-6 pb-12">
        <section className="rounded-xl border border-border p-4 space-y-3">
          <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-primary">
            Levantamentos centrais
          </h2>
          {data.levantamentos.map((lev) => {
            const base = PTTP_LEV_BASE[lev.levantamento];
            const alvo = alvoPTTP(lev);
            return (
              <div key={lev.levantamento} className="text-sm">
                <div className="flex justify-between gap-2">
                  <span className="truncate">
                    <span className="font-semibold">{lev.levantamento}</span>{" "}
                    <span className="text-muted-foreground">· {base.nome}</span>
                  </span>
                  <span className="tabular-nums shrink-0">
                    {alvo.esquema} · {alvo.peso || "—"} kg
                    {lev.modo === "manutencao" && " (manutenção)"}
                  </span>
                </div>
                {lev.historico.length > 0 && (
                  <table className="w-full text-xs tabular-nums mt-2">
                    <thead>
                      <tr className="text-muted-foreground text-left">
                        <th className="py-1 pr-3 font-semibold">Sessão</th>
                        <th className="py-1 pr-3 font-semibold">Data</th>
                        <th className="py-1 pr-3 font-semibold">Peso</th>
                        <th className="py-1 font-semibold">Resultado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lev.historico.map((h, i) => (
                        <tr key={i} className="border-t border-border/50">
                          <td className="py-1 pr-3 font-semibold">TREINO #{i + 1}</td>
                          <td className="py-1 pr-3">{h.data}</td>
                          <td className="py-1 pr-3">{h.peso} kg</td>
                          <td className="py-1">{h.sucesso ? "✓" : "✗"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            );
          })}
        </section>

        {blocosAq.some((k) => (data.aquecimento?.[k]?.length ?? 0) > 0) && (
          <section className="rounded-xl border border-border overflow-hidden">
            <div className="px-3 py-2 bg-muted/60">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Aquecimento
              </p>
            </div>
            <div className="p-3 space-y-2">
              {blocosAq.map((k) => {
                const items = data.aquecimento?.[k] ?? [];
                if (!items.length) return null;
                return (
                  <div key={k}>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      {k}
                    </p>
                    <ul className="space-y-1">
                      {items.map((ex, i) => (
                        <li
                          key={i}
                          className="flex justify-between items-center text-xs border-l-2 border-primary/40 pl-2"
                        >
                          <span className="truncate">{ex.exercicio || "—"}</span>
                          <span className="text-muted-foreground tabular-nums">
                            {ex.repeticoes}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {data.treinos.map((tr) => (
          <section key={tr.ordem} className="rounded-xl border border-border overflow-hidden">
            <div className="px-3 py-2 bg-muted/60">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                T{tr.ordem} · Treino
              </p>
            </div>
            <div className="p-3 space-y-1 text-xs">
              {tr.auxiliares.map((aux, i) => (
                <div
                  key={i}
                  className="flex justify-between gap-2 border-l-2 border-primary/30 pl-2"
                >
                  <span className="truncate">
                    <span className="font-semibold">{aux.categoria}</span>{" "}
                    <span className="text-muted-foreground">· {aux.exercicio || "—"}</span>
                  </span>
                  <span className="tabular-nums text-muted-foreground shrink-0">
                    {aux.series}x{aux.reps}
                    {aux.kg ? ` · ${aux.kg} kg` : ""}
                  </span>
                </div>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Power to the People 2.0 · visão pública somente leitura
// ─────────────────────────────────────────────────────────────

function PTTP2Public({
  treino,
  aluno,
  data,
}: {
  treino: TreinoRow;
  aluno: AlunoRow | null;
  data: PTTP2Conteudo;
}) {
  const blocosAq = Object.keys(data.aquecimento ?? {});
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="font-heading font-bold text-sm leading-tight truncate">
                {PTTP2_LABEL} · {treino.descricao || "Prescrição"}
              </h1>
              {aluno && (
                <p className="text-[11px] text-muted-foreground truncate">
                  {aluno.nome} · v{treino.versao} · 3 treinos/semana
                </p>
              )}
            </div>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground shrink-0">
            Somente leitura
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-6 pb-12">
        <section className="rounded-xl border border-border p-4 space-y-3">
          <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-primary">
            Levantamentos
          </h2>
          {data.levantamentos.map((lev) => {
            const base = PTTP2_LEV_BASE[lev.levantamento];
            const alvo = alvoPTTP2(lev);
            return (
              <div key={lev.levantamento} className="text-sm">
                <div className="flex justify-between gap-2">
                  <span className="truncate">
                    <span className="font-semibold">{lev.levantamento}</span>{" "}
                    <span className="text-muted-foreground">· {base.nome}</span>
                  </span>
                  <span className="tabular-nums shrink-0">
                    {alvo.concluido
                      ? `Ciclo concluído — 1RM testado: ${lev.rm1Testado} kg`
                      : `${alvo.esquema} · ${alvo.peso || "—"} kg`}
                  </span>
                </div>
                {lev.historico.length > 0 && (
                  <table className="w-full text-xs tabular-nums mt-2">
                    <thead>
                      <tr className="text-muted-foreground text-left">
                        <th className="py-1 pr-3 font-semibold">Sessão</th>
                        <th className="py-1 pr-3 font-semibold">Data</th>
                        <th className="py-1 pr-3 font-semibold">Peso</th>
                        <th className="py-1 font-semibold">Fase</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lev.historico.map((h, i) => (
                        <tr key={i} className="border-t border-border/50">
                          <td className="py-1 pr-3 font-semibold">TREINO #{i + 1}</td>
                          <td className="py-1 pr-3">{h.data}</td>
                          <td className="py-1 pr-3">{h.peso} kg</td>
                          <td className="py-1">{PTTP2_FASE_ESQUEMA[h.fase]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            );
          })}
        </section>

        {blocosAq.some((k) => (data.aquecimento?.[k]?.length ?? 0) > 0) && (
          <section className="rounded-xl border border-border overflow-hidden">
            <div className="px-3 py-2 bg-muted/60">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Aquecimento
              </p>
            </div>
            <div className="p-3 space-y-2">
              {blocosAq.map((k) => {
                const items = data.aquecimento?.[k] ?? [];
                if (!items.length) return null;
                return (
                  <div key={k}>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      {k}
                    </p>
                    <ul className="space-y-1">
                      {items.map((ex, i) => (
                        <li
                          key={i}
                          className="flex justify-between items-center text-xs border-l-2 border-primary/40 pl-2"
                        >
                          <span className="truncate">{ex.exercicio || "—"}</span>
                          <span className="text-muted-foreground tabular-nums">
                            {ex.repeticoes}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {data.treinos.map((tr) => (
          <section key={tr.ordem} className="rounded-xl border border-border overflow-hidden">
            <div className="px-3 py-2 bg-muted/60">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                T{tr.ordem} · Treino
              </p>
            </div>
            <div className="p-3 space-y-1 text-xs">
              {tr.auxiliares.map((aux, i) => (
                <div
                  key={i}
                  className="flex justify-between gap-2 border-l-2 border-primary/30 pl-2"
                >
                  <span className="truncate">
                    <span className="font-semibold">{aux.categoria}</span>{" "}
                    <span className="text-muted-foreground">· {aux.exercicio || "—"}</span>
                  </span>
                  <span className="tabular-nums text-muted-foreground shrink-0">
                    {aux.series}x{aux.reps}
                    {aux.kg ? ` · ${aux.kg} kg` : ""}
                  </span>
                </div>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}




// ─────────────────────────────────────────────────────────────
// Plan Strong 50 · visão pública somente leitura
// ─────────────────────────────────────────────────────────────

function PlanStrongPublic({
  treino,
  aluno,
  data,
}: {
  treino: TreinoRow;
  aluno: AlunoRow | null;
  data: PlanStrong50Conteudo;
}) {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="font-heading font-bold text-sm leading-tight truncate">
                Plan Strong 50 · {treino.descricao || "Prescrição"}
              </h1>
              {aluno && (
                <p className="text-[11px] text-muted-foreground truncate">
                  {aluno.nome} · v{treino.versao} · {data.duracaoMeses}{" "}
                  {data.duracaoMeses === 1 ? "mês" : "meses"}
                </p>
              )}
            </div>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground shrink-0">
            Somente leitura
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-6 pb-12">
        {(["LIB", "MOB", "ATI", "PREV"] as const).some(
          (k) => (data.aquecimento?.[k]?.length ?? 0) > 0,
        ) && (
          <section className="rounded-xl border border-border p-4 space-y-2">
            <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-primary">
              Aquecimento
            </h2>
            {(["LIB", "MOB", "ATI", "PREV"] as const).map((k) => {
              const items = data.aquecimento?.[k] ?? [];
              if (!items.length) return null;
              return (
                <div key={k}>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                    {k}
                  </p>
                  <ul className="space-y-1">
                    {items.map((ex, i) => (
                      <li key={i} className="flex justify-between text-xs">
                        <span className="truncate">{ex.exercicio || "—"}</span>
                        <span className="text-muted-foreground tabular-nums">{ex.repeticoes}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </section>
        )}

        {data.levantamentos.map((lev) => {
          const st = statusLevantamento(lev, 0);
          const base = PS_LEV_BASE[lev.tipo];
          return (
            <section key={lev.tipo} className="rounded-xl border border-border p-4 space-y-2">
              <div className="flex items-baseline justify-between gap-2 flex-wrap">
                <h2 className="text-sm font-heading font-bold">{PS_LEV_LABEL[lev.tipo]}</h2>
                <span className="text-[11px] text-muted-foreground">
                  {base.nome} · 1RM {lev.rm1} kg · {totalSessoes(lev)} sessões
                </span>
              </div>
              {st.phase === "sessao" ? (
                <div className="space-y-1">
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    Primeira sessão · Mês {st.sessao.mesIdx + 1} ({PS_FASE_LABEL[st.sessao.fase]}) ·
                    Semana {st.sessao.semanaIdx + 1}
                  </p>
                  {st.sessao.zonas.map((z) => (
                    <div key={z.zona} className="flex justify-between text-xs">
                      <span className="font-medium">{z.label}</span>
                      <span className="tabular-nums text-muted-foreground">
                        {z.series} · <span className="text-foreground font-semibold">{z.kg} kg</span>
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic">
                  Sem volume configurado para este levantamento.
                </p>
              )}
            </section>
          );
        })}

        <footer className="pt-4 text-center">
          <p className="text-[10px] text-muted-foreground">
            Fortem Gestão Técnica · Plan Strong 50
          </p>
        </footer>
      </main>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Foolproof · visão pública somente leitura
// ─────────────────────────────────────────────────────────────

function FoolproofPublic({
  treino,
  aluno,
  data,
}: {
  treino: TreinoRow;
  aluno: AlunoRow | null;
  data: FoolproofConteudo;
}) {
  const blocosAq = Object.keys(data.aquecimento ?? {});
  const slots = fpSlots(data.diasTreinoSemana);
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="font-heading font-bold text-sm leading-tight truncate">
                {FOOLPROOF_LABEL} · {treino.descricao || "Prescrição"}
              </h1>
              {aluno && (
                <p className="text-[11px] text-muted-foreground truncate">
                  {aluno.nome} · v{treino.versao} · {slots.length} treinos/semana
                </p>
              )}
            </div>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground shrink-0">
            Somente leitura
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-6 pb-12">
        <section className="rounded-xl border border-border p-4 space-y-3">
          <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-primary">
            Levantamentos
          </h2>
          {data.levantamentos.map((lev) => {
            const base = FP_LEV_BASE[lev.levantamento];
            const alvo = alvoFP(lev);
            const hiper = alvoHipertrofiaFP(lev);
            return (
              <div key={lev.levantamento} className="text-sm">
                <div className="flex justify-between gap-2">
                  <span className="truncate">
                    <span className="font-semibold">{lev.levantamento}</span>{" "}
                    <span className="text-muted-foreground">· {base.nome}</span>
                  </span>
                  <span className="tabular-nums shrink-0">
                    {alvo.concluido
                      ? `Ciclo concluído${lev.rm1Final ? ` — 1RM ${lev.rm1Final} kg` : ""}`
                      : `${lev.slotPrincipal} · ${alvo.esquema} · ${alvo.peso || "—"} kg`}
                  </span>
                </div>
                {hiper && (
                  <p className="text-[11px] text-muted-foreground">
                    Hipertrofia ({lev.hipertrofia.slot}): {hiper.esquema} · {hiper.peso || "—"} kg
                  </p>
                )}
                {lev.historico.length > 0 && (
                  <table className="w-full text-xs tabular-nums mt-2">
                    <thead>
                      <tr className="text-muted-foreground text-left">
                        <th className="py-1 pr-3 font-semibold">Semana</th>
                        <th className="py-1 pr-3 font-semibold">Data</th>
                        <th className="py-1 pr-3 font-semibold">Peso</th>
                        <th className="py-1 font-semibold">Fase</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lev.historico.map((h, i) => (
                        <tr key={i} className="border-t border-border/50">
                          <td className="py-1 pr-3 font-semibold">SEMANA {h.semana}</td>
                          <td className="py-1 pr-3">{h.data}</td>
                          <td className="py-1 pr-3">{h.peso} kg</td>
                          <td className="py-1">{FP_FASE_ESQUEMA[h.fase]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            );
          })}
        </section>

        {blocosAq.some((k) => (data.aquecimento?.[k]?.length ?? 0) > 0) && (
          <section className="rounded-xl border border-border overflow-hidden">
            <div className="px-3 py-2 bg-muted/60">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Aquecimento
              </p>
            </div>
            <div className="p-3 space-y-2">
              {blocosAq.map((k) => {
                const items = data.aquecimento?.[k] ?? [];
                if (!items.length) return null;
                return (
                  <div key={k}>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      {k}
                    </p>
                    <ul className="space-y-1">
                      {items.map((ex, i) => (
                        <li
                          key={i}
                          className="flex justify-between items-center text-xs border-l-2 border-primary/40 pl-2"
                        >
                          <span className="truncate">{ex.exercicio || "—"}</span>
                          <span className="text-muted-foreground tabular-nums">
                            {ex.repeticoes}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {slots.map((slot, i) => (
          <section key={slot} className="rounded-xl border border-border overflow-hidden">
            <div className="px-3 py-2 bg-muted/60">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {slot} · Treino {i + 1}
              </p>
            </div>
            <div className="p-3 space-y-2">
              {fpLevantamentosDoSlot(data, slot).map((s, k) => {
                const alvo = alvoFP(s.estado);
                const hiper = alvoHipertrofiaFP(s.estado);
                return (
                  <div key={k} className="flex justify-between text-xs gap-2">
                    <span className="truncate font-semibold">
                      {s.estado.levantamento}
                      {s.tipo === "hipertrofia" ? " · hipertrofia" : " · principal"}
                    </span>
                    <span className="tabular-nums text-muted-foreground shrink-0">
                      {s.tipo === "hipertrofia"
                        ? `${hiper?.esquema ?? "—"} · ${hiper?.peso || "—"} kg`
                        : cicloConcluidoFP(s.estado)
                          ? "Ciclo concluído"
                          : `${alvo.esquema} · ${alvo.peso || "—"} kg`}
                    </span>
                  </div>
                );
              })}
              {fpAuxiliaresDoSlot(data, slot).map((aux, k) => (
                <div key={`aux-${k}`} className="flex justify-between text-xs gap-2">
                  <span className="truncate">
                    <span className="font-semibold">{aux.categoria}</span>{" "}
                    <span className="text-muted-foreground">{aux.exercicio || "—"}</span>
                  </span>
                  <span className="tabular-nums text-muted-foreground shrink-0">
                    {aux.series}x{aux.reps}
                    {aux.kg ? ` · ${aux.kg} kg` : ""}
                  </span>
                </div>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Easy Strength · visão pública somente leitura
// ─────────────────────────────────────────────────────────────

function EasyStrengthPublic({
  treino,
  aluno,
  data,
}: {
  treino: TreinoRow;
  aluno: AlunoRow | null;
  data: EasyStrengthConteudo;
}) {
  const blocosAq = Object.keys(data.aquecimento ?? {});
  const slots = esSlots(data.frequencia);
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="font-heading font-bold text-sm leading-tight truncate">
                {EASY_STRENGTH_LABEL} · {treino.descricao || "Prescrição"}
              </h1>
              {aluno && (
                <p className="text-[11px] text-muted-foreground truncate">
                  {aluno.nome} · v{treino.versao} · {slots.length} sessões/semana
                </p>
              )}
            </div>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground shrink-0">
            Somente leitura
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-6 pb-12">
        <section className="rounded-xl border border-border p-4 space-y-2">
          <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-primary">
            Levantamentos
          </h2>
          {data.levantamentos.map((l, i) => {
            const base = ES_LEV_BASE[l.levantamento];
            return (
              <div key={i} className="flex justify-between text-sm gap-2">
                <span className="truncate">
                  <span className="font-semibold">{l.levantamento}</span>{" "}
                  <span className="text-muted-foreground">· {base.nome}</span>
                </span>
                <span className="tabular-nums shrink-0">1RM {l.rm1 || "—"} kg</span>
              </div>
            );
          })}
        </section>

        {blocosAq.some((k) => (data.aquecimento?.[k]?.length ?? 0) > 0) && (
          <section className="rounded-xl border border-border overflow-hidden">
            <div className="px-3 py-2 bg-muted/60">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Aquecimento
              </p>
            </div>
            <div className="p-3 space-y-2">
              {blocosAq.map((k) => {
                const items = data.aquecimento?.[k] ?? [];
                if (!items.length) return null;
                return (
                  <div key={k}>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      {k}
                    </p>
                    <ul className="space-y-1">
                      {items.map((ex, i) => (
                        <li
                          key={i}
                          className="flex justify-between items-center text-xs border-l-2 border-primary/40 pl-2"
                        >
                          <span className="truncate">{ex.exercicio || "—"}</span>
                          <span className="text-muted-foreground tabular-nums">
                            {ex.repeticoes}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {slots.map((slot, i) => {
          const sessao = data.sessoes?.find((s) => s.slot === slot);
          if (!sessao) return null;
          const plano = planoES(sessao.nivel, 1);
          return (
            <section key={slot} className="rounded-xl border border-border overflow-hidden">
              <div className="px-3 py-2 bg-muted/60">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  {slot} · Treino {i + 1} · {ES_NIVEL_LABEL[sessao.nivel]}
                </p>
              </div>
              <div className="p-3 space-y-2">
                {data.levantamentos.map((l, k) => (
                  <div key={k} className="flex justify-between text-xs gap-2">
                    <span className="truncate font-semibold">{l.levantamento}</span>
                    <span className="tabular-nums text-muted-foreground shrink-0">
                      {plano.esquema} @ {plano.pct}% · {kgES(l.rm1, plano.pct) || "—"} kg
                    </span>
                  </div>
                ))}
                {sessao.auxiliares.map((aux, k) => (
                  <div key={`aux-${k}`} className="flex justify-between text-xs gap-2">
                    <span className="truncate">
                      <span className="font-semibold">{aux.categoria}</span>{" "}
                      <span className="text-muted-foreground">{aux.exercicio || "—"}</span>
                    </span>
                    <span className="tabular-nums text-muted-foreground shrink-0">
                      {aux.series}x{aux.reps}
                      {aux.kg ? ` · ${aux.kg} kg` : ""}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          );
        })}

        <section className="rounded-xl border border-border p-4">
          <h2 className="text-xs font-heading font-bold uppercase tracking-wider text-primary mb-2">
            Tabela de referência · {ES_TOTAL_SEMANAS} semanas
          </h2>
          <table className="w-full text-xs tabular-nums">
            <thead>
              <tr className="text-muted-foreground text-left">
                <th className="py-1 pr-3 font-semibold">Semana</th>
                {ES_NIVEIS.map((n) => (
                  <th key={n} className="py-1 pr-3 font-semibold">
                    {ES_NIVEL_LABEL[n]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: ES_TOTAL_SEMANAS }, (_, i) => i + 1).map((semana) => (
                <tr key={semana} className="border-t border-border/50">
                  <td className="py-1 pr-3 font-semibold">Semana {semana}</td>
                  {ES_NIVEIS.map((n) => {
                    const p = planoES(n, semana);
                    return (
                      <td key={n} className="py-1 pr-3">
                        {p.esquema} @ {p.pct}%
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Quality a Mile Deep (1RM e 5RM) · visão pública somente leitura
// ─────────────────────────────────────────────────────────────

interface MileDeepPublicSessao {
  slot: string;
  titulo: string;
  ordem: MDBlocoId[];
  faixas: MDFaixas;
  plano: MDPlanoSemana;
  auxiliares: MDAuxiliar[];
  levantamentos: Array<{ nome: string; rm: number }>;
}

function MileDeepPublic({
  treino,
  aluno,
  titulo,
  refLabel,
  aquecimento,
  sessoes,
}: {
  treino: TreinoRow;
  aluno: AlunoRow | null;
  titulo: string;
  refLabel: string;
  aquecimento?: Record<string, Array<{ exercicio: string; repeticoes?: number | string }>>;
  sessoes: MileDeepPublicSessao[];
}) {
  const blocosAq = Object.keys(aquecimento ?? {});
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 bg-background/95 backdrop-blur border-b border-border">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5 text-primary-foreground" />
            </div>
            <div className="min-w-0">
              <h1 className="font-heading font-bold text-sm leading-tight truncate">
                {titulo} · {treino.descricao || "Prescrição"}
              </h1>
              {aluno && (
                <p className="text-[11px] text-muted-foreground truncate">
                  {aluno.nome} · v{treino.versao} · {sessoes.length} sessões/semana
                </p>
              )}
            </div>
          </div>
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground shrink-0">
            Somente leitura
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 space-y-6 pb-12">
        {blocosAq.some((k) => (aquecimento?.[k]?.length ?? 0) > 0) && (
          <section className="rounded-xl border border-border overflow-hidden">
            <div className="px-3 py-2 bg-muted/60">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Aquecimento
              </p>
            </div>
            <div className="p-3 space-y-2">
              {blocosAq.map((k) => {
                const items = aquecimento?.[k] ?? [];
                if (!items.length) return null;
                return (
                  <div key={k}>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      {k}
                    </p>
                    <ul className="space-y-1">
                      {items.map((ex, i) => (
                        <li
                          key={i}
                          className="flex justify-between items-center text-xs border-l-2 border-primary/40 pl-2"
                        >
                          <span className="truncate">{ex.exercicio || "—"}</span>
                          <span className="text-muted-foreground tabular-nums">
                            {ex.repeticoes}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {sessoes.map((s) => (
          <section key={s.slot} className="rounded-xl border border-border overflow-hidden">
            <div className="px-3 py-2 bg-muted/60 flex items-center justify-between gap-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground truncate">
                {s.slot} · {s.titulo}
              </p>
              <span className="text-[11px] text-muted-foreground shrink-0">
                Semana 1 · {s.plano.bloco.label}
              </span>
            </div>
            <div className="p-3 space-y-3">
              {s.levantamentos.map((l, i) => (
                <div key={i} className="flex justify-between text-sm gap-2">
                  <span className="truncate">
                    <span className="font-semibold">{l.nome}</span>{" "}
                    <span className="text-muted-foreground">
                      · {MD_LEV_BASE[l.nome as keyof typeof MD_LEV_BASE]?.nome}
                    </span>
                  </span>
                  <span className="tabular-nums shrink-0">
                    {s.plano.esquema} · {s.plano.faixaLabel} do {refLabel}
                    {l.rm ? ` (${l.rm} kg)` : ""}
                  </span>
                </div>
              ))}

              {s.auxiliares.length > 0 && (
                <div className="border rounded-lg p-3 space-y-2">
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">
                    Auxiliares
                  </p>
                  {s.auxiliares.map((aux, i) => (
                    <div key={i} className="flex justify-between text-xs gap-2">
                      <span className="truncate">
                        <span className="font-semibold">{aux.categoria}</span>{" "}
                        <span className="text-muted-foreground">{aux.exercicio || "—"}</span>
                      </span>
                      <span className="tabular-nums text-muted-foreground shrink-0">
                        {aux.series}x{aux.reps}
                        {aux.kg ? ` · ${aux.kg} kg` : ""}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="rounded-lg border border-border overflow-hidden">
                <table className="w-full text-[11px]">
                  <thead className="bg-muted/60 text-muted-foreground">
                    <tr>
                      <th className="text-left px-2 py-1 font-semibold">Semana</th>
                      <th className="text-left px-2 py-1 font-semibold">Bloco</th>
                      <th className="text-center px-2 py-1 font-semibold">Séries × reps</th>
                      <th className="text-center px-2 py-1 font-semibold">% do {refLabel}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tabelaMD(s.ordem, s.faixas).map((linha) => (
                      <tr key={linha.semana} className="border-t border-border/60">
                        <td className="px-2 py-1 tabular-nums">{linha.semana}</td>
                        <td className="px-2 py-1">{linha.bloco.label}</td>
                        <td className="px-2 py-1 text-center tabular-nums">{linha.esquema}</td>
                        <td className="px-2 py-1 text-center tabular-nums">{linha.faixaLabel}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[10px] text-muted-foreground">
                Sem cálculo de carga: use a faixa de % do {refLabel} deixando 1-2 repetições de
                reserva. Depois da semana {MD_TOTAL_SEMANAS} o ciclo reinicia.
              </p>
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
