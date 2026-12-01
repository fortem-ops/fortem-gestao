import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const html = readFileSync(resolve(process.cwd(), "index.html"), "utf8");

describe("index.html — desempenho do site público", () => {
  it("não carrega Facebook SDK nem FB.init", () => {
    expect(html).not.toContain("connect.facebook.net");
    expect(html).not.toContain("FB.init");
  });

  it("faz preload do hero da home somente em '/' com imagesrcset e imagesizes", () => {
    expect(html).toContain("location.pathname === '/'");
    expect(html).toContain('rel="preload" as="image" fetchpriority="high"');
    expect(html).toContain("home-hero.webp?w=640 640w");
    expect(html).toContain('imagesizes="100vw"');
  });

  it("usa o mesmo imagesrcset do preload na imagem do hero estático", () => {
    const preload = html.match(/imagesrcset="([^"]+)"/);
    const dados = html.match(/<script id="sp-hero-dados" type="application\/json">([\s\S]*?)<\/script>/);
    expect(preload).not.toBeNull();
    expect(dados).not.toBeNull();
    const parsed = JSON.parse(dados?.[1] ?? "{}") as { srcset?: string };
    expect(parsed.srcset).toBe(preload?.[1]);
  });

  it("carrega fontes sem bloquear: preconnect + preload as=style com onload + noscript", () => {
    expect(html).toContain('<link rel="preconnect" href="https://fonts.googleapis.com"');
    expect(html).toContain('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin');
    const preload = html.match(/<link rel="preload" as="style" href="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]+)" onload="this\.onload=null;this\.rel='stylesheet'"/);
    expect(preload).not.toBeNull();
    const url = preload?.[1] ?? "";
    expect(url).toContain("display=swap");
    expect(html).toContain(`<noscript><link rel="stylesheet" href="${url}" /></noscript>`);
    expect(html.replace(/<noscript>[\s\S]*?<\/noscript>/g, "")).not.toContain('<link rel="stylesheet" href="https://fonts.googleapis.com');
  });
});