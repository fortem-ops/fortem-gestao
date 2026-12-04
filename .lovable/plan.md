# Calendário da Equipe — Fase 3 (push e lembrete das 07:30)

Só a Fase 3. ICS fica fora. Nada de push de alunos, cobrança, serviços ou Recovery muda.

## O que existe hoje (conferido)

- Envio de push à equipe: edge function `send-push-equipe`, ação `enviar` (`gatilho`, `referencia`, `titulo`, `corpo`, `url`, `user_ids`). Ela já faz: lista fechada de gatilhos (`GATILHOS_EQUIPE` em `_shared/push-equipe.ts`), só funcionário ativo com papel de equipe (`filtrarDestinatarios`), deduplicação pelo índice único (gatilho, referencia, user_id) em `equipe_push_log`, não urgente fora do expediente fica `pendente` até 06:10 do próximo dia útil (cron 48 `equipe-push-pendentes`, que revalida se o funcionário segue ativo).
- O banco já chama essa função por `fn_call_edge_function('send-push-equipe', …)` (padrão da migração 0306). Vou usar exatamente esse caminho.
- O toque no push abre `data.url` (service worker); a tela já aceita `/calendario-equipe?visao=dia&data=AAAA-MM-DD`.
- **Não existe lembrete de push às 07:30.** O que existe é o e-mail "Agenda do dia" (`notify-agenda-diaria`, cron 7 `agenda-diaria-email`, 10:00 UTC = 07:00 de Brasília, todos os dias), por profissional, só com `agenda_servicos`, idempotente por `agenda_diaria_log (profissional_id, data)`. Ver decisão D1.
- Eventos só mudam pelas RPCs `fn_equipe_evento_criar / _editar / _status` (0340). Recovery vive em `agenda_servicos` e nunca passa por elas.

## Como funciona

```text
RPC criar/editar/status (mesma transação)
   ├─ grava/atualiza evento e participantes (como hoje)
   ├─ calcula a diferença antes × depois  →  fn_eq_aviso_registrar(...)
   │     └─ 1 linha em equipe_evento_avisos por AÇÃO (série = 1 linha)
   └─ fn_eq_aviso_disparar(aviso_id)  → fn_call_edge_function('send-push-equipe', enviar)
                                         referencia = 'evento:<aviso_id>'
cron 07:30 seg–sex → fn_equipe_lembrete_dia() → send-push-equipe (1 por pessoa)
```

### Regras do aviso de evento
- Só dispara se `avisar_push = true` **e** o tipo tem `envia_push = true` (valores depois da ação; em cancelamento, os do evento cancelado).
- Quem fez a ação (`auth.uid()`) nunca recebe.
- Criar: "criado" para todos os participantes.
- Editar: participante adicionado → "criado"; removido → "cancelado"; mantido → "remarcado" só se `inicio` ou `fim` mudou. Mudança só de título/local/pauta/tipo → nada.
- Status `cancelado` → "cancelado" para todos; `realizado` ou volta para `agendado` → nada.
- Série (criar, "Este e os próximos", recriação ao mudar a regra, cancelar os próximos): um único aviso por ação, com a descrição da série.
- Evento que já terminou (`fim < now()`) não gera aviso.
- Falha no envio nunca desfaz a ação: chamada em `BEGIN … EXCEPTION WHEN OTHERS` com registro em `equipe_evento_avisos.erro`.

### Urgência (proposta, ver D2)
- Gatilho `calendario_evento_urgente` (sai na hora): remarcação ou cancelamento cuja ocorrência afetada (antiga ou nova) começa nas próximas 24 h. Também criação para as próximas 24 h.
- Gatilho `calendario_evento` (não urgente): o resto; fora do expediente fica pendente até 06:10 do próximo dia útil, pelo mecanismo atual.
- Aviso pendente substituído: ao registrar nova ação do mesmo evento/série, linhas `pendente` de ações anteriores desse evento em `equipe_push_log` viram `substituido` (não sai um "remarcado" para um horário que já mudou de novo).

### Idempotência
- Cada ação gera um `aviso_id`; a referência no log é `evento:<aviso_id>` → reprocessar a mesma ação bate no índice único e não duplica.
- Lembrete: referência `lembrete:<AAAA-MM-DD>` por pessoa → rodar o cron duas vezes não duplica.

### Textos (sem "!", até 120/400 caracteres)
- Criado: título "Nova Reunião Técnica: seg 07/12, 09:00–10:00"; corpo = local, se houver.
- Remarcado: "Conversa remarcada: qui 10/12, 15:00" (corpo "Antes: ter 08/12, 14:00").
- Cancelado: "Reunião Técnica cancelada: seg 07/12, 09:00".
- Série: "Nova Reunião Técnica — toda segunda, de 07/12 a 29/11/2027" / "… a cada 2 semanas …" / "… todo dia 7 …"; cancelada: "Reunião Técnica cancelada — toda segunda, a partir de 14/12".
- Lembrete: título "Sua agenda interna de hoje"; corpo "09:00 Reunião Técnica · 15:00 Conversa com Gustavo" (máx. 400, com "e mais N").
- Toque: `/calendario-equipe?visao=dia&data=<dia do evento>` (série: primeira ocorrência afetada; lembrete: hoje).
- Textos montados numa função SQL `fn_eq_aviso_texto` e espelhados em `src/lib/equipeEventosAvisos.ts` só para teste.

## Migração 0342 `equipe_eventos_push`
1. Tabela `equipe_evento_avisos` (id, evento_id, serie_id, acao `criado|remarcado|cancelado|misto`, autor, destinos jsonb `{user_id: tipo}`, urgente, enviado_em, erro, created_at); RLS ligada, sem política (só service/definer), `REVOKE` de anon/authenticated.
2. Funções security definer (`search_path = public`, `REVOKE` de PUBLIC/anon): `fn_eq_aviso_texto`, `fn_eq_aviso_registrar`, `fn_eq_aviso_disparar`, `fn_equipe_lembrete_dia`.
3. `CREATE OR REPLACE` de `fn_equipe_evento_criar`, `_editar`, `_status` com a mesma assinatura e o mesmo comportamento; só acrescentam o "antes" (participantes e horários) e a chamada ao aviso no fim. A recriação de série dentro de `_editar` passa um parâmetro interno para `_criar` não mandar um segundo aviso (função interna `fn_eq_evento_criar_interno`; a pública continua igual).
4. Cron `equipe-calendario-lembrete` `30 10 * * 1-5` (07:30 Brasília) → `SELECT public.fn_equipe_lembrete_dia()`.
5. `COMMENT` nas colunas `avisar_push`/`incluir_lembrete` documentando o uso.

## Código
- `supabase/functions/_shared/push-equipe.ts`: acrescentar `calendario_evento` (urgente false), `calendario_evento_urgente` (true), `calendario_lembrete` (false). Nada mais muda em `send-push-equipe`; redeploy.
- `src/lib/equipeEventosAvisos.ts` (novo): diferença antes × depois, urgência e textos (regras puras).
- `NovoEventoDialog.tsx`: texto de ajuda junto das opções "Avisar por push" e "Incluir no lembrete das 07:30" (sem mudar regra).
- `src/components/calendario-equipe/AGENTS.md`: regra da Fase 3. `roadmap.md`: só linhas acrescentadas.

## Testes
PGlite local, com `fn_call_edge_function` substituída por uma versão que só grava as chamadas numa tabela do teste: nenhum push real, nada no banco da nuvem.
Banco (`equipeEventosPushBanco.test.ts`):
1. Criar com push ligado → participantes menos o autor.
2. `avisar_push=false` → nada; tipo com `envia_push=false` → nada.
3. Edição só de título/pauta → nada.
4. Remarcação → "remarcado" aos mantidos.
5. Participante adicionado → "criado"; removido → "cancelado"; ambos na mesma edição.
6. Cancelar → "cancelado"; `realizado` → nada.
7. Série de 52 → uma chamada; "Este e os próximos" (editar e cancelar) → uma; recriação da série → uma.
8. Reprocessar o mesmo aviso → nenhuma linha nova no log (índice único).
9. Nova ação marca como `substituido` o pendente anterior do mesmo evento.
10. Urgente: cancelamento em < 24 h usa `calendario_evento_urgente`; em 3 dias usa `calendario_evento`.
11. Evento já encerrado → nada.
12. Lembrete: só eventos de hoje com `incluir_lembrete`, não cancelados, só participantes ativos; rodar duas vezes não duplica.
13. Recovery: alterar/criar linha de Recovery em `agenda_servicos` não chama `send-push-equipe` com gatilho do calendário.
14. Fases 1 e 2 (12 + 19 testes) seguem passando.
Vitest puro: textos (único, remarcado, cancelado, série semanal/quinzenal/mensal, limite de 400), urgência 24 h, `momentoDeEnvio` para os três gatilhos (expediente seg–qui 20:40, sex 19:40, fim de semana), gatilhos novos na lista fechada.
Depois: `bunx vitest run`, tsc estrito, eslint nos arquivos alterados, build.

## Riscos
- Muitos participantes: uma chamada HTTP por ação (não por pessoa), então série não multiplica chamadas.
- `pg_net` assíncrono: se a função falhar, o aviso fica com `erro` e não é reenviado sozinho (sem retry automático para não duplicar).
- Pendentes de sexta à noite só saem segunda 06:10 (regra atual).

## Decisões que preciso de você
- **D1 — Lembrete das 07:30:** o único lembrete diário atual é o **e-mail das 07:00** de serviços, não um push das 07:30. Proposta: criar o push "agenda interna de hoje" às 07:30 (seg–sex), sem mexer no e-mail. Alternativas: (b) só acrescentar os eventos ao e-mail das 07:00; (c) as duas coisas.
- **D2 — Urgência:** confirmar "remarcação/cancelamento com início nas próximas 24 h sai na hora" e se **criação** para as próximas 24 h também é urgente (proposta: sim).
- **D3 — Fim de semana:** eventos de sábado/domingo não entram em lembrete (cron só seg–sex) e avisos não urgentes ficam para segunda. Ok?
- **D4 — Removido de evento:** proposta de texto igual ao cancelado ("Reunião Técnica cancelada para você: …"). Ok?
