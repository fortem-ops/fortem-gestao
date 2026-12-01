import { describe, it, expect } from "vitest";
import { detectarAcessoApp } from "@/pages/portal/acessoApp";
import { resumirAdesaoApp, filtrarOrdenarApp, csvAdesaoApp, whatsappAluno, situacaoApp, type AlunoApp } from "@/components/dashboard/appAlunoDados";

const rows: AlunoApp[] = [
  { aluno_id: "1", nome: "Ana", telefone: null, app_instalado: true, plataforma_app: "iPhone", primeiro_acesso_app_em: "2026-12-01T12:00:00Z", ultimo_acesso_app_em: "2026-12-01T12:00:00Z", ultimo_acesso_navegador_em: null },
  { aluno_id: "2", nome: "Bruno", telefone: "(51) 99999-9999", app_instalado: false, plataforma_app: null, primeiro_acesso_app_em: null, ultimo_acesso_app_em: null, ultimo_acesso_navegador_em: "2026-12-01T12:00:00Z" },
  { aluno_id: "3", nome: "Carlos", telefone: null, app_instalado: false, plataforma_app: null, primeiro_acesso_app_em: null, ultimo_acesso_app_em: null, ultimo_acesso_navegador_em: null },
];
describe("adesão ao app", () => {
  it("detecta standalone e iOS e distingue navegador", () => {
    expect(detectarAcessoApp("iPhone", false, true)).toEqual({ p_modo: "app", p_plataforma: "iPhone" });
    expect(detectarAcessoApp("Android", true)).toEqual({ p_modo: "app", p_plataforma: "Android" });
    expect(detectarAcessoApp("Windows", false)).toEqual({ p_modo: "navegador", p_plataforma: "desktop" });
  });
  it("separa as duas abas e calcula o percentual", () => {
    const resumo = resumirAdesaoApp(rows);
    expect(resumo.instalados.map(a => a.nome)).toEqual(["Ana"]);
    expect(resumo.faltam.map(a => a.nome)).toEqual(["Bruno", "Carlos"]);
    expect(resumo.percentual).toBe(33);
    expect(resumirAdesaoApp([]).percentual).toBe(0);
    expect(situacaoApp(rows[1])).toBe("Usa pelo navegador");
    expect(situacaoApp(rows[2])).toBe("Nunca acessou o portal");
  });
  it("busca, ordena e exporta os dados com WhatsApp", () => {
    expect(filtrarOrdenarApp(rows, "br", "nome", false).map(a => a.nome)).toEqual(["Bruno"]);
    expect(filtrarOrdenarApp(rows, "", "nome", true).map(a => a.nome)).toEqual(["Carlos", "Bruno", "Ana"]);
    expect(csvAdesaoApp([rows[1]])).toContain("Bruno");
    expect(csvAdesaoApp([{ ...rows[0], nome: '=HYPERLINK("x")' }])).toContain("'=HYPERLINK");
    expect(whatsappAluno(rows[1].telefone)).toBe("https://wa.me/5551999999999");
  });
});