import { chaveDia, emBrasilia, horaCurta, tipoDe, type ItemCalendario } from "@/lib/calendarioEquipe";

const fmtDia = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long", timeZone: "UTC" });

export function VisaoLista({ itens, nomes, onClick }: { itens: ItemCalendario[]; nomes: Record<string, string>; onClick: (i: ItemCalendario) => void }) {
  if (!itens.length) return <p className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">Nenhum agendamento neste período.</p>;
  const grupos = new Map<string, ItemCalendario[]>();
  for (const i of itens) { const d = chaveDia(emBrasilia(i.inicio)); grupos.set(d, [...(grupos.get(d) ?? []), i]); }
  return (
    <div className="space-y-4">
      {[...grupos.entries()].map(([d, lista]) => (
        <section key={d} className="rounded-lg border border-border bg-card">
          <h3 className="border-b border-border px-4 py-2 font-heading text-sm font-semibold capitalize">{fmtDia(d)}</h3>
          <ul className="divide-y divide-border">
            {lista.map((i) => (
              <li key={`${i.id}-${i.inicio}`}>
                <button type="button" onClick={() => onClick(i)} className="flex w-full items-center gap-3 px-4 py-2 text-left text-sm hover:bg-muted/60">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: i.cor || tipoDe(i.tipo).cor }} />
                  <span className="w-24 shrink-0 tabular-nums text-muted-foreground">{horaCurta(i.inicio)}–{horaCurta(i.fim)}</span>
                  <span className="flex-1 truncate font-medium">{i.origem === "evento" ? i.titulo : i.aluno_nome ?? "Grade de disponibilidade"}</span>
                  <span className="hidden w-44 truncate sm:block">{tipoDe(i.tipo).rotulo}</span>
                  <span className="hidden w-40 truncate text-muted-foreground md:block">
                    {i.origem === "evento" ? `${(i.participantes ?? []).length} participante(s)` : i.profissional_id ? nomes[i.profissional_id] ?? "" : i.tipo === "Recovery (Bota de Compressão)" ? "Toda a equipe" : ""}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
