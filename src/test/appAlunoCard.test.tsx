// @vitest-environment jsdom
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AppAlunoCard } from "@/components/dashboard/AppAlunoCard";

vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: vi.fn().mockResolvedValue({ data: [
  { aluno_id: "1", nome: "Ana", app_instalado: true, plataforma_app: "Android", primeiro_acesso_app_em: "2026-12-01T12:00:00Z", ultimo_acesso_app_em: "2026-12-01T12:00:00Z" },
  { aluno_id: "2", nome: "Bruno", app_instalado: false, ultimo_acesso_navegador_em: "2026-12-01T12:00:00Z", telefone: "51999999999" },
  { aluno_id: "3", nome: "Carlos", app_instalado: false, ultimo_acesso_navegador_em: null },
], error: null }) } }));
afterEach(cleanup);
it("janela mostra instalados, faltantes e pesquisa sem misturar as abas", async () => {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><AppAlunoCard professorId={null} /></QueryClientProvider>);
  await screen.findByText("33% · 1 de 3 alunos");
  fireEvent.click(screen.getByRole("button", { name: /App do aluno/ }));
  expect(await screen.findByText("Ana")).toBeTruthy();
  expect(screen.queryByText("Bruno")).toBeNull();
  fireEvent.mouseDown(screen.getByRole("tab", { name: "Faltam (2)" }), { button: 0, ctrlKey: false });
  expect(await screen.findByText("Bruno")).toBeTruthy();
  expect(screen.getByText("Nunca acessou o portal")).toBeTruthy();
  expect(screen.queryByText("Ana")).toBeNull();
  fireEvent.change(screen.getByRole("textbox", { name: "Buscar aluno por nome" }), { target: { value: "Bruno" } });
  expect(screen.queryByText("Carlos")).toBeNull();
  expect(screen.getByRole("link", { name: "51999999999" }).getAttribute("href")).toBe("https://wa.me/5551999999999");
});