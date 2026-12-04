import { describe, it, expect } from "vitest";
import {
  houveAlteracaoEventoFixo,
  precisaPerguntarEscopo,
  montarAlteracaoAvulsa,
  type CamposEventoFixo,
} from "@/lib/edicaoAgendaFixa";

const baseEvento: CamposEventoFixo = {
  atividade: "Nutrição",
  local: "Sala de Nutrição",
  tipo: "fixo",
  dia_semana: 3,
  data_inicio: "2026-12-01",
  horario_inicio: "08:00:00",
  horario_fim: "09:00:00",
  profissional_id: "prof-1",
  consultor_id: null,
  protocolo: null,
  observacoes: "Original",
  visivel_portal: true,
};

describe("edicaoAgendaFixa", () => {
  it("pergunta o escopo apenas quando é horário fixo com data, houve alteração e não é vínculo de aluno", () => {
    expect(
      precisaPerguntarEscopo({
        editEventTipo: "fixo",
        cellDateStr: "2026-12-09",
        alterado: true,
        vinculandoAluno: false,
      }),
    ).toBe(true);

    expect(
      precisaPerguntarEscopo({
        editEventTipo: "avulso",
        cellDateStr: "2026-12-09",
        alterado: true,
        vinculandoAluno: false,
      }),
    ).toBe(false);

    expect(
      precisaPerguntarEscopo({
        editEventTipo: "fixo",
        cellDateStr: "2026-12-09",
        alterado: false,
        vinculandoAluno: false,
      }),
    ).toBe(false);

    expect(
      precisaPerguntarEscopo({
        editEventTipo: "fixo",
        cellDateStr: "2026-12-09",
        alterado: true,
        vinculandoAluno: true,
      }),
    ).toBe(false);

    expect(
      precisaPerguntarEscopo({
        editEventTipo: "fixo",
        cellDateStr: null,
        alterado: true,
        vinculandoAluno: false,
      }),
    ).toBe(false);
  });

  it("detecta alteração em campos editáveis e ignora segundos em horário", () => {
    expect(
      houveAlteracaoEventoFixo(baseEvento, {
        ...baseEvento,
        horario_inicio: "08:00",
        horario_fim: "09:00",
      }),
    ).toBe(false);

    expect(
      houveAlteracaoEventoFixo(baseEvento, {
        ...baseEvento,
        horario_inicio: "10:00",
        horario_fim: "11:00",
      }),
    ).toBe(true);
  });

  it("monta alteração avulsa com linha avulsa na data clicada e exceção do modelo", () => {
    const res = montarAlteracaoAvulsa({
      agendaId: "agenda-fixa-1",
      cellDateStr: "2026-12-09",
      base: {
        atividade: "Nutrição",
        local: "Sala de Nutrição",
        horario_inicio: "10:00",
        horario_fim: "11:00",
        profissional_id: "prof-2",
        consultor_id: null,
        protocolo: null,
        observacoes: "Só hoje",
        visivel_portal: true,
      },
    });

    expect(res.linhaAvulsa).toEqual({
      atividade: "Nutrição",
      local: "Sala de Nutrição",
      tipo: "avulso",
      data_especifica: "2026-12-09",
      dia_semana: 3,
      data_inicio: null,
      horario_inicio: "10:00",
      horario_fim: "11:00",
      profissional_id: "prof-2",
      consultor_id: null,
      protocolo: null,
      observacoes: "Só hoje",
      visivel_portal: true,
      aluno_id: null,
      credito_origem: null,
    });
    expect(res.excecao).toEqual({
      agenda_id: "agenda-fixa-1",
      data_excecao: "2026-12-09",
    });
  });
});