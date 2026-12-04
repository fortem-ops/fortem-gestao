// Utilitários ICS (RFC 5545) sem dependências de Deno; usados pelo feed da equipe.
// São Paulo é UTC-3 o ano todo (sem horário de verão desde 2019).
export const TZ_SP = "America/Sao_Paulo";
const OFFSET_MS = -3 * 3600_000;
const pad = (n: number) => String(n).padStart(2, "0");

const comp = (d: Date) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}`;

/** Instante → carimbo UTC (YYYYMMDDTHHMMSSZ). */
export const carimboUtc = (d: Date) => `${comp(d)}Z`;
/** Instante → hora local de São Paulo, para DTSTART;TZID=America/Sao_Paulo. */
export const horaLocalSp = (d: Date) => comp(new Date(d.getTime() + OFFSET_MS));
/** Instante → data local de São Paulo (YYYY-MM-DD). */
export const dataLocalSp = (d: Date) => new Date(d.getTime() + OFFSET_MS).toISOString().slice(0, 10);

export function escapeIcs(text: string): string {
  return (text || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

export function foldLine(line: string): string {
  if (line.length <= 75) return line;
  const parts: string[] = [];
  for (let i = 0; i < line.length; i += 73) parts.push((i === 0 ? "" : " ") + line.slice(i, i + 73));
  return parts.join("\r\n");
}

export const VTIMEZONE_SP = [
  "BEGIN:VTIMEZONE", `TZID:${TZ_SP}`, "BEGIN:STANDARD", "DTSTART:19700101T000000",
  "TZOFFSETFROM:-0300", "TZOFFSETTO:-0300", "TZNAME:-03", "END:STANDARD", "END:VTIMEZONE",
];

export function calendario(opts: { prodid: string; nome: string; eventos: string[] }): string {
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:${opts.prodid}`, "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcs(opts.nome)}`, `X-WR-TIMEZONE:${TZ_SP}`,
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H",
    ...VTIMEZONE_SP, ...opts.eventos, "END:VCALENDAR", "",
  ].map(foldLine).join("\r\n");
}
