import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const pix = JSON.parse(readFileSync("src/test/fixtures/guias/pix.json", "utf8")) as Record<string, string>;
const textos: Record<string, string> = {
  "das.pdf": readFileSync("src/test/fixtures/guias/das.txt", "utf8"),
  "fgts.pdf": readFileSync("src/test/fixtures/guias/fgts.txt", "utf8"),
};

const estado = vi.hoisted(() => ({
  existentes: [] as Record<string, unknown>[],
  updates: [] as { dados: Record<string, unknown>; id: string }[],
  inserts: [] as Record<string, unknown>[],
  invoke: vi.fn(),
  qr: null as string | null,
}));

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "admin" } }) }));
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock("@/hooks/useDespesas", () => ({
  useCategoriasDespesa: () => ({ data: [
    { id: "cat-das", nome: "DAS (Simples Nacional)", nivel: "sub" }, { id: "cat-fgts", nome: "FGTS", nivel: "sub" },
    { id: "cat-inss", nome: "INSS", nivel: "sub" }, { id: "cat-sefaz", nome: "SEFAZ", nivel: "sub" },
  ] }),
}));
vi.mock("@/lib/extrairTextoDocumento", () => ({ extrairTextoDocumento: (f: File) => Promise.resolve(textos[f.name]) }));
vi.mock("@/lib/guiaQr", () => ({ lerQrPixDoPdf: () => Promise.resolve(estado.qr) }));
vi.mock("@/integrations/supabase/client", () => {
  const lista = () => { const q = { eq: () => q, in: () => q, limit: () => Promise.resolve({ data: estado.existentes, error: null }), then: (r: (v: unknown) => unknown) => r({ data: [], error: null }) }; return q; };
  return { supabase: {
    from: () => ({
      select: lista,
      update: (dados: Record<string, unknown>) => { let id = ""; const q = { eq: (c: string, v: string) => { if (c === "id") id = v; return q; }, select: () => { estado.updates.push({ dados, id }); return Promise.resolve({ data: [{ id }], error: null }); } }; return q; },
      insert: (dados: Record<string, unknown>) => ({ select: () => ({ single: () => { estado.inserts.push(dados); return Promise.resolve({ data: { id: "nova" }, error: null }); } }) }),
    }),
    functions: { invoke: estado.invoke },
  } };
});

import { LancarImpostosDialog } from "@/components/financeiro/LancarImpostosDialog";

function abrir() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={qc}><LancarImpostosDialog onClose={() => undefined} /></QueryClientProvider>);
}
const subir = (...nomes: string[]) => fireEvent.change(screen.getByLabelText("Arquivos das guias"), { target: { files: nomes.map((n) => new File(["x"], n, { type: "application/pdf" })) } });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-11T13:00:00Z"));
  estado.existentes = [{ id: "das-dez", descricao: "DAS", valor: 9004.4, data_competencia: "2026-12-21", status: "pendente", categoria_id: "cat-das", pix_status: null, guia_tipo: null, guia_numero: null }];
  estado.updates = []; estado.inserts = []; estado.qr = pix.das;
  estado.invoke.mockReset().mockResolvedValue({ data: { detalhes: [{ despesa_id: "das-dez", resultado: "AGUARDANDO_APROVACAO" }] }, error: null });
});

describe("Lançar Impostos", () => {
  it("DAS atualiza o lançamento recorrente com o valor da guia e o código Pix, sem enviar ao banco em Só lançar", async () => {
    abrir();
    subir("das.pdf");
    expect(await screen.findByText(/Atualiza o lançamento existente “DAS” de 21\/12\/2026/)).toBeTruthy();
    expect(screen.getByText("RECEITA_FEDERAL")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Só lançar (1)" }));
    await waitFor(() => expect(estado.updates).toHaveLength(1));
    expect(estado.updates[0]).toMatchObject({ id: "das-dez", dados: { descricao: "DAS 11/2026", valor: 10537.41, data_competencia: "2026-12-21", forma_pagamento: "PIX", pix_copia_cola: pix.das, guia_tipo: "das", guia_numero: "07.20.26343.3216791-7", guia_vencimento: "2026-12-21" } });
    expect(estado.inserts).toHaveLength(0);
    expect(estado.invoke).not.toHaveBeenCalled();
    expect(await screen.findByText("Lançada como pendente.")).toBeTruthy();
  });

  it("FGTS sem lançamento no mês cria despesa pendente na categoria FGTS", async () => {
    estado.qr = null;
    abrir();
    subir("fgts.pdf");
    expect(await screen.findByText("Novo lançamento: “FGTS 11/2026”.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Só lançar (1)" }));
    await waitFor(() => expect(estado.inserts).toHaveLength(1));
    expect(estado.inserts[0]).toMatchObject({ categoria_id: "cat-fgts", status: "pendente", valor: 2229.41, data_competencia: "2026-12-18", pix_copia_cola: pix.fgts, guia_tipo: "fgts" });
  });

  it("programar pede confirmação e só então envia ao Inter na data escolhida", async () => {
    abrir();
    subir("das.pdf");
    await screen.findByText(/Atualiza o lançamento existente/);
    fireEvent.click(screen.getByRole("button", { name: /Lançar e programar no Inter \(1/ }));
    expect(estado.invoke).not.toHaveBeenCalled();
    expect(estado.updates).toHaveLength(0);
    fireEvent.click(await screen.findByRole("button", { name: "Confirmar e enviar" }));
    await waitFor(() => expect(estado.invoke).toHaveBeenCalledTimes(1));
    expect(estado.invoke).toHaveBeenCalledWith("enviar-pagamentos-pix", { body: { pagamentos: [{ despesa_id: "das-dez", data_pagamento: "2026-12-21" }] } });
    expect(await screen.findByText(/Enviada ao Inter para 21\/12\/2026/)).toBeTruthy();
  });

  it("sem código Pix lido, não deixa programar e pede o copia e cola", async () => {
    estado.qr = null;
    abrir();
    subir("das.pdf");
    expect(await screen.findByText(/Sem código Pix/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Lançar e programar no Inter" })).toHaveProperty("disabled", true);
    fireEvent.change(screen.getByLabelText("Pix copia e cola de DAS (Simples Nacional)"), { target: { value: pix.das } });
    await waitFor(() => expect(screen.getByRole("button", { name: /Lançar e programar no Inter \(1/ })).toHaveProperty("disabled", false));
  });
});
