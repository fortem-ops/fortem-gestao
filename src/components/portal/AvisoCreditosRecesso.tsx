import { PORTAL_CREDITOS_AVISO_TEXTO, portalAvisoCreditosVigente } from "@/lib/portalAvisoCreditos";

interface AvisoCreditosRecessoProps {
  /** Instante de referência (só muda em teste). No app é o agora. */
  agora?: Date;
}

/**
 * Nota temporária sobre o saldo de créditos de treino: o saldo exato será
 * conferido no recesso (19/12/2026 a 03/01/2027). Some sozinha a partir de
 * 04/01/2027 00:00 no horário de Brasília.
 */
export function AvisoCreditosRecesso({ agora = new Date() }: AvisoCreditosRecessoProps) {
  if (!portalAvisoCreditosVigente(agora)) return null;

  return <p className="text-xs leading-relaxed text-[#B1B3B3]">{PORTAL_CREDITOS_AVISO_TEXTO}</p>;
}
