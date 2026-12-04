import { cn } from "@/lib/utils";
import { chaveDia, emBrasilia, hojeBrasilia, type ItemCalendario } from "@/lib/calendarioEquipe";
import { BlocoItem } from "./BlocoItem";

const NOMES = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function VisaoMes({ dias, mes, itens, onClick, onDia }: { dias: string[]; mes: string; itens: ItemCalendario[]; onClick: (i: ItemCalendario) => void; onDia: (d: string) => void }) {
  const colunas = dias.length / 6;
  const hoje = hojeBrasilia();
  return (
    <div className="grid overflow-hidden rounded-lg border border-border bg-card" style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0,1fr))` }}>
      {dias.slice(0, colunas).map((d) => (
        <div key={d} className="border-b border-border px-2 py-1.5 text-center text-xs font-semibold text-muted-foreground">{NOMES[new Date(`${d}T00:00:00Z`).getUTCDay()]}</div>
      ))}
      {dias.map((d) => {
        const doDia = itens.filter((i) => chaveDia(emBrasilia(i.inicio)) === d);
        return (
          <div key={d} className={cn("min-h-[110px] border-b border-l border-border p-1", d.slice(0, 7) !== mes && "bg-muted/40")}>
            <button type="button" onClick={() => onDia(d)} className={cn("mb-1 rounded px-1 text-xs font-semibold hover:bg-muted", d === hoje && "bg-primary text-primary-foreground")}>
              {Number(d.slice(8))}
            </button>
            <div className="space-y-0.5">
              {doDia.slice(0, 3).map((i) => <BlocoItem key={`${i.id}-${i.inicio}`} item={i} compacto onClick={onClick} className="w-full" />)}
              {doDia.length > 3 && (
                <button type="button" onClick={() => onDia(d)} className="px-1 text-[11px] text-muted-foreground hover:underline">+{doDia.length - 3} mais</button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
