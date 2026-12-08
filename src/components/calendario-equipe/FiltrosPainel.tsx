import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CARGOS, TIPOS, type Cargo, type FiltrosCalendario } from "@/lib/calendarioEquipe";
import { cn } from "@/lib/utils";

interface Props {
  filtros: FiltrosCalendario;
  onChange: (f: FiltrosCalendario) => void;
  podeVerEquipe: boolean;
  podeGerir: boolean;
  pessoas: { id: string; nome: string }[];
  /** Tipos exibidos (serviços + tipos de evento), com a cor atual. */
  tipos?: { atividade: string; rotulo: string; cor: string }[];
  onGerenciarTipos?: () => void;
}

function alternar<T>(lista: T[], v: T): T[] { return lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v]; }

export function FiltrosPainel({ filtros: f, onChange, podeVerEquipe, podeGerir, pessoas, tipos = TIPOS, onGerenciarTipos }: Props) {
  const [busca, setBusca] = useState("");
  const set = (p: Partial<FiltrosCalendario>) => onChange({ ...f, ...p });
  const visiveis = pessoas.filter((p) => p.nome.toLowerCase().includes(busca.trim().toLowerCase()));
  const secao = "space-y-2 border-b border-border pb-4";
  const titulo = "font-heading text-xs font-semibold uppercase tracking-wide text-muted-foreground";
  return (
    <aside className="space-y-4 rounded-lg border border-border bg-card p-4 text-sm">
      <div className={secao}>
        <h2 className={titulo}>Visualizar</h2>
        <div className="grid grid-cols-2 gap-1 rounded-md bg-muted p-1">
          {(["meus", "equipe"] as const).filter((v) => v === "meus" || podeVerEquipe).map((v) => (
            <Button key={v} type="button" variant="ghost" onClick={() => set({ escopo: v })}
              className={cn("rounded px-2 py-1 text-xs font-medium", (f.escopo === v || !podeVerEquipe) ? "bg-background shadow-sm" : "text-muted-foreground")}>
              {v === "meus" ? "Só os meus" : "Equipe toda"}
            </Button>
          ))}
        </div>
      </div>
      <div className={secao}>
        <div className="flex items-center justify-between">
          <h2 className={titulo}>Tipos</h2>
          {onGerenciarTipos && (
            <Button type="button" variant="ghost" size="sm" className="h-6 px-1.5 text-xs" onClick={onGerenciarTipos}>
              <Settings2 className="mr-1 h-3.5 w-3.5" />Gerenciar tipos
            </Button>
          )}
        </div>
        {tipos.map((t) => (
          <label key={t.atividade} className="flex cursor-pointer items-center gap-2">
            <Checkbox checked={!f.tiposOcultos.includes(t.atividade)} onCheckedChange={() => set({ tiposOcultos: alternar(f.tiposOcultos, t.atividade) })} aria-label={t.rotulo} />
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: t.cor }} />
            <span>{t.rotulo}</span>
          </label>
        ))}
      </div>
      {podeGerir && (
        <>
          <div className={secao}>
            <h2 className={titulo}>Cargo</h2>
            {CARGOS.map((c) => (
              <label key={c.valor} className="flex cursor-pointer items-center gap-2">
                <Checkbox checked={f.cargos.includes(c.valor)} onCheckedChange={() => set({ cargos: alternar<Cargo>(f.cargos, c.valor) })} aria-label={c.rotulo} />
                <span>{c.rotulo}</span>
              </label>
            ))}
          </div>
          <div className={secao}>
            <h2 className={titulo}>Pessoas</h2>
            <Input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar pessoa" className="h-8" />
            <div className="max-h-48 space-y-1 overflow-auto">
              {visiveis.map((p) => (
                <label key={p.id} className="flex cursor-pointer items-center gap-2">
                  <Checkbox checked={f.pessoas.includes(p.id)} onCheckedChange={() => set({ pessoas: alternar(f.pessoas, p.id) })} aria-label={p.nome} />
                  <span className="truncate">{p.nome}</span>
                </label>
              ))}
            </div>
          </div>
        </>
      )}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="cal-grade">Mostrar grade de disponibilidade</Label>
          <Switch id="cal-grade" checked={f.grade} onCheckedChange={(v) => set({ grade: v })} />
        </div>
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="cal-fds">Incluir sábado e domingo</Label>
          <Switch id="cal-fds" checked={f.fimDeSemana} onCheckedChange={(v) => set({ fimDeSemana: v })} />
        </div>
      </div>
    </aside>
  );
}
