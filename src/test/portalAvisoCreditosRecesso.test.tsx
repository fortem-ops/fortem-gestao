// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";

const TEXTO =
  "* O seu saldo exato será atualizado no período de recesso. Você já pode agendar os seus treinos normalmente";

const { supabaseMock } = vi.hoisted(() => {
  type Resultado = { data: unknown; error: null };
  const DADOS: Record<string, unknown> = {
    ciclos_credito: {
      creditos_liberados: 12,
      creditos_usados: 1,
      data_inicio: "2026-11-01",
      data_fim: "2027-11-01",
      status: "ativo",
    },
    treino_agendamentos: [],
    treinos: null,
    contratos_documentos: [],
    legal_annexes: [],
    consumo_servicos: [],
    creditos_aluno: [],
    vendas: [],
    clube_desafios: [],
    treino_slots: [],
    treino_slot_excecoes: [],
    agenda_servicos: [],
  };
  const chain = (resultado: unknown): unknown => {
    const alvo: Record<string, unknown> = {
      then: (onOk: (v: Resultado) => void) => onOk({ data: resultado, error: null }),
      maybeSingle: () => Promise.resolve({ data: resultado, error: null }),
      single: () => Promise.resolve({ data: resultado, error: null }),
    };
    return new Proxy(alvo, {
      get: (t, prop) => (typeof prop === "string" && prop in t ? t[prop] : () => chain(resultado)),
    });
  };
  return {
    supabaseMock: {
      from: (tabela: string) => chain(DADOS[tabela] ?? []),
      rpc: () => chain(null),
    },
  };
});

vi.mock("@/integrations/supabase/client", () => ({ supabase: supabaseMock }));
vi.mock("@/lib/planoPrincipal", () => ({
  queryPlanoPrincipalAtivo: async () => ({
    data: {
      id: "p1",
      tipo: "Pro",
      data_inicio: "2026-11-01",
      data_fim: "2027-11-01",
      proxima_renovacao: "2026-12-05",
      servicos: null,
    },
  }),
}));
vi.mock("@/components/avaliacoes-premium/useAlunoAvaliacoesConsolidadas", () => ({
  useAlunoAvaliacoesConsolidadas: () => ({ data: undefined, isLoading: false }),
}));

let ctx: {
  student: { id: string; nome: string };
  loading: boolean;
  unlinked: boolean;
  refetch: () => void;
  somenteOnline: boolean | null;
};
vi.mock("@/contexts/StudentPortalContext", () => ({
  useStudentPortal: () => ctx,
  useStudentPortalOptional: () => ctx,
}));

import PortalHome from "@/pages/portal/PortalHome";
import PortalAgenda from "@/pages/portal/PortalAgenda";
import { AvisoCreditosRecesso } from "@/components/portal/AvisoCreditosRecesso";
import {
  PORTAL_CREDITOS_AVISO_LIMITE,
  PORTAL_CREDITOS_AVISO_TEXTO,
  portalAvisoCreditosVigente,
} from "@/lib/portalAvisoCreditos";

function comProvedores(ui: React.ReactNode) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

function prepararAluno() {
  ctx = { student: { id: "a1", nome: "Bruna Meyer" }, loading: false, unlinked: false, refetch: () => {}, somenteOnline: false };
}

describe("regra de data do aviso (Brasília)", () => {
  it("o corte é 04/01/2027 e o texto é o aprovado", () => {
    expect(PORTAL_CREDITOS_AVISO_LIMITE).toBe("2027-01-04");
    expect(PORTAL_CREDITOS_AVISO_TEXTO).toBe(TEXTO);
  });

  it("está em vigor até 03/01/2027 e some a partir de 04/01/2027 00:00", () => {
    expect(portalAvisoCreditosVigente(new Date("2026-12-19T12:00:00-03:00"))).toBe(true);
    expect(portalAvisoCreditosVigente(new Date("2027-01-03T23:59:00-03:00"))).toBe(true);
    expect(portalAvisoCreditosVigente(new Date("2027-01-04T00:00:00-03:00"))).toBe(false);
    expect(portalAvisoCreditosVigente(new Date("2027-01-05T12:00:00-03:00"))).toBe(false);
  });

  it("usa o fuso de Brasília, não o horário do computador", () => {
    // 2027-01-04T02:59Z = 23:59 de 03/01 em Brasília: ainda aparece.
    expect(portalAvisoCreditosVigente(new Date("2027-01-04T02:59:00Z"))).toBe(true);
    // 2027-01-04T03:00Z = 00:00 de 04/01 em Brasília: sumiu.
    expect(portalAvisoCreditosVigente(new Date("2027-01-04T03:00:00Z"))).toBe(false);
  });
});

describe("nota do aviso", () => {
  it("aparece antes do corte e some depois, com o texto exato", () => {
    const { unmount } = render(<AvisoCreditosRecesso agora={new Date("2026-12-19T12:00:00-03:00")} />);
    expect(screen.getByText(TEXTO)).toBeInTheDocument();
    unmount();

    render(<AvisoCreditosRecesso agora={new Date("2027-01-04T00:00:00-03:00")} />);
    expect(screen.queryByText(TEXTO)).not.toBeInTheDocument();
  });
});

describe("home do aluno: card de créditos de treino", () => {
  it("mostra o asterisco no rótulo e a nota abaixo do card", async () => {
    prepararAluno();
    comProvedores(<PortalHome />);
    expect(await screen.findByText("Gerenciar plano")).toBeInTheDocument();
    expect(screen.getByText("Créditos de treino*")).toBeInTheDocument();
    expect(screen.getByText(TEXTO)).toBeInTheDocument();
  });

  it("some a partir de 04/01/2027 00:00 de Brasília", async () => {
    prepararAluno();
    vi.useFakeTimers({ now: new Date("2027-01-04T03:00:00Z"), shouldAdvanceTime: true });
    try {
      comProvedores(<PortalHome />);
      expect(await screen.findByText("Gerenciar plano")).toBeInTheDocument();
      expect(screen.queryByText(TEXTO)).not.toBeInTheDocument();
      expect(screen.getByText("Créditos de treino")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("agenda do aluno: saldo de créditos", () => {
  it("mostra o asterisco no rótulo e a nota abaixo do saldo", async () => {
    prepararAluno();
    comProvedores(<PortalAgenda />);
    // O asterisco só aparece depois que o ciclo de créditos carrega.
    expect(await screen.findByText("Créditos*")).toBeInTheDocument();
    expect(screen.getByText(TEXTO)).toBeInTheDocument();
  });

  it("some a partir de 04/01/2027 00:00 de Brasília", async () => {
    prepararAluno();
    vi.useFakeTimers({ now: new Date("2027-01-04T03:00:00Z"), shouldAdvanceTime: true });
    try {
      comProvedores(<PortalAgenda />);
      // Saldo 11 = 12 liberados - 1 usado: prova que o ciclo carregou.
      expect(await screen.findByText("11", { selector: "p.text-xl" })).toBeInTheDocument();
      expect(screen.queryByText(TEXTO)).not.toBeInTheDocument();
      expect(screen.getByText("Créditos")).toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
