import { describe, it, expect } from "vitest";
import { escolherDespesaPendente } from "../../supabase/functions/conciliar-extrato-diario/match";

describe("escolherDespesaPendente (conciliação por nome + valor)", () => {
  const pendentes30Nov = [
    { id: "thais-13", descricao: "13º 1ª parcela Thaís dos Santos Bobroski (2026)", valor: 978.75 },
    { id: "jonas-13", descricao: "13º 1ª parcela Jonas Santos Hubner (2026)", valor: 2070.75 },
    { id: "cristiano-13", descricao: "13º 1ª parcela Cristiano Ransolin (2026)", valor: 864.5 },
    { id: "cristiano-vt", descricao: "Cristiano Ransolin", valor: 222.6 },
    { id: "vanessa-13", descricao: "13º 1ª parcela Vanessa Moreira Coutinho (2026)", valor: 1118.75 },
    { id: "vanessa-vt", descricao: "Vanessa Moreira Coutinho", valor: 222.6 },
  ];

  it("escolhe Thaís (não Jonas) quando o extrato traz 'Thais dos Santos Bob'", () => {
    const r = escolherDespesaPendente(
      pendentes30Nov,
      { valor: 978.75, texto: "Pix enviado PIX ENVIADO - Cp :18236120-Thais dos Santos Bob" },
    );
    expect(r).toEqual({ tipo: "encontrado", despesa: pendentes30Nov[0], confianca: "exata" });
  });

  it("escolhe Jonas (não Thaís) quando o extrato traz 'JONAS SANTOS HUBNER'", () => {
    const r = escolherDespesaPendente(
      pendentes30Nov,
      { valor: 2070.75, texto: "Pix enviado PIX ENVIADO - Cp :60701190-JONAS SANTOS HUBNER" },
    );
    expect(r).toEqual({ tipo: "encontrado", despesa: pendentes30Nov[1], confianca: "exata" });
  });

  it("desempata pelo valor exato quando há duas despesas pendentes da mesma pessoa (Cristiano 864,50 vs 222,60)", () => {
    const r = escolherDespesaPendente(
      pendentes30Nov,
      { valor: 864.5, texto: "Pix enviado PIX ENVIADO - Cp :00000000-CRISTIANO RANSOLIN" },
    );
    expect(r).toEqual({ tipo: "encontrado", despesa: pendentes30Nov[2], confianca: "exata" });
  });

  it("retorna multiplos quando há dois candidatos com o mesmo nome e mesmo valor", () => {
    const duplicadas = [
      { id: "a", descricao: "13º 1ª parcela Cristiano Ransolin (2026)", valor: 864.5 },
      { id: "b", descricao: "Adiantamento Cristiano Ransolin (2026)", valor: 864.5 },
    ];
    const r = escolherDespesaPendente(
      duplicadas,
      { valor: 864.5, texto: "Pix enviado PIX ENVIADO - Cp :00000000-CRISTIANO RANSOLIN" },
    );
    expect(r).toEqual({ tipo: "multiplos" });
  });

  it("não casa por apenas 1 palavra genérica em comum quando a pessoa tem nome composto", () => {
    const soJonas = [
      { id: "jonas-13", descricao: "13º 1ª parcela Jonas Santos Hubner (2026)", valor: 2070.75 },
    ];
    const r = escolherDespesaPendente(
      soJonas,
      { valor: 978.75, texto: "Pix enviado PIX ENVIADO - Cp :18236120-Thais dos Santos Bob" },
    );
    expect(r).toEqual({ tipo: "nenhum" });
  });
});