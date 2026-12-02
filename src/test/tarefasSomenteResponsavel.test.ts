import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import * as carteiraScope from "@/lib/carteiraScope";

describe("tarefas: cada profissional vê apenas as próprias tarefas", () => {
  it("filtra somente tarefas em que o profissional é responsavel_id (e mantém todas quando responsavelId é null)", () => {
    const fn = (
      carteiraScope as {
        filtrarTarefasDoResponsavel?: <T extends { responsavel_id?: string | null }>(
          tarefas: T[],
          responsavelId: string | null | undefined,
        ) => T[];
      }
    ).filtrarTarefasDoResponsavel;

    expect(typeof fn).toBe("function");

    const gustavo = "prof-gustavo";
    const julia = "prof-julia";
    const jonas = "prof-jonas";
    const alunoCarteira = "aluno-carteira-gustavo";

    const tarefas = [
      { id: "1", responsavel_id: gustavo, aluno_id: alunoCarteira, tipo_auto: "atualizar_treino" },
      { id: "2", responsavel_id: julia, aluno_id: alunoCarteira, tipo_auto: "relatorio_reabilitacao" },
      { id: "3", responsavel_id: jonas, aluno_id: alunoCarteira, tipo_auto: "reavaliacao_funcional" },
      { id: "4", responsavel_id: gustavo, aluno_id: null, tipo_auto: "gravar_video" },
    ];

    const doGustavo = fn!(tarefas, gustavo);
    expect(doGustavo.map((t) => t.id)).toEqual(["1", "4"]);

    const deTodos = fn!(tarefas, null);
    expect(deTodos.map((t) => t.id)).toEqual(["1", "2", "3", "4"]);
  });

  it("TaskCenter e TasksWidget não incluem tarefas de outros profissionais via carteira do aluno", () => {
    const taskCenter = readFileSync(resolve("src/pages/TaskCenter.tsx"), "utf8");
    const tasksWidget = readFileSync(resolve("src/components/dashboard/TasksWidget.tsx"), "utf8");

    expect(taskCenter).not.toContain("fetchAlunosDaCarteira");
    expect(taskCenter).not.toContain("aluno_id.in.");
    expect(tasksWidget).not.toContain("fetchAlunosDaCarteira");
    expect(tasksWidget).not.toContain("aluno_id.in.");
  });
});