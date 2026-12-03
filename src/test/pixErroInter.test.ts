import { describe, it, expect } from "vitest";
import { formatarErroPixInter } from "../../supabase/functions/enviar-pagamentos-pix/erro";

describe("formatarErroPixInter", () => {
  it("transforma PIXP97 em mensagem clara de possível limite diário sem sugerir reenvio automático", () => {
    const msg = formatarErroPixInter(
      {
        title: "Houve um erro por aqui",
        detail: "Não foi possível processar o pagamento. Por favor, tente novamente mais tarde. [PIXP97]",
      },
      "",
      422,
    );
    expect(msg).toContain("PIXP97");
    expect(msg.toLowerCase()).toContain("limite");
    expect(msg).toContain("Inter Empresas");
  });

  it("mantém a mensagem padrão HTTP para outros erros do Inter", () => {
    const msg = formatarErroPixInter(
      { title: "Chave inválida", detail: "Chave Pix não encontrada" },
      "",
      400,
    );
    expect(msg).toBe("HTTP 400: Chave inválida — Chave Pix não encontrada");
  });
});