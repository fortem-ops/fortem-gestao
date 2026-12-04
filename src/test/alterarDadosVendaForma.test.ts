import { describe, expect, it } from "vitest";
import {
  cobrancaFoiAlterada,
  montarPayloadEdicaoCobranca,
  opcoesFormaPagamentoCobranca,
  podeAbrirEdicaoDadosVenda,
  podeEditarFormaCobranca,
  type LinhaEdicaoCobranca,
} from "@/lib/edicaoCobranca";

const linhaBase: LinhaEdicaoCobranca = {
  id: "cobranca-1",
  status: "pago",
  data_vencimento: "2026-08-27",
  valor: "579.00",
  forma_pagamento: "pix",
  origData: "2026-08-27",
  origValor: "579.00",
  origForma: "cartao_credito_online",
};

describe("edição da forma de pagamento da cobrança", () => {
  it("reconhece uma alteração somente na forma, sem mudar data ou valor", () => {
    expect(cobrancaFoiAlterada(linhaBase)).toBe(true);
    expect(cobrancaFoiAlterada({ ...linhaBase, forma_pagamento: "cartao_credito_online" })).toBe(false);
  });

  it("inclui a forma escolhida no payload de uma cobrança pendente", () => {
    expect(montarPayloadEdicaoCobranca({ ...linhaBase, status: "pendente" }, "pendente")).toEqual({
      data_vencimento: "2026-08-27",
      valor: 579,
      forma_pagamento: "pix",
      status: "pendente",
    });
  });

  it("inclui a forma escolhida sem alterar o status de uma cobrança paga", () => {
    expect(montarPayloadEdicaoCobranca(linhaBase)).toEqual({
      data_vencimento: "2026-08-27",
      valor: 579,
      forma_pagamento: "pix",
    });
  });

  it("permite correção de paga somente para coordenação e mantém pendentes editáveis", () => {
    expect(podeEditarFormaCobranca("pago", true)).toBe(true);
    expect(podeEditarFormaCobranca("pago", false)).toBe(false);
    expect(podeEditarFormaCobranca("pendente", true)).toBe(true);
    expect(podeEditarFormaCobranca("atrasado", true)).toBe(true);
    expect(podeEditarFormaCobranca("cancelado", true)).toBe(false);
  });

  it("abre a edição para contratos só com cobranças pagas quando há permissão", () => {
    expect(podeAbrirEdicaoDadosVenda(true, ["pago"])).toBe(true);
    expect(podeAbrirEdicaoDadosVenda(false, ["pago"])).toBe(false);
    expect(podeAbrirEdicaoDadosVenda(true, ["cancelado"])).toBe(false);
  });

  it("oferece as formas de recebimento e preserva a forma contratual ou legada atual", () => {
    const valores = opcoesFormaPagamentoCobranca("cartao_recorrencia").map((opcao) => opcao.value);
    expect(valores).toContain("cartao_credito_online");
    expect(valores).toContain("pix");
    expect(valores).toContain("cartao_recorrencia");
    expect(new Set(valores).size).toBe(valores.length);

    const legada = opcoesFormaPagamentoCobranca("permuta");
    expect(legada).toContainEqual({ value: "permuta", label: "permuta" });
  });
});
