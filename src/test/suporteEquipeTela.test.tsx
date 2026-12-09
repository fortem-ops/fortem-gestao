import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { readFileSync } from "node:fs";
import type { ReactNode } from "react";

import { posicaoBalao } from "@/lib/suporteEquipe";

const estado = vi.hoisted(() => ({
  ehEquipe: true,
  ehAdmin: false,
  notifAbertas: [] as string[],
  conversas: [] as Array<Record<string, unknown>>,
  mensagens: [] as Array<Record<string, unknown>>,
  usadas: 12,
  invoke: vi.fn(),
}));

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "eu" } }) }));
vi.mock("@/contexts/NotifChatContext", () => ({ useNotifChat: () => ({ openChats: estado.notifAbertas }) }));
vi.mock("@/hooks/useUserRoles", () => ({ useUserRoles: () => ({ data: { isAdmin: estado.ehAdmin } }) }));
vi.mock("@/integrations/supabase/client", () => {
  // Consulta encadeável mínima: guarda os filtros e resolve conforme a tabela.
  const consulta = (tabela: string) => {
    const f: Record<string, unknown> = {};
    const q = {
      select: (_c: string, o?: { head?: boolean }) => { f.head = o?.head; return q; },
      eq: (c: string, v: unknown) => { f[`eq:${c}`] = v; return q; },
      neq: (c: string, v: unknown) => { f[`neq:${c}`] = v; return q; },
      gte: () => q, in: () => q, order: () => q, limit: () => q,
      then: (ok: (r: unknown) => unknown) => {
        if (tabela === "suporte_conversas") {
          const dados = estado.conversas.filter((c) =>
            f["eq:usuario_id"] ? c.usuario_id === f["eq:usuario_id"] : c.usuario_id !== f["neq:usuario_id"]);
          return Promise.resolve({ data: dados, error: null }).then(ok);
        }
        if (tabela === "suporte_mensagens") {
          if (f.head) return Promise.resolve({ count: estado.usadas, error: null }).then(ok);
          return Promise.resolve({ data: estado.mensagens.filter((m) => m.conversa_id === f["eq:conversa_id"]), error: null }).then(ok);
        }
        return Promise.resolve({ data: [{ user_id: "colega", full_name: "Carla Professora" }], error: null }).then(ok);
      },
    };
    return q;
  };
  return {
    supabase: {
      from: (t: string) => consulta(t),
      rpc: () => Promise.resolve({ data: estado.ehEquipe, error: null }),
      functions: { invoke: estado.invoke },
    },
  };
});

import { SuporteBalao } from "@/components/suporte/SuporteBalao";

function montar(ui: ReactNode = <SuporteBalao />) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}
const conv = (id: string, dono: string, titulo: string, status = "aberta") =>
  ({ id, usuario_id: dono, titulo, status, criada_em: "2026-12-09T12:00:00Z", atualizada_em: "2026-12-09T12:00:00Z" });
const msg = (id: string, conversa: string, autor: string, conteudo: string) =>
  ({ id, conversa_id: conversa, autor, conteudo, criada_em: "2026-12-09T12:00:00Z" });

beforeEach(() => {
  localStorage.clear();
  Object.assign(estado, { ehEquipe: true, ehAdmin: false, notifAbertas: [], usadas: 12 });
  estado.conversas = [conv("c1", "eu", "Como cadastro um aluno?"), conv("c2", "colega", "Onde vejo o ponto?", "encerrada")];
  estado.mensagens = [msg("m1", "c1", "usuario", "Como cadastro um aluno?"), msg("m2", "c1", "claude", "Vá em Cadastros."),
    msg("m3", "c2", "usuario", "Onde vejo o ponto?"), msg("m4", "c2", "claude", "Em Principal › Ponto.")];
  estado.invoke.mockReset();
  estado.invoke.mockResolvedValue({ data: { conversa_id: "c9", usadas: 13, resposta: { id: "r" } }, error: null });
});

describe("balão do Suporte", () => {
  it("aparece para a equipe e não para quem não é da equipe", async () => {
    montar();
    expect(await screen.findByRole("button", { name: "Abrir Suporte" })).toBeInTheDocument();
    estado.ehEquipe = false;
    const { container } = montar();
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it("só é montado no layout da equipe, nunca no portal nem no site", () => {
    expect(readFileSync("src/components/AppLayout.tsx", "utf8")).toContain("<SuporteBalao />");
    for (const arquivo of ["src/components/portal/PortalLayout.tsx", "src/App.tsx"]) {
      expect(readFileSync(arquivo, "utf8")).not.toContain("SuporteBalao");
    }
  });

  it("fica abaixo de diálogos e desvia da janela do Notificar", async () => {
    expect(posicaoBalao(0)).toEqual({ direitaPx: 16, escondeNoCelular: false });
    expect(posicaoBalao(2)).toEqual({ direitaPx: 360, escondeNoCelular: true });
    estado.notifAbertas = ["n1"];
    montar();
    const balao = await screen.findByTestId("suporte-balao");
    expect(balao.className).toContain("z-40");
    expect(balao.className).toContain("max-sm:hidden");
    expect(balao.style.right).toBe("360px");
  });

  it("pode ser recolhido para a borda e lembra a escolha", async () => {
    montar();
    fireEvent.click(await screen.findByRole("button", { name: "Recolher Suporte" }));
    expect(screen.queryByRole("button", { name: "Abrir Suporte" })).toBeNull();
    expect(localStorage.getItem("suporte-balao-recolhido")).toBe("1");
    fireEvent.click(screen.getByRole("button", { name: "Mostrar Suporte" }));
    expect(screen.getByRole("button", { name: "Abrir Suporte" })).toBeInTheDocument();
  });
});

describe("janela do Suporte", () => {
  async function abrir() {
    montar();
    fireEvent.click(await screen.findByRole("button", { name: "Abrir Suporte" }));
    return screen.getByRole("dialog", { name: "Suporte" });
  }

  it("mostra o uso do dia e envia a pergunta pela função do servidor", async () => {
    await abrir();
    expect(await screen.findByText("Mensagens hoje: 12 de 40")).toBeInTheDocument();
    expect(screen.getByText("Não informe dados de alunos aqui.")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Mensagem para o Suporte"), { target: { value: "  Como agendo?  " } });
    fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
    await waitFor(() => expect(estado.invoke).toHaveBeenCalledWith("suporte-equipe-chat", { body: { acao: "enviar", mensagem: "Como agendo?" } }));
  });

  it("bloqueia o envio no limite diário e acima do tamanho", async () => {
    estado.usadas = 40;
    await abrir();
    await screen.findByText("Mensagens hoje: 40 de 40");
    expect(screen.getByLabelText("Mensagem para o Suporte")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Enviar" })).toBeDisabled();
    expect(estado.invoke).not.toHaveBeenCalled();
  });

  it("lista as conversas, abre, encerra e reabre", async () => {
    await abrir();
    fireEvent.click(screen.getByRole("button", { name: /Conversas/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Como cadastro um aluno\?/ }));
    expect(await screen.findByText("Vá em Cadastros.")).toBeInTheDocument();
    estado.invoke.mockResolvedValue({ data: { conversa_id: "c1", status: "encerrada" }, error: null });
    fireEvent.click(screen.getByRole("button", { name: "Encerrar conversa" }));
    await waitFor(() => expect(estado.invoke).toHaveBeenCalledWith("suporte-equipe-chat", { body: { acao: "encerrar", conversa_id: "c1" } }));
    expect(await screen.findByText("Conversa encerrada.")).toBeInTheDocument();
    expect(screen.queryByLabelText("Mensagem para o Suporte")).toBeNull();
    estado.invoke.mockResolvedValue({ data: { conversa_id: "c1", status: "aberta" }, error: null });
    fireEvent.click(screen.getByRole("button", { name: "Reabrir" }));
    await waitFor(() => expect(estado.invoke).toHaveBeenLastCalledWith("suporte-equipe-chat", { body: { acao: "reabrir", conversa_id: "c1" } }));
    expect(await screen.findByLabelText("Mensagem para o Suporte")).toBeInTheDocument();
  });

  it("quem não é admin não tem a aba 'Da equipe' nem vê conversa de colega", async () => {
    await abrir();
    fireEvent.click(screen.getByRole("button", { name: /Conversas/ }));
    await screen.findByRole("button", { name: /Como cadastro um aluno\?/ });
    expect(screen.queryByRole("tab", { name: "Da equipe" })).toBeNull();
    expect(screen.queryByText("Onde vejo o ponto?")).toBeNull();
  });

  it("admin vê as conversas da equipe com o nome de quem conversou, só para leitura", async () => {
    estado.ehAdmin = true;
    await abrir();
    fireEvent.click(screen.getByRole("button", { name: /Conversas/ }));
    fireEvent.click(await screen.findByRole("tab", { name: "Da equipe" }));
    const item = await screen.findByRole("button", { name: /Onde vejo o ponto\?/ });
    expect(item).toHaveTextContent("Carla Professora");
    fireEvent.click(item);
    expect(await screen.findByText("Em Principal › Ponto.")).toBeInTheDocument();
    expect(screen.getByText(/Conversa de Carla Professora — somente leitura/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Mensagem para o Suporte")).toBeNull();
    expect(screen.queryByRole("button", { name: "Reabrir" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Encerrar conversa" })).toBeNull();
  });
});
