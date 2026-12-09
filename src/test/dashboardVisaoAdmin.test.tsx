import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import Dashboard from "@/pages/Dashboard";

const s = vi.hoisted(() => ({ admin: false, coord: false }));

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "eu" } }) }));
vi.mock("@tanstack/react-query", () => ({
  useQuery: (q: { queryKey: unknown[] }) => {
    const chave = q.queryKey[0];
    if (chave === "dashboard-isAdmin") return { data: s.admin };
    if (chave === "dashboard-isCoordAdmin") return { data: s.coord };
    return { data: undefined };
  },
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/hooks/useUserRoles", () => ({ useUserRoles: () => ({ data: { isNutriFisioOnly: false } }) }));
vi.mock("@/hooks/useDashboardLayout", () => ({
  useDashboardLayout: () => ({ layout: { main: [], side: [] }, setLayout: vi.fn(), save: vi.fn(), reset: vi.fn() }),
}));
vi.mock("@/components/ui/select", () => ({
  Select: ({ value }: { value: string }) => <div data-testid="visao" data-value={value} />,
  SelectContent: () => null,
  SelectItem: () => null,
  SelectTrigger: () => null,
  SelectValue: () => null,
}));
vi.mock("@/components/dashboard/StatsCards", () => ({
  StatsCards: ({ professorId }: { professorId: string | null }) => (
    <div data-testid="carteira" data-professor={professorId === null ? "todos" : professorId} />
  ),
}));
vi.mock("@/components/dashboard/AppAlunoCard", () => ({ AppAlunoCard: () => null }));
vi.mock("@/components/dashboard/AlertsWidget", () => ({ AlertsWidget: () => null }));
vi.mock("@/components/dashboard/AdminAlertsWidget", () => ({ AdminAlertsWidget: () => null }));
vi.mock("@/components/dashboard/InadimplentesWidget", () => ({ InadimplentesWidget: () => null }));
vi.mock("@/components/dashboard/TasksWidget", () => ({ TasksWidget: () => null }));
vi.mock("@/components/dashboard/BirthdaysWidget", () => ({ BirthdaysWidget: () => null }));
vi.mock("@/components/dashboard/PlansDistributionWidget", () => ({ PlansDistributionWidget: () => null }));
vi.mock("@/components/dashboard/PipelineWidget", () => ({ PipelineWidget: () => null }));
vi.mock("@/components/dashboard/ClubeWidget", () => ({ ClubeWidget: () => null }));
vi.mock("@/components/dashboard/PontoWidget", () => ({ PontoWidget: () => null }));
vi.mock("@/components/dashboard/ClientesCreditosWidget", () => ({ ClientesCreditosWidget: () => null }));
vi.mock("@/components/dashboard/AuditoriaWidget", () => ({ AuditoriaWidget: () => null }));
vi.mock("@/components/ponto/LembretePontoBanner", () => ({ LembretePontoBanner: () => null }));
vi.mock("@/components/dashboard/LembreteAvaliacoesPendentesBanner", () => ({
  LembreteAvaliacoesPendentesBanner: () => null,
}));

afterEach(cleanup);

it("admin abre o Dashboard em Todos os professores", () => {
  s.admin = true;
  s.coord = true;
  render(<Dashboard />);
  expect(screen.getByTestId("visao").getAttribute("data-value")).toBe("todos");
  expect(screen.getByTestId("carteira").getAttribute("data-professor")).toBe("todos");
});

it("coordenador que não é admin abre na própria carteira", () => {
  s.admin = false;
  s.coord = true;
  render(<Dashboard />);
  expect(screen.getByTestId("visao").getAttribute("data-value")).toBe("eu");
  expect(screen.getByTestId("carteira").getAttribute("data-professor")).toBe("eu");
});

it("professor vê só a própria carteira, sem seletor", () => {
  s.admin = false;
  s.coord = false;
  render(<Dashboard />);
  expect(screen.queryByTestId("visao")).toBeNull();
  expect(screen.getByTestId("carteira").getAttribute("data-professor")).toBe("eu");
});
