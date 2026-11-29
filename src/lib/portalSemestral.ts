import { z } from "zod";
import { dataHojeBrasilia } from "../../supabase/functions/_shared/promo10-publico";

export const opcaoSemestralSchema = z.object({
  tipo: z.literal("semestral_agregadora"), codigo: z.string(), nome: z.string(),
  agregadora: z.enum(["wellhub", "totalpass"]), frequencia: z.enum(["2x", "3x"]),
  valor_mensal: z.number(), vendavel_ate: z.string().nullable(),
});
export const estadoSemestralSchema = z.object({
  ok: z.literal(true), segmento: z.string().nullable(), opcoes: z.array(opcaoSemestralSchema),
  interesse: z.object({ codigo: z.string(), detalhes: z.record(z.unknown()), status: z.string() }).nullable(),
});
export type OpcaoSemestral = z.infer<typeof opcaoSemestralSchema>;
export type EstadoSemestral = z.infer<typeof estadoSemestralSchema>;

export function opcoesVigentes(estado: EstadoSemestral | undefined, agora = new Date()): OpcaoSemestral[] {
  if (!estado || !["wellhub", "totalpass"].includes(estado.segmento ?? "")) return [];
  const hoje = dataHojeBrasilia(agora);
  return estado.opcoes.filter(o => o.agregadora === estado.segmento && (!o.vendavel_ate || hoje <= o.vendavel_ate));
}
export function nomeSemestral(o: OpcaoSemestral) {
  return o.nome.toLowerCase().includes("pro") ? "Pro Semestral" : "Start Semestral";
}
export function prazoSemestral(opcoes: OpcaoSemestral[]) {
  const data = opcoes.map(o => o.vendavel_ate).filter((d): d is string => !!d).sort()[0];
  return data ? `${data.slice(8, 10)}/${data.slice(5, 7)}` : null;
}