// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { PortalAvaliacaoFuncionalCard } from "@/components/portal/PortalAvaliacaoFuncionalCard";
import {
  classificarPlanoAvaliacao,
  MSG_WHATSAPP_OUTRO_HORARIO,
  MSG_WHATSAPP_SEM_HORARIO,
  urlWhatsappAvaliacao,
  type ResumoAvaliacaoPortal,
} from "@/lib/portalAvaliacaoFuncional";

const rpcMock = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: (...args: unknown[]) => rpcMock(...args),
  },
}));

function renderCard(
  resumo: ResumoAvaliacaoPortal,
  ultimaAvaliacaoData: string | null = null,
) {
  rpcMock.mockImplementation(async (fn: string) => {
    if (fn === "fn_portal_avaliacao_resumo") return { data: resumo, error: null };
    if (fn === "fn_portal_avaliacao_horarios") return { data: [], error: null };
    if (fn === "fn_portal_avaliacao_sem_horario") return { data: { ok: true, avisado: true }, error: null };
    return { data: { ok: true }, error: null };
  });

  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <PortalAvaliacaoFuncionalCard
          studentId="aluno-1"
          ultimaAvaliacaoData={ultimaAvaliacaoData}
          carregandoAvaliacao={false}
        />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const RESUMO_BASE: ResumoAvaliacaoPortal = {
  ok: true,
  tem_responsavel: true,
  responsavel_nome: "Prof. Lucas",
  categoria_plano: "power",
  plano_tipo: "Power",
  eh_agregador: false,
  creditos_disponiveis: 0,
  creditos_plano: 0,
  creditos_avulso: 0,
  preco: 180,
  a_partir_de: 150,
  proxima_avaliacao: null,
  reserva_pendente: null,
};

beforeEach(() => {
  rpcMock.mockReset();
});

describe("Avaliação Funcional no portal — regras e tela", () => {
  it("classifica todos os tipos de plano corretamente", () => {
    expect(classificarPlanoAvaliacao("Gympass/Wellhub")).toBe("agregador");
    expect(classificarPlanoAvaliacao("Total Pass")).toBe("agregador");
    expect(classificarPlanoAvaliacao("Start")).toBe("start");
    expect(classificarPlanoAvaliacao("Start+")).toBe("start_plus");
    expect(classificarPlanoAvaliacao("Power")).toBe("power");
    expect(classificarPlanoAvaliacao("Pro")).toBe("pro");
    expect(classificarPlanoAvaliacao("VIP 3x/semana")).toBe("vip");
    expect(classificarPlanoAvaliacao("Max")).toBe("max");
    expect(classificarPlanoAvaliacao("Corrida - Sem Plano", "corrida")).toBe("outros");
    expect(classificarPlanoAvaliacao("Consultoria Online")).toBe("outros");
    expect(classificarPlanoAvaliacao(null)).toBe("outros");
  });

  it("monta os dois links de WhatsApp com as mensagens exatas", () => {
    expect(urlWhatsappAvaliacao("sem_horario")).toBe(
      `https://wa.me/555135199451?text=${encodeURIComponent(MSG_WHATSAPP_SEM_HORARIO)}`,
    );
    expect(urlWhatsappAvaliacao("outro_horario")).toBe(
      `https://wa.me/555135199451?text=${encodeURIComponent(MSG_WHATSAPP_OUTRO_HORARIO)}`,
    );
  });

  it("mostra frase de desconto e link /planos para aluno de agregador sem avaliação anterior", async () => {
    renderCard({
      ...RESUMO_BASE,
      categoria_plano: "agregador",
      plano_tipo: "Gympass/Wellhub",
      eh_agregador: true,
      preco: 250,
    });

    expect(await screen.findByText("Você ainda não fez sua avaliação funcional")).toBeTruthy();
    expect(screen.getByText(/Avaliação Funcional: R\$\s*250/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "COMPRAR E AGENDAR" })).toBeTruthy();
    expect(screen.getByText(/Aluno FORTEM tem mais desconto: a partir de R\$\s*150/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ver planos" }).getAttribute("href")).toBe("/planos");
    expect(screen.getByRole("link", { name: /Ver avaliações/i }).getAttribute("href")).toBe("/portal/avaliacoes");
  });

  it("mostra crédito disponível e botão AGENDAR AVALIAÇÃO quando há avaliação no plano", async () => {
    renderCard(
      {
        ...RESUMO_BASE,
        categoria_plano: "pro",
        plano_tipo: "Pro",
        creditos_disponiveis: 1,
        creditos_plano: 1,
        preco: 150,
      },
      "2026-08-12",
    );

    expect(await screen.findByText("Última avaliação: 12/08/2026")).toBeTruthy();
    expect(screen.getByText("1 avaliação disponível no seu plano")).toBeTruthy();
    expect(screen.getByRole("button", { name: "AGENDAR AVALIAÇÃO" })).toBeTruthy();
    expect(screen.queryByText(/Aluno FORTEM tem mais desconto/)).toBeNull();
  });

  it("sem responsável exibe mensagem, link do WhatsApp e avisa a equipe", async () => {
    renderCard({
      ...RESUMO_BASE,
      tem_responsavel: false,
      responsavel_nome: null,
    });

    fireEvent.click(await screen.findByRole("button", { name: "COMPRAR E AGENDAR" }));

    expect(await screen.findByText("Sem horários com seu professor. Fale com a equipe")).toBeTruthy();
    const linkWpp = screen.getByRole("link", { name: /Falar no WhatsApp/i });
    expect(linkWpp.getAttribute("href")).toBe(urlWhatsappAvaliacao("sem_horario"));
    await waitFor(() => {
      expect(rpcMock).toHaveBeenCalledWith("fn_portal_avaliacao_sem_horario");
    });
  });

  it("com horários permite escolher cartão 2x e exibe botão 'Nenhum horário serve?'", async () => {
    const resumo: ResumoAvaliacaoPortal = { ...RESUMO_BASE, preco: 180 };
    rpcMock.mockImplementation(async (fn: string) => {
      if (fn === "fn_portal_avaliacao_resumo") return { data: resumo, error: null };
      if (fn === "fn_portal_avaliacao_horarios") {
        return {
          data: [
            {
              agenda_id: "slot-1",
              data_especifica: "2026-12-15",
              horario_inicio: "10:00:00",
              horario_fim: "11:00:00",
              local: "Fortem Matriz",
              profissional_id: "prof-1",
            },
          ],
          error: null,
        };
      }
      if (fn === "fn_portal_avaliacao_comprar") {
        return { data: { ok: true, token: "tok-123" }, error: null };
      }
      return { data: { ok: true }, error: null };
    });

    const assignSpy = vi.fn();
    Object.defineProperty(window, "location", {
      value: { ...window.location, assign: assignSpy },
      writable: true,
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <PortalAvaliacaoFuncionalCard
            studentId="aluno-1"
            ultimaAvaliacaoData={null}
            carregandoAvaliacao={false}
          />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    fireEvent.click(await screen.findByRole("button", { name: "COMPRAR E AGENDAR" }));
    fireEvent.click(await screen.findByRole("button", { name: "10:00" }));
    fireEvent.click(screen.getByRole("button", { name: /Cartão 2x/i }));

    const wppOutro = screen.getByRole("link", { name: /Nenhum horário serve\? Falar com a equipe/i });
    expect(wppOutro.getAttribute("href")).toBe(urlWhatsappAvaliacao("outro_horario"));

    fireEvent.click(screen.getByRole("button", { name: /Ir para pagamento/i }));

    await waitFor(() => {
      expect(rpcMock).toHaveBeenCalledWith("fn_portal_avaliacao_comprar", {
        p_agenda_servico_id: "slot-1",
        p_data: "2026-12-15",
        p_parcelas: 2,
      });
    });
    expect(assignSpy).toHaveBeenCalledWith("/pagamento/tok-123");
  });
});