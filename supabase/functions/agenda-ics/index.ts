// Public ICS feed for a student's calendar subscription (webcal://)
// Accessed directly by Google Calendar / Apple Calendar — no auth session.
// A cada acesso o banco confere o link pelo hash, revogação, aluno ativo/avulso e o limite de 60/h.
import { createClient } from "npm:@supabase/supabase-js@2";
import { acessoAppCalendario } from "../_shared/calendar-client.ts";
import { calendarioVazio, responderFeedAluno, type DadosAluno } from "./feed.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "GET, OPTIONS" } });
  }
  try {
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const token = new URL(req.url).searchParams.get("token");
    const registrar = acessoAppCalendario(req.method, req.headers.get("user-agent") ?? "");
    const r = await responderFeedAluno(token, registrar, {
      rpc: async (t, reg) => {
        const { data, error } = await sb.rpc("fn_aluno_calendario_feed", { p_token: t, p_registrar: reg });
        if (error) throw error;
        return data;
      },
      carregar: async (alunoId, inicio, fim): Promise<DadosAluno> => {
        const { data: treinos } = await sb.from("treino_agendamentos").select("id,data,horario_inicio,horario_fim,status")
          .eq("aluno_id", alunoId).neq("status", "cancelado").gte("data", inicio).lte("data", fim);
        const { data: servicos } = await sb.from("agenda_servicos")
          .select("id,atividade,local,dia_semana,horario_inicio,horario_fim,data_especifica,data_inicio").eq("aluno_id", alunoId);
        const ids = (servicos ?? []).filter((s) => !s.data_especifica).map((s) => s.id);
        const { data: excecoes } = ids.length
          ? await sb.from("agenda_servicos_excecoes").select("agenda_id,data_excecao").in("agenda_id", ids)
          : { data: [] };
        return { treinos: treinos ?? [], servicos: servicos ?? [], excecoes: excecoes ?? [] };
      },
    }, new Date());
    return new Response(r.body, { status: r.status, headers: r.headers });
  } catch (err) {
    console.error("agenda-ics error:", err instanceof Error ? err.message : "erro");
    const v = calendarioVazio();
    return new Response(v.body, { status: v.status, headers: v.headers });
  }
});
