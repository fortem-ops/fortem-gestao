import { describe, expect, it } from "vitest";
import { fixoValeNaData } from "@/lib/agendaFixo";
import { horariosLivresNoDia, type HorarioGrade } from "@/lib/horariosLivresServico";

describe("fixoValeNaData", () => {
  it("não exibe horário fixo antes da data_inicio e exibe no dia e semanas seguintes", () => {
    const evento = { tipo: "fixo", data_inicio: "2026-12-10" };
    expect(fixoValeNaData(evento, "2026-12-03")).toBe(false);
    expect(fixoValeNaData(evento, "2026-12-09")).toBe(false);
    expect(fixoValeNaData(evento, "2026-12-10")).toBe(true);
    expect(fixoValeNaData(evento, "2026-12-17")).toBe(true);
  });

  it("mantém horários fixos antigos (sem data_inicio) válidos em qualquer data", () => {
    expect(fixoValeNaData({ tipo: "fixo", data_inicio: null }, "2026-01-01")).toBe(true);
    expect(fixoValeNaData({ tipo: "fixo", data_inicio: undefined }, "2026-12-03")).toBe(true);
  });

  it("não restringe horários avulsos", () => {
    expect(fixoValeNaData({ tipo: "avulso", data_inicio: "2026-12-10" }, "2026-12-03")).toBe(true);
  });
});

describe("horariosLivresNoDia com data_inicio", () => {
  const grade: HorarioGrade[] = [
    { id: "futuro", horario_inicio: "10:00:00", horario_fim: "11:00:00", dia_semana: 4, data_especifica: null, data_inicio: "2026-12-10", profissional_id: "p1" },
    { id: "legado", horario_inicio: "11:00:00", horario_fim: "12:00:00", dia_semana: 4, data_especifica: null, data_inicio: null, profissional_id: "p1" },
  ];
  const agora = new Date(2026, 11, 1, 7, 0);

  it("oculta o horário fixo antes da data_inicio e inclui na data_inicio", () => {
    const antes = horariosLivresNoDia(new Date(2026, 11, 3), grade, [], [], agora);
    expect(antes.map((h) => h.id)).toEqual(["legado"]);

    const noDia = horariosLivresNoDia(new Date(2026, 11, 10), grade, [], [], agora);
    expect(noDia.map((h) => h.id)).toEqual(["futuro", "legado"]);
  });
});