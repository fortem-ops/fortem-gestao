import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import RelatoriosVencimentos from "@/pages/relatorios/Vencimentos";

const s = vi.hoisted(() => ({
  coordAdmin: true,
  filtros: [] as Array<[string, string, unknown]>,
  exportadas: [] as Record<string, unknown>[],
}));

const contratoLinha = (id: string, fim: string, vig: string, extra: Record<string, unknown> = {}) => ({
  id,
  aluno_id: `al-${id}`,
  plano_tipo: "Start+",
  vigencia_tipo: vig,
  status: "ativo",
  data_inicio: "2026-01-01",
  data_fim: fim,
  valor_cobrado: 100,
  alunos: { nome: `Aluno ${id}`, consultor_id: null, is_equipe: false },
  planos: { tipo: "Start+", renovacao_automatica: vig === "mensal" },
  ...extra,
});

const CONTRATOS = [
  contratoLinha("A", "2026-12-13", "anual"),
  contratoLinha("B", "2027-01-20", "semestral"),
  contratoLinha("C", "2026-12-20", "mensal"),
  contratoLinha("D", "2026-12-15", "anual", { alunos: { nome: "Colaborador", consultor_id: null, is_equipe: true } }),
  contratoLinha("E", "2027-06-01", "anual"),
];

vi.mock("@/hooks/useUserRoles", () => ({
  useUserRoles: () => ({ data: { isCoordAdmin: s.coordAdmin }, isLoading: false }),
}));
vi.mock("@/components/relatorios/ExportMenu", () => ({
  ExportMenu: ({ rows }: { rows: Record<string, unknown>[] }) => {
    s.exportadas = rows;
    return null;
  },
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (tabela: string) => {
      const b: Record<string, unknown> = {};
      const mesmo = () => b;
      Object.assign(b, {
        select: mesmo,
        order: mesmo,
        not: mesmo,
        range: mesmo,
        in: mesmo,
        eq: (coluna: string, valor: unknown) => {
          s.filtros.push([tabela, coluna, valor]);
          return b;
        },
        then: (ok: (r: unknown) => unknown) =>
          Promise.resolve(ok({ data: tabela === "contratos" ? CONTRATOS : [], error: null })),
      });
      return b;
    },
  },
}));

function abrir() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={["/relatorios/vencimentos"]}>
        <RelatoriosVencimentos />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-09T15:00:00Z"));
  s.coordAdmin = true;
  s.filtros = [];
  s.exportadas = [];
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("abre com contratos ativos anuais e semestrais dos próximos 90 dias, sem mensal nem equipe", async () => {
  abrir();
  expect(await screen.findByText("Aluno A")).toBeTruthy();
  expect(screen.getByText("Aluno B")).toBeTruthy();
  expect(screen.queryByText("Aluno C")).toBeNull();
  expect(screen.queryByText("Colaborador")).toBeNull();
  expect(screen.queryByText("Aluno E")).toBeNull();
  expect(s.filtros).toContainEqual(["contratos", "status", "ativo"]);
  expect(screen.getByText("4 dias")).toBeTruthy();
  expect(s.exportadas.map((l) => l.aluno)).toEqual(["Aluno A", "Aluno B"]);
});

it("incluir Mensal traz os contratos mensais", async () => {
  abrir();
  await screen.findByText("Aluno A");
  fireEvent.click(within(screen.getByRole("group", { name: "Vigência" })).getByRole("button", { name: "Mensal" }));
  expect(await screen.findByText("Aluno C")).toBeTruthy();
});

it("clicar em um mês do gráfico filtra a lista e a exportação", async () => {
  abrir();
  await screen.findByText("Aluno A");
  fireEvent.click(screen.getByRole("button", { name: "Janeiro 2027: 1 contrato" }));
  expect(screen.queryByText("Aluno A")).toBeNull();
  expect(screen.getByText("Aluno B")).toBeTruthy();
  expect(s.exportadas.map((l) => l.aluno)).toEqual(["Aluno B"]);
});

it("quem não é coordenação nem admin vê o aviso e nada é consultado", () => {
  s.coordAdmin = false;
  abrir();
  expect(screen.getByText("Disponível para coordenação e administração.")).toBeTruthy();
  expect(s.filtros).toEqual([]);
});
