// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";

const db = vi.hoisted(() => {
  const estado = { token: "test-token-one", integrado_em: null as string | null, primeiro_acesso_em: null as string | null };
  const chain = (): unknown => new Proxy({
    then: (ok: (value: { data: unknown; error: null }) => void) => ok({ data: [], error: null }),
    maybeSingle: () => Promise.resolve({ data: null, error: null }),
  }, { get: (target, prop) => prop in target ? Reflect.get(target, prop) : () => chain() });
  const rpc = vi.fn(async (nome: string, args?: { p_acao?: string }) => {
    if (nome !== "fn_portal_calendario") return { data: null, error: null };
    if (args?.p_acao === "confirmar") estado.integrado_em = "2026-11-29T18:00:00Z";
    if (args?.p_acao === "renovar") Object.assign(estado, { token: "test-token-two", integrado_em: null, primeiro_acesso_em: null });
    return { data: { ...estado }, error: null };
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
import PortalConfiguracoes from "@/pages/portal/PortalConfiguracoes";
import { PortalCalendario } from "@/components/portal/PortalCalendario";

const clientes: QueryClient[] = [];
function abrir(ui: React.ReactNode, url = "/portal/agenda") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  clientes.push(client);
  return { client, ...render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[url]}>{ui}</MemoryRouter></QueryClientProvider>) };
}
beforeEach(() => {
  Object.assign(db.estado, { token: "test-token-one", integrado_em: null, primeiro_acesso_em: null });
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
describe("Calendário na conta do aluno", () => {
  it.each([false, true])("abre o Google Agenda com o feed webcal na variante configurações=%s", async (configuracoes) => {
    abrir(<PortalCalendario configuracoes={configuracoes} />);
    fireEvent.click(screen.getByRole("button", { name: configuracoes ? /^Calendário do celular/ : "Integrar com calendário do celular" }));
    const google = await screen.findByRole("link", { name: "Adicionar ao Google Agenda" });
    const iphone = screen.getByRole("link", { name: "Abrir no Calendário do iPhone" });
    const feedWebcalUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/agenda-ics?token=test-token-one`.replace(/^https?:\/\//, "webcal://");
    expect(google).toHaveAttribute("href", `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(feedWebcalUrl)}`);
    expect(google).toHaveAttribute("target", "_blank");
    expect(google).toHaveAttribute("rel", "noopener noreferrer");
    expect(iphone).toHaveAttribute("href", feedWebcalUrl);
    expect(db.estado.integrado_em).toBeNull();
    expect(db.rpc).toHaveBeenCalledTimes(1);
    expect(db.rpc).toHaveBeenCalledWith("fn_portal_calendario", { p_acao: "consultar" });
  });
  it("aparece antes de Agendar treino", async () => {
    abrir(<PortalAgenda />);
    const card = screen.getByRole("region", { name: "Calendário do celular" });
    expect(card.compareDocumentPosition(screen.getByText("Agendar treino")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await waitFor(() => expect(db.rpc).toHaveBeenCalledWith("fn_portal_calendario", { p_acao: "consultar" }));
  });
  it("Já integrei salva na conta, some e permanece oculto em outro dispositivo", async () => {
    const primeiro = abrir(<PortalCalendario />);
    fireEvent.click(screen.getByRole("button", { name: "Integrar com calendário do celular" }));
    const confirmar = await screen.findByRole("button", { name: "Já integrei" });
    await waitFor(() => expect(confirmar).toBeEnabled());
    fireEvent.click(confirmar);
    await waitFor(() => expect(screen.queryByRole("region", { name: "Calendário do celular" })).not.toBeInTheDocument());
    expect(db.estado.integrado_em).toBe("2026-11-29T18:00:00Z");
    primeiro.unmount();
    abrir(<PortalCalendario />);
    await waitFor(() => expect(screen.queryByRole("region", { name: "Calendário do celular" })).not.toBeInTheDocument());
  });
  it("some quando a consulta retorna o primeiro acesso de um calendário", async () => {
    const { client } = abrir(<PortalCalendario />);
    await waitFor(() => expect(client.getQueryData(["portal-calendario", "student-one"])).toBeTruthy());
    Object.assign(db.estado, { integrado_em: "2026-11-29T18:00:00Z", primeiro_acesso_em: "2026-11-29T18:00:00Z" });
    await client.invalidateQueries({ queryKey: ["portal-calendario", "student-one"] });
    await waitFor(() => expect(screen.queryByRole("region", { name: "Calendário do celular" })).not.toBeInTheDocument());
  });
  it("Configurações mantém o acesso integrado e permite renovar após confirmação", async () => {
    db.estado.integrado_em = "2026-11-29T18:00:00Z";
    abrir(<PortalConfiguracoes />, "/portal/configuracoes");
    expect(await screen.findByText("Integrado")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Calendário do celular/ }));
    expect(screen.getByRole("link", { name: "Abrir no Calendário do iPhone" }).getAttribute("href")).toMatch(/^webcal:/);
    fireEvent.click(screen.getByRole("button", { name: "Gerar novo link" }));
    expect(db.estado.token).toBe("test-token-one");
    fireEvent.click(screen.getAllByRole("button", { name: "Gerar novo link" }).at(-1) as HTMLElement);
    await waitFor(() => expect(screen.getByText("Não integrado")).toBeInTheDocument());
    expect(db.estado.token).toBe("test-token-two");
    expect(db.estado.integrado_em).toBeNull();
  });
});