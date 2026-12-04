import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { responderFeedAluno, type DepsFeed } from "../../supabase/functions/agenda-ics/feed";
import { AGORA_FIXA, FIX } from "./fixtures/agendaIcsDados";

// O ICS legado foi gerado com o código anterior do agenda-ics (TZ=UTC, mesma hora fixa e mesmos dados).
process.env.TZ = "UTC";
const LEGADO = readFileSync("src/test/fixtures/agendaIcsLegado.ics", "utf8");
const TOKEN = "a".repeat(64);
const deps = (resp: unknown): DepsFeed & { chamadas: unknown[][] } => {
  const chamadas: unknown[][] = [];
  return {
    chamadas,
    rpc: async (t, r) => { chamadas.push([t, r]); return resp; },
    carregar: async (id, ini, fim) => { chamadas.push([id, ini, fim]); return { treinos: FIX.treinos, servicos: FIX.servicos, excecoes: FIX.excecoes }; },
  };
};

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(AGORA_FIXA)); });
afterEach(() => { vi.useRealTimers(); });

describe("agenda-ics do aluno", () => {
  it("conteúdo do ICS idêntico byte a byte ao de antes para um aluno ativo", async () => {
    const d = deps({ status: "ok", aluno_id: FIX.alunoId, nome: FIX.nome });
    const r = await responderFeedAluno(TOKEN, true, d, new Date());
    expect(r.status).toBe(200);
    expect(r.body).toBe(LEGADO);
    expect(r.headers["Content-Type"]).toBe("text/calendar; charset=utf-8");
    expect(d.chamadas[0]).toEqual([TOKEN, true]);
    expect(d.chamadas[1]).toEqual([FIX.alunoId, "2026-11-20", "2027-03-04"]);
  });
  it.each(["invalido", undefined])("link inválido/revogado/aluno não ativo → calendário vazio 200 (%s)", async (s) => {
    const d = deps({ status: s });
    const r = await responderFeedAluno(TOKEN, false, d, new Date());
    expect(r.status).toBe(200);
    expect(r.body).not.toContain("BEGIN:VEVENT");
    expect(r.body).toContain("X-WR-CALNAME:Fortem — Agenda");
    expect(d.chamadas.length).toBe(1);
  });
  it("formato inválido nem consulta o banco", async () => {
    const d = deps({ status: "ok", aluno_id: FIX.alunoId });
    for (const t of [null, "", "curto", "A".repeat(64)]) expect((await responderFeedAluno(t, false, d, new Date())).status).toBe(200);
    expect(d.chamadas.length).toBe(0);
  });
  it("limite: 429 com Retry-After, sem eventos", async () => {
    const r = await responderFeedAluno(TOKEN, false, deps({ status: "limitado", retry_after: 1200 }), new Date());
    expect(r.status).toBe(429);
    expect(r.headers["Retry-After"]).toBe("1200");
    expect(r.body).not.toContain("VEVENT");
  });
  it("index.ts não busca mais pelo token em texto puro", () => {
    const src = readFileSync("supabase/functions/agenda-ics/index.ts", "utf8");
    expect(src).not.toMatch(/\.eq\("token"/);
    expect(src).toContain("fn_aluno_calendario_feed");
  });
});
