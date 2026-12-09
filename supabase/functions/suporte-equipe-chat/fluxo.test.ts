import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { BASE_SUPORTE } from "./base.gerada";
import { criarValidador, liberaEm, LIMITE_DIARIO, MAX_CARACTERES, tratarSuporte, type Deps, type ZodMinimo } from "./fluxo";
import { corpoClaude, mensagensClaude } from "./prompt";
import { LIMITE_DIARIO as LIMITE_TELA, MAX_CARACTERES as MAX_TELA } from "../../../src/lib/suporteEquipe";

const CONV = "11111111-1111-4111-8111-111111111111";
const AGORA = new Date("2026-12-09T20:00:00Z"); // 17:00 em Brasília

function deps(over: Partial<Deps> = {}): Deps {
  return {
    validar: criarValidador(z as unknown as ZodMinimo),
    usuarioDoToken: async (t) => (t === "equipe" ? "u-prof" : t === "aluno" ? "u-aluno" : t === "inativo" ? "u-inativo" : null),
    cargosEquipe: async (u) => (u === "u-prof" ? ["professor"] : []),
    registrarPergunta: vi.fn(async () => ({ conversa_id: CONV, titulo: "Como agendo?", usadas: 3 })),
    conversaDoUsuario: vi.fn(async () => ({ id: CONV, titulo: "Como agendo?", status: "aberta" })),
    historico: vi.fn(async () => [{ autor: "usuario" as const, conteudo: "Como agendo?" }]),
    perguntasHoje: vi.fn(async () => 3),
    chamarClaude: vi.fn(async () => "Vá em Agendas › Agenda de Serviços."),
    gravarResposta: vi.fn(async () => ({ id: "m2", criada_em: AGORA.toISOString() })),
    mudarStatus: vi.fn(async () => true),
    agora: () => AGORA,
    ...over,
  };
}
const enviar = { acao: "enviar", mensagem: "Como agendo?" };

describe("suporte-equipe-chat — quem pode chamar", () => {
  it.each([[null, "anônimo"], ["aluno", "aluno"], ["inativo", "equipe inativa"], ["lixo", "token inválido"]])(
    "responde 403 para %s (%s) sem gravar nem chamar o Claude", async (token) => {
      const d = deps();
      const r = await tratarSuporte(token, enviar, d);
      expect(r.status).toBe(403);
      expect(d.registrarPergunta).not.toHaveBeenCalled();
      expect(d.chamarClaude).not.toHaveBeenCalled();
    });

  it("o 403 vem antes da validação do corpo", async () => {
    expect((await tratarSuporte(null, { qualquer: 1 }, deps())).status).toBe(403);
  });
});

describe("suporte-equipe-chat — validação", () => {
  it.each([
    [{ acao: "enviar", mensagem: "   " }],
    [{ acao: "enviar", mensagem: "a".repeat(MAX_CARACTERES + 1) }],
    [{ acao: "enviar", mensagem: "oi", conversa_id: "não-é-uuid" }],
    [{ acao: "enviar", mensagem: "oi", usuario_id: "outro" }],
    [{ acao: "apagar", conversa_id: CONV }],
    [{ acao: "encerrar" }],
    [null],
  ])("responde 400 para %j", async (corpo) => {
    const d = deps();
    const r = await tratarSuporte("equipe", corpo, d);
    expect(r.status).toBe(400);
    expect(d.registrarPergunta).not.toHaveBeenCalled();
  });

  it("aceita exatamente o tamanho máximo", async () => {
    expect((await tratarSuporte("equipe", { acao: "enviar", mensagem: "a".repeat(MAX_CARACTERES) }, deps())).status).toBe(200);
  });

  it("tela e servidor usam os mesmos limites", () => {
    expect(LIMITE_TELA).toBe(LIMITE_DIARIO);
    expect(MAX_TELA).toBe(MAX_CARACTERES);
    expect(LIMITE_DIARIO).toBe(40);
  });
});

describe("suporte-equipe-chat — envio", () => {
  it("grava a pergunta para o usuário do token, chama o Claude e grava a resposta", async () => {
    const d = deps();
    const r = await tratarSuporte("equipe", { ...enviar, conversa_id: CONV }, d);
    expect(r.status).toBe(200);
    expect(d.registrarPergunta).toHaveBeenCalledWith("u-prof", CONV, "Como agendo?", LIMITE_DIARIO);
    expect(d.gravarResposta).toHaveBeenCalledWith("u-prof", CONV, "Vá em Agendas › Agenda de Serviços.");
    expect(r.corpo).toMatchObject({ conversa_id: CONV, usadas: 3, limite: 40, resposta: { id: "m2" } });
  });

  it("limite diário: 429 com Retry-After até a meia-noite de Brasília, sem chamar o Claude", async () => {
    const d = deps({ registrarPergunta: vi.fn(async () => ({ erro: "limite_diario" as const, usadas: 40 })) });
    const r = await tratarSuporte("equipe", enviar, d);
    expect(r.status).toBe(429);
    expect(r.corpo).toMatchObject({ erro: "limite_diario", usadas: 40, libera_em: "2026-12-10T03:00:00.000Z" });
    expect(r.headers?.["Retry-After"]).toBe(String(7 * 3600));
    expect(d.chamarClaude).not.toHaveBeenCalled();
  });

  it("liberaEm vira o dia pelo horário de Brasília", () => {
    expect(liberaEm(new Date("2026-12-10T02:59:00Z")).toISOString()).toBe("2026-12-10T03:00:00.000Z");
    expect(liberaEm(new Date("2026-12-10T03:00:00Z")).toISOString()).toBe("2026-12-11T03:00:00.000Z");
  });

  it.each([["conversa_invalida", 404], ["conversa_encerrada", 409], ["nao_equipe", 403]] as const)(
    "erro %s do banco vira %i", async (erro, status) => {
      const d = deps({ registrarPergunta: vi.fn(async () => ({ erro })) });
      expect((await tratarSuporte("equipe", enviar, d)).status).toBe(status);
      expect(d.chamarClaude).not.toHaveBeenCalled();
    });

  it("falha do Claude: 502, pergunta fica salva e nada é gravado como resposta", async () => {
    const d = deps({ chamarClaude: vi.fn(async () => { throw new Error("fora"); }) });
    const r = await tratarSuporte("equipe", enviar, d);
    expect(r.status).toBe(502);
    expect(r.corpo).toMatchObject({ erro: "claude_indisponivel", conversa_id: CONV });
    expect(d.gravarResposta).not.toHaveBeenCalled();
  });

  it("'repetir' refaz só a resposta, sem nova pergunta, e só em conversa própria e aberta", async () => {
    const d = deps();
    const r = await tratarSuporte("equipe", { acao: "repetir", conversa_id: CONV }, d);
    expect(r.status).toBe(200);
    expect(d.registrarPergunta).not.toHaveBeenCalled();
    expect(d.conversaDoUsuario).toHaveBeenCalledWith("u-prof", CONV);
    const alheia = deps({ conversaDoUsuario: vi.fn(async () => null) });
    expect((await tratarSuporte("equipe", { acao: "repetir", conversa_id: CONV }, alheia)).status).toBe(404);
    const respondida = deps({ historico: vi.fn(async () => [
      { autor: "usuario" as const, conteudo: "a" }, { autor: "claude" as const, conteudo: "b" }]) });
    const r2 = await tratarSuporte("equipe", { acao: "repetir", conversa_id: CONV }, respondida);
    expect(r2.status).toBe(409);
    expect(respondida.chamarClaude).not.toHaveBeenCalled();
  });

  it("encerrar e reabrir só mexem na conversa do próprio usuário", async () => {
    const d = deps();
    expect((await tratarSuporte("equipe", { acao: "encerrar", conversa_id: CONV }, d)).corpo).toMatchObject({ status: "encerrada" });
    expect(d.mudarStatus).toHaveBeenCalledWith("u-prof", CONV, "encerrada");
    expect((await tratarSuporte("equipe", { acao: "reabrir", conversa_id: CONV }, d)).corpo).toMatchObject({ status: "aberta" });
    const alheia = deps({ mudarStatus: vi.fn(async () => false) });
    expect((await tratarSuporte("equipe", { acao: "encerrar", conversa_id: CONV }, alheia)).status).toBe(404);
  });
});

describe("suporte-equipe-chat — o que vai para o Claude", () => {
  const corpo = corpoClaude(["professor"], BASE_SUPORTE, [
    { autor: "claude", conteudo: "sobra" }, { autor: "usuario", conteudo: "p1" }, { autor: "claude", conteudo: "r1" }, { autor: "usuario", conteudo: "p2" }]);

  it("não leva ferramentas nem qualquer campo além de modelo, limite, system e mensagens", () => {
    expect(Object.keys(corpo).sort()).toEqual(["max_tokens", "messages", "model", "system"]);
    expect(JSON.stringify(corpo)).not.toMatch(/"tools"|"tool_choice"|"mcp_servers"/);
  });

  it("o prompt declara que não há acesso a dados e manda recusar dados e alterações", () => {
    const regras = corpo.system[0].text;
    expect(regras).toContain("VOCÊ NÃO TEM ACESSO A DADOS");
    expect(regras).toContain("Pedido de dados de aluno, de colega ou financeiros: recuse");
    expect(regras).toContain("Pedido para alterar, cadastrar, cancelar, estornar ou liberar algo: recuse");
    expect(regras).toContain("registro formal de problemas chega em uma próxima versão");
    expect(regras).toContain("professor(a)");
    expect(corpo.system[1].text).toContain("BASE DE CONHECIMENTO:");
    expect(corpo.system[1].cache_control).toEqual({ type: "ephemeral" });
  });

  it("a conversa começa por uma mensagem do usuário", () => {
    expect(corpo.messages.map((m) => m.role)).toEqual(["user", "assistant", "user"]);
    expect(mensagensClaude([{ autor: "claude", conteudo: "x" }])).toEqual([]);
  });
});
