// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, act, screen } from "@testing-library/react";
import type { Session, User } from "@supabase/supabase-js";

const {
  mockGetSession,
  mockOnAuthStateChange,
  mockSignOut,
  mockSignInWithPassword,
  mockStartAutoRefresh,
  mockStopAutoRefresh,
} = vi.hoisted(() => ({
  mockGetSession: vi.fn(),
  mockOnAuthStateChange: vi.fn(),
  mockSignOut: vi.fn(),
  mockSignInWithPassword: vi.fn(),
  mockStartAutoRefresh: vi.fn(),
  mockStopAutoRefresh: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: mockGetSession,
      onAuthStateChange: mockOnAuthStateChange,
      signOut: mockSignOut,
      signInWithPassword: mockSignInWithPassword,
      startAutoRefresh: mockStartAutoRefresh,
      stopAutoRefresh: mockStopAutoRefresh,
    },
  },
}));

import { AuthProvider, useAuth } from "@/contexts/AuthContext";

const STORAGE_KEY = "sb-dmudgqedzeosfpehpgep-auth-token";

function criarSessao(email = "prof@fortem.com.br"): Session {
  const user = { id: "user-1", email } as User;
  return {
    access_token: "access-token-valido",
    refresh_token: "refresh-token-valido",
    expires_in: 3600,
    token_type: "bearer",
    user,
  } as Session;
}

function Consumidor({ onSignInReady }: { onSignInReady?: (fn: (e: string, p: string) => Promise<{ error: Error | null }>) => void }) {
  const { user, isReady, loading, signIn } = useAuth();
  if (onSignInReady) onSignInReady(signIn);
  return (
    <div>
      <span data-testid="ready">{String(isReady)}</span>
      <span data-testid="loading">{String(loading)}</span>
      <span data-testid="user">{user?.email ?? "null"}</span>
    </div>
  );
}

describe("AuthContext — resiliência da sessão no PWA", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    window.localStorage.clear();
    vi.clearAllMocks();
    mockSignOut.mockResolvedValue({ error: null });
    mockSignInWithPassword.mockResolvedValue({ data: { session: criarSessao() }, error: null });
    mockOnAuthStateChange.mockImplementation((cb: (event: string, session: Session | null) => void) => {
      queueMicrotask(() => cb("INITIAL_SESSION", null));
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("1. erro de rede no getSession NÃO apaga sb-*-auth-token nem chama signOut", async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ access_token: "a", refresh_token: "r" }));
    mockGetSession.mockRejectedValue(new TypeError("Failed to fetch"));

    render(
      <AuthProvider>
        <Consumidor />
      </AuthProvider>,
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(window.localStorage.getItem(STORAGE_KEY)).not.toBeNull();
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it("2. getSession demorando >4s com token salvo NÃO marca isReady=true com user=null", async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ access_token: "a", refresh_token: "r" }));
    let resolver!: (val: { data: { session: Session | null }; error: null }) => void;
    mockGetSession.mockImplementation(
      () =>
        new Promise<{ data: { session: Session | null }; error: null }>((resolve) => {
          resolver = resolve;
        }),
    );

    render(
      <AuthProvider>
        <Consumidor />
      </AuthProvider>,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5000);
    });

    expect(screen.getByTestId("ready").textContent).toBe("false");
    expect(screen.getByTestId("user").textContent).toBe("null");

    await act(async () => {
      resolver({ data: { session: criarSessao("prof@fortem.com.br") }, error: null });
      await Promise.resolve();
    });

    expect(screen.getByTestId("ready").textContent).toBe("true");
    expect(screen.getByTestId("user").textContent).toBe("prof@fortem.com.br");
  });

  it("3. erro definitivo (refresh_token_not_found) chama signOut antes de remover as chaves", async () => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ access_token: "a", refresh_token: "r" }));
    let chavePresenteDuranteSignOut = false;
    mockSignOut.mockImplementation(async () => {
      chavePresenteDuranteSignOut = window.localStorage.getItem(STORAGE_KEY) !== null;
      return { error: null };
    });
    mockGetSession.mockRejectedValue({ code: "refresh_token_not_found", message: "Invalid Refresh Token: Refresh Token Not Found", status: 400 });

    render(
      <AuthProvider>
        <Consumidor />
      </AuthProvider>,
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(mockSignOut).toHaveBeenCalledWith({ scope: "local" });
    expect(chavePresenteDuranteSignOut).toBe(true);
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(screen.getByTestId("ready").textContent).toBe("true");
  });

  it("4. signIn com sessão válida do mesmo usuário NÃO apaga a sessão antes de autenticar", async () => {
    const sessao = criarSessao("prof@fortem.com.br");
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(sessao));
    mockGetSession.mockResolvedValue({ data: { session: sessao }, error: null });
    mockOnAuthStateChange.mockImplementation((cb: (event: string, session: Session | null) => void) => {
      queueMicrotask(() => cb("INITIAL_SESSION", sessao));
      return { data: { subscription: { unsubscribe: vi.fn() } } };
    });

    let signInFn!: (e: string, p: string) => Promise<{ error: Error | null }>;
    render(
      <AuthProvider>
        <Consumidor onSignInReady={(fn) => { signInFn = fn; }} />
      </AuthProvider>,
    );

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    await act(async () => {
      await signInFn("prof@fortem.com.br", "senha123");
    });

    expect(mockSignOut).not.toHaveBeenCalled();
    expect(mockSignInWithPassword).toHaveBeenCalledWith({ email: "prof@fortem.com.br", password: "senha123" });
  });
});