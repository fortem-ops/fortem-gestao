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

  it("carrega fontes via link preconnect e stylesheet no head", () => {
    expect(html).toContain('<link rel="preconnect" href="https://fonts.googleapis.com"');
    expect(html).toContain('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin');
    expect(html).toContain('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?');
  });
});