# Tarefas: cada profissional vê só as próprias

## Causa confirmada
- `src/pages/TaskCenter.tsx:439-456`: além de `responsavel_id = profissional`, a busca inclui todas as tarefas dos alunos da carteira dele (`aluno_id.in.(carteira)`, via `fetchAlunosDaCarteira` em `src/lib/carteiraScope.ts:9`).
- `filtrarTarefasConsultor` (`carteiraScope.ts:25`) só esconde 3 tipos (atualizar treino e relatórios de força/corrida); os demais tipos de outros profissionais passam.
- Dados reais do Gustavo (tarefas abertas): aparecem tarefas de Julia (2 relatório de reabilitação), Jonas (reavaliação funcional), Cristiano (relatório experimental), além de atualizar treino de Jonas/Yasmim (estes já escondidos na tela).
- O mesmo padrão está no card de tarefas do Dashboard (`src/components/dashboard/TasksWidget.tsx:41-67`), então afeta todos os profissionais, não só o Gustavo.

## Correção
1. `TaskCenter.tsx`: quando há profissional definido (o próprio logado, ou o escolhido por coordenador/admin), filtrar só `responsavel_id = profissional`. Remover a inclusão pela carteira.
2. "Todos" (coordenador/admin) continua sem filtro; seletor e regras de pipeline (só admin) ficam iguais.
3. `TasksWidget.tsx`: mesma regra, para o Dashboard não mostrar tarefas de outros.
4. Função de filtro pura em `src/lib/carteiraScope.ts` (`filtrarTarefasDoResponsavel`) usada pelas duas telas; `filtrarTarefasConsultor` sai de uso nessas telas.

## Testes de regressão (escritos antes, falham hoje)
- `src/test/tarefasSomenteResponsavel.test.ts`: lista com tarefas do Gustavo + de Julia/Jonas no mesmo aluno da carteira → para o Gustavo só sobram as dele; com "todos" (null) volta tudo.
- Teste lendo `TaskCenter.tsx` e `TasksWidget.tsx` garantindo que a busca não usa mais `aluno_id.in.` da carteira.
- Rodar `bunx vitest run`, `bunx tsc -p tsconfig.app.json --noEmit`, `bunx eslint` nos alterados.

## Riscos
- Consultor deixa de ver na central tarefas que outro profissional tem sobre aluno da carteira dele (ex.: relatório de reabilitação da Julia). É exatamente o pedido; quem precisa acompanhar usa a visão de coordenador/admin.
- Sem mudança no banco.
