// Links de assinatura do calendário pessoal da equipe (feed só leitura servido por equipe-agenda-ics).
export interface UrlsAssinatura { https: string; webcal: string; google: string }

export function urlsAssinatura(supabaseUrl: string, token: string): UrlsAssinatura {
  const https = `${supabaseUrl.replace(/\/$/, "")}/functions/v1/equipe-agenda-ics?token=${encodeURIComponent(token)}`;
  const webcal = https.replace(/^https?:\/\//, "webcal://");
  return { https, webcal, google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}` };
}

export interface EstadoLink { ativo: boolean; criado_em: string | null; ultimo_acesso_em: string | null; token: string | null }
export interface LinkAtivoEquipe { user_id: string; nome: string; criado_em: string; ultimo_acesso_em: string | null }

export function lerEstadoLink(v: unknown): EstadoLink {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const s = (x: unknown) => (typeof x === "string" ? x : null);
  return { ativo: o.ativo === true, criado_em: s(o.criado_em), ultimo_acesso_em: s(o.ultimo_acesso_em), token: s(o.token) };
}

export function lerLinksAtivos(v: unknown): LinkAtivoEquipe[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((x) => {
    const o = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
    if (typeof o.user_id !== "string" || typeof o.criado_em !== "string") return [];
    return [{ user_id: o.user_id, nome: typeof o.nome === "string" ? o.nome : "—", criado_em: o.criado_em,
      ultimo_acesso_em: typeof o.ultimo_acesso_em === "string" ? o.ultimo_acesso_em : null }];
  });
}
