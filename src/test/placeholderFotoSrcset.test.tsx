// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const ajustes: { data: Record<string, unknown> | undefined } = { data: undefined };
vi.mock("@/site/fotosAjuste", async (orig) => {
  const real = await orig<typeof import("@/site/fotosAjuste")>();
  return { ...real, useAjustesFotosSite: () => ajustes, chaveDoSrc: (s?: string) => (s ? "foto-x" : null) };
});

import { PlaceholderFoto, srcSetAutomatico } from "@/site/components/PlaceholderFoto";

const CDN = "/__l5e/assets-v1/abc/estrutura.webp";
const img = (c: HTMLElement) => c.querySelector("img") as HTMLImageElement;

describe("PlaceholderFoto — srcset automático", () => {
  it("foto da CDN gera variantes ?w e a original", () => {
    ajustes.data = undefined;
    const { container } = render(<PlaceholderFoto descricao="x" src={CDN} width={1280} height={720} sizes="50vw" />);
    expect(img(container).getAttribute("srcset")).toBe(`${CDN}?w=400 400w, ${CDN}?w=640 640w, ${CDN}?w=960 960w, ${CDN} 1280w`);
    expect(img(container).getAttribute("sizes")).toBe("50vw");
  });

  it("não inclui larguras maiores ou iguais à original", () => {
    expect(srcSetAutomatico(CDN, 640)).toBe(`${CDN}?w=400 400w, ${CDN} 640w`);
    expect(srcSetAutomatico("https://outro/x.webp", 1280)).toBeUndefined();
  });

  it("foto trocada pela equipe não recebe srcset nem sizes", () => {
    ajustes.data = { "foto-x": { chave: "foto-x", desk: { x: 50, y: 50, zoom: 1 }, mob: { x: 50, y: 50, zoom: 1 }, arquivoPath: "a.webp", src: "https://assinada/a.webp", width: 800, height: 600 } };
    const { container } = render(<PlaceholderFoto descricao="x" src={CDN} width={1280} height={720} sizes="50vw" />);
    expect(img(container).getAttribute("src")).toBe("https://assinada/a.webp");
    expect(img(container).hasAttribute("srcset")).toBe(false);
    expect(img(container).hasAttribute("sizes")).toBe(false);
  });

  it("srcSet explícito (hero) prevalece", () => {
    ajustes.data = undefined;
    const { container } = render(<PlaceholderFoto descricao="x" src={CDN} srcSet="explicito 1w" sizes="100vw" />);
    expect(img(container).getAttribute("srcset")).toBe("explicito 1w");
  });
});
