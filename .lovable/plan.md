# Segurança S1 (webhook WhatsApp) + S2 (cadastro do aluno)

## Inventário (confirmado nesta conversa)

### S1 — quem recebe chamadas da Meta
- `whatsapp-webhook/index.ts`: único receptor da Meta. Linha 6 `VERIFY_TOKEN = 'fortem_webhook_2024'`; linha 110 `req.json()` sem nenhuma checagem de assinatura; grava em `whatsapp_conversas` (33-52), `whatsapp_mensagens` (71, 125-127), `whatsapp_events` (135) e chama `baixarMidia` (69).
- `_shared/whatsapp-entrada.ts`: é módulo compartilhado (interpretação/mídia), não é função com URL — fica protegido pela mesma checagem.
- `subscribe-waba`, `whatsapp-midia`, `send-whatsapp`, `whatsapp-disparo-agenda`, `whatsapp-resumo-agenda-amanha`: são chamadas pela equipe ou por agendamento, não pela Meta. Nenhuma outra recebe POST da Meta. (Na execução, conferir de novo se `subscribe-waba` e `whatsapp-midia` validam o usuário; não é escopo de S1.)
- Tela: `src/components/whatsapp/WhatsAppSettings.tsx:167` mostra o token.

### S2 — caminhos em que uma conta de aluno altera `alunos`
| Caminho | Colunas | Executa como |
|---|---|---|
| `PortalMeusDados.tsx:37-44` | nome, telefone, email | aluno (RLS `alunos_self_update`) |
| `portal-atualizar-cpf` → `fn_service_set_cpf` | cpf_* | service role (auth.uid nulo) |
| `fn_update_cpf` | cpf_* | definer; conferir quem chama |
| `fn_portal_link_aluno` | user_id, updated_at | definer, mas com auth.uid do aluno → passa pelo trigger (caminho do vínculo) |
| `fn_checkout_2027_ativar` | status | definer; se chamada com sessão de aluno o trigger atual já bloqueia status — conferir na execução |
| `update_alunos_updated_at` (trigger) | updated_at | qualquer update |
| Clube (`PartnerManualValidation`), `PushPortalAdesao` | só leitura (telas da equipe) | — |
Nenhuma outra tela do portal/PWA/Clube grava em `alunos`. Leitura pelo aluno: só `StudentPortalContext.tsx:49-51` (`select("*")`). O MCP `get_aluno` (`mcp/index.ts:69`) também usa `select("*")`, mas roda para a equipe.

Colunas internas que o aluno hoje lê: `observacoes`, `motivo_perda`, `consultor_id`, `responsavel_id`, `current_pipeline_stage_id`, `is_equipe`, `aluno_2025`, `aluno_desde` (internas de gestão), `cpf_hash`, `cpf_encrypted`.

## Plano S1

1. `whatsapp-webhook`: no POST, ler `await req.text()` primeiro; exigir `X-Hub-Signature-256: sha256=<hex>`; calcular HMAC-SHA256 do texto bruto com `WHATSAPP_APP_SECRET` (Web Crypto) e comparar em tempo constante (XOR byte a byte, mesmo tamanho). Faltou ou não bateu → 401, nada gravado, `console.warn` curto ("assinatura ausente/inválida", sem corpo). Só depois `JSON.parse`.
2. Falha fechada: sem `WHATSAPP_APP_SECRET` → 503 e nada gravado. **Isso para o recebimento** (mensagens e status) enquanto o segredo não existir. A Meta tenta reenviar entregas com erro por algumas horas, mas não garante; por isso a ordem abaixo.
3. GET: `WHATSAPP_VERIFY_TOKEN` vindo de segredo, comparado em tempo constante. O token só é usado quando a Meta verifica a URL (na assinatura do webhook); trocar o valor exigiria refazer a verificação no painel da Meta. **Mantém-se o mesmo valor atual como segredo** por enquanto. Se o segredo faltar, o GET responde 403.
4. `WhatsAppSettings.tsx:167`: troca o valor por "O token de verificação está guardado nos segredos do projeto (WHATSAPP_VERIFY_TOKEN). Peça ao administrador se precisar reconfigurar a Meta."

### Ordem de implantação (sem interromper o recebimento)
```text
1. Dono cadastra WHATSAPP_APP_SECRET (App Secret do app na Meta)
   e WHATSAPP_VERIFY_TOKEN (= valor atual) no formulário seguro.
2. Conferir que os dois existem (lista de segredos, sem valores).
3. Só então salvar o código da função (publica ao salvar).
4. Logo após: conferir em whatsapp_events / status de whatsapp_mensagens
   que entregas novas continuam chegando; teste de POST sem assinatura → 401.
5. Se chegar 401 em entregas reais (segredo errado): dono corrige o valor;
   rollback = restaurar a versão anterior do arquivo.
```
O código só é escrito depois do passo 2 confirmado.

## Plano S2

5. Lista permitida no trigger `alunos_block_self_sensitive_updates` (substitui a lista de bloqueio), mantendo as saídas atuais para service role (auth.uid nulo) e staff:
   - permitidas: `nome`, `telefone`, `email`, `updated_at`;
   - `user_id`: só o vínculo atual (de nulo para auth.uid com e-mail igual ao da conta);
   - regra: `(to_jsonb(NEW) - permitidas - 'user_id') = (to_jsonb(OLD) - permitidas - 'user_id')`, senão erro. Coluna nova no futuro já nasce bloqueada.
   - Política `alunos_self_update`: WITH CHECK simplificado para `user_id = auth.uid()`; a lista permitida fica em um só lugar (o trigger), que roda também nas funções definer chamadas pelo aluno. As subconsultas atuais saem.
   - CPF continua só pela função de serviço; endereço, rg, sexo, data_nascimento, foto_url passam a ser recusados (o portal não os grava).
6. Esconder colunas internas — opções:
   | Opção | Prós | Contras |
   |---|---|---|
   | Tabela separada para anotações | isolamento total | mexe em ~10 telas da equipe e no MCP; risco alto |
   | View para o portal | simples de ler | com `security_invoker` (regra do projeto) a view ainda depende de `alunos_self_select`, que expõe a linha toda; não esconde nada |
   | **RPC `fn_portal_meu_cadastro()` SECURITY DEFINER com colunas explícitas** | equipe não muda; portal lê só o necessário | `StudentPortalContext` passa a usar a RPC e um tipo próprio |
   **Recomendação: RPC.** Devolve só `id, nome, email, telefone, data_nascimento, foto_url, sexo, status, frequencia_semanal, user_id, created_at, aluno_desde?` (lista final = colunas que o portal realmente usa, levantadas com busca em `student.` no portal na execução), grant só `authenticated`, revogada de anon. Depois: remover `alunos_self_select`. Antes de remover, conferir no catálogo se alguma política/função de outra tabela lê `alunos` com a sessão do aluno (ex.: subconsultas em políticas do portal); as que forem `SECURITY DEFINER` (como `fn_current_aluno_id`) não são afetadas. Sem SELECT próprio, o `update().eq()` do PortalMeusDados continua funcionando (o UPDATE usa o USING da política de update, sem `returning`).
   MCP `get_aluno`: roda para equipe, não muda.
7. Migração nova em `drizzle/migrations` (próxima: 0329) via ferramenta de migração.

## Testes de regressão (escritos antes)
- `src/test/whatsappWebhookAssinatura.test.ts`: extrair a checagem para `supabase/functions/whatsapp-webhook/assinatura.ts` (função pura) e testar: sem cabeçalho → 401; assinatura errada → 401; correta → aceito; segredo ausente → recusa; token GET certo/errado; e leitura do index garantindo `req.text()` antes do parse e ausência do token fixo. **Hoje falham todos** (módulo não existe, token está no código).
- Após deploy: curl na função sem assinatura → 401 e `whatsapp_events` sem linha nova.
- `src/test/alunosListaPermitida.test.ts` (lê a migração): trigger usa lista permitida com nome/telefone/email; política self_update sem subconsultas; `alunos_self_select` removida; RPC sem `observacoes`/`motivo_perda`/`consultor_id`/`is_equipe`. **Hoje falha.**
- `src/test/portalCadastroRpc.test.ts`: `StudentPortalContext` não usa `select("*")` em `alunos` e usa a RPC. **Hoje falha.**
- No banco, em `BEGIN … ROLLBACK` com `SET LOCAL ROLE authenticated` e `request.jwt.claims` de um aluno de teste: alterar is_equipe/consultor_id/observacoes/aluno_desde → erro (**hoje passam sem erro = falha do teste**); nome/telefone/email → ok (hoje ok); `select observacoes from alunos` → 0 linhas (hoje devolve); repetir como staff → tudo ok. Nas rodadas anteriores a sessão de teste não conseguiu simular o JWT; se isso se repetir, faço a prova com uma conta de aluno de teste no navegador (portal → Meus dados salva; console tentando `update({is_equipe:true})` recebe erro).

## Verificação
- `bunx vitest run --maxWorkers=2`, `bunx tsc -p tsconfig.app.json --noEmit`, `bunx eslint` nos arquivos alterados.
- Catálogo depois da migração: `pg_policy` de alunos, `pg_get_functiondef` do trigger e da RPC, `has_function_privilege` (anon sem execução) e grants da tabela.
- Navegador: portal abre, Meus dados salva nome/telefone/e-mail; ficha do aluno na equipe mostra observações.

## AGENTS.md
- Raiz: "alunos: aluno só altera colunas da lista permitida do trigger e lê o próprio cadastro só por `fn_portal_meu_cadastro`. Por quê: anotações internas e campos de gestão vazavam/eram alteráveis."
- `src/components/disparos/AGENTS.md` (WhatsApp): "whatsapp-webhook exige X-Hub-Signature-256 com WHATSAPP_APP_SECRET, falha fechada; verify token só em segredo. Por quê: URL pública aceitava mensagens falsas."

## Riscos
- S1: segredo com valor errado = recebimento parado até corrigir (mitigado pela ordem e conferência imediata).
- S2: alguma tela do portal que use coluna fora da RPC fica vazia (mitigado pelo levantamento de `student.*` e teste no navegador); remover `alunos_self_select` pode afetar política de outra tabela que leia `alunos` como aluno (conferência de catálogo antes).
- `fn_checkout_2027_ativar`/`fn_update_cpf` chamadas com sessão de aluno seriam recusadas — conferir o chamador; se for aluno, a função passa a marcar exceção explícita (variável de sessão local) em vez de abrir a lista.

## Estimativa
S1 ~40 min + espera do dono cadastrar os segredos. S2 ~90-120 min (inventário de colunas do portal, migração, RPC, contexto, testes, conferências).
