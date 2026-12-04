import { atribuirFaixas, HORA_FIM, HORA_INICIO, minutosDoDia, type ItemCalendario } from "@/lib/calendarioEquipe";
import { BlocoItem } from "./BlocoItem";

const PX_HORA = 52;
export interface ColunaGrade { chave: string; titulo: string; subtitulo?: string; destaque?: boolean; itens: { item: ItemCalendario; comoConsultor?: boolean }[] }

export function VisaoGrade({ colunas, onClick }: { colunas: ColunaGrade[]; onClick: (i: ItemCalendario) => void }) {
  const horas = Array.from({ length: HORA_FIM - HORA_INICIO }, (_, i) => HORA_INICIO + i);
  const altura = horas.length * PX_HORA;
  return (
    <div className="overflow-auto rounded-lg border border-border bg-card">
      <div className="grid min-w-full" style={{ gridTemplateColumns: `56px repeat(${colunas.length}, minmax(140px, 1fr))` }}>
        <div className="sticky top-0 z-20 border-b border-border bg-card" />
        {colunas.map((c) => (
          <div key={c.chave} className="sticky top-0 z-20 border-b border-l border-border bg-card px-2 py-2 text-center">
            <div className={c.destaque ? "font-heading text-sm font-semibold text-primary" : "font-heading text-sm font-semibold"}>{c.titulo}</div>
            {c.subtitulo && <div className="text-xs text-muted-foreground">{c.subtitulo}</div>}
          </div>
        ))}
        <div className="relative" style={{ height: altura }}>
          {horas.map((h, i) => (
            <div key={h} className="absolute right-2 -translate-y-2 text-[11px] text-muted-foreground" style={{ top: i * PX_HORA }}>
              {String(h).padStart(2, "0")}:00
            </div>
          ))}
        </div>
        {colunas.map((c) => (
          <div key={c.chave} className="relative border-l border-border" style={{ height: altura }}>
            {horas.map((h, i) => <div key={h} className="absolute inset-x-0 border-t border-border/60" style={{ top: i * PX_HORA }} />)}
            {atribuirFaixas(c.itens.map((x) => ({ ...x, inicio: x.item.inicio, fim: x.item.fim }))).map(({ item: x, faixa, total }) => {
              const ini = Math.max(minutosDoDia(x.item.inicio), HORA_INICIO * 60);
              const fim = Math.min(Math.max(minutosDoDia(x.item.fim), ini + 15), HORA_FIM * 60);
              if (fim <= HORA_INICIO * 60 || ini >= HORA_FIM * 60) return null;
              const largura = 100 / total;
              return (
                <BlocoItem
                  key={`${x.item.id}-${x.item.inicio}`}
                  item={x.item}
                  comoConsultor={x.comoConsultor}
                  compacto={fim - ini < 45}
                  onClick={onClick}
                  className="absolute z-10"
                  style={{ top: ((ini - HORA_INICIO * 60) / 60) * PX_HORA + 1, height: ((fim - ini) / 60) * PX_HORA - 2,
                    left: `calc(${faixa * largura}% + 2px)`, width: `calc(${largura}% - 4px)` }}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
