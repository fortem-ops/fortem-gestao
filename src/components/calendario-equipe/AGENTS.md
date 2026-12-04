# Calendário da Equipe

- Visão somente leitura sobre `agenda_servicos`, via `fn_calendario_equipe(p_inicio, p_fim, p_incluir_grade)` (security definer, só equipe). Toda visibilidade é decidida no servidor; os filtros da tela (`src/lib/calendarioEquipe.ts`) só reduzem o que já veio. Por quê: nenhum papel recebe agendamento que não pode ver.
- Recovery (Bota de Compressão) não tem dono: a função devolve `profissional_id`/`consultor_id` nulos, `participantes` vazio e `meu=false`; visível a todos (grade inclusive), fica só na coluna fixa "Recovery (bota)" e só some ao desmarcar o tipo. Por quê: regra do dono, Recovery é de todos.
- Agendamento real = `tipo='avulso'` com aluno; fixos (menos `agenda_servicos_excecoes` e `data_inicio`) e avulsos sem aluno são grade, só com `p_incluir_grade`. Horários são de Brasília (UTC-3 fixo). Por quê: não duplicar dados e manter a grade separada dos atendimentos.
- Clique abre o `AddAgendaDialog` da Agenda com a linha completa; nenhuma regra de créditos/push é reimplementada aqui. Tarefas e treinos de alunos não entram.
- Fase 2 acrescenta a origem `evento` por `UNION ALL` na mesma função, sem mudar assinatura nem colunas.
