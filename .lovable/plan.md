# Calendário da Equipe — Fase 4 de 4: assinatura ICS (só leitura)

## O que já existe no portal do aluno (conferido)
- Tabela `aluno_calendar_tokens` (uma linha por aluno), token gerado no servidor por `fn_calendario_token_seguro` (gatilho) e por `fn_portal_calendario('consultar'|'confirmar'|'renovar')`, security definer, só `authenticated`.
- `fn_calendario_registrar_acesso(p_token)` (só `service_role`) grava o primeiro acesso.
- Edge function `agenda-ics`: link público `?token=`, monta VCALENDAR com VTIMEZONE America/Sao_Paulo, `UID:servico-<id>@fortem`, e token inválido devolve calendário vazio (não diz se existiu).
- Diferenças que a equipe precisa e o aluno não tem: o token do aluno fica **em texto puro** (`.eq("token", token)`), não há revogação nem limite de acessos, e `fn_check_rate_limit` é presa a `aluno_id`/cobranças — não serve para isso.

Reaproveitamento: mesmo desenho (tabela por dono + RPC única de autoatendimento + registro de acesso + edge function pública que monta o ICS com o mesmo VTIMEZONE e o mesmo formato de UID). Acrescenta só o que as regras pedem: hash, revogação, checagem de funcionário ativo e limite. O calendário do aluno não muda.

## Migração `0343_equipe_calendario_ics.sql`
1. Tabela `equipe_calendar_tokens`: `id`, `user_id uuid UNIQUE` (um link ativo por funcionário), `token_hash text UNIQUE` (sha256 hex), `criado_em`, `revogado_em`, `revogado_por`, `ultimo_acesso_em`, `acessos_total`, `rl_janela timestamptz`, `rl_contagem int`. RLS ligada; nenhuma política de escrita; leitura só via RPC. `REVOKE ALL` de `anon`/`authenticated`, `GRANT ALL` a `service_role`.
2. `fn_equipe_calendario_link(p_acao text)` — security definer, `search_path=public`, só `authenticated` com `is_staff(auth.uid())` e `profiles.ativo IS NOT FALSE`. Ações: `consultar` (diz se há link ativo e data, sem token), `gerar` (cria ou substitui: novo token aleatório de 32 bytes via `gen_random_bytes`, grava só o hash, devolve o token **uma única vez**), `desativar` (marca `revogado_em`). Gerar novo apaga o hash anterior na mesma transação: o link antigo morre na hora.
   - Consequência: o link só é mostrado no momento em que é gerado; depois a tela diz "link ativo desde …" e oferece "Gerar novo link". (Decisão D1.)
3. `fn_equipe_calendario_feed(p_token text)` — security definer, só `service_role`. Calcula o hash, confere: existe, não revogado, dono ativo em `profiles`, papel de equipe em `user_roles` (admin, coordenador, professor, nutricionista, fisioterapeuta). Limite: 60 acessos por hora por token (contador na própria linha, atualizado atomicamente); estourou → devolve `limitado`. Registra `ultimo_acesso_em`. Devolve `{status, itens[]}` com status `ok | invalido | limitado`.
   - Itens: janela `now()-30 dias` a `now()+180 dias`, **só do dono do token** — reaproveita a mesma lógica de `fn_calendario_equipe` extraída para uma função interna `fn_eq_itens_do_usuario(p_user, p_inicio, p_fim)` (sem `auth.uid()`), filtrada por `meu = true`, `p_incluir_grade=false`, sem Recovery. `fn_calendario_equipe` mantém assinatura e resultado (teste de equivalência garante).
   - Campos devolvidos: origem, id, título, nome do aluno, início, fim, local, status, `atualizado_em`. Nada de notas, pauta, combinados, telefone ou e-mail.
4. `fn_equipe_calendario_admin(p_acao text, p_user uuid)` — só admin: `listar` (nome, papel, criado_em, último acesso) e `revogar`.
5. Revogação automática: a checagem a cada acesso já corta inativo/sem papel; além disso gatilhos em `profiles` (ativo → false) e `user_roles` (remoção do último papel de equipe) marcam `revogado_em`, para a lista do admin ficar correta.

## Edge function nova `equipe-agenda-ics`
- `verify_jwt = false`, GET `?token=` (validado com Zod: 43–64 caracteres base64url). Chama só `fn_equipe_calendario_feed`; não consulta tabelas diretamente.
- `invalido` → **404** com corpo genérico igual para token inexistente, revogado, regenerado, inativo ou sem papel. `limitado` → 429 com `Retry-After`. (Decisão D2: 404 em vez do calendário vazio do aluno, como você pediu.)
- Gera o ICS reaproveitando as funções de formatação do `agenda-ics`, copiadas para `supabase/functions/_shared/ics.ts` (escape, dobra de linha, VTIMEZONE). O `agenda-ics` não é alterado nesta fase.
- Cabeçalhos: `text/calendar; charset=utf-8`, `Cache-Control: private, max-age=900`, `X-WR-CALNAME:FORTEM · Minha agenda`, `REFRESH-INTERVAL;VALUE=DURATION:PT1H`.

## Formato de um VEVENT
```text
BEGIN:VEVENT
UID:servico-3f2a…@equipe.fortem
DTSTAMP:20261204T150000Z
LAST-MODIFIED:20261203T182211Z
DTSTART;TZID=America/Sao_Paulo:20261207T070000
DTEND;TZID=America/Sao_Paulo:20261207T080000
SUMMARY:Avaliação Funcional · Fulano da Silva
LOCATION:FORTEM Matriz
URL:https://soufortem.com.br/calendario-equipe?data=2026-12-07&item=servico:3f2a…
DESCRIPTION:Abrir no Calendário da Equipe: https://soufortem.com.br/calendario-equipe?data=…
STATUS:CONFIRMED
SEQUENCE:<época de atualizado_em>
END:VEVENT
```
- UID: `servico-<id>` / `evento-<id>` com domínio `@equipe.fortem` (diferente do aluno, para não colidir se alguém assinar os dois). Ocorrências de série usam o id da ocorrência materializada, então já são estáveis.
- Fuso: TZID com VTIMEZONE (UTC-3 fixo, igual ao aluno); 07:00 de Brasília = 10:00Z.
- Eventos internos levam `local` quando houver; serviços sem local ficam sem LOCATION.
- Cancelados: **recomendo `STATUS:CANCELLED` por 30 dias após o cancelamento**, depois somem. O Google e o iPhone removem o item já baixado com isso; só sumir do feed às vezes deixa o item antigo preso. (Decisão D3.)
- O link abre a tela no dia; a tela passa a aceitar `?data=` (e `item=` para destacar), sem mudar mais nada.

## Telas
- `src/components/calendario-equipe/SincronizarCalendarioDialog.tsx`: botão "Sincronizar com meu calendário" na barra do Calendário da Equipe (todos os papéis de equipe). Texto: "Só leitura: mudanças feitas no Google ou no iPhone não voltam para o software. O Google pode levar algumas horas para atualizar." Botões: "Adicionar ao Google Agenda" (`https://calendar.google.com/calendar/r?cid=webcal://…`), "Adicionar ao iPhone (webcal)", "Copiar link", "Gerar novo link" (confirma: "O link anterior para de funcionar agora"), "Desativar".
- `src/components/calendario-equipe/LinksCalendarioAdmin.tsx`: só admin, lista simples (funcionário, desde, último acesso, "Revogar").
- `src/lib/calendarioEquipeIcs.ts`: montagem das URLs (https/webcal/Google), testável.
- AGENTS.md da área, roadmap (só acrescentar linhas).

## Testes
PGlite local (`src/test/…calendarioIcs.db.test.ts`), sem escrever na nuvem:
- Feed do dono: profissional, consultor, participante, criador entram; item de outro funcionário nunca; Recovery não; grade não; admin recebe só os seus, não a equipe toda.
- Saída sem notas/pauta/combinados/telefone/e-mail; nome do aluno presente.
- Token revogado, regenerado (antigo falha, novo funciona), dono inativo, dono sem papel → `invalido` idêntico; gatilhos marcam `revogado_em`.
- Limite: 60 passa, 61º `limitado`; nova janela libera.
- Só o hash fica gravado; `anon`/`authenticated` não executam feed nem leem a tabela; não-admin não usa a função admin.
- Equivalência: `fn_calendario_equipe` devolve o mesmo antes/depois da extração; testes das Fases 1–3 continuam passando.
Vitest da edge function (`_shared/ics.ts` + handler com RPC simulada):
- UID estável entre duas gerações; 07:00 Brasília com TZID correto e conversão 10:00Z; escape de vírgula/ponto e vírgula; cancelado sai como CANCELLED; 404/429 com o mesmo corpo genérico.
- Tela: geração das URLs Google/webcal.

## Riscos
- Google atualiza assinaturas a cada 8–24 h; não há como forçar. Já fica dito na tela.
- Link sem login: quem tiver o link vê a agenda do dono até revogar. Mitigado por hash, revogação, corte automático e limite.
- Extrair a lógica de `fn_calendario_equipe` pode mudar resultado; coberto pelo teste de equivalência.
- `LAST-MODIFIED`: primeiro passo é confirmar se `agenda_servicos` tem `updated_at`; se não tiver, usa `created_at` e o `SEQUENCE` não muda em edições de serviço (o Google ainda atualiza pelo UID, só mais devagar).

## Decisões que preciso de você
- D1: link mostrado só na hora de gerar (mais seguro, hash puro) — ok? Alternativa: guardar o token cifrado para poder mostrar de novo.
- D2: token inválido → 404 (como pediu) em vez de calendário vazio — ok?
- D3: cancelados como `STATUS:CANCELLED` por 30 dias — ok?
- D4: limite de 60 acessos/hora por token — ok?
- D5: janela 30 dias atrás / 180 à frente — mantida, ok?
