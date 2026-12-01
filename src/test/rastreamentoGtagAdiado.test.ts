// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const scripts = () => document.querySelectorAll('script[src*="googletagmanager.com/gtag/js"]').length;
type Win = { dataLayer?: IArguments[]; gtag?: unknown; requestIdleCallback?: unknown };

async function carregar() {
  vi.resetModules();
  return import("@/site/rastreamento");
}

describe("Google tag com script adiado", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.head.innerHTML = "";
    localStorage.clear();
    const w = window as unknown as Win;
    delete w.dataLayer; delete w.gtag; delete w.requestIdleCallback;
    Object.defineProperty(document, "readyState", { configurable: true, get: () => "loading" });
  });
  afterEach(() => vi.useRealTimers());

  it("fila imediata com consent default negado e script só após load + ocioso, uma vez", async () => {
    const r = await carregar();
    r.iniciarGtag();
    const fila = (window as unknown as Win).dataLayer ?? [];
    expect(Array.from(fila[0])).toEqual(["consent", "default", expect.objectContaining({ ad_storage: "denied", analytics_storage: "denied" })]);
    expect(scripts()).toBe(0);
    window.dispatchEvent(new Event("load"));
    expect(scripts()).toBe(0);
    vi.advanceTimersByTime(1500);
    expect(scripts()).toBe(1);
    r.iniciarGtag();
    window.dispatchEvent(new Event("load"));
    vi.advanceTimersByTime(5000);
    expect(scripts()).toBe(1);
  });

  it("aplicarConsentimento antes do load injeta na hora e não duplica depois", async () => {
    const r = await carregar();
    r.iniciarGtag();
    expect(scripts()).toBe(0);
    r.aplicarConsentimento("aceito");
    expect(scripts()).toBe(1);
    window.dispatchEvent(new Event("load"));
    vi.advanceTimersByTime(5000);
    expect(scripts()).toBe(1);
  });
});
