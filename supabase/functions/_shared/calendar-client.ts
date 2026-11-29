// Recognize subscription clients without retaining headers or device identifiers.
// Browser previews, link scanners and unknown clients never confirm integration.
export function acessoAppCalendario(method: string, userAgent: string): boolean {
  return method === "GET" && /Google-Calendar-Importer|CalendarAgent|dataaccessd|DAVKit|Calendar\/|iCal\/|CalDAV/i.test(userAgent);
}