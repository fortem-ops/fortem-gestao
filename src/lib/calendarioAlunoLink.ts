// Estado do link de calendário do portal do aluno. O link (token) só existe na resposta de "renovar".
export interface EstadoCalendario {
  conectado: boolean;
  criado_em: string | null;
  integrado_em: string | null;
  primeiro_acesso_em: string | null;
  revogado_em: string | null;
  revogado_pela_equipe: boolean;
  aluno_ativo: boolean;
}
export interface RespostaCalendario { estado: EstadoCalendario; token: string | null }

const texto = (o: Record<string, unknown>, k: string) => (typeof o[k] === "string" ? (o[k] as string) : null);

export function lerRespostaCalendario(value: unknown): RespostaCalendario {
  if (!value || typeof value !== "object") throw new Error("Não foi possível consultar o calendário.");
  const o = value as Record<string, unknown>;
  const token = texto(o, "token");
  return {
    estado: {
      conectado: o.conectado === true,
      criado_em: texto(o, "criado_em"),
      integrado_em: texto(o, "integrado_em"),
      primeiro_acesso_em: texto(o, "primeiro_acesso_em"),
      revogado_em: texto(o, "revogado_em"),
      revogado_pela_equipe: o.revogado_pela_equipe === true,
      aluno_ativo: o.aluno_ativo !== false,
    },
    token: token && /^[0-9a-f]{64}$/.test(token) ? token : null,
  };
}

export function urlFeedAluno(baseUrl: string, token: string | null) {
  const https = token ? `${baseUrl}/functions/v1/agenda-ics?token=${token}` : "";
  return { https, webcal: https.replace(/^https?:\/\//, "webcal://") };
}

export const dataCurta = (s: string | null) => (s ? new Date(s).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "");
