// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { estadoSemestralSchema, opcoesVigentes, type EstadoSemestral } from "@/lib/portalSemestral";

const mock = vi.hoisted(() => ({ estado: {} as unknown, invoke: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: mock.invoke } } }));
vi.mock("@/contexts/StudentPortalContext", () => ({ useStudentPortal: () => ({ student: { id: "aluno-autenticado" } }) }));
import { PortalSemestralCard } from "@/components/portal/PortalSemestralCard";
import PortalSemestral from "@/pages/portal/PortalSemestral";

function ofertas(agregadora: "wellhub" | "totalpass" = "wellhub"): EstadoSemestral {
  const valores = agregadora === "wellhub" ? [409, 439, 429, 469] : [399, 409, 419, 439];
  return { ok: true, segmento: agregadora, interesse: null, opcoes: valores.map((valor_mensal, i) => ({
    tipo: "semestral_agregadora", codigo: `${i < 2 ? "start" : "pro"}_semestral_${agregadora}_${i % 2 ? "3x" : "2x"}`,
    nome: i < 2 ? "Start Semestral" : "Pro Semestral", agregadora, frequencia: i % 2 ? "3x" : "2x", valor_mensal, vendavel_ate: "2026-12-31",
  })) };
}
const clientes: QueryClient[] = [];
function abrir(ui: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  clientes.push(client);
  return render(<QueryClientProvider client={client}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>);
}
beforeEach(() => {
  mock.estado = ofertas();
  mock.invoke.mockReset();
  mock.invoke.mockImplementation(async (_nome: string, args: { body: { acao: string; codigo?: string } }) => {
    if (args.body.acao === "portal_interesse") {
      const estado = estadoSemestralSchema.parse(mock.estado);
      mock.estado = { ...estado, interesse: { codigo: args.body.codigo, detalhes: {}, status: "novo" } };
      return { data: { ok: true }, error: null };
    }
    return { data: mock.estado, error: null };
  });
});
afterEach(() => { cleanup(); clientes.splice(0).forEach(c => c.clear()); vi.useRealTimers(); });

describe("Semestral: isolamento e prazo do catálogo", () => {
  it.each(["wellhub", "totalpass"] as const)("%s recebe só sua tabela de valores", async agregadora => {
    mock.estado = ofertas(agregadora);
    abrir(<PortalSemestral />);
    const botoes = await screen.findAllByRole("button", { pressed: false });
    const valores = botoes.map(b => b.textContent?.match(/R\$\s*([\d,]+)/)?.[1]);
    expect(valores).toEqual(agregadora === "wellhub" ? ["409,00", "439,00", "429,00", "469,00"] : ["399,00", "409,00", "419,00", "439,00"]);
    expect(mock.invoke).toHaveBeenCalledWith("promo10-publico", { body: { acao: "portal_ofertas", codigo: undefined } });
  });
  it.each(["sem_oferta", "duas_agregadoras", "ja_contratou"])("%s sem oferta não vê a chamada", async segmento => {
    mock.estado = { ...ofertas(), segmento, opcoes: [] };
    abrir(<PortalSemestralCard />);
    await waitFor(() => expect(mock.invoke).toHaveBeenCalled());
    expect(screen.queryByRole("region", { name: "Plano FORTEM" })).not.toBeInTheDocument();
  });
  it("encerra às 00:00 de Brasília após o último dia vendável", () => {
    expect(opcoesVigentes(ofertas(), new Date("2027-01-01T02:59:59Z"))).toHaveLength(4);
    expect(opcoesVigentes(ofertas(), new Date("2027-01-01T03:00:00Z"))).toHaveLength(0);
    const outroPrazo = ofertas(); outroPrazo.opcoes.forEach(o => { o.vendavel_ate = "2026-12-10"; });
    expect(opcoesVigentes(outroPrazo, new Date("2026-12-11T03:00:00Z"))).toHaveLength(0);
  });
  it("não aceita uma oferta de outra agregadora mesmo em resposta adulterada", () => {
    const estado = ofertas(); estado.opcoes.push(...ofertas("totalpass").opcoes);
    expect(opcoesVigentes(estado).map(o => o.valor_mensal)).toEqual([409, 439, 429, 469]);
  });
  it("a chamada some após o prazo mesmo se há resposta em cache", async () => {
    vi.useFakeTimers({ now: new Date("2027-01-01T03:00:00Z"), shouldAdvanceTime: true });
    abrir(<PortalSemestralCard />);
    await waitFor(() => expect(mock.invoke).toHaveBeenCalled());
    expect(screen.queryByRole("region")).not.toBeInTheDocument();
  });
});
describe("Semestral: escolha e interesse", () => {
  it("seleciona uma opção, envia somente o código e confirma a escolha", async () => {
    abrir(<PortalSemestral />);
    const pro = await screen.findByRole("group", { name: "Pro Semestral" });
    fireEvent.click(within(pro).getByRole("button", { name: /2x por semana/ }));
    expect(screen.getAllByRole("button", { pressed: true })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "TENHO INTERESSE" }));
    await screen.findByRole("heading", { name: "Recebemos o seu interesse" });
    expect(mock.invoke).toHaveBeenCalledWith("promo10-publico", { body: { acao: "portal_interesse", codigo: "pro_semestral_wellhub_2x" } });
    expect(screen.getByText(/R\$\s*429,00\/mês · valor fixo por 6 meses/)).toBeInTheDocument();
  });
  it("mantém a chamada e a escolha enviada ao reabrir", async () => {
    mock.estado = { ...ofertas(), interesse: { codigo: "pro_semestral_wellhub_2x", detalhes: {}, status: "novo" } };
    abrir(<><PortalSemestralCard /><PortalSemestral /></>);
    const marcado = await screen.findByRole("button", { pressed: true });
    expect(marcado).toHaveTextContent("429,00");
    expect(screen.getByRole("link", { name: "Interesse enviado" })).toHaveAttribute("href", "/portal/semestral");
    expect(screen.getByRole("button", { name: "Interesse enviado" })).toBeDisabled();
  });
});