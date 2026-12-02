import { describe, it, expect } from "vitest";
import { classificarErroSessao, deveLiberarSemUsuario } from "@/lib/sessaoAuth";

describe("classificarErroSessao", () => {
  it("classifica erros de rede/timeout como 'rede'", () => {
    expect(classificarErroSessao(new TypeError("Failed to fetch"))).toBe("rede");
    expect(classificarErroSessao(new Error("Load failed"))).toBe("rede");
    expect(classificarErroSessao(new Error("NetworkError when attempting to fetch resource"))).toBe("rede");
    expect(classificarErroSessao(new Error("The operation was aborted"))).toBe("rede");
    expect(classificarErroSessao({ message: "request timeout", status: 504 })).toBe("rede");
    expect(classificarErroSessao({ message: "Internal Server Error", status: 500 })).toBe("rede");
  });

  it("classifica erros definitivos de token/sessão como 'definitivo'", () => {
    expect(classificarErroSessao({ message: "Invalid Refresh Token: Refresh Token Not Found", status: 400 })).toBe("definitivo");
    expect(classificarErroSessao({ code: "refresh_token_not_found", message: "Refresh token not found" })).toBe("definitivo");
    expect(classificarErroSessao({ code: "invalid_grant", message: "Invalid grant" })).toBe("definitivo");
    expect(classificarErroSessao({ code: "session_not_found", message: "Session not found" })).toBe("definitivo");
    expect(classificarErroSessao({ message: "Unauthorized", status: 401 })).toBe("definitivo");
    expect(classificarErroSessao({ message: "Forbidden", status: 403 })).toBe("definitivo");
  });

  it("trata erro desconhecido sem código definitivo como 'rede' para não apagar sessão válida", () => {
    expect(classificarErroSessao(new Error("Erro inesperado"))).toBe("rede");
    expect(classificarErroSessao(null)).toBe("rede");
  });
});

describe("deveLiberarSemUsuario", () => {
  it("não libera sem usuário enquanto getSession não terminou e há token salvo", () => {
    expect(deveLiberarSemUsuario({ temTokenSalvo: true, getSessionTerminou: false })).toBe(false);
  });

  it("libera quando não há token salvo mesmo se o safety disparar", () => {
    expect(deveLiberarSemUsuario({ temTokenSalvo: false, getSessionTerminou: false })).toBe(true);
  });

  it("libera quando getSession já terminou", () => {
    expect(deveLiberarSemUsuario({ temTokenSalvo: true, getSessionTerminou: true })).toBe(true);
  });
});