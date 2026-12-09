import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import PagamentoStep, {
  type DadosPessoaisPagamento,
  type PedidoCriado,
} from "@/components/corrida/PagamentoStep";
import { TurnstileLink } from "@/components/pagamentos/TurnstileLink";

type Estado = "carregando" | "pendente" | "invalido" | "expirado" | "ja_pago";

type Validacao = {
  origem?: "corrida" | "generica";
  venda: { id: string; valor_final: number; parcelas: number; nome_snapshot: string | null };
  resumo_linhas: { label: string; valor: number }[];
  pix_disponivel: boolean;
  /** Compra avulsa de serviço feita pelo próprio aluno no portal (PIX liberado). */
  servico_portal?: boolean;
  aluno: { nome: string; email: string; telefone: string };
  pedido: PedidoCriado;
  /** 1ª mensalidade do Plano Semestral (aceite + cartão + verificação de segurança). */
  semestral?: { plano: string; link_expira_em: string; turnstile_ativo: boolean; site_key: string | null } | null;
};

const Moldura = ({ children, subtitulo }: { children: React.ReactNode; subtitulo: string }) => (
  <div className="min-h-screen bg-background text-foreground px-4 py-10">
    <div className="mx-auto w-full max-w-lg space-y-6">
      <div className="text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight">FORTEM</h1>
        <p className="text-sm text-muted-foreground">{subtitulo}</p>
      </div>
      {children}
    </div>
  </div>
);

const Aviso = ({
  icone,
  titulo,
  texto,
}: {
  icone: React.ReactNode;
  titulo: string;
  texto: string;
}) => (
  <div className="bg-card border border-border rounded-2xl p-8 text-center space-y-3">
    <div className="flex justify-center">{icone}</div>
    <p className="font-display text-lg font-bold">{titulo}</p>
    <p className="text-sm text-muted-foreground">{texto}</p>
  </div>
);

export default function PagamentoLink() {
  const { token } = useParams<{ token: string }>();
  const [estado, setEstado] = useState<Estado>("carregando");
  const [dados, setDados] = useState<Validacao | null>(null);
  const [pedido, setPedido] = useState<PedidoCriado | null>(null);
  const [pagoPortal, setPagoPortal] = useState(false);
  const [humano, setHumano] = useState(false);
  const destinoPortal =
    dados?.venda?.nome_snapshot === "Avaliação Funcional" ? "/portal" : "/portal/agenda";
  useEffect(() => {
    if (!pagoPortal) return;
    const t = setTimeout(() => window.location.assign(destinoPortal), 2500);
    return () => clearTimeout(t);
  }, [pagoPortal, destinoPortal]);
  const corrida = dados?.origem !== "generica";
  const subtitulo = dados?.semestral
    ? "1ª mensalidade do seu Plano Semestral"
    : corrida
    ? "Pagamento da sua inscrição"
    : dados?.servico_portal
      ? "Pagamento do seu serviço"
      : "Pagamento do seu plano";

  useEffect(() => {
    let ativo = true;
    (async () => {
      if (!token) {
        setEstado("invalido");
        return;
      }
      try {
        const { data, error } = await supabase.functions.invoke("validar-link-pagamento", {
          body: { token },
        });
        if (!ativo) return;
        if (error || !data) {
          setEstado("invalido");
          return;
        }
        if (!data.ok) {
          setEstado(
            data.estado === "expirado" ? "expirado" : data.estado === "ja_pago" ? "ja_pago" : "invalido",
          );
          return;
        }
        setDados(data as Validacao);
        setPedido((data as Validacao).pedido);
        setEstado("pendente");
      } catch {
        if (ativo) setEstado("invalido");
      }
    })();
    return () => {
      ativo = false;
    };
  }, [token]);

  const dadosPessoais = useMemo<DadosPessoaisPagamento>(() => {
    const partes = String(dados?.aluno?.nome ?? "").trim().split(/\s+/);
    return {
      nome: partes[0] ?? "",
      sobrenome: partes.slice(1).join(" "),
      email: dados?.aluno?.email ?? "",
      cpf: "",
      telefone: dados?.aluno?.telefone ?? "",
      data_nascimento: "",
    };
  }, [dados]);

  if (estado === "carregando") {
    return (
      <Moldura subtitulo={subtitulo}>
        <div className="bg-card border border-border rounded-2xl p-10 flex items-center justify-center gap-3">
          <Loader2 className="w-5 h-5 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">Carregando seu pagamento…</span>
        </div>
      </Moldura>
    );
  }

  if (estado === "invalido" || estado === "expirado") {
    return (
      <Moldura subtitulo={subtitulo}>
        <Aviso
          icone={<AlertTriangle className="w-10 h-10 text-amber-400" />}
          titulo={estado === "expirado" ? "Este link expirou" : "Link inválido ou expirado"}
          texto="Entre em contato com a Fortem para receber um novo link de pagamento."
        />
      </Moldura>
    );
  }

  if (estado === "ja_pago") {
    return (
      <Moldura subtitulo={subtitulo}>
        <Aviso
          icone={<CheckCircle2 className="w-12 h-12 text-primary" />}
          titulo="Pagamento já concluído"
          texto="Este pagamento já foi concluído. Você não precisa pagar novamente."
        />
      </Moldura>
    );
  }

  if (!dados || !pedido) return null;

  if (pagoPortal) {
    return (
      <Moldura subtitulo={subtitulo}>
        <div className="bg-card border border-border rounded-2xl p-8 text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
          <p className="font-display text-lg font-bold">Pagamento confirmado. Estamos confirmando seu horário...</p>
        </div>
        <a
          href="/portal/agenda"
          className="block w-full border border-border py-3 text-center text-sm font-semibold uppercase tracking-wide text-foreground"
        >
          Voltar ao portal
        </a>
      </Moldura>
    );
  }

  return (
    <Moldura subtitulo={subtitulo}>
      <div className="bg-card border border-border rounded-2xl p-5">
        <p className="font-display text-lg font-bold mb-3">{dados.venda.nome_snapshot ?? (corrida ? "Sua inscrição" : "Seu pagamento")}</p>
        <ul className="text-sm divide-y divide-border">
          {dados.resumo_linhas.map((l, i) => (
            <li key={i} className="py-2 flex justify-between gap-4">
              <span>{l.label}</span>
              <span className="font-semibold whitespace-nowrap">
                {l.valor === 0
                  ? "Grátis"
                  : l.valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between pt-3 font-semibold">
          <span>Total</span>
          <span>
            {dados.venda.valor_final.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            {dados.venda.parcelas > 1 ? ` em ${dados.venda.parcelas}x` : ""}
          </span>
        </div>
        {dados.semestral && (
          <ul className="mt-3 space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
            <li>Recorrência mensal no cartão, a cada 30 dias, sem fidelidade.</li>
            <li>O cartão cadastrado fica salvo para as próximas mensalidades.</li>
            <li>Antes de pagar, você lê e aceita o contrato do {dados.semestral.plano}.</li>
            <li>Link válido até {new Date(dados.semestral.link_expira_em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" })}.</li>
          </ul>
        )}
      </div>

      {dados.semestral?.turnstile_ativo && !humano ? (
        <div className="bg-card border border-border rounded-2xl p-5 space-y-3 text-center">
          <p className="text-sm text-muted-foreground">Confirme a verificação de segurança para continuar.</p>
          {dados.semestral.site_key && token && (
            <TurnstileLink token={token} siteKey={dados.semestral.site_key} onOk={() => setHumano(true)} />
          )}
        </div>
      ) : (
      <PagamentoStep
        payloadPedido={{}}
        dadosIniciais={dadosPessoais}
        totalHoje={dados.venda.valor_final}
        resumoLinhas={dados.resumo_linhas}
        onVoltar={() => {}}
        pedido={pedido}
        setPedido={setPedido}
        onSucesso={dados.servico_portal ? () => setPagoPortal(true) : undefined}
        modoLink={{
          pixDisponivel: dados.pix_disponivel,
          origem: dados.origem ?? "corrida",
          token: token,
          formatoAceite: dados.semestral ? "link_pagamento_semestral" : undefined,
        }}
      />
      )}

      {dados.servico_portal && (
        <a
          href={destinoPortal}
          className="block w-full border border-border py-3 text-center text-sm font-semibold uppercase tracking-wide text-foreground"
        >
          Voltar ao portal
        </a>
      )}
    </Moldura>
  );
}
