import type { Tables } from "@/integrations/supabase/types";

export type AcessoApp = Tables<"portal_acessos_app">;
export type OrigemApp = "Plano FORTEM" | "Wellhub" | "TotalPass";
export type FiltroOrigemApp = "todos" | "fortem" | "agregadores";
export type AlunoApp = AcessoApp & { nome: string; telefone: string | null; origem: string };
export function dataAcessoApp(data: string | null) {
  return data ? new Date(data).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" }) : "—";
}
export function situacaoApp(acesso?: AcessoApp | null) {
  if (acesso?.app_instalado) return `App instalado: Sim (${acesso.plataforma_app}) · último acesso pelo app em ${dataAcessoApp(acesso.ultimo_acesso_app_em)}`;
  return acesso?.ultimo_acesso_navegador_em ? "Usa pelo navegador" : "Nunca acessou o portal";
}
export function resumirAdesaoApp(alunos: AlunoApp[]) {
  const instalados = alunos.filter(a => a.app_instalado);
  const faltam = alunos.filter(a => !a.app_instalado);
  const fortem = alunos.filter(a => a.origem === "Plano FORTEM");
  const agregadores = alunos.filter(a => a.origem !== "Plano FORTEM");
  const pct = (lista: AlunoApp[]) => (lista.length ? Math.round((lista.filter(a => a.app_instalado).length / lista.length) * 100) : 0);
  return {
    instalados,
    faltam,
    total: alunos.length,
    percentual: pct(alunos),
    percentualFortem: pct(fortem),
    percentualAgregadores: pct(agregadores),
  };
}
export type ColunaApp = "nome" | "origem" | "plataforma_app" | "primeiro_acesso_app_em" | "ultimo_acesso_app_em" | "ultimo_acesso_navegador_em" | "telefone" | "situacao";
export function filtrarOrdenarApp(alunos: AlunoApp[], busca: string, coluna: ColunaApp, desc: boolean, filtroOrigem: FiltroOrigemApp = "todos") {
  return alunos
    .filter(a => {
      if (filtroOrigem === "fortem" && a.origem !== "Plano FORTEM") return false;
      if (filtroOrigem === "agregadores" && a.origem === "Plano FORTEM") return false;
      return a.nome.toLocaleLowerCase("pt-BR").includes(busca.toLocaleLowerCase("pt-BR"));
    })
    .sort((a, b) => {
      const x = coluna === "situacao" ? situacaoApp(a) : a[coluna] ?? "";
      const y = coluna === "situacao" ? situacaoApp(b) : b[coluna] ?? "";
      return x.localeCompare(y, "pt-BR") * (desc ? -1 : 1);
    });
}
export function whatsappAluno(telefone: string | null) {
  const digits = (telefone ?? "").replace(/\D/g, "");
  return digits ? `https://wa.me/${digits.length <= 11 ? "55" : ""}${digits}` : null;
}
export function csvAdesaoApp(alunos: AlunoApp[]) {
  const campo = (valor: string | null) => `"${(valor ?? "").replace(/^[=+@-]/, "'$&").replace(/"/g, '""')}"`;
  return "\uFEFF" + [
    ["Nome", "Origem", "Situação", "Plataforma", "Primeiro acesso app", "Último acesso app", "Último acesso navegador", "Telefone"],
    ...alunos.map(a => [a.nome, a.origem, situacaoApp(a), a.plataforma_app, a.primeiro_acesso_app_em, a.ultimo_acesso_app_em, a.ultimo_acesso_navegador_em, a.telefone]),
  ].map(l => l.map(campo).join(";")).join("\r\n");
}