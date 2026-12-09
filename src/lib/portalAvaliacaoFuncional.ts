import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

export type CategoriaPlanoAvaliacao =
  | "agregador"
  | "start"
  | "start_plus"
  | "power"
  | "pro"
  | "vip"
  | "max"
  | "outros";

export interface PrecosAvaliacaoFuncional {
  agregador: number;
  start: number;
  start_plus: number;
  power: number;
  pro: number;
  vip: number;
  max: number;
  outros: number;
  a_partir_de: number;
}

export interface ProximaAvaliacaoPortal {
  id: string;
  data_especifica: string;
  horario_inicio: string;
  horario_fim: string;
  local: string | null;
}

export interface ReservaAvaliacaoPendente {
  id: string;
  data_especifica: string;
  horario_inicio: string;
  horario_fim: string;
  expira_em: string;
  token: string;
}

export interface ResumoAvaliacaoPortal {
  ok: boolean;
  erro?: string;
  tem_responsavel: boolean;
  responsavel_nome: string | null;
  categoria_plano: CategoriaPlanoAvaliacao;
  plano_tipo: string | null;
  eh_agregador: boolean;
  creditos_disponiveis: number;
  creditos_plano: number;
  creditos_avulso: number;
  preco: number;
  a_partir_de: number;
  proxima_avaliacao: ProximaAvaliacaoPortal | null;
  reserva_pendente: ReservaAvaliacaoPendente | null;
}

export interface HorarioAvaliacaoPortal {
  agenda_id: string;
  data_especifica: string;
  horario_inicio: string;
  horario_fim: string;
  local: string | null;
  profissional_id: string;
}

export const PRECOS_AVALIACAO_CHAVE = "avaliacao_funcional_precos";
export const WHATSAPP_FORTEM = "555135199451";
export const MSG_WHATSAPP_SEM_HORARIO = "Olá! Quero agendar minha Avaliação Funcional.";
export const MSG_WHATSAPP_OUTRO_HORARIO = "Olá! Quero agendar minha Avaliação Funcional em outro horário.";

export const CAMPOS_PRECO_AVALIACAO: ReadonlyArray<{
  chave: keyof PrecosAvaliacaoFuncional;
  rotulo: string;
  ajuda?: string;
}> = [
  { chave: "agregador", rotulo: "Agregador (Wellhub / TotalPass)" },
  { chave: "start", rotulo: "Start" },
  { chave: "start_plus", rotulo: "Start+" },
  { chave: "power", rotulo: "Power" },
  { chave: "pro", rotulo: "Pro" },
  { chave: "vip", rotulo: "VIP" },
  { chave: "max", rotulo: "Max" },
  { chave: "outros", rotulo: "Demais casos", ajuda: "Sem plano principal, só Corrida ou Consultoria" },
  { chave: "a_partir_de", rotulo: 'Texto "a partir de"', ajuda: "Exibido no aviso de desconto para agregadores" },
];

export function urlWhatsappAvaliacao(tipo: "sem_horario" | "outro_horario"): string {
  const msg = tipo === "sem_horario" ? MSG_WHATSAPP_SEM_HORARIO : MSG_WHATSAPP_OUTRO_HORARIO;
  return `https://wa.me/${WHATSAPP_FORTEM}?text=${encodeURIComponent(msg)}`;
}

export function classificarPlanoAvaliacao(
  tipo?: string | null,
  atividade?: string | null,
  codigo?: string | null,
): CategoriaPlanoAvaliacao {
  const t = (tipo ?? "").trim().toLowerCase();
  const a = (atividade ?? "").trim().toLowerCase();
  const c = (codigo ?? "").trim().toLowerCase();
  if (!t) return "outros";
  if (/(gympass|wellhub|total ?pass)/i.test(t)) return "agregador";
  if (a === "corrida" || /(^|[^a-z])corrida([^a-z]|$)/.test(t) || /consultoria/.test(t) || /consultoria/.test(c)) {
    return "outros";
  }
  if (/(^|[^a-z])start\+/.test(t)) return "start_plus";
  if (/(^|[^a-z])start([^a-z+]|$)/.test(t) || c.startsWith("start_")) return "start";
  if (/(^|[^a-z])power([^a-z]|$)/.test(t) || c.startsWith("power_")) return "power";
  if (/(^|[^a-z])pro([^a-z]|$)/.test(t) || c.startsWith("pro_")) return "pro";
  if (/(^|[^a-z])vip([^a-z]|$)/.test(t)) return "vip";
  if (/(^|[^a-z])max([^a-z]|$)/.test(t)) return "max";
  return "outros";
}

export function precoAvaliacaoPorCategoria(
  precos: PrecosAvaliacaoFuncional,
  categoria: CategoriaPlanoAvaliacao,
): number {
  const valor = precos[categoria];
  return Number.isFinite(valor) && valor > 0 ? valor : precos.outros;
}

export function formatarReaisAvaliacao(valor: number): string {
  const inteiro = Math.abs(valor - Math.round(valor)) < 0.005;
  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: inteiro ? 0 : 2,
    maximumFractionDigits: inteiro ? 0 : 2,
  });
}

export function textoUltimaAvaliacao(dataIso?: string | null): string {
  if (!dataIso) return "Você ainda não fez sua avaliação funcional";
  const d = parseISO(dataIso.length === 10 ? `${dataIso}T12:00:00` : dataIso);
  if (Number.isNaN(d.getTime())) return "Você ainda não fez sua avaliação funcional";
  return `Última avaliação: ${format(d, "dd/MM/yyyy")}`;
}

export function textoCreditosAvaliacao(creditosDisponiveis: number, creditosPlano: number): string {
  const singular = creditosDisponiveis === 1;
  const sufixo = creditosPlano > 0 ? " no seu plano" : "";
  return `${creditosDisponiveis} ${singular ? "avaliação disponível" : "avaliações disponíveis"}${sufixo}`;
}

export function formatarDataHoraCurta(dataIso: string, horario: string): string {
  const d = parseISO(`${dataIso}T12:00:00`);
  const dia = Number.isNaN(d.getTime()) ? dataIso : format(d, "EEE, dd/MM", { locale: ptBR });
  return `${dia} às ${horario.slice(0, 5)}`;
}

export function validarPrecosAvaliacao(precos: PrecosAvaliacaoFuncional): string | null {
  for (const campo of CAMPOS_PRECO_AVALIACAO) {
    const v = precos[campo.chave];
    if (!Number.isFinite(v) || v <= 0) {
      return `Informe um valor válido maior que zero para "${campo.rotulo}".`;
    }
  }
  return null;
}