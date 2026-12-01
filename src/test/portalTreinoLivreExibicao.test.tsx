// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { exibicaoSaldoTreino } from "@/lib/portalTreinoLivre";

describe("Exibição de saldo de treino no portal (Livre vs créditos)", () => {
  it("para aluno Livre mostra 'Livre', sem número e sem bloquear agendamento", () => {
    const res = exibicaoSaldoTreino({ livre: true, saldo: 0 });
    expect(res.texto).toBe("Livre");
    expect(res.bloqueia).toBe(false);
    expect(res.texto).not.toMatch(/\d/);
  });

  it("para aluno Livre mesmo com saldo legado mostra 'Livre' sem número", () => {
    const res = exibicaoSaldoTreino({ livre: true, saldo: 156 });
    expect(res.texto).toBe("Livre");
    expect(res.bloqueia).toBe(false);
  });

  it("para aluno não-Livre sem créditos bloqueia e mostra 0", () => {
    const res = exibicaoSaldoTreino({ livre: false, saldo: 0 });
    expect(res.texto).toBe("0");
    expect(res.bloqueia).toBe(true);
  });

  it("para aluno não-Livre com saldo positivo mostra o número e não bloqueia", () => {
    const res = exibicaoSaldoTreino({ livre: false, saldo: 12 });
    expect(res.texto).toBe("12");
    expect(res.bloqueia).toBe(false);
  });
});