// Suporte da equipe (Fase 1): chat de dúvidas de uso do Fortem Gestão com o Claude.
// Só equipe com perfil ativo. Não consulta dados de alunos, contratos ou financeiro: o único acesso
// ao banco é às tabelas do próprio suporte e aos cargos de quem chama. Separada de assistant-chat.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";
import { BASE_SUPORTE } from "./base.gerada.ts";
import { criarValidador, tratarSuporte, type Deps, type Pergunta, type ZodMinimo } from "./fluxo.ts";
import { corpoClaude, type MensagemHistorico } from "./prompt.ts";

const CARGOS_EQUIPE = ["admin", "coordenador", "professor", "nutricionista", "fisioterapeuta"];
const json = (status: number, corpo: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...corsHeaders, "Content-Type": "application/json", ...extra } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { erro: "metodo" });

  const url = Deno.env.get("SUPABASE_URL");
  const chave = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const anthropic = Deno.env.get("ANTHROPIC_API_KEY");
  if (!url || !chave || !anthropic) return json(500, { erro: "indisponivel" });
  const sb = createClient(url, chave, { auth: { persistSession: false } });

  const deps: Deps = {
    validar: criarValidador(z as unknown as ZodMinimo),
    usuarioDoToken: async (token) => {
      if (!token) return null;
      const { data, error } = await sb.auth.getUser(token);
      return error || !data?.user ? null : data.user.id;
    },
    cargosEquipe: async (uid) => {
      const { data: equipe, error } = await sb.rpc("is_staff", { _user_id: uid });
      if (error) throw error;
      if (equipe !== true) return [];
      const { data: papeis, error: e2 } = await sb.from("user_roles").select("role").eq("user_id", uid);
      if (e2) throw e2;
      return (papeis ?? []).map((p) => String(p.role)).filter((r) => CARGOS_EQUIPE.includes(r));
    },
    registrarPergunta: async (uid, conversa, texto, limite) => {
      const { data, error } = await sb.rpc("fn_suporte_registrar_pergunta", {
        p_usuario: uid, p_conversa: conversa, p_conteudo: texto, p_limite: limite,
      });
      if (error) throw error;
      return data as Pergunta;
    },
    conversaDoUsuario: async (uid, id) => {
      const { data, error } = await sb.from("suporte_conversas").select("id, titulo, status")
        .eq("id", id).eq("usuario_id", uid).maybeSingle();
      if (error) throw error;
      return data;
    },
    historico: async (id, max) => {
      const { data, error } = await sb.from("suporte_mensagens").select("autor, conteudo")
        .eq("conversa_id", id).order("criada_em", { ascending: false }).limit(max);
      if (error) throw error;
      return ((data ?? []) as MensagemHistorico[]).reverse();
    },
    perguntasHoje: async (uid) => {
      const agora = new Date(Date.now() - 3 * 3600_000);
      const inicio = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), agora.getUTCDate(), 3));
      const { count, error } = await sb.from("suporte_mensagens").select("id", { count: "exact", head: true })
        .eq("usuario_id", uid).eq("autor", "usuario").gte("criada_em", inicio.toISOString());
      if (error) throw error;
      return count ?? 0;
    },
    chamarClaude: async (cargos, historico) => {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": anthropic, "anthropic-version": "2023-06-01" },
        body: JSON.stringify(corpoClaude(cargos, BASE_SUPORTE, historico)),
      });
      if (!r.ok) {
        console.error("suporte-equipe-chat: claude", r.status, (await r.text()).slice(0, 300));
        throw new Error("claude");
      }
      const dados = await r.json();
      const blocos: Array<{ type?: string; text?: string }> = Array.isArray(dados?.content) ? dados.content : [];
      return blocos.filter((b) => b.type === "text").map((b) => b.text ?? "").join("\n");
    },
    gravarResposta: async (uid, conversa, texto) => {
      const { data, error } = await sb.from("suporte_mensagens")
        .insert({ conversa_id: conversa, usuario_id: uid, autor: "claude", conteudo: texto })
        .select("id, criada_em").single();
      if (error) throw error;
      await sb.from("suporte_conversas").update({ atualizada_em: new Date().toISOString() }).eq("id", conversa);
      return data;
    },
    mudarStatus: async (uid, conversa, status) => {
      const agora = new Date().toISOString();
      const { data, error } = await sb.from("suporte_conversas")
        .update({ status, encerrada_em: status === "encerrada" ? agora : null, atualizada_em: agora })
        .eq("id", conversa).eq("usuario_id", uid).select("id");
      if (error) throw error;
      return (data ?? []).length > 0;
    },
    agora: () => new Date(),
  };

  try {
    const cabecalho = req.headers.get("Authorization") ?? "";
    const token = cabecalho.startsWith("Bearer ") ? cabecalho.slice(7) : null;
    let bruto: unknown = null;
    try { bruto = await req.json(); } catch { bruto = null; }
    const saida = await tratarSuporte(token, bruto, deps);
    return json(saida.status, saida.corpo, saida.headers);
  } catch (e) {
    console.error("suporte-equipe-chat", e instanceof Error ? e.message : "erro");
    return json(500, { erro: "indisponivel" });
  }
});
