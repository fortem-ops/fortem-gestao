// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";

const db = vi.hoisted(() => {
  const T1 = "1".repeat(64), T2 = "2".repeat(64);
  const estado = { conectado: false, criado_em: null as string | null, integrado_em: null as string | null, primeiro_acesso_em: null as string | null,
    revogado_em: null as string | null, revogado_pela_equipe: false, aluno_ativo: true, gerados: 0 };
  const chain = (): unknown => new Proxy({
    then: (ok: (value: { data: unknown; error: null }) => void) => ok({ data: [], error: null }),
    maybeSingle: () => Promise.resolve({ data: null, error: null }),
  }, { get: (target, prop) => prop in target ? Reflect.get(target, prop) : () => chain() });
  const rpc = vi.fn(async (nome: string, args?: { p_acao?: string }) => {
    if (nome !== "fn_portal_calendario") return { data: null, error: null };
    let token: string | null = null;
    if (args?.p_acao === "confirmar" && estado.conectado) estado.integrado_em = "2026-11-29T18:00:00Z";
    if (args?.p_acao === "renovar") {
      estado.gerados += 1; token = estado.gerados === 1 ? T1 : T2;
      Object.assign(estado, { conectado: true, criado_em: "2026-12-04T15:00:00Z", integrado_em: null, primeiro_acesso_em: null, revogado_em: null, revogado_pela_equipe: false });
    }
    if (args?.p_acao === "desativar") Object.assign(estado, { conectado: false, revogado_em: "2026-12-04T16:00:00Z" });
    const { gerados: _g, ...publico } = estado;
    return { data: { ...publico, token }, error: null };
  });
  return { estado, rpc, from: chain };
});
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: db.rpc, from: db.from } }));
vi.mock("@/contexts/StudentPortalContext", () => ({ useStudentPortal: () => ({ student: { id: "student-one", nome: "Aluno Teste" } }) }));
vi.mock("@/lib/planoPrincipal", () => ({ queryPlanoPrincipalAtivo: async () => ({ data: null }) }));
vi.mock("@/hooks/usePortalTema", () => ({ usePortalTema: () => ({ tema: "escuro", setTema: vi.fn() }) }));
vi.mock("@/lib/comunidade", async (original) => ({
  ...await original<typeof import("@/lib/comunidade")>(),
  useMeusClubes: () => ({ data: [], isLoading: false }),
  useCapasClubes: () => ({ data: {} }),
}));
vi.mock("@/components/portal/ClubeFortemAba", () => ({ ClubeFortemAba: () => <p>Conteúdo do programa de pontos</p> }));
vi.mock("@/components/portal/ComunidadeFeed", () => ({ ComunidadeFeed: () => <p>Feed</p> }));
import PortalAgenda from "@/pages/portal/PortalAgenda";
import PortalComunidade from "@/pages/portal/PortalComunidade";
import { PortalCalendario } from "@/components/portal/PortalCalendario";

const clientes: QueryClient[] = [];
function abrir(ui: React.ReactNode, url = "/portal/agenda") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  clientes.push(client);
  return { client, ...render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[url]}>{ui}</MemoryRouter></QueryClientProvider>) };
}
beforeEach(() => {
  Object.assign(db.estado, { conectado: false, criado_em: null, integrado_em: null, primeiro_acesso_em: null, revogado_em: null, revogado_pela_equipe: false, aluno_ativo: true, gerados: 0 });
  db.rpc.mockClear();
});
afterEach(() => { cleanup(); clientes.splice(0).forEach((client) => client.clear()); });

describe("Benefícios: navegação compatível", () => {
  it.each(["clube", "beneficios"])("a chave %s abre Benefícios e mantém Clubes separados", (aba) => {
    abrir(<PortalComunidade />, `/portal/comunidade?aba=${aba}`);
    expect(screen.getByRole("tab", { name: "Benefícios" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Clubes" })).toHaveAttribute("aria-selected", "false");
    expect(screen.getByText("Conteúdo do programa de pontos")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Clubes" }));
    expect(screen.getByRole("tab", { name: "Clubes" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByText("Conteúdo do programa de pontos")).not.toBeInTheDocument();
  });
});
const T1 = "1".repeat(64), T2 = "2".repeat(64);
const webcal = (t: string) => `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/agenda-ics?token=${t}`.replace(/^https?:\/\//, "webcal://");
const abrirCartao = async (configuracoes: boolean) => {
  const r = abrir(<PortalCalendario configuracoes={configuracoes} />);
  fireEvent.click(screen.getByRole("button", { name: configuracoes ? /^Calendário do celular/ : "Integrar com calendário do celular" }));
  return r;
};

describe("Calendário na conta do aluno", () => {
  it.each([false, true])("gera o link no servidor e mostra Google/iPhone só na hora (configurações=%s)", async (configuracoes) => {
    await abrirCartao(configuracoes);
    fireEvent.click(await screen.findByRole("button", { name: "Gerar link" }));
    const google = await screen.findByRole("link", { name: "Adicionar ao Google Agenda" });
    expect(google).toHaveAttribute("href", `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal(T1))}`);
    expect(google).toHaveAttribute("rel", "noopener noreferrer");
    expect(screen.getByRole("link", { name: "Abrir no Calendário do iPhone" })).toHaveAttribute("href", webcal(T1));
    expect(screen.getByText(/este link só aparece uma vez/)).toBeInTheDocument();
    expect(db.rpc).toHaveBeenCalledWith("fn_portal_calendario", { p_acao: "renovar" });
  });
  it("depois de recarregar, não mostra link: só 'Link criado' e Gerar novo link", async () => {
    Object.assign(db.estado, { conectado: true, criado_em: "2026-11-20T15:00:00Z" });
    await abrirCartao(true);
    expect(await screen.findByText(/Link criado em 20\/11\/2026/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Adicionar ao Google Agenda" })).not.toBeInTheDocument();
    expect(screen.queryByText(/agenda-ics\?token=/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Gerar novo link" })).toBeInTheDocument();
  });
  it("integrado mostra 'Calendário conectado desde'", async () => {
    Object.assign(db.estado, { conectado: true, criado_em: "2026-11-20T15:00:00Z", integrado_em: "2026-11-21T15:00:00Z" });
    await abrirCartao(true);
    expect(await screen.findByText("Calendário conectado desde 21/11/2026.")).toBeInTheDocument();
    expect(screen.getByText("Integrado")).toBeInTheDocument();
  });
  it("aparece antes de Agendar treino", async () => {
    abrir(<PortalAgenda />);
    const card = screen.getByRole("region", { name: "Calendário do celular" });
    expect(card.compareDocumentPosition(screen.getByText("Agendar treino")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await waitFor(() => expect(db.rpc).toHaveBeenCalledWith("fn_portal_calendario", { p_acao: "consultar" }));
  });
  it("Já integrei salva na conta e o cartão some da agenda", async () => {
    Object.assign(db.estado, { conectado: true, criado_em: "2026-11-20T15:00:00Z" });
    await abrirCartao(false);
    const confirmar = await screen.findByRole("button", { name: "Já integrei" });
    await waitFor(() => expect(confirmar).toBeEnabled());
    fireEvent.click(confirmar);
    await waitFor(() => expect(screen.queryByRole("region", { name: "Calendário do celular" })).not.toBeInTheDocument());
    expect(db.estado.integrado_em).toBe("2026-11-29T18:00:00Z");
  });
  it("Gerar novo link pede confirmação e mostra o novo link", async () => {
    Object.assign(db.estado, { conectado: true, criado_em: "2026-11-20T15:00:00Z", integrado_em: "2026-11-21T15:00:00Z", gerados: 1 });
    await abrirCartao(true);
    fireEvent.click(await screen.findByRole("button", { name: "Gerar novo link" }));
    expect(screen.getByText(/O link antigo deixa de atualizar/)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Gerar novo link" }).at(-1) as HTMLElement);
    expect(await screen.findByRole("link", { name: "Abrir no Calendário do iPhone" })).toHaveAttribute("href", webcal(T2));
  });
  it("Desconectar pede confirmação e volta a oferecer Gerar link", async () => {
    Object.assign(db.estado, { conectado: true, criado_em: "2026-11-20T15:00:00Z" });
    await abrirCartao(true);
    fireEvent.click(await screen.findByRole("button", { name: "Desconectar" }));
    fireEvent.click(screen.getAllByRole("button", { name: "Desconectar" }).at(-1) as HTMLElement);
    expect(await screen.findByText("Seu calendário está desconectado.")).toBeInTheDocument();
    expect(db.rpc).toHaveBeenCalledWith("fn_portal_calendario", { p_acao: "desativar" });
  });
  it("revogado pela equipe e aluno não ativo têm texto simples", async () => {
    Object.assign(db.estado, { revogado_em: "2026-12-01T10:00:00Z", revogado_pela_equipe: true, aluno_ativo: false });
    await abrirCartao(true);
    expect(await screen.findByText("Seu link de calendário foi desligado. Gere um novo quando quiser.")).toBeInTheDocument();
    expect(screen.getByText("A agenda volta a atualizar quando seu plano estiver ativo.")).toBeInTheDocument();
  });
});
