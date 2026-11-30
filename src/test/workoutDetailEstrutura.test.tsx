// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { WorkoutDetail } from "@/components/student/workout/WorkoutDetail";
import type { Json } from "@/integrations/supabase/types";

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "prof-1" } }),
}));

vi.mock("@/hooks/useExerciseCategories", () => ({
  GRUPO_AQUECIMENTO: "Aquecimento",
  useExerciseCategories: () => ({ blocosAquecimento: [] }),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          single: async () => ({ data: null, error: null }),
        }),
      }),
    }),
  },
}));

vi.mock("@/components/student/workout/ExerciseSelector", () => ({
  ExerciseSelector: () => <div data-testid="exercise-selector" />,
}));

vi.mock("@/components/student/workout/exportWorkoutPDF", () => ({
  exportWorkoutPDF: vi.fn(),
}));

vi.mock("@/components/student/workout/PersonalizadoEditor", () => ({
  PersonalizadoEditor: () => <div>Editor Personalizado</div>,
}));

vi.mock("@/components/student/workout/PrescricaoM102Editor", () => ({
  PrescricaoM102Editor: () => <div>Editor M102</div>,
}));

vi.mock("@/components/student/workout/Prescricao531Editor", () => ({
  Prescricao531Editor: () => <div>Editor 5-3-1</div>,
}));

afterEach(() => {
  cleanup();
});

const treinoClassico = {
  id: "t-classico",
  descricao: "Treino Clássico A",
  versao: 1,
  status: "ativo",
  conteudo: { aquecimento: [], treinos: [] } as unknown as Json,
  created_at: "2026-11-30T00:00:00Z",
};

const treinoM102 = {
  id: "t-m102",
  descricao: "Treino M102",
  versao: 1,
  status: "ativo",
  conteudo: { variante: "M102" } as unknown as Json,
  created_at: "2026-11-30T00:00:00Z",
  template_fase: "M102",
};

const treino531 = {
  id: "t-531",
  descricao: "Treino 5-3-1",
  versao: 1,
  status: "ativo",
  conteudo: {} as unknown as Json,
  created_at: "2026-11-30T00:00:00Z",
  template_fase: "5-3-1",
};

describe("WorkoutDetail estrutura", () => {
  it("treino clássico mostra o campo Descrição do treino e os botões PDF, Imprimir e Salvar", () => {
    render(
      <WorkoutDetail
        treino={treinoClassico}
        alunoId="aluno-1"
        onBack={vi.fn()}
      />
    );

    expect(screen.getByPlaceholderText("Descrição do treino")).toBeTruthy();
    expect(screen.getByRole("button", { name: /PDF/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Imprimir/i })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Salvar/i })).toBeTruthy();
  });

  it("treino M102 mostra o editor M102 e treino 5-3-1 mostra o editor 5-3-1", () => {
    const { rerender } = render(
      <WorkoutDetail
        treino={treinoM102}
        alunoId="aluno-1"
        onBack={vi.fn()}
      />
    );
    expect(screen.getByText("Editor M102")).toBeTruthy();

    rerender(
      <WorkoutDetail
        treino={treino531}
        alunoId="aluno-1"
        onBack={vi.fn()}
      />
    );
    expect(screen.getByText("Editor 5-3-1")).toBeTruthy();
  });

  it("sem treino e com templateData mostra a tela clássica", () => {
    render(
      <WorkoutDetail
        templateData={{ aquecimento: [], treinos: [] }}
        fase="Adaptação"
        alunoId="aluno-1"
        onBack={vi.fn()}
      />
    );

    expect(screen.getByPlaceholderText("Descrição do treino")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Salvar/i })).toBeTruthy();
  });

  it("rerender clássico -> M102 -> clássico não lança erro", () => {
    const { rerender } = render(
      <WorkoutDetail
        treino={treinoClassico}
        alunoId="aluno-1"
        onBack={vi.fn()}
      />
    );
    expect(screen.getByPlaceholderText("Descrição do treino")).toBeTruthy();

    expect(() => {
      rerender(
        <WorkoutDetail
          treino={treinoM102}
          alunoId="aluno-1"
          onBack={vi.fn()}
        />
      );
      expect(screen.getByText("Editor M102")).toBeTruthy();

      rerender(
        <WorkoutDetail
          treino={treinoClassico}
          alunoId="aluno-1"
          onBack={vi.fn()}
        />
      );
      expect(screen.getByPlaceholderText("Descrição do treino")).toBeTruthy();
    }).not.toThrow();
  });

  it("readOnly esconde o botão Salvar", () => {
    render(
      <WorkoutDetail
        treino={treinoClassico}
        alunoId="aluno-1"
        onBack={vi.fn()}
        readOnly
      />
    );

    expect(screen.getByPlaceholderText("Descrição do treino")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Salvar/i })).toBeNull();
  });
});