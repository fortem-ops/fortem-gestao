import { describe, expect, it } from "vitest";
import { acessoAppCalendario } from "../../supabase/functions/_shared/calendar-client";
import { textoBeneficiosPortal } from "@/lib/portalBeneficiosTexto";

describe("Acesso de assinatura do calendário", () => {
  it.each(["Google-Calendar-Importer", "CalendarAgent/1.0", "dataaccessd/1.0", "DAVKit/1.0", "iCal/10.0", "Calendar/1.0"])("reconhece %s sem guardar identificadores", (ua) => {
    expect(acessoAppCalendario("GET", ua)).toBe(true);
  });
  it.each(["Mozilla/5.0 Safari/605.1", "Mozilla/5.0 Chrome/130", "", "Googlebot", "WhatsApp/1.0", "curl/8"])("não confirma acesso de navegador ou prévia: %s", (ua) => {
    expect(acessoAppCalendario("GET", ua)).toBe(false);
  });
  it("HEAD e OPTIONS não contam como integração", () => {
    expect(acessoAppCalendario("HEAD", "CalendarAgent/1.0")).toBe(false);
    expect(acessoAppCalendario("OPTIONS", "CalendarAgent/1.0")).toBe(false);
  });
});
describe("Avisos históricos do portal", () => {
  it("normaliza o programa sem alterar os clubes de alunos", () => {
    expect(textoBeneficiosPortal("Você ganhou 50 pontos no Clube FORTEM.")).toBe("Você ganhou 50 pontos nos Benefícios FORTEM.");
    expect(textoBeneficiosPortal("Seu clube Corrida foi aprovado.")).toBe("Seu clube Corrida foi aprovado.");
    expect(textoBeneficiosPortal("Entre no Clube Corrida.")).toBe("Entre no Clube Corrida.");
    expect(textoBeneficiosPortal("50 pontos extras no Clube.")).toBe("50 pontos extras nos Benefícios FORTEM.");
  });
});