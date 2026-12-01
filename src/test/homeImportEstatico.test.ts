import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const appTsx = readFileSync(resolve(process.cwd(), "src/App.tsx"), "utf8");

describe("A1 — SiteHome importado de forma estática na rota '/'", () => {
  it("importa SiteHome estaticamente de ./site/pages/SiteHome em App.tsx", () => {
    expect(appTsx).toMatch(/import\s+\{\s*SiteHome\s*\}\s+from\s+["']\.\/site\/pages\/SiteHome["']/);
  });

  it("não usa lazyWithReload para SiteHome nem Suspense na rota '/'", () => {
    expect(appTsx).not.toMatch(/const\s+SiteHome\s*=\s*lazyWithReload/);
    expect(appTsx).toMatch(/<Route\s+path="\/"\s+element=\{\s*<SiteHome\s*\/>\s*\}\s*\/>/);
  });
});