// Regras do feed ICS pessoal da equipe, sem Deno: testáveis no Vitest com RPC simulada.
import { calendario, carimboUtc, dataLocalSp, escapeIcs, horaLocalSp, TZ_SP } from "../_shared/ics.ts";

export interface ItemFeed {
  origem: "servico" | "evento";
  id: string;
  tipo: string;
  titulo: string | null;
  aluno_nome: string | null;
  inicio: string;
  fim: string;
  local: string | null;
  status: string | null;
  atualizado_em: string | null;
}
export type RespostaFeed =
  | { status: "ok"; itens: ItemFeed[] }
  | { status: "invalido" }
  | { status: "limitado"; retry_after: number };

export const TOKEN_RE = /^[0-9a-f]{64}$/;
export const CORPO_NAO_ENCONTRADO = "Not found";
const PRODID = "-//Fortem//Calendario Equipe//PT-BR";
const EPOCA_SEQ = Date.UTC(2026, 0, 1);

export function tituloItem(i: ItemFeed): string {
  if (i.origem === "servico") return i.aluno_nome ? `${i.tipo} · ${i.aluno_nome}` : i.tipo;
  return i.titulo?.trim() || i.tipo;
}

export function montarVevent(i: ItemFeed, agora: Date, baseUrl: string): string[] {
  const ini = new Date(i.inicio), fim = new Date(i.fim);
  const mod = i.atualizado_em ? new Date(i.atualizado_em) : agora;
  const link = `${baseUrl.replace(/\/$/, "")}/calendario-equipe?data=${dataLocalSp(ini)}&visao=dia`;
  return [
    "BEGIN:VEVENT",
    `UID:${i.origem}-${i.id}@equipe.fortem`,
    `DTSTAMP:${carimboUtc(agora)}`,
    `LAST-MODIFIED:${carimboUtc(mod)}`,
    `SEQUENCE:${Math.max(0, Math.floor((mod.getTime() - EPOCA_SEQ) / 1000))}`,
    `DTSTART;TZID=${TZ_SP}:${horaLocalSp(ini)}`,
    `DTEND;TZID=${TZ_SP}:${horaLocalSp(fim)}`,
    `SUMMARY:${escapeIcs(tituloItem(i))}`,
    ...(i.local?.trim() ? [`LOCATION:${escapeIcs(i.local.trim())}`] : []),
    `URL:${link}`,
    `DESCRIPTION:${escapeIcs(`Abrir no Calendário da Equipe: ${link}`)}`,
    `STATUS:${i.status === "cancelado" ? "CANCELLED" : "CONFIRMED"}`,
    "END:VEVENT",
  ];
}

export function montarIcs(itens: ItemFeed[], agora: Date, baseUrl: string): string {
  return calendario({ prodid: PRODID, nome: "FORTEM · Minha agenda", eventos: itens.flatMap((i) => montarVevent(i, agora, baseUrl)) });
}

function lerResposta(v: unknown): RespostaFeed {
  if (!v || typeof v !== "object") return { status: "invalido" };
  const o = v as Record<string, unknown>;
  if (o.status === "ok" && Array.isArray(o.itens)) return { status: "ok", itens: o.itens as ItemFeed[] };
  if (o.status === "limitado") return { status: "limitado", retry_after: Number(o.retry_after) > 0 ? Number(o.retry_after) : 3600 };
  return { status: "invalido" };
}

export interface RespostaHttp { status: number; headers: Record<string, string>; body: string }
const BASE_HEADERS = { "Access-Control-Allow-Origin": "*" };

/** Decide a resposta HTTP do feed. `rpc` chama fn_equipe_calendario_feed. */
export async function responderFeed(token: string | null, rpc: (t: string) => Promise<unknown>, agora: Date, baseUrl: string): Promise<RespostaHttp> {
  const naoEncontrado: RespostaHttp = {
    status: 404, headers: { ...BASE_HEADERS, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" }, body: CORPO_NAO_ENCONTRADO,
  };
  if (!token || !TOKEN_RE.test(token)) return naoEncontrado;
  const r = lerResposta(await rpc(token));
  if (r.status === "invalido") return naoEncontrado;
  if (r.status === "limitado") {
    return { status: 429, headers: { ...BASE_HEADERS, "Content-Type": "text/plain; charset=utf-8", "Retry-After": String(r.retry_after), "Cache-Control": "no-store" }, body: "Too many requests" };
  }
  return {
    status: 200,
    headers: { ...BASE_HEADERS, "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, max-age=900" },
    body: montarIcs(r.itens, agora, baseUrl),
  };
}
