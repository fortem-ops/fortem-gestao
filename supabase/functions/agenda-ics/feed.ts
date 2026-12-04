// Feed ICS do Portal do Aluno, sem Deno: testável no Vitest com RPC e dados simulados.
// O conteúdo do calendário (eventos, janela e textos) é o mesmo de antes; só a autenticação mudou.
const TZ = "America/Sao_Paulo";
const PRODID = "-//Fortem//Agenda Aluno//PT-BR";

// SP is UTC-3 all year (no DST since 2019).
const SP_OFFSET_MIN = -180;

function pad(n: number) { return String(n).padStart(2, "0"); }

// Format a local (São Paulo) date+time (YYYY-MM-DD, HH:MM:SS) into ICS UTC (YYYYMMDDTHHMMSSZ)
function toIcsUtc(dateStr: string, timeStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm, ss] = (timeStr + ":00").split(":").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d, hh, mm, ss || 0) - SP_OFFSET_MIN * 60_000);
  return `${utc.getUTCFullYear()}${pad(utc.getUTCMonth() + 1)}${pad(utc.getUTCDate())}T${pad(utc.getUTCHours())}${pad(utc.getUTCMinutes())}${pad(utc.getUTCSeconds())}Z`;
}

function escapeIcs(text: string): string {
  return (text || "")
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function foldLine(line: string): string {
  if (line.length <= 75) return line;
  const parts: string[] = [];
  let i = 0;
  while (i < line.length) {
    parts.push((i === 0 ? "" : " ") + line.slice(i, i + 73));
    i += 73;
  }
  return parts.join("\r\n");
}

export function buildCalendar(name: string, events: string[]): string {
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:${PRODID}`, "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcs(name)}`, `X-WR-TIMEZONE:${TZ}`,
    "BEGIN:VTIMEZONE", `TZID:${TZ}`, "BEGIN:STANDARD", "DTSTART:19700101T000000",
    "TZOFFSETFROM:-0300", "TZOFFSETTO:-0300", "TZNAME:-03", "END:STANDARD", "END:VTIMEZONE",
    ...events, "END:VCALENDAR", "",
  ];
  return lines.map(foldLine).join("\r\n");
}

export interface Treino { id: string; data: string; horario_inicio: unknown; horario_fim: unknown }
export interface Servico {
  id: string; atividade: string | null; local: string | null; dia_semana: unknown;
  horario_inicio: unknown; horario_fim: unknown; data_especifica: string | null; data_inicio: string | null;
}
export interface Excecao { agenda_id: string; data_excecao: string }
export interface DadosAluno { treinos: Treino[]; servicos: Servico[]; excecoes: Excecao[] }

export const dateFmt = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function janela(agora: Date) {
  return { past: new Date(agora.getTime() - 14 * 86400_000), future: new Date(agora.getTime() + 90 * 86400_000) };
}

/** Monta o ICS do aluno exatamente como antes da etapa 1 de segurança. */
export function montarIcsAluno(nome: string | null, dados: DadosAluno, today: Date): string {
  const calName = `Fortem — ${nome ?? "Agenda"}`;
  const { past } = janela(today);
  const events: string[] = [];
  const nowStamp = toIcsUtc(dateFmt(today), `${pad(today.getUTCHours())}:${pad(today.getUTCMinutes())}:${pad(today.getUTCSeconds())}`);

  for (const t of dados.treinos) {
    const dt = t.data;
    const hi = String(t.horario_inicio).slice(0, 8);
    const hf = String(t.horario_fim).slice(0, 8);
    events.push("BEGIN:VEVENT", `UID:treino-${t.id}@fortem`, `DTSTAMP:${nowStamp}`, `DTSTART:${toIcsUtc(dt, hi)}`,
      `DTEND:${toIcsUtc(dt, hf)}`, `SUMMARY:${escapeIcs("Treino — Fortem")}`, `LOCATION:${escapeIcs("Fortem")}`, "END:VEVENT");
  }

  const excecoesByAgenda = new Map<string, string[]>();
  for (const e of dados.excecoes) {
    const arr = excecoesByAgenda.get(e.agenda_id) ?? [];
    excecoesByAgenda.set(e.agenda_id, arr);
    arr.push(e.data_excecao);
  }
  const BYDAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

  for (const s of dados.servicos) {
    const summary = `${s.atividade ?? "Serviço"} — Fortem`;
    const loc = s.local ?? "";
    const hi = String(s.horario_inicio).slice(0, 8);
    const hf = String(s.horario_fim).slice(0, 8);
    if (s.data_especifica) {
      events.push("BEGIN:VEVENT", `UID:servico-${s.id}@fortem`, `DTSTAMP:${nowStamp}`, `DTSTART:${toIcsUtc(s.data_especifica, hi)}`,
        `DTEND:${toIcsUtc(s.data_especifica, hf)}`, `SUMMARY:${escapeIcs(summary)}`, `LOCATION:${escapeIcs(loc)}`, "END:VEVENT");
      continue;
    }
    const dia = Number(s.dia_semana);
    if (!Number.isInteger(dia) || dia < 0 || dia > 6) continue;
    const baseStart = s.data_inicio ? new Date(`${s.data_inicio}T12:00:00`) : new Date(past);
    const start = baseStart > past ? baseStart : new Date(past);
    while (start.getDay() !== dia) start.setDate(start.getDate() + 1);
    const firstDate = dateFmt(start);
    const lines = ["BEGIN:VEVENT", `UID:servico-${s.id}@fortem`, `DTSTAMP:${nowStamp}`, `DTSTART:${toIcsUtc(firstDate, hi)}`,
      `DTEND:${toIcsUtc(firstDate, hf)}`, `RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[dia]}`, `SUMMARY:${escapeIcs(summary)}`, `LOCATION:${escapeIcs(loc)}`];
    const excs = excecoesByAgenda.get(s.id) ?? [];
    if (excs.length > 0) lines.push(`EXDATE:${excs.map((d) => toIcsUtc(d, hi)).join(",")}`);
    lines.push("END:VEVENT");
    events.push(...lines);
  }
  return buildCalendar(calName, events);
}

export const TOKEN_RE = /^[0-9a-f]{64}$/;
export const ICAL_HEADERS: Record<string, string> = {
  "Content-Type": "text/calendar; charset=utf-8",
  "Cache-Control": "private, no-store",
  "Access-Control-Allow-Origin": "*",
};
export interface RespostaHttp { status: number; headers: Record<string, string>; body: string }
export interface DepsFeed {
  /** fn_aluno_calendario_feed(p_token, p_registrar) */
  rpc: (token: string, registrar: boolean) => Promise<unknown>;
  carregar: (alunoId: string, inicio: string, fim: string) => Promise<DadosAluno>;
}

export const calendarioVazio = (): RespostaHttp => ({ status: 200, headers: ICAL_HEADERS, body: buildCalendar("Fortem — Agenda", []) });

/** Link inválido, revogado ou aluno não ativo → calendário vazio (a assinatura do Google/iPhone não quebra). */
export async function responderFeedAluno(token: string | null, registrar: boolean, deps: DepsFeed, agora: Date): Promise<RespostaHttp> {
  if (!token || !TOKEN_RE.test(token)) return calendarioVazio();
  const r = await deps.rpc(token, registrar);
  const o = (r && typeof r === "object" ? r : {}) as Record<string, unknown>;
  if (o.status === "limitado") {
    const ra = Number(o.retry_after) > 0 ? Number(o.retry_after) : 3600;
    return { status: 429, headers: { "Access-Control-Allow-Origin": "*", "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "Retry-After": String(ra) }, body: "Too many requests" };
  }
  if (o.status !== "ok" || typeof o.aluno_id !== "string") return calendarioVazio();
  const { past, future } = janela(agora);
  const dados = await deps.carregar(o.aluno_id, dateFmt(past), dateFmt(future));
  return { status: 200, headers: ICAL_HEADERS, body: montarIcsAluno(typeof o.nome === "string" ? o.nome : null, dados, agora) };
}
