import { describe, expect, it } from "vitest";
import { GATILHOS_EQUIPE, momentoDeEnvio, validarMensagem } from "../../supabase/functions/_shared/push-equipe";

// Fase 3: gatilhos do Calendário da Equipe na lista fechada e regra de expediente.
describe("gatilhos do Calendário da Equipe", () => {
  it("os três gatilhos novos existem com a urgência aprovada", () => {
    expect(GATILHOS_EQUIPE.calendario_evento).toEqual({ urgente: false });
    expect(GATILHOS_EQUIPE.calendario_evento_urgente).toEqual({ urgente: true });
    expect(GATILHOS_EQUIPE.calendario_lembrete).toEqual({ urgente: false });
    expect(validarMensagem("calendario_evento", "Nova Reunião Técnica: seg 07/12, 09:00–10:00", "")).toBeNull();
  });

  it("não urgente na sexta à noite fica para segunda 06:10; urgente sai na hora", () => {
    const sextaNoite = new Date("2026-12-11T23:30:00Z"); // sex 20:30 Brasília
    expect(momentoDeEnvio(sextaNoite, GATILHOS_EQUIPE.calendario_evento.urgente).toISOString()).toBe("2026-12-14T09:10:00.000Z");
    expect(momentoDeEnvio(sextaNoite, GATILHOS_EQUIPE.calendario_evento_urgente.urgente)).toBe(sextaNoite);
  });

  it("lembrete das 07:30 de dia útil sai na hora", () => {
    const seg0730 = new Date("2026-12-07T10:30:00Z");
    expect(momentoDeEnvio(seg0730, GATILHOS_EQUIPE.calendario_lembrete.urgente)).toBe(seg0730);
  });
});
