// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";

// Regressão (09/12/2026): "Vantagens do seu plano" vinha de uma tabela fixa por
// tipo de plano — um Power 3x com Nutrição aparecia como "Treinos 2x/semana" e
// "2 Consultas de Reabilitação". Agora vem do cadastro real do aluno.

const { supabaseMock, DADOS } = vi.hoisted(() => {
  type Resultado = { data: unknown; error: null };
  const DADOS: Record<string, unknown> = {};
  const chain = (resultado: unknown): unknown => {
    const alvo: Record<string, unknown> = {
      then: (onOk: (v: Resultado) => void) => onOk({ data: resultado, error: null }),
      maybeSingle: () => Promise.resolve({ data: Array.isArray(resultado) ? (resultado[0] ?? null) : resultado, error: null }),
      single: () => Promise.resolve({ data: Array.isArray(resultado) ? (resultado[0] ?? null) : resultado, error: null }),
    };
    return new Proxy(alvo, {
      get: (t, prop) => (typeof prop === "string" && prop in t ? t[prop] : () => chain(resultado)),
    });
  };
  return {
    DADOS,
    supabaseMock: {
      from: (tabela: string) => chain(DADOS[tabela] ?? []),
      rpc: () => chain(null),
    },
  };
});

vi.mock("@/integrations/supabase/client", () => ({ supabase: supabaseMock }));
vi.mock("@/components/avaliacoes-premium/useAlunoAvaliacoesConsolidadas", () => ({
  useAlunoAvaliacoesConsolidadas: () => ({ data: undefined, isLoading: false }),
}));

let ctx: {
  student: { id: string; nome: string; frequencia_semanal: number };
  loading: boolean;
  unlinked: boolean;
  refetch: () => void;
  somenteOnline: boolean | null;
};
vi.mock("@/contexts/StudentPortalContext", () => ({
  useStudentPortal: () => ctx,
  useStudentPortalOptional: () => ctx,
}));

import PortalPlano from "@/pages/portal/PortalPlano";
import PortalHome from "@/pages/portal/PortalHome";
import {
  frequenciaPlano,
  rotuloPlanoHome,
  servicosDoPlano,
  vantagensDoPlano,
} from "@/lib/portalVantagensPlano";

function comProvedores(ui: React.ReactNode) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

function preparar(opts: { tipo: string; frequencia: number; servicos: string[]; creditos?: unknown[] }) {
  for (const k of Object.keys(DADOS)) delete DADOS[k];
  ctx = {
    student: { id: "a1", nome: "David Lin Yang", frequencia_semanal: opts.frequencia },
    loading: false,
    unlinked: false,
    refetch: () => {},
    somenteOnline: false,
  };
  DADOS.planos = [
    {
      id: "p1",
      tipo: opts.tipo,
      ativo: true,
      atividade: "treinamento_funcional",
      data_inicio: "2026-06-26",
      data_fim: "2099-06-26",
      duracao_meses: 12,
      created_at: "2026-06-26T11:09:59Z",
      servicos: opts.servicos,
    },
  ];
  DADOS.creditos_aluno = opts.creditos ?? [];
  DADOS.ciclos_credito = {
    creditos_liberados: 156,
    creditos_usados: 0,
    data_inicio: "2026-06-26",
    data_fim: "2099-06-26",
    status: "ativo",
  };
}

beforeEach(() => {
  for (const k of Object.keys(DADOS)) delete DADOS[k];
});

describe("regra compartilhada de frequência", () => {
  it("usa a frequência do cadastro do aluno, nunca o tipo do plano", () => {
    expect(frequenciaPlano(3)).toEqual({ livre: false, curto: "3x", vantagem: "Treinos 3x/semana" });
    expect(frequenciaPlano(2)?.vantagem).toBe("Treinos 2x/semana");
    expect(frequenciaPlano(5)).toEqual({ livre: true, curto: "Livre", vantagem: "Treinos livres" });
    expect(frequenciaPlano(0)).toBeNull();
    expect(frequenciaPlano(null)).toBeNull();
  });

  it("monta o rótulo do card da Home com a mesma frequência", () => {
    expect(rotuloPlanoHome("Power", 3)).toBe("Power · 3x");
    expect(rotuloPlanoHome("Corrida - Pro", 2)).toBe("Pro · 2x · Corrida");
    expect(rotuloPlanoHome("Start", null)).toBe("Start");
    expect(rotuloPlanoHome(null, 3)).toBe("");
  });
});

describe("serviços do plano", () => {
  it("lista o que está gravado no plano", () => {
    expect(servicosDoPlano(["1 Avaliação Funcional", "2 Consultas Nutrição"], [])).toEqual([
      "1 Avaliação Funcional",
      "2 Consultas Nutrição",
    ]);
  });

  it("sem serviços gravados, usa os créditos do plano, exceto Treino", () => {
    const creditos = [
      { atividade: "Treino", quantidade_inicial: 156, ilimitado: false, origem_tipo: "plano", competencia: null },
      { atividade: "Avaliação Funcional", quantidade_inicial: 1, ilimitado: false, origem_tipo: "plano", competencia: null },
      { atividade: "Nutrição", quantidade_inicial: 2, ilimitado: false, origem_tipo: "plano", competencia: null },
      { atividade: "Reabilitação", quantidade_inicial: 4, ilimitado: false, origem_tipo: "servico", competencia: null },
      { atividade: "Recovery (Bota de Compressão)", quantidade_inicial: 4, ilimitado: false, origem_tipo: "plano", competencia: "2026-11-01" },
      { atividade: "Recovery (Bota de Compressão)", quantidade_inicial: 4, ilimitado: false, origem_tipo: "plano", competencia: "2026-12-01" },
    ];
    expect(servicosDoPlano([], creditos)).toEqual([
      "1 Avaliação Funcional",
      "2 Consultas Nutrição",
      "4 Recovery (Bota de Compressão) por mês",
    ]);
    // Serviços gravados têm prioridade sobre os créditos.
    expect(servicosDoPlano(["2 Consultas Reabilitação"], creditos)).toEqual(["2 Consultas Reabilitação"]);
  });
});

describe("itens fixos por tipo", () => {
  it("só o Pro tem prioridade no agendamento; todos têm a plataforma digital", () => {
    const pro = vantagensDoPlano({ planoTipo: "Pro", frequenciaSemanal: 3, servicosPlano: [] }).map((v) => v.label);
    const power = vantagensDoPlano({ planoTipo: "Power", frequenciaSemanal: 3, servicosPlano: [] }).map((v) => v.label);
    expect(pro).toEqual(["Treinos 3x/semana", "Prioridade no agendamento", "Acesso à plataforma digital"]);
    expect(power).toEqual(["Treinos 3x/semana", "Acesso à plataforma digital"]);
  });

  it("não inventa serviço que o plano não tem", () => {
    const power = vantagensDoPlano({ planoTipo: "Power", frequenciaSemanal: 3, servicosPlano: ["2 Consultas Nutrição"] });
    expect(power.map((v) => v.label).join("|")).not.toMatch(/Reabilita/);
  });
});

describe("tela Meu Plano", () => {
  it("Power 3x com Nutrição mostra 3x/semana e os serviços reais", async () => {
    preparar({ tipo: "Power", frequencia: 3, servicos: ["1 Avaliação Funcional", "2 Consultas Nutrição"] });
    comProvedores(<PortalPlano />);
    expect(await screen.findByText("Vantagens do seu plano")).toBeInTheDocument();
    expect(screen.getByText("Treinos 3x/semana")).toBeInTheDocument();
    expect(screen.getByText("2 Consultas Nutrição")).toBeInTheDocument();
    expect(screen.getByText("1 Avaliação Funcional")).toBeInTheDocument();
    expect(screen.getByText("Acesso à plataforma digital")).toBeInTheDocument();
    expect(screen.queryByText("Treinos 2x/semana")).not.toBeInTheDocument();
    expect(screen.queryByText(/Reabilita/)).not.toBeInTheDocument();
    expect(screen.queryByText("Prioridade no agendamento")).not.toBeInTheDocument();
  });

  it("Power 2x mostra 2x/semana", async () => {
    preparar({ tipo: "Power", frequencia: 2, servicos: ["1 Avaliação Funcional"] });
    comProvedores(<PortalPlano />);
    expect(await screen.findByText("Treinos 2x/semana")).toBeInTheDocument();
    expect(screen.queryByText("Treinos 3x/semana")).not.toBeInTheDocument();
  });

  it("plano sem serviços gravados usa os créditos de serviço do plano", async () => {
    preparar({
      tipo: "Power",
      frequencia: 3,
      servicos: [],
      creditos: [
        { atividade: "Nutrição", quantidade_inicial: 2, quantidade_usada: 0, ilimitado: false, origem_tipo: "plano", competencia: null },
      ],
    });
    comProvedores(<PortalPlano />);
    expect(await screen.findByText("2 Consultas Nutrição")).toBeInTheDocument();
  });
});

describe("Home e Meu Plano mostram a mesma frequência", () => {
  it("Home 'Power · 3x' e Meu Plano 'Treinos 3x/semana' para o mesmo aluno", async () => {
    preparar({ tipo: "Power", frequencia: 3, servicos: ["2 Consultas Nutrição"] });
    const home = comProvedores(<PortalHome />);
    expect(await screen.findByText("Power · 3x")).toBeInTheDocument();
    home.unmount();

    comProvedores(<PortalPlano />);
    expect(await screen.findByText("Treinos 3x/semana")).toBeInTheDocument();
  });
});
