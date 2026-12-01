# S2b — Anotações internas fora da tabela de alunos

## Dados de hoje (consultados)
- `alunos.observacoes` preenchida: 3 linhas (1 com login).
- `alunos.motivo_perda` preenchido: 108 linhas (nenhuma com login).
- Políticas em `alunos`: `alunos_self_select` (user_id = auth.uid()), `alunos_staff_select` (is_professor_staff()), `alunos_coord_select`/`alunos_coord_update` (is_coordenador_ou_admin()), "Coord/admin can update alunos" (coord/admin OU responsavel_id = auth.uid()), `alunos_admin_all`, inserts de coord/admin e nutri/fisio (avulso). Nenhuma view usa as duas colunas.

## 1. Inventário (só a tabela alunos)

motivo_perda
- Gravam: `MarkLostDialog.tsx:35`, `NaoConversaoDialog.tsx:75`, `AlunosPerdidos.tsx:113` (retomar → null).
- Leem: `PipelineKanban.tsx:151/236`, `PipelineListView.tsx:95/180`, `PipelineLeadDrawer.tsx:63/244`, `PipelineCard.tsx:31/209` (via prop), `Prospects.tsx:120/527`, `AlunosPerdidos.tsx:57/87/92/171`.
- SQL: `fn_pipeline_relatorio` (agrupa `a.motivo_perda`).

observacoes
- Gravam: `AddStudentDialog.tsx:51`, `EditStudentDialog.tsx:32-73/161`, `AddClienteAvulsoDialog.tsx:112/337`, `StudentFormFields.tsx:37/447` (campo do formulário), `studentImport.ts:16/62/196/518` + texto de ajuda em `ImportStudentsCSVDialog.tsx:153`.
- Leem: `StudentSummary.tsx:1274`, `StudentProfile.tsx:117` (`select *`, mapa de campos na linha 59).
- SQL: `fn_checkout_2027_ativar` insere em `alunos (... observacoes)` ao criar aluno do site. As outras menções nela são de `contratos`.
- Leitura completa (`select *`): `StudentPortalContext.tsx:50` (portal, sessão do aluno), MCP `get_aluno` (`supabase/functions/mcp/index.ts:69`, sessão do usuário).
- Não usam: fiscal (`auditoria-fiscal-*`), disparos, triggers, views, outras edge functions. O `observacoes` delas é de outras tabelas.

## 2. Tabela nova `public.alunos_notas_internas`
- `aluno_id uuid PK REFERENCES alunos(id) ON DELETE CASCADE`, `observacoes text`, `motivo_perda text`, `updated_at timestamptz default now()`, `updated_by uuid default auth.uid()`.
- GRANT SELECT, INSERT, UPDATE, DELETE TO authenticated; ALL TO service_role; nada para anon.
- RLS, espelhando as regras de staff de alunos (não é o padrão is_staff/is_admin de tabela nova, porque o pedido é igualar ao que vale hoje):
  - SELECT: `is_professor_staff() OR is_coordenador_ou_admin() OR is_admin_role()`.
  - INSERT/UPDATE: `is_coordinator_or_admin(auth.uid()) OR is_admin_role()` OU staff responsável pelo aluno (`EXISTS alunos a WHERE a.id = aluno_id AND a.responsavel_id = auth.uid()`), como em "Coord/admin can update alunos". Nutri/fisio podem inserir ao criar avulso (`EXISTS alunos status='avulso'` + papel).
  - DELETE: só admin.
  - Nenhuma política para o aluno.
- Trigger BEFORE UPDATE seta `updated_at`/`updated_by`.

## 3. Fases (a migração vale na hora, o front só após o Publish)

Fase 1 — compatibilidade (migração A + front, sem apagar nada)
1. Criar a tabela, grants, RLS.
2. Copiar: `INSERT ... SELECT id, observacoes, motivo_perda FROM alunos WHERE coalesce(observacoes,'')<>'' OR motivo_perda IS NOT NULL`. Conferir 3 e 108 antes e depois (consulta separada para cada contagem).
3. Gatilhos de espelho em `alunos` (a FK exige que o aluno já exista, então nada de BEFORE no INSERT):
   - `AFTER INSERT` (quando observacoes ou motivo_perda não nulos): upsert em `alunos_notas_internas` com NEW.id.
   - `AFTER UPDATE OF observacoes, motivo_perda` (quando mudou): upsert com os valores novos.
   Funções SECURITY DEFINER, execução revogada de PUBLIC/anon/authenticated. Assim nada se perde entre o salvar e o Publish.
4. `fn_pipeline_relatorio` passa a ler da tabela nova (join por aluno_id). `fn_checkout_2027_ativar` passa a gravar observações na tabela nova (hoje grava em alunos; o espelho cobriria mesmo assim).
5. Front muda para a tabela nova (seção 4). Publish.

Fase 2 — fechar a leitura (migração B, só depois do Publish e de confirmar que o front novo está no ar)
1. Recontar: cada valor não nulo de alunos tem igual na tabela nova.
2. `UPDATE alunos SET observacoes = NULL, motivo_perda = NULL`.
3. Trocar o espelho por um par seguro, que copia e zera:
   - `BEFORE INSERT OR UPDATE OF observacoes, motivo_perda`: guarda os valores recebidos em variáveis de transação (`set_config('fortem.nota_obs', ..., true)` e `fortem.nota_mp`, por id do aluno) e anula NEW.observacoes/NEW.motivo_perda.
   - `AFTER INSERT OR UPDATE`: lê os valores guardados e faz o upsert em `alunos_notas_internas` (no INSERT o aluno já existe, então a FK vale); limpa as variáveis.
   Front antigo em cache continua funcionando: o valor vai para a tabela nova e nunca fica em alunos.
4. `COMMENT ON COLUMN ... 'DEPRECATED: movido para alunos_notas_internas'`. As colunas ficam (remover é mudança que quebra, bloqueada); ficam sempre nulas.

Com isso a anotação deixa de aparecer para o aluno a partir da Fase 2. Entre Fase 1 e Fase 2 o risco é o de hoje (1 aluno).

## 4. Atualização de cada ponto
- Kanban, Lista, Prospects, Perdidos: o select de alunos perde `motivo_perda`; uma 2ª consulta `alunos_notas_internas.select('aluno_id,motivo_perda').in('aluno_id', ids)` (ou, para Perdidos e Prospects, `.not('motivo_perda','is',null)`) e um mapa por id. Uma consulta a mais, indexada pela PK; sem embed porque não há FK reversa útil para filtro e evita mexer no select principal. O lote de ids segue o mesmo paginado já usado.
- Drawer: consulta própria por `aluno_id` (`maybeSingle`).
- MarkLost/NaoConversao: `upsert({aluno_id, motivo_perda})`. Retomar: `update motivo_perda=null`.
- Add/AddAvulso/Import: inserem o aluno, depois `upsert` de observações se houver (falha do 2º passo vira aviso, não desfaz o aluno).
- Edit: lê da tabela nova ao abrir, grava com upsert.
- StudentSummary/StudentProfile: hook pequeno `useNotasInternasAluno(id)`; o `select *` continua.
- Helper único em `src/lib/notasInternasAluno.ts` (ler lote, ler um, gravar).

## 5. select * depois da mudança
- StudentPortalContext: continua `select *`; após a Fase 2 as colunas vêm nulas e a tabela nova é invisível ao aluno. Opcional: trocar por lista explícita.
- MCP get_aluno: continua `select *` com RLS do usuário; colunas nulas. Para staff que precisar das notas, acrescentar leitura de `alunos_notas_internas` no mesmo retorno (respeita RLS; para aluno volta vazio).

## 6. Testes (escritos antes)
a) `alunosNotasInternas.test.ts` (lê migrações): tabela criada com GRANT authenticated e sem anon; nenhuma política com `user_id = auth.uid()` nem aluno; Fase 2 zera e gatilho anula as colunas. Falha hoje (migração não existe).
b) Banco, em `BEGIN … ROLLBACK` com `set local role authenticated` + `request.jwt.claims` de um aluno e de um staff: aluno lê a própria linha com notas nulas e 0 linhas na tabela nova; staff lê e grava. Falha hoje (aluno recebe `observacoes`). Se a sessão de teste não puder trocar de papel (como na 0326), relato e uso a conferência de catálogo.
b2) Banco, em `BEGIN … ROLLBACK`: inserir um aluno COM observações e motivo de perda direto em `alunos` → o cadastro funciona (sem erro de FK) e a nota aparece em `alunos_notas_internas`; repetir após a Fase 2 → nota na tabela nova e colunas de alunos nulas. Mais um caso de UPDATE. No teste que lê a migração (a), conferir que o espelho do INSERT é AFTER. Falha hoje (tabela não existe).
c) jsdom: `markLostNotasInternas.test.tsx` (grava na tabela nova, não em alunos), `alunosPerdidosRetomar.test.tsx` (zera na tabela nova), `editStudentObservacoes.test.tsx` (lê e grava na nova). Falham hoje (gravam em alunos).
- Depois: vitest completo, tsc estrito, eslint dos arquivos alterados, consultas de catálogo de políticas/grants/gatilhos.

## 7. Riscos
- Front antigo em cache depois da Fase 2: coberto pelo par BEFORE (guarda e zera) / AFTER (grava).
- Cadastro de aluno com observações: o espelho de INSERT é AFTER para não violar a FK; coberto pelo teste b2.
- Telas que esquecerem a 2ª consulta mostram "—" no motivo: cobertos pelos testes c) e pelo inventário.
- Nutri/fisio editam observação de avulso? Hoje não podem editar alunos; mantido.
- `fn_pipeline_relatorio` e `fn_checkout_2027_ativar` recriadas: só a parte da coluna muda; grants mantidos (CREATE OR REPLACE).
- Desempenho: +1 consulta por PK em listas; desprezível.

## Registro
AGENTS.md raiz, seção segurança do banco: "Notas internas do aluno (observações, motivo de perda) ficam em `alunos_notas_internas`, só staff; colunas antigas em alunos ficam nulas por gatilho. Por quê: o aluno lê a própria linha de alunos pela alunos_self_select, que 27 políticas exigem."

## Estimativa
Fase 1: ~2 h (migração, 11 telas, testes). Fase 2: ~30 min, após o Publish.
