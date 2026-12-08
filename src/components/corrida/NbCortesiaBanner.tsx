import { motion } from "framer-motion";
import { useBonusSemestral } from "@/hooks/useBonusSemestral";

/**
 * Abertura institucional da página /corrida. Com a promoção do Semestral ligada,
 * anuncia o 7º mês de cortesia; desligada (ou ainda carregando), mostra a chamada neutra.
 * Só título: sem logo, subtítulo, etiqueta nem lista de benefícios (dono, 08/12/2026).
 * Sem interações — a escolha de caminho acontece na seção seguinte.
 */
const NbCortesiaBanner = () => {
  const { disponivel: promo } = useBonusSemestral();
  return (
    <section className="relative w-full overflow-hidden bg-accent py-20 md:py-28">
      <div className="relative z-10 container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          <h1 className="font-display text-3xl md:text-5xl lg:text-6xl font-bold text-accent-foreground leading-tight max-w-4xl mx-auto">
            {promo ? (
              <>
                Feche 6 meses de assessoria de corrida e{" "}
                <span className="text-primary">ganhe o 7º mês de cortesia</span>.
              </>
            ) : (
              <>Assessoria de corrida na Fortem — monte seu plano e comece agora.</>
            )}
          </h1>
        </motion.div>
      </div>
    </section>
  );
};

export default NbCortesiaBanner;
