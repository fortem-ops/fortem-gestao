import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { estiloBloco, horaCurta, type ItemCalendario } from "@/lib/calendarioEquipe";

interface Props {
  item: ItemCalendario;
  comoConsultor?: boolean;
  compacto?: boolean;
  style?: CSSProperties;
  className?: string;
  onClick: (item: ItemCalendario) => void;
}

export function BlocoItem({ item, comoConsultor, compacto, style, className, onClick }: Props) {
  const titulo = item.grade ? `${item.titulo} · disponível` : item.titulo;
  return (
    <button
      type="button"
      onClick={() => onClick(item)}
      style={{ ...estiloBloco(item.tipo, item.grade, item.cor), ...style } as CSSProperties}
      className={cn("bloco-calendario text-left", item.grade && "bloco-calendario-grade", className)}
      title={`${horaCurta(item.inicio)}–${horaCurta(item.fim)} ${titulo}${item.aluno_nome ? ` · ${item.aluno_nome}` : ""}`}
    >
      <span className="block truncate font-semibold">
        {horaCurta(item.inicio)} {item.aluno_nome ?? titulo}
      </span>
      {!compacto && (
        <span className="block truncate opacity-90">
          {item.origem === "evento" ? item.tipo : item.aluno_nome ? item.titulo : "Grade de disponibilidade"}
          {comoConsultor && <span className="ml-1 rounded bg-background/60 px-1 text-[10px] font-semibold uppercase">consultor</span>}
        </span>
      )}
    </button>
  );
}
