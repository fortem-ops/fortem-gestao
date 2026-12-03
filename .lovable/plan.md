# Portal do aluno: três bugs (professor responsável, usuários sem papel, vínculo automático)

## Bug 1 — "Professor Responsável" lista alunos

**Causa confirmada:** `src/pages/StudentList.tsx:110-126` lê todos os `profiles` (`select user_id, full_name`) e transforma cada um em opção do filtro (linha 123). Conta de aluno também tem profile, então aparece.

**Outros seletores:**
- `EditStudentDialog.tsx:58` e `StudentFormFields.tsx:207` já filtram por papel (professor/coordenador/admin) — sem o problema.
- `CarteiraAlunos.tsx:63`, `CarteiraConsultor.tsx:64`, `TaskCenter.tsx:416` já usam `fn_listar_profissionais` — corretos.
- `PipelineKanban.tsx:175`, `PipelineListView.tsx:119` e `PipedriveImportSheet.tsx:59` leem todos os profiles. Kanban/ListView usam só como mapa de nomes (não é seletor, sem efeito visível). `PipedriveImportSheet` usa como lista de escolha → mesmo problema.
- Dashboard/TasksWidget/PipelineTasksPanel/MetadataDialog buscam só ids já usados (`.in(...)`) — corretos.

**Correção:** novo helper `src/lib/listaProfissionais.ts` → `montarOpcoesProfissionais(equipe, responsavelIds, profiles)`: opções = equipe de `fn_listar_profissionais` + quem já é `responsavel_id` de algum aluno (mesmo desativado/sem papel); mapa de nomes continua completo. Aplicar em StudentList e PipedriveImportSheet.

**Teste:** `src/test/listaProfissionais.test.ts` — perfil de aluno sem papel não entra; responsável desativado entra; equipe sem aluno entra.

## Bug 2 — Usuários & Permissões mostra contas sem papel

**Causa confirmada:** `src/lib/authAccess.ts:113` — `usuarioApareceNaEquipe` devolve `true` quando `roles.length === 0`; usado em `AdminUsers.tsx:287`. Confirmei no banco: Daiane (`00c5d1ac…`, Google) e a conta Apple (`ac5fd71b…`) têm 0 papéis.

**Correção:** retornar `false` para lista vazia; em `AdminUsers.tsx`, seção recolhível "Contas sem vínculo" (só admin) listando contas sem papel com ações: "Vincular a um aluno" (Bug 3), "Dar papel da equipe" (fluxo atual) e "Excluir" (fluxo atual com checagens). Equipe recém-criada pelo admin sem papel aparece nessa seção, não some.

**Teste:** ampliar o teste de `authAccess`: `[]` → false; `["aluno"]` → false; `["professor"]` → true; `["aluno","professor"]` → true.

## Bug 3 — Daiane não foi vinculada

**Dados conferidos:** um único cadastro em `alunos` (`88cfd5cf…`, DAIANE HEMIELEWSKI, ativo, `dhemielewski@gmail.com`, `user_id` nulo). E-mail do login idêntico (comparação `lower(trim)` casa 1). Sem duplicidade, sem diferença de maiúsculas, status ativo. `fn_portal_link_aluno` atual vincularia normalmente.

**Causa raiz:** a função **nunca foi chamada** para ela. Não há nenhum registro em `system_logs` dela (nem `oauth_retorno`, nem `no_match`/`erro_vinculo`). Login em 01/12 20:43 (Android/Chrome), sessão sem atividade depois de 20:43:45. O vínculo só acontece no navegador, quando a pessoa chega ao portal (`StudentPortalContext.tsx:31`) ou passa pelo retorno social — e o tratamento do retorno na home (`retornoLoginSocial.ts`, commits `b017e6c0`/`8169b573`) só entrou em 02/12 18:02; o primeiro `oauth_retorno` gravado é de 02/12 17:58. Ela voltou do Google na home antes disso e saiu sem abrir o portal. Os outros "vinculados normalmente" do período chegaram ao portal.
O problema estrutural continua: se a pessoa fecha o app antes do portal carregar, fica sem vínculo.

**Correção (servidor, independe do navegador):**
- Migração nova: gatilho em `auth.users` (AFTER INSERT e AFTER UPDATE OF email_confirmed_at) chamando função `public` que faz o mesmo vínculo de `fn_portal_link_aluno` (só com e-mail confirmado, cadastro único, `user_id` nulo, ficha não-equipe); nunca vincula se o usuário já tem papel de equipe; erros capturados e gravados em `system_logs` sem bloquear o cadastro.
- Lógica comum extraída para `fn_portal_vincular_por_email(_uid)` reutilizada pela RPC atual.

**Conta Apple com e-mail privado:**
- Portal "não vinculado" ganha "Já sou aluno": CPF + data de nascimento → RPC `fn_portal_vincular_por_cpf` (authenticated, auth.uid()): vincula só se houver exatamente uma ficha ativa com CPF e nascimento iguais e sem `user_id`; resposta sempre genérica ("não encontramos, fale com a recepção"), nunca revela nome/e-mail; limite de 5 tentativas/24h via `fn_check_rate_limit`; tentativas em `system_logs` (sem CPF em claro).
- Admin: em "Contas sem vínculo", "Vincular a um aluno" busca a ficha pelo nome e chama `admin-users` ação `link-aluno` (admin, alvo sem papel de equipe, ficha sem `user_id`, audit_log).

**Testes:**
- `src/test/portalVinculoGatilho.test.ts` (leitura da migração, padrão dos testes de banco existentes): gatilho em `auth.users`, exige e-mail confirmado, `lower(trim)`, captura exceção. Falha hoje (não existe).
- Teste reversível no banco (DO com ROLLBACK): cria usuário com o e-mail de uma ficha temporária e confere `user_id` + papel aluno.
- `portalVincularCpf.test.ts`: CPF+nascimento certo vincula; errado não vincula e resposta não traz dados; duas fichas com mesmo CPF → não vincula.

## Registros que a correção tocará (aguardam sua aprovação)
1. `alunos` `88cfd5cf-4c6a-4997-91a7-fdabb0f73949` (Daiane): `user_id` ← `00c5d1ac-dfd0-426d-a83a-0b033b972e2a`; `user_roles` + (`00c5d1ac…`, aluno).
2. Conta Apple `ac5fd71b-309c-4675-a193-e01d0e91bf5c`: nada automático; fica em "Contas sem vínculo" até a aluna se identificar ou o admin vincular.
3. Antes de aplicar, uma consulta lista todas as contas sem papel cujo e-mail casa com uma ficha sem `user_id` (como a Daiane) para você aprovar o vínculo em lote.

## Riscos
- Gatilho em `auth.users`: falha poderia bloquear cadastro — mitigado com captura total de erro e teste.
- Vínculo por e-mail automático só com e-mail confirmado (Google/Apple confirmam; e-mail/senha só após confirmação).
- CPF+nascimento pode ser conhecido por terceiros (familiar): limite de tentativas, ficha precisa estar sem login, e a equipe vê o vínculo no log.
- Esconder contas sem papel da lista principal: mitigado pela seção "Contas sem vínculo".
- Sem mudança em 2FA, gtag ou publicação.

## Verificação
`bunx vitest run`, `bunx tsc -p tsconfig.app.json --noEmit`, `bunx eslint` nos arquivos alterados; regra nova no AGENTS.md raiz (vínculo por gatilho no servidor) e linha acrescentada ao roadmap.md.
