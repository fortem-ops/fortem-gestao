import { statusAvanca } from '../_shared/whatsapp-resumo.ts';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { interpretarMensagem, previaConversa, baixarMidia } from '../_shared/whatsapp-entrada.ts';
import { verificarAssinaturaMeta, verificarTokenWebhook } from './assinatura.ts';

const supabaseAdmin = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

async function handleIncomingMessages(value: any) {
  const messages: any[] = value?.messages ?? [];
  if (!messages.length) return;

  const contacts: any[] = value?.contacts ?? [];
  const contactName = contacts[0]?.profile?.name ?? null;

  for (const msg of messages) {
    const telefone = String(msg.from ?? '').replace(/\D/g, '');
    if (!telefone) continue;

    const parsed = interpretarMensagem(msg);
    const tipo = parsed.tipo;
    const conteudo = previaConversa(parsed);
    const somaNaoLida = tipo === 'reaction' ? 0 : 1;

    const nowIso = new Date(Number(msg.timestamp) * 1000 || Date.now()).toISOString();

    // Upsert conversation, increment nao_lidas
    const { data: existing } = await supabaseAdmin
      .from('whatsapp_conversas')
      .select('id, nao_lidas, nome_contato')
      .eq('telefone', telefone)
      .maybeSingle();

    let conversaId: string;
    if (existing) {
      conversaId = existing.id;
      await supabaseAdmin
        .from('whatsapp_conversas')
        .update({
          ultima_mensagem: conteudo,
          ultima_mensagem_at: nowIso,
          nao_lidas: (existing.nao_lidas ?? 0) + somaNaoLida,
          nome_contato: existing.nome_contato ?? contactName,
        })
        .eq('id', conversaId);
    } else {
      const { data: created, error: cErr } = await supabaseAdmin
        .from('whatsapp_conversas')
        .insert({
          telefone,
          nome_contato: contactName,
          ultima_mensagem: conteudo,
          ultima_mensagem_at: nowIso,
          nao_lidas: somaNaoLida,
        })
        .select('id')
        .single();
      if (cErr || !created) {
        console.error('[whatsapp-webhook] create conversa error', cErr);
        continue;
      }
      conversaId = created.id;
    }

    const media_path = parsed.media_id ? await baixarMidia(supabaseAdmin, parsed.media_id, parsed.media_mime) : null;

    const { error: mErr } = await supabaseAdmin.from('whatsapp_mensagens').insert({
      conversa_id: conversaId,
      wamid: msg.id ?? null,
      direcao: 'recebida',
      tipo,
      conteudo: parsed.conteudo,
      status: 'received',
      reacao_a_wamid: parsed.reacao_a_wamid,
      media_id: parsed.media_id,
      media_mime: parsed.media_mime,
      media_path,
    });
    if (mErr) console.error('[whatsapp-webhook] insert mensagem error', mErr);
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const url = new URL(req.url);

  if (req.method === 'GET') {
    const mode = url.searchParams.get('hub.mode');
    const token = url.searchParams.get('hub.verify_token');
    const challenge = url.searchParams.get('hub.challenge');
    const verifyToken = Deno.env.get('WHATSAPP_VERIFY_TOKEN');

    if (mode === 'subscribe' && verificarTokenWebhook(token, verifyToken) && challenge) {
      return new Response(challenge, {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'text/plain' },
      });
    }
    return new Response('Forbidden', { status: 403, headers: corsHeaders });
  }

  if (req.method === 'POST') {
    const rawBody = await req.text();
    const verificacao = await verificarAssinaturaMeta(
      rawBody,
      req.headers.get('X-Hub-Signature-256'),
      Deno.env.get('WHATSAPP_APP_SECRET'),
    );
    if (!verificacao.ok) {
      console.warn(`[whatsapp-webhook] recusado (${verificacao.status}): ${verificacao.motivo}`);
      return new Response(verificacao.status === 503 ? 'Service Unavailable' : 'Unauthorized', {
        status: verificacao.status,
        headers: corsHeaders,
      });
    }

    try {
      let payload: Record<string, unknown> = {};
      try {
        payload = JSON.parse(rawBody) as Record<string, unknown>;
      } catch {
        payload = {};
      }

      let type: string = 'unknown';
      try {
        const entry = Array.isArray(payload.entry) ? payload.entry[0] as Record<string, unknown> | undefined : undefined;
        const changes = entry && Array.isArray(entry.changes) ? entry.changes[0] as Record<string, unknown> | undefined : undefined;
        const change = changes as { field?: unknown; value?: { messages?: unknown[]; statuses?: { id?: string; status?: string }[] } } | undefined;
        if (change?.value?.messages?.length) type = 'message';
        else if (change?.value?.statuses?.length) type = 'status';
        else if (change?.field) type = String(change.field);

        if (type === 'message') {
          await handleIncomingMessages(change?.value);
        } else if (type === 'status') {
          for (const st of change?.value?.statuses ?? []) {
            if (!st?.id || !st?.status) continue;
            const { data: m } = await supabaseAdmin
              .from('whatsapp_mensagens').select('id, status').eq('wamid', st.id).maybeSingle();
            if (m && statusAvanca(m.status, st.status)) {
              await supabaseAdmin.from('whatsapp_mensagens').update({ status: st.status }).eq('id', m.id);
            }
          }
        }
      } catch (e) {
        console.error('[whatsapp-webhook] parse error', e);
      }

      const { error } = await supabaseAdmin.from('whatsapp_events').insert({
        type,
        payload,
      });
      if (error) console.error('[whatsapp-webhook] insert event error', error);
    } catch (err) {
      console.error('[whatsapp-webhook] erro', err);
    }
    return new Response('OK', { status: 200, headers: corsHeaders });
  }

  return new Response('Method not allowed', { status: 405, headers: corsHeaders });
});
