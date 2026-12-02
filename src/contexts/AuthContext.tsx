import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";
import {
  AUTH_STORAGE_KEY_RE,
  classificarErroSessao,
  deveLiberarSemUsuario,
  temTokenSessaoSalvo,
} from "@/lib/sessaoAuth";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  /** True quando getSession() já resolveu E o primeiro evento de onAuthStateChange chegou. */
  isReady: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  resetAuthState: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function removeStoredAuthSession() {
  if (typeof window === "undefined") return;
  try {
    Object.keys(window.localStorage)
      .filter((key) => AUTH_STORAGE_KEY_RE.test(key))
      .forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // noop — alguns navegadores bloqueiam storage em modos restritos.
  }
}

async function clearLocalAuthSession() {
  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch {
    // noop — garante limpeza local mesmo se o signOut falhar.
  } finally {
    removeStoredAuthSession();
  }
}

const RETRY_DELAYS_MS = [1500, 3500, 7000];

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const initialized = useRef({ subscription: false, session: false });

  useEffect(() => {
    let ativo = true;
    let tentativasRede = 0;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const markReady = () => {
      if (!ativo) return;
      if (initialized.current.subscription && initialized.current.session) {
        setLoading(false);
        setIsReady(true);
      }
    };

    // IMPORTANT: subscribe BEFORE getSession to avoid missing the initial event.
    // Never await inside this callback (evita deadlocks).
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!ativo) return;
      setSession(newSession);
      setUser(newSession?.user ?? null);
      initialized.current.subscription = true;
      markReady();
    });

    const agendarNovaTentativa = () => {
      if (!ativo || tentativasRede >= RETRY_DELAYS_MS.length) return;
      const atraso = RETRY_DELAYS_MS[tentativasRede] ?? 7000;
      tentativasRede += 1;
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = setTimeout(() => {
        void carregarSessao();
      }, atraso);
    };

    const tratarErroSessao = async (erro: unknown) => {
      if (!ativo) return;
      if (classificarErroSessao(erro) === "definitivo") {
        setSession(null);
        setUser(null);
        await clearLocalAuthSession();
        initialized.current.session = true;
        markReady();
        return;
      }
      // Erro de rede/timeout: preserva os tokens locais e tenta novamente.
      agendarNovaTentativa();
    };

    const carregarSessao = async () => {
      try {
        const { data: { session: existing }, error } = await supabase.auth.getSession();
        if (!ativo) return;
        if (error) {
          await tratarErroSessao(error);
          return;
        }
        setSession(existing);
        setUser(existing?.user ?? null);
        initialized.current.session = true;
        markReady();
      } catch (erro: unknown) {
        await tratarErroSessao(erro);
      }
    };

    void carregarSessao();

    const onVisibilityChange = () => {
      if (typeof document === "undefined") return;
      if (document.visibilityState === "visible") {
        supabase.auth.startAutoRefresh?.();
        if (!initialized.current.session) {
          void carregarSessao();
        }
      } else {
        supabase.auth.stopAutoRefresh?.();
      }
    };

    const onOnline = () => {
      if (!initialized.current.session) {
        void carregarSessao();
      }
    };

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", onVisibilityChange);
    }
    if (typeof window !== "undefined") {
      window.addEventListener("online", onOnline);
    }

    // Safety net: se algo travar, libera a UI após 4s para não ficar em loading infinito.
    // Com token salvo no aparelho, não libera sem usuário para não mandar ao login durante a renovação.
    const safety = setTimeout(() => {
      if (!ativo) return;
      if (
        deveLiberarSemUsuario({
          temTokenSalvo: temTokenSessaoSalvo(),
          getSessionTerminou: initialized.current.session,
        })
      ) {
        if (!initialized.current.session || !initialized.current.subscription) {
          initialized.current.session = true;
          initialized.current.subscription = true;
          markReady();
        }
      }
    }, 4000);

    return () => {
      ativo = false;
      if (retryTimer) clearTimeout(retryTimer);
      clearTimeout(safety);
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibilityChange);
      }
      if (typeof window !== "undefined") {
        window.removeEventListener("online", onOnline);
      }
      subscription.unsubscribe();
    };
  }, []);

  const signIn = async (email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const mesmoUsuarioValido =
      Boolean(session?.access_token) && session?.user?.email?.toLowerCase() === cleanEmail;
    if (!mesmoUsuarioValido) {
      await clearLocalAuthSession();
    }
    // Retry uma vez em erro de rede (extensão/proxy do navegador pode falhar a 1ª chamada).
    let lastError: Error | null = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (!error) return { error: null };
        lastError = error;
        if (!/fetch|network/i.test(error.message)) break;
      } catch (e: unknown) {
        lastError = e instanceof Error ? e : new Error(String(e));
      }
      await new Promise((r) => setTimeout(r, 350));
    }
    return { error: lastError };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    removeStoredAuthSession();
  };

  const resetAuthState = async () => {
    setSession(null);
    setUser(null);
    await clearLocalAuthSession();
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, isReady, signIn, signOut, resetAuthState }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
