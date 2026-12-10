# Agenda servicos

## Agenda de Serviços (Agendas › Agenda de Serviços)

### Para que serve

Organizar a disponibilidade e os agendamentos de serviços, como Nutrição, Reabilitação, avaliações, Recovery e Treino Experimental.

A grade diferencia horários livres, reservas com aluno, horários avulsos e modelos fixos semanais. Também apresenta sinais de visibilidade no aplicativo e contagem de fila de espera quando disponíveis.

### Quem acessa

O item aparece no grupo **Agendas** da equipe, inclusive para os perfis de Nutrição/Fisioterapia.

A rota exige autenticação de equipe e verificação de segurança da sessão. A página não possui um bloqueio geral exclusivo de coordenação para abrir o formulário; as operações continuam sujeitas às permissões aplicadas pelo serviço.

### Como fazer

**Localizar disponibilidade**

1. Abra **Agendas › Agenda de Serviços**.
2. Navegue para a data ou semana desejada.
3. Utilize a visão de dia ou semana.
4. Ajuste os filtros de atividade, profissional, aluno e ocupação.
5. Confira os cartões identificados como **Livre**, **Avulso** e **Fila**, quando apresentados.

**Criar um atendimento avulso**

1. Abra uma célula da grade ou a ação de novo horário.
2. No diálogo **Novo Horário**, selecione **Atividade** e **Local**.
3. Em **Tipo de Horário**, escolha **Avulso (data específica)**.
4. Preencha **Data**, **Horário Início** e **Horário Fim**.
5. Se necessário, selecione **Aluno (opcional)** e **Profissional**.
6. Para as atividades correspondentes, confira **Protocolo** e **Consultor**.
7. Revise as observações e a opção de visibilidade no aplicativo.
8. Clique em **Salvar** e confira a confirmação.

**Criar disponibilidade semanal**

1. Abra **Novo Horário**.
2. Escolha **Fixo (semanal)**.
3. Informe **Início em**.
4. Selecione **Dias da Semana** e **Horários** no modo de criação em lote.
5. Revise a combinação de dias e horários e clique em **Salvar**.
6. Confira a quantidade criada e os horários já existentes que foram ignorados.

**Editar um horário fixo**

1. Abra a ocorrência desejada na grade.
2. No diálogo **Editar Horário**, faça a alteração e clique em **Salvar Alterações**.
3. Em **Esta alteração vale para quais dias?**, escolha **Somente em [data] (avulsa)** ou **Toda a recorrência**.
4. Confira a data antes de confirmar uma alteração pontual.
5. Consulte novamente a grade para validar o resultado.

**Remover ou liberar uma vaga**

1. Use a lixeira do cartão.
2. Leia **Remover horário?**.
3. Confira a opção **Avisar profissional e consultor no WhatsApp**.
4. Em horário fixo, use **Somente este dia** quando não quiser eliminar a recorrência.
5. Se for uma reserva ocupando vaga fixa, use **Remover só o aluno** para liberar a vaga mantendo a disponibilidade correspondente.
6. Antes de escolher outra forma de remoção, confira se ela afeta somente a data ou os horários futuros.

### Regras e validações

- **Avulso (data específica)** exige uma data; **Fixo (semanal)** utiliza dia da semana e início de vigência.
- Atividade e local são necessários para habilitar o salvamento.
- Na criação em lote, é necessário existir ao menos uma combinação de dia e horário.
- Horários fixos já existentes para a combinação consultada são ignorados na criação em lote.
- A busca de aluno começa com pelo menos dois caracteres.
- A lista de busca exclui registros classificados como leads.
- O aluno é opcional para cadastrar disponibilidade.
- Em atividades com controle de créditos, o diálogo consulta saldo e origem.
- Se plano e serviço avulso tiverem saldo, é necessário escolher a origem do crédito.
- O bloqueio por crédito não deve ser simplificado como “todo aluno sem saldo é impedido”: o formulário considera também a existência de linhas de crédito e o resultado da consulta.
- Vincular aluno a uma vaga fixa pode gerar uma reserva avulsa para aquela data, sem converter o modelo semanal em atendimento permanente.
- Uma edição pontual de horário fixo sem aluno cria a ocorrência da data e uma exceção para o modelo. Se a exceção falhar, a criação pontual é revertida.
- A visibilidade no aplicativo é uma opção própria: um horário salvo pode continuar oculto para o aluno.
- Salvar o agendamento e enviar WhatsApp são etapas distintas; falha no aviso não implica perda do agendamento.

### Erros comuns

- **“Nenhum horário criado — todos já existiam na grade.”** — nenhuma nova combinação precisava ser cadastrada.
- **“Erro ao criar: ”** ou **“Erro ao atualizar: ”**, seguidos do motivo — o salvamento falhou.
- **“Agendamento salvo, mas o WhatsApp não foi enviado.”** — o agendamento existe; evite cadastrá-lo novamente apenas para reenviar o aviso.
- **“Erro ao notificar: ”**, seguido do motivo — falhou o aviso manual.
- **“Erro ao remover horário”** — a remoção não foi concluída.
- **“Erro ao remover este dia”** — não foi possível registrar a exceção pontual.
- O botão de salvar pode ficar desabilitado por campos obrigatórios incompletos ou por falta de escolha da origem do crédito.

### Perguntas frequentes

**1. Posso criar um horário sem aluno?**  
Sim. Isso permite cadastrar disponibilidade livre.

**2. Alterar uma ocorrência modifica todas as semanas?**  
Depende do escopo escolhido. A alteração pontual preserva o modelo semanal.

**3. “Remover só o aluno” apaga a disponibilidade fixa?**  
Essa opção foi prevista para retirar a reserva e devolver a vaga à grade da data.

**4. O aviso de WhatsApp significa que o agendamento não foi salvo?**  
Não. A mensagem **Agendamento salvo, mas o WhatsApp não foi enviado.** distingue explicitamente as duas operações.

**5. Por que o horário não aparece no aplicativo do aluno?**  
Confira a opção de visibilidade e o indicador **Oculto no app do aluno**.
