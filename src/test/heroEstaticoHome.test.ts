// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { FOTOS_SITE } from "../site/fotos";
import { linkWhatsApp } from "../site/config";

const html = readFileSync(resolve(process.cwd(), "index.html"), "utf8");
const siteHome = readFileSync(resolve(process.cwd(), "src/site/pages/SiteHome.tsx"), "utf8");

type HeroDados = {
  src: string;
  srcset: string;
  sizes: string;
  alt: string;
  width: number;
  height: number;
  rotulo: string;
  h1: string;
  paragrafo: string;
  whatsTexto: string;
  whatsHref: string;
  planosTexto: string;
  planosHref: string;
};

function extrairHeroJson(): HeroDados {
  const m = html.match(/<script id="sp-hero-dados" type="application\/json">([\s\S]*?)<\/script>/);
  if (!m) throw new Error("bloco #sp-hero-dados ausente em index.html");
  return JSON.parse(m[1]) as HeroDados;
}

function extrairScriptHero(): string {
  const m = html.match(/<script id="sp-hero-init">([\s\S]*?)<\/script>/);
  if (!m) throw new Error("script #sp-hero-init ausente em index.html");
  return m[1];
}

function rodarHeroInit(url: string) {
  window.history.replaceState({}, "", url);
  document.body.innerHTML = "";
  const dadosMatch = html.match(/<script id="sp-hero-dados" type="application\/json">[\s\S]*?<\/script>/);
  if (dadosMatch) document.body.insertAdjacentHTML("beforeend", dadosMatch[0]);
  const root = document.createElement("div");
  root.id = "root";
  document.body.appendChild(root);
  // Executa o script inline exatamente como o navegador faz antes do React montar.
  new Function(extrairScriptHero())();
  return root;
}

describe("A3 — Hero estático no index.html", () => {
  it("só insere o hero quando pathname === '/' e sem parâmetro app=", () => {
    const script = extrairScriptHero();
    expect(script).toContain("location.pathname === '/'");
    expect(script).toContain("app=");

    const rootHome = rodarHeroInit("/");
    expect(rootHome.querySelector("h1")).not.toBeNull();
    expect(rootHome.querySelector("img.sp-estatico-img")).not.toBeNull();

    for (const rota of ["/planos", "/facial/responsavel/tok123", "/?app=equipe", "/portal/login", "/equipe"]) {
      const root = rodarHeroInit(rota);
      expect(root.innerHTML, `rota ${rota} deve manter #root vazio`).toBe("");
    }
  });

  it("usa exatamente os mesmos src, srcset, sizes, alt, width e height de FOTOS_SITE['home-hero'] e SiteHome", () => {
    const hero = FOTOS_SITE["home-hero"];
    const esperadoSrcSet = `${hero.src}?w=640 640w, ${hero.src}?w=960 960w, ${hero.src}?w=1280 1280w, ${hero.src} 1920w`;
    const dados = extrairHeroJson();

    expect(dados.src).toBe(hero.src);
    expect(dados.srcset).toBe(esperadoSrcSet);
    expect(dados.sizes).toBe("100vw");
    expect(dados.alt).toBe(hero.descricao);
    expect(dados.width).toBe(hero.width);
    expect(dados.height).toBe(hero.height);

    const root = rodarHeroInit("/");
    const img = root.querySelector("img.sp-estatico-img");
    expect(img?.getAttribute("src")).toBe(hero.src);
    expect(img?.getAttribute("srcset")).toBe(esperadoSrcSet);
    expect(img?.getAttribute("sizes")).toBe("100vw");
    expect(img?.getAttribute("alt")).toBe(hero.descricao);
    expect(img?.getAttribute("width")).toBe(String(hero.width));
    expect(img?.getAttribute("height")).toBe(String(hero.height));
    expect(img?.getAttribute("fetchpriority")).toBe("high");
    expect(img?.getAttribute("loading")).toBe("eager");
  });

  it("mantém rótulo, H1, parágrafo e botões sincronizados com SiteHome.tsx", () => {
    const dados = extrairHeroJson();
    const rotuloHome = siteHome.match(/<p className="sp-rotulo[^"]*">([^<]+)<\/p>/)?.[1]?.trim();
    const h1Home = siteHome.match(/<h1[^>]*>([^<]+)<\/h1>/)?.[1]?.trim();
    const paragrafoHome = siteHome.match(/<p className="mt-5 max-w-lg[^"]*">([^<]+)<\/p>/)?.[1]?.trim();
    const planosHome = siteHome.match(/<Link to="(\/planos)"[^>]*>([^<]+)<\/Link>/);

    expect(dados.rotulo).toBe(rotuloHome);
    expect(dados.h1).toBe(h1Home);
    expect(dados.paragrafo).toBe(paragrafoHome);
    expect(dados.whatsTexto).toBe("Falar no WhatsApp");
    expect(dados.whatsHref).toBe(linkWhatsApp("home"));
    expect(dados.planosTexto).toBe(planosHome?.[2]?.trim());
    expect(dados.planosHref).toBe(planosHome?.[1]);

    const root = rodarHeroInit("/");
    expect(root.querySelector("h1")?.textContent).toBe(h1Home);
    const links = Array.from(root.querySelectorAll(".sp-estatico-acoes a"));
    expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
      ["Falar no WhatsApp", linkWhatsApp("home")],
      ["Ver planos", "/planos"],
    ]);
  });
});