import { describe, it, expect } from "vitest";
import { montarOpcoesProfissionais } from "@/lib/listaProfissionais";

describe("montarOpcoesProfissionais", () => {
  const equipe = [
    { user_id: "prof-1", full_name: "Ana Professora" },
    { user_id: "prof-2", full_name: "Yasmim Sem Alunos" },
  ];
  const profiles = [
    { user_id: "prof-1", full_name: "Ana Professora" },
    { user_id: "prof-2", full_name: "Yasmim Sem Alunos" },
    { user_id: "prof-antigo", full_name: "Carlos Desativado" },
    { user_id: "aluno-1", full_name: "Milena Aluna" },
    { user_id: "aluno-2", full_name: "Haroldo Aluno" },
  ];

  it("não inclui perfis de alunos nas opções, mas mantém todos no profileMap", () => {
    const { professors, profileMap } = montarOpcoesProfissionais(equipe, ["prof-1"], profiles);
    const ids = professors.map((p) => p.id);
    expect(ids).not.toContain("aluno-1");
    expect(ids).not.toContain("aluno-2");
    expect(profileMap["aluno-1"]).toBe("Milena Aluna");
  });

  it("inclui profissional da equipe mesmo sem alunos vinculados", () => {
    const { professors } = montarOpcoesProfissionais(equipe, ["prof-1"], profiles);
    expect(professors.map((p) => p.id)).toContain("prof-2");
  });

  it("mantém responsável antigo/desativado se ainda for responsavel_id de algum aluno", () => {
    const { professors } = montarOpcoesProfissionais(equipe, ["prof-1", "prof-antigo"], profiles);
    expect(professors.map((p) => p.id)).toContain("prof-antigo");
  });
});