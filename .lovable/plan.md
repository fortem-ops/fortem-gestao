# Agenda de serviços: perguntar se a alteração de um horário fixo é só daquele dia ou de toda a recorrência

## O que acontece hoje
Quando alguém edita um horário **Fixo (semanal)** na agenda e salva, o sistema altera o próprio modelo semanal. Por isso a mudança aparece em todas as semanas seguintes. Hoje não existe a opção de mudar apenas um dia. Isso vale para horário, atividade, local, profissional e observações.

A exclusão já faz essa pergunta ("apenas o dia dd/MM ou toda a recorrência"). A edição vai seguir o mesmo padrão.

## Como vai ficar
1. O usuário edita um horário fixo e clica em **Salvar**. Antes de salvar, aparece a pergunta:
   **"Esta alteração vale para quais dias?"**
   - **Somente em dd/MM/aaaa (avulsa):** só o dia clicado muda. Nas outras semanas o horário continua como era.
   - **Toda a recorrência:** o modelo semanal muda e a alteração vale para todas as semanas. É o comportamento de hoje.
   - **Cancelar:** volta para a edição sem salvar.
2. A pergunta não aparece quando:
   - o horário editado é avulso (já é de um dia só);
   - o usuário só vinculou um aluno à vaga fixa (isso já cria uma reserva apenas para aquele dia);
   - nada foi alterado.
3. No portal do aluno e nos avisos, o dia alterado mostra o novo horário, e as outras semanas continuam iguais.

## Detalhes técnicos
- Nada muda no banco: a tabela de exceções da agenda (`agenda_servicos_excecoes`) e os horários avulsos já existem.
- `AddAgendaDialog.tsx`, ramo `isEditing && editandoFixo` sem aluno:
  - **Avulsa:** cria uma linha `tipo: "avulso"` com `data_especifica = cellDateStr` e os novos valores, mais uma exceção `(agenda_id, cellDateStr)` para o modelo não aparecer duplicado naquele dia. O modelo não é alterado (`update` não roda). Se a exceção falhar, a linha avulsa criada é apagada e o erro é mostrado.
  - **Recorrente:** mantém o `update` atual no modelo.
- A escolha usa um `AlertDialog` com as três opções, no mesmo estilo da confirmação de exclusão em `Agenda.tsx`.
- A regra de decisão fica em uma função pura nova, `src/lib/edicaoAgendaFixa.ts`:
  - `precisaPerguntarEscopo(evento, alterado, vinculandoAluno)`;
  - `montarAlteracaoAvulsa(base, cellDate, ...)`, que gera o payload da linha avulsa e o da exceção.
- Ler o `AGENTS.md` da área antes de editar e registrar lá a regra: "edição de horário fixo pergunta o escopo; avulsa = linha avulsa + exceção, sem mexer no modelo".
- Acrescentar 1 linha ao final do `roadmap.md`, sem sobrescrever nada.

## Testes de regressão (escritos primeiro, devem falhar antes da correção)
- `src/test/edicaoAgendaFixa.test.ts`:
  - perguntar só quando for fixo, houver alteração e não for vínculo de aluno;
  - a alteração avulsa gera uma linha avulsa na data clicada e uma exceção, sem update no modelo.
- `src/test/addAgendaEscopo.test.tsx` (jsdom, banco simulado):
  - escolher "Somente neste dia" não altera o modelo e grava a linha avulsa e a exceção;
  - escolher "Toda a recorrência" altera o modelo.
- Rodar `bunx vitest run`, `bunx tsc -p tsconfig.app.json --noEmit` e `bunx eslint` nos arquivos alterados. Não publicar.
