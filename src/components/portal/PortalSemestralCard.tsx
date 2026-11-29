import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { usePortalSemestral } from "@/hooks/usePortalSemestral";
import { prazoSemestral } from "@/lib/portalSemestral";

export function PortalSemestralCard() {
  const { data, opcoes } = usePortalSemestral();
  if (!opcoes.length) return null;
  const prazo = prazoSemestral(opcoes);
  return <section aria-label="Plano FORTEM" className="portal-semestral portal-semestral-chamada relative space-y-4 p-5">
    <span aria-hidden className="absolute right-0 top-0 h-5 w-5 border-r-2 border-t-2 border-primary-foreground" />
    <span aria-hidden className="absolute bottom-0 left-0 h-5 w-5 border-b-2 border-l-2 border-primary-foreground" />
    <p className="text-[13px] font-bold uppercase">PLANO FORTEM</p>
    <h2 className="text-2xl font-black leading-tight">Garanta o seu valor por 6 meses</h2>
    <p className="text-sm leading-relaxed">A partir de janeiro, a FORTEM sobe de categoria no Wellhub e no TotalPass, e o plano para treinar aqui ficará mais caro nas plataformas. Agora é a melhor condição para fechar direto com a FORTEM: valor fixo por 6 meses, sem multa de cancelamento.</p>
    {prazo && <p className="text-sm font-bold">Condição válida até {prazo}.</p>}
    <Button asChild className="portal-semestral-botao-claro min-h-11 w-full whitespace-normal font-bold uppercase">
      <Link to="/portal/semestral">{data?.interesse ? "Interesse enviado" : "VER MINHAS OPÇÕES"}<ArrowRight /></Link>
    </Button>
  </section>;
}