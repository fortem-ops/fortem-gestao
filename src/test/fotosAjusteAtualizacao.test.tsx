// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, act, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider, focusManager } from "@tanstack/react-query";

const rpcMock = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc: (...args: unknown[]) => rpcMock(...args),
    storage: {
      from: () => ({
        createSignedUrls: vi.fn().mockResolvedValue({ data: [] }),
      }),
    },
  },
}));

import { useAjustesFotosSite } from "@/site/fotosAjuste";

function Probe() {
  useAjustesFotosSite();
  return null;
}

class FakeBroadcastChannel {
  static instancias: FakeBroadcastChannel[] = [];
  name: string;
  listeners = new Set<(ev: MessageEvent) => void>();

  constructor(name: string) {
    this.name = name;
    FakeBroadcastChannel.instancias.push(this);
  }

  addEventListener(_type: string, fn: (ev: MessageEvent) => void) {
    this.listeners.add(fn);
  }

  removeEventListener(_type: string, fn: (ev: MessageEvent) => void) {
    this.listeners.delete(fn);
  }

  postMessage(data: unknown) {
    const ev = { data } as MessageEvent;
    for (const inst of FakeBroadcastChannel.instancias) {
      if (inst !== this && inst.name === this.name) {
        inst.listeners.forEach((fn) => fn(ev));
      }
    }
  }

  close() {
    FakeBroadcastChannel.instancias = FakeBroadcastChannel.instancias.filter((i) => i !== this);
  }
}

describe("useAjustesFotosSite — atualização em abas abertas", () => {
  const originalBC = globalThis.BroadcastChannel;

  beforeEach(() => {
    rpcMock.mockReset();
    rpcMock.mockResolvedValue({ data: [], error: null });
    FakeBroadcastChannel.instancias = [];
    (globalThis as unknown as { BroadcastChannel: typeof FakeBroadcastChannel }).BroadcastChannel = FakeBroadcastChannel;
  });

  afterEach(() => {
    vi.useRealTimers();
    (globalThis as unknown as { BroadcastChannel: typeof BroadcastChannel }).BroadcastChannel = originalBC;
  });

  it("refaz a busca ao voltar o foco depois de 30 segundos", async () => {
    vi.useFakeTimers();
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={qc}>
        <Probe />
      </QueryClientProvider>,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(10);
    });
    expect(rpcMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(31_000);
      focusManager.setFocused(false);
      focusManager.setFocused(true);
      await vi.advanceTimersByTimeAsync(10);
    });

    expect(rpcMock).toHaveBeenCalledTimes(2);
  });

  it("recarrega imediatamente ao receber aviso de outra aba pelo BroadcastChannel", async () => {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={qc}>
        <Probe />
      </QueryClientProvider>,
    );

    await waitFor(() => expect(rpcMock).toHaveBeenCalledTimes(1));

    const outraAba = new FakeBroadcastChannel("site-fotos");
    act(() => {
      outraAba.postMessage({ tipo: "atualizado" });
    });

    await waitFor(() => expect(rpcMock).toHaveBeenCalledTimes(2));
    outraAba.close();
  });
});