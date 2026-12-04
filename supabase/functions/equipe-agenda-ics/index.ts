// Feed ICS pessoal do Calendário da Equipe (só leitura). Acessado sem login pelo Google/iPhone;
// a cada acesso o banco confere token (hash), revogação, funcionário ativo com papel de equipe e limite.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { responderFeed } from "./feed.ts";

const BASE_URL = Deno.env.get("APP_PUBLIC_URL") ?? "https://soufortem.com.br";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET" && req.method !== "HEAD") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }
  try {
    const token = new URL(req.url).searchParams.get("token");
    const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const r = await responderFeed(token, async (t) => {
      const { data, error } = await sb.rpc("fn_equipe_calendario_feed", { p_token: t });
      if (error) throw error;
      return data;
    }, new Date(), BASE_URL);
    return new Response(req.method === "HEAD" ? null : r.body, { status: r.status, headers: { ...corsHeaders, ...r.headers } });
  } catch (e) {
    console.error("equipe-agenda-ics", e instanceof Error ? e.message : "erro");
    return new Response("Unavailable", { status: 503, headers: { ...corsHeaders, "Retry-After": "300" } });
  }
});
