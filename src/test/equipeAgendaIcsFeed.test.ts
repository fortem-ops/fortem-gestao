import { describe, expect, it } from "vitest";
import { CORPO_NAO_ENCONTRADO, montarIcs, responderFeed, type ItemFeed } from "../../supabase/functions/equipe-agenda-ics/feed";
import { urlsAssinatura } from "@/lib/calendarioEquipeIcs";

const TOKEN = "a".repeat(64);
const AGORA = new Date("2026-12-04T15:00:00Z");
const BASE = "https://soufortem.com.br";
const servico: ItemFeed = {
  origem: "servico", id: "11111111-1111-1111-1111-111111111111", tipo: "Avaliação Funcional", titulo: "Avaliação Funcional",
  aluno_nome: "Fulano da Silva", inicio: "2026-12-07T10:00:00+00:00", fim: "2026-12-07T11:00:00+00:00",
  local: "FORTEM Matriz", status: "agendado", atualizado_em: "2026-12-03T18:22:11+00:00",
};
const evento: ItemFeed = {
  origem: "evento", id: "22222222-2222-2222-2222-222222222222", tipo: "Reunião Técnica", titulo: "Reunião Técnica",
  aluno_nome: null, inicio: "2026-12-08T17:00:00+00:00", fim: "2026-12-08T18:00:00+00:00",
  local: null, status: "cancelado", atualizado_em: "2026-12-04T12:00:00+00:00",
};
const rpcOk = (itens: ItemFeed[]) => async () => ({ status: "ok", itens });

describe("ICS da equipe", () => {
  it("título com nome do aluno, fuso de Brasília, local, link e status", () => {
    const ics = montarIcs([servico, evento], AGORA, BASE);
    expect(ics).toContain("SUMMARY:Avaliação Funcional · Fulano da Silva");
    expect(ics).toContain("DTSTART;TZID=America/Sao_Paulo:20261207T070000");
    expect(ics).toContain("DTEND;TZID=America/Sao_Paulo:20261207T080000");
    expect(ics).toContain("TZID:America/Sao_Paulo");
    expect(ics).toContain("TZOFFSETTO:-0300");
    expect(ics).toContain("LOCATION:FORTEM Matriz");
    expect(ics).toContain("URL:https://soufortem.com.br/calendario-equipe?data=2026-12-07&visao=dia");
    expect(ics).toContain("LAST-MODIFIED:20261203T182211Z");
    expect(ics).toContain("DTSTAMP:20261204T150000Z");
    expect(ics).toContain("SUMMARY:Reunião Técnica");
    expect(ics).toMatch(/UID:evento-2222[^\r]*\r\n(?:[^\r]*\r\n)*?STATUS:CANCELLED/);
    expect(ics.split("\r\n").filter((l) => l === "STATUS:CONFIRMED")).toHaveLength(1);
  });
  it("UID estável entre duas gerações", () => {
    const uids = (s: string) => s.split("\r\n").filter((l) => l.startsWith("UID:"));
    const a = montarIcs([servico, evento], AGORA, BASE);
    const b = montarIcs([servico, evento], new Date("2026-12-05T09:00:00Z"), BASE);
    expect(uids(a)).toEqual(uids(b));
    expect(uids(a)).toEqual(["UID:servico-11111111-1111-1111-1111-111111111111@equipe.fortem", "UID:evento-22222222-2222-2222-2222-222222222222@equipe.fortem"]);
  });
  it("escapa vírgula e ponto e vírgula do texto", () => {
    expect(montarIcs([{ ...servico, aluno_nome: "Ana, Bia; Cia" }], AGORA, BASE)).toContain("SUMMARY:Avaliação Funcional · Ana\\, Bia\\; Cia");
  });
});

describe("resposta HTTP do feed", () => {
  it("200 com calendário quando o token vale", async () => {
    const r = await responderFeed(TOKEN, rpcOk([servico]), AGORA, BASE);
    expect(r.status).toBe(200);
    expect(r.headers["Content-Type"]).toContain("text/calendar");
    expect(r.body).toContain("BEGIN:VCALENDAR");
  });
  it("token inválido, revogado ou sem papel: 404 com o mesmo corpo, sem chamar o banco para formato errado", async () => {
    let chamadas = 0;
    const invalido = async () => { chamadas++; return { status: "invalido" }; };
    const a = await responderFeed(TOKEN, invalido, AGORA, BASE);
    const b = await responderFeed("curto", invalido, AGORA, BASE);
    const c = await responderFeed(null, invalido, AGORA, BASE);
    const d = await responderFeed(TOKEN, async () => null, AGORA, BASE);
    for (const r of [a, b, c, d]) { expect(r.status).toBe(404); expect(r.body).toBe(CORPO_NAO_ENCONTRADO); }
    expect(a).toEqual(b);
    expect(chamadas).toBe(1);
  });
  it("limite estourado: 429 com Retry-After", async () => {
    const r = await responderFeed(TOKEN, async () => ({ status: "limitado", retry_after: 1200 }), AGORA, BASE);
    expect(r.status).toBe(429);
    expect(r.headers["Retry-After"]).toBe("1200");
  });
});

describe("links de assinatura", () => {
  it("monta https, webcal e Google", () => {
    const u = urlsAssinatura("https://x.supabase.co/", TOKEN);
    expect(u.https).toBe(`https://x.supabase.co/functions/v1/equipe-agenda-ics?token=${TOKEN}`);
    expect(u.webcal).toBe(`webcal://x.supabase.co/functions/v1/equipe-agenda-ics?token=${TOKEN}`);
    expect(u.google).toBe(`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(u.webcal)}`);
  });
});
