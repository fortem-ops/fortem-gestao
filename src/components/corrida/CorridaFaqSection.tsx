import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { bonusSemestralDisponivel, type CampanhaItem } from "@/lib/corridaPreco";
import { ScrollReveal } from "./ScrollReveal";

const faqs = [
  {
    q: "A camiseta oficial é obrigatória?",
    a: "Sim. A camiseta é fundamental para a identificação dos alunos, principalmente em treinos longos, provas e treinos de pista. Em situações de emergência, a identificação imediata como integrante da assessoria permite um suporte muito mais rápido e seguro.",
  },
  {
    q: "Como funciona o cancelamento?",
    a: "Você pode cancelar quando quiser. Em planos anuais, o cancelamento antes do fim do período gera multa de 15% sobre o valor do período não utilizado — o restante é devolvido. Inscrições em prova (promocionais ou com valor integral) não são estornadas em nenhuma hipótese, já que representam uma compra de inscrição já processada junto à organização da prova.",
  },
  {
    q: "Sou iniciante, consigo acompanhar?",
    a: "Sim. O acompanhamento é próximo, com os treinadores ajustando o plano ao seu nível desde o primeiro treino.",
  },
];

const CorridaFaqSection = () => {
  // Promoção do Semestral: a pergunta só aparece enquanto ela estiver disponível.
  const { data: bonus } = useQuery({
    queryKey: ["corrida-faq-bonus-semestral"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("corrida_campanha_itens")
        .select("ativo, valido_ate, vagas_totais, vagas_utilizadas")
        .eq("tipo", "bonus_semestral")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
  const itens = [...faqs];
  if (bonusSemestralDisponivel(bonus as CampanhaItem | null)) {
    itens.splice(2, 0, {
      q: "Como funciona o 7º mês de cortesia?",
      a: `Ao fechar o plano Semestral, você paga os 6 meses e recebe mais 1 mês de assessoria sem custo, ao final do período. O valor e o parcelamento não mudam, e a data final já aparece no seu contrato. A condição vale para pedidos feitos até ${bonus!.valido_ate.split("-").reverse().join("/")}${bonus!.vagas_totais != null ? " ou enquanto durarem as vagas" : ""}. O mês de cortesia não tem valor financeiro e não gera devolução em caso de cancelamento.`,
    });
  }
  return (
  <section className="py-24 md:py-32 bg-muted/50">
    <div className="container mx-auto px-6">
      <ScrollReveal className="text-center mb-12">
        <p className="text-primary font-display font-semibold tracking-[0.2em] uppercase text-sm mb-4">Dúvidas</p>
        <h2 className="font-display text-4xl md:text-5xl font-medium text-foreground">Perguntas frequentes</h2>
      </ScrollReveal>

      <ScrollReveal className="max-w-3xl mx-auto">
        <Accordion type="single" collapsible className="space-y-4">
          {itens.map((f, i) => (
            <AccordionItem
              key={f.q}
              value={`item-${i}`}
              className="rounded-2xl bg-card border border-border shadow-card px-6"
            >
              <AccordionTrigger className="font-display text-left text-base md:text-lg font-medium text-foreground hover:no-underline">
                {f.q}
              </AccordionTrigger>
              <AccordionContent className="text-muted-foreground text-sm md:text-base pb-6">
                {f.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </ScrollReveal>
    </div>
  </section>
  );
};

export default CorridaFaqSection;
