# Segurança do link de calendário do Portal do Aluno

## O que foi confirmado agora (banco e código)
- `aluno_calendar_tokens`: colunas `id, aluno_id, token (texto puro), created_at, integrado_em, primeiro_acesso_em`. 18 linhas, todos os 18 alunos com `status = 'ativo'`.
- Tokens atuais têm 64 caracteres hex (dois UUID sem hífen) — formato aceito pela mesma regra `^[0-9a-f]{64}$` da equipe, então dá para converter direto em hash.
- `agenda-ics/index.ts` busca `.eq("token", token)`, não confere status do aluno, não tem limite e devolve calendário vazio (200) quando o token falha. Chama `fn_calendario_registrar_acesso(p_token)` (compara `token = p_token`).
- `fn_portal_calendario('consultar'|'confirmar'|'renovar')` cria a linha se não existir e **sempre devolve o token**.
- Políticas: `aluno_insert_own_token` (INSERT) e `aluno_read_own_token` (SELECT — também expõe o token ao próprio aluno). Já existe o gatilho `trg_calendario_token_seguro` (0322) que sobrescreve o token no INSERT, então o item 4 hoje é mitigado, mas a política e o `GRANT INSERT` continuam lá.
- Status de alunos existentes: ativo 268, avulso 8, prospect 18, inativo 698, lead 907, cancelado 2.
- `agenda-ics` NÃO usa `_shared/ics.ts`; tem formatadores próprios.

## Ordem segura (sem janela de link quebrado)
```text
M1 (aditiva)  -> deploy agenda-ics novo -> conferência -> M2 (remove texto puro)
```
1. **Migração 0345 (aditiva, links atuais seguem funcionando no código antigo):**
   - `ADD COLUMN token_hash text UNIQUE`, `revogado_em timestamptz`, `revogado_por uuid`, `rl_janela timestamptz`, `rl_contagem int default 0`, `ultimo_acesso_em timestamptz`, `acessos_total int default 0`.
   - Backfill: `token_hash = encode(sha256(convert_to(token,'UTF8')),'hex')` nas 18 linhas.
   - Gatilho temporário BEFORE INSERT/UPDATE OF token que mantém `token_hash` sincronizado enquanto o código antigo ainda grava `token` (ex.: aluno clica "renovar" no meio do deploy).
   - Nova `fn_aluno_calendario_feed(p_token text) returns jsonb` (security definer, `search_path=public`, só `service_role`): valida formato, busca por hash e `revogado_em IS NULL`, confere status do aluno (D1), conta 60/h na janela da hora (como `fn_equipe_calendario_feed`), registra primeiro acesso só quando `p_registrar` (app de calendário reconhecido — mantém a regra atual de `acessoAppCalendario`), devolve `{status:'ok', aluno_id, nome}` / `'invalido'` / `'limitado', retry_after`.
   - Nada é apagado nesta etapa.
2. **Deploy de `agenda-ics`** passando a usar só `fn_aluno_calendario_feed` (hash). Como o hash já existe para os 18, os links continuam valendo no mesmo instante.
3. **Conferência:** chamar o feed com um token sintético de teste? Não — conferir no banco que as 18 linhas têm `token_hash` igual ao sha256 do token e checar logs da função por 1 dia útil (sem respostas `invalido` para tokens existentes).
4. **Migração 0346 (remove texto puro):**
   - Recria `fn_portal_calendario` (ver abaixo) e `fn_calendario_registrar_acesso` (deixa de existir uso; vira por hash ou é removida).
   - Remove gatilho temporário e `trg_calendario_token_seguro`/`fn_calendario_token_seguro`.
   - `DROP POLICY aluno_insert_own_token`, `REVOKE INSERT ... FROM authenticated`; troca `aluno_read_own_token` por nenhuma leitura direta (tudo via RPC) — ou leitura sem a coluna token, que já não existirá.
   - `DROP COLUMN token` (mudança destrutiva: vai pedir sua aprovação no momento da aplicação).
   - `token_hash SET NOT NULL`.

## `fn_portal_calendario` (nova versão, mesma assinatura)
- Ações: `consultar`, `confirmar`, `renovar`, **`desativar`** (nova).
- Token gerado no servidor com `gen_random_bytes(32)` → hex (64 chars); grava só o hash.
- `consultar` **não cria link** e nunca devolve token: `{conectado, integrado_em, primeiro_acesso_em, criado_em, revogado_em, revogado_pela_equipe}`.
- `renovar` (também usado para "gerar o primeiro link"): gera novo token, substitui o hash, limpa revogação/integração, e devolve o token **só nesta resposta**. Antigo morre na hora.
- `desativar`: marca `revogado_em = now()`, `revogado_por = auth.uid()`.
- `confirmar` segue igual (marca integrado manualmente).

## Revogação pela equipe
- Nova `fn_admin_calendario_aluno(p_acao text, p_aluno_id uuid)` — `listar` / `revogar`; exige `has_role(auth.uid(),'admin')`; revogar grava `revogado_em/por` e `audit_log`.
- Revogado = fica assim até o aluno gerar outro link pelo portal.

## Telas
**Portal (`PortalCalendario.tsx`, `usePortalCalendario.ts`):**
- Sem link: "Conecte sua agenda Fortem ao seu calendário" + botão "Gerar link".
- Logo após gerar: botões atuais (Google / iPhone / copiar) com o link + aviso curto: "Guarde ou adicione agora. Por segurança, este link só aparece uma vez."
- Depois: "Calendário conectado desde 12/11/2026" (ou "Link criado em … — aguardando o primeiro acesso do seu calendário"), botões "Gerar novo link" (confirmação: "O link antigo deixa de atualizar. Você vai precisar adicionar o novo no seu calendário.") e "Desconectar".
- Revogado pela equipe: "Seu link de calendário foi desligado. Gere um novo quando quiser." + "Gerar link".
- Aluno não ativo: mesmo estado, com "A agenda volta a atualizar quando seu plano estiver ativo."

**Equipe (admin):**
- Ficha do aluno: pequeno bloco "Calendário do portal" (conectado desde / último acesso / botão "Revogar link") — só admin.
- Lista simples: diálogo "Links de calendário do portal" acessível pela própria página do Portal/Usuários (sugiro em Configurações › Portal) com nome, status do aluno, criado, último acesso, revogar.
- Nenhuma tela do Calendário da Equipe é tocada.

## `agenda-ics`
- Troca só o trecho de autenticação: lê token → `fn_aluno_calendario_feed` → `ok` segue com **exatamente o mesmo código** de treinos/serviços/janela/textos; `limitado` → 429 + `Retry-After`; `invalido` → conforme D2.
- Extração do miolo em `feed.ts` com dependências injetadas (como na equipe) para teste; **sem** trocar os formatadores por `_shared/ics.ts`, porque isso mudaria bytes do ICS (DTSTAMP, quebra de linha), o que o item 8 proíbe. Reaproveito da Fase 4 o padrão (RPC de feed, rate limit, 404 genérico, testes).
- `Cache-Control: private, no-store` mantido.

## Testes (PGlite local + feed com RPC simulada; nada na nuvem)
- Migração: token exemplo em texto → aplica 0345 → hash bate e feed aceita → aplica 0346 → feed ainda aceita; coluna `token` não existe.
- Gatilho temporário: renovar antes do deploy mantém hash sincronizado.
- Aluno `ativo` ok; `inativo`/`cancelado` (e `avulso` conforme D1) → inválido; volta a `ativo` → ok.
- Renovar: antigo inválido, novo ok. Desativar → inválido. Admin revoga → inválido; professor/coordenador recusados; aluno não consegue agir sobre outro aluno.
- Nenhum caminho devolve token salvo: `consultar` sem campo token; tabela sem SELECT/INSERT direto para `authenticated`; INSERT direto recusado.
- 60 acessos ok, 61º → `limitado` com retry_after; próxima hora zera.
- ICS idêntico: fixture de treinos/serviços → saída do feed antes (código atual) e depois (com `now` fixo) comparada byte a byte.
- Formato inválido → inválido sem consulta.
- Portal (jsdom): link aparece só após gerar; depois mostra "conectado desde"; confirmações de renovar/desconectar.
- Fases 1–4 da equipe continuam passando.

## Riscos
- Remover `token` é irreversível; por isso fica em migração separada e só depois de conferir o feed novo.
- Alunos que hoje abrem o portal e copiam o link de novo não vão mais conseguir: precisarão gerar outro (texto explica).
- Alunos que ficam inativos passam a ver o calendário sem novidades (D2 decide se vazio ou erro).

## Decisões que preciso de você
- **D1 — `avulso` vale?** Recomendo **sim**: avulso (8 hoje) compra serviços pontuais e o feed mostra justamente serviços agendados; bloquear faria sumir consulta paga do calendário. `prospect`/`lead`/`inativo`/`cancelado` não.
- **D2 — resposta para inválido/revogado/inativo.** Recomendo **calendário vazio (200)** no aluno: Google/iPhone mostram erro ou desativam a assinatura em 404, e o aluno que volta a ficar ativo teria que re-adicionar. Vazio mantém a assinatura e a checagem dinâmica funciona. Diferente da equipe por ser público leigo. (429 continua 429.)
- **D3 — lista de revogação da equipe:** só admin (como pedido) ou também coordenador?
- **D4 — onde fica a lista:** sugestão Configurações › Portal; aceita outro lugar.
- **D5 — aprovação do `DROP COLUMN token`** na migração 0346, após a conferência.
