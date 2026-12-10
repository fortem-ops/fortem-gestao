# Agenda treinos presencas

## Agenda de Treinos (Agendas › Agenda de Treinos)

### Para que serve

Organizar a grade de Treino e Corrida, suas capacidades, instrutores e agendamentos. A página separa **Horários** e **Agendamentos**, com visualizações como **Grade semanal** e **Lista por dia**.

O detalhe de um horário permite acompanhar a ocupação e, para perfis autorizados, incluir ou remover alunos.

### Quem acessa

A rota exige autenticação de equipe e verificação de segurança.

O menu fica oculto para usuários exclusivamente de Nutrição/Fisioterapia que não sejam coordenadores ou administradores. Essa condição de navegação não equivale, isoladamente, a um bloqueio de rota.

A inclusão e o gerenciamento de alunos no horário possuem condição explícita de administrador ou coordenador.

### Como fazer

**Consultar a grade**

1. Abra **Agendas › Agenda de Treinos**.
2. Entre em **Horários**.
3. Escolha **Grade semanal** ou **Lista por dia**.
4. Navegue até o período desejado.
5. Abra um horário para conferir instrutor, capacidade e alunos.

**Cadastrar horários**

1. Abra o diálogo **Novos horários**.
2. Selecione **Dias da semana**.
3. Escolha **Modalidade**: **Treino** ou **Corrida**.
4. Adicione os horários ou utilize os campos de geração em série.
5. Confira **Duração de cada horário (min)**, **De**, **Até** e **A cada (min)**, quando utilizados.
6. Preencha **Capacidade máxima**, **Instrutor** e **Observações**.
7. Clique em **Salvar**.

**Editar somente uma data**

1. Abra a edição do horário.
2. Ajuste os campos e clique em **Salvar**.
3. No diálogo **Aplicar alteração em qual período?**, confira a data.
4. Se necessário, preencha **Data da alteração pontual**.
5. Escolha **Somente neste dia**.
6. Para modificar o modelo, escolha **Este e os próximos** em vez da alteração pontual.

**Incluir um aluno, quando autorizado**

1. Abra o detalhe do horário.
2. Clique em **Incluir aluno**.
3. Selecione o aluno.
4. Confira o resumo de créditos e eventuais alertas.
5. Conclua a inclusão pela ação apresentada.
6. Se for prospect, siga o fluxo de **Treino Experimental**, que abre o formulário da Agenda de Serviços.

**Remover um aluno**

1. No detalhe do horário, abra a remoção do aluno.
2. Leia **Remover aluno deste horário?**.
3. Confira a decisão sobre reposição antes de confirmar.
4. Verifique a confirmação para saber se houve crédito a repor.

### Regras e validações

- O horário final precisa ser posterior ao inicial.
- A criação exige ao menos um dia da semana e um horário.
- A geração em série exige duração e intervalo positivos.
- Combinações já existentes de modalidade, dia e início são ignoradas; se todas já existirem, a operação informa o conflito.
- A edição exige capacidade de pelo menos uma vaga.
- A alteração pontual precisa cair no mesmo dia da semana do horário original.
- A capacidade da exceção pontual é conferida em relação aos agendamentos ativos da data.
- A inclusão de alunos é restrita a administradores e coordenadores.
- A interface administrativa pode solicitar inclusão além da capacidade normal; portanto, “lotado” não deve ser descrito como bloqueio absoluto para a gestão.
- Saldo de créditos é apresentado como informação e alerta no fluxo administrativo; não se deve confundir esse fluxo com o autoagendamento do aluno.
- Prospect precisa passar pelo agendamento de **Treino Experimental**.
- A remoção pode produzir reposição ou ocorrer sem crédito a repor; confira a opção e a confirmação.
- Alterar status e excluir o agendamento são ações diferentes.

### Erros comuns

- **“Horário final deve ser maior que o inicial”** — corrija início e fim.
- **“Selecione ao menos um dia da semana”** — selecione um dia.
- **“Adicione ao menos um horário”** — inclua um horário antes de salvar.
- **“Duração inválida”**, **“Intervalo/duração inválidos”** ou **“Nenhum horário gerado”** — revise a geração em série.
- **“O horário final da série deve ser maior que o inicial”** — corrija o intervalo da série.
- **“Capacidade máxima deve ser de pelo menos 1 vaga.”** — revise a capacidade.
- **“Escolha a data para aplicar a alteração.”** — falta a data da exceção.
- **“Apenas Admin e Coordenador podem incluir alunos neste horário.”** — perfil sem autorização.
- **“Este aluno já está agendado neste horário.”** — não repita a inclusão.
- **“Para incluir um prospect, agende o Treino Experimental na Agenda de Serviços.”** — utilize o fluxo experimental.
- **“Aluno inativo ou da equipe não pode ser agendado.”** — o aluno não é elegível para essa operação.

### Perguntas frequentes

**1. Posso alterar somente a próxima ocorrência?**  
Sim. Use **Somente neste dia** e confira a data.

**2. Posso criar vários horários de uma vez?**  
Sim. O formulário permite selecionar dias e adicionar horários, inclusive por série.

**3. Por que um prospect abre outro formulário?**  
Porque a inclusão exige o registro de **Treino Experimental** na Agenda de Serviços.

**4. Remover aluno sempre devolve crédito?**  
Não. A operação diferencia remoção com reposição e remoção sem crédito a repor.

**5. Um professor pode incluir alunos apenas por visualizar a grade?**  
Não. A condição explícita de gerenciamento de alunos é de administrador ou coordenador.

## Presenças (Agendas › Presenças)

### Para que serve

Conferir comparecimento aos serviços da agenda. A tela é apresentada como **Lista de Presença** e permite marcar **Presente**, **Faltou** ou limpar uma marcação.

Há visualizações de **Dia**, **Semana** e **Mês**. Esta página consulta os serviços da agenda; não deve ser confundida com a lista de agendamentos e status da Agenda de Treinos.

### Quem acessa

O item aparece no grupo **Agendas** da equipe, com autenticação e verificação de segurança.

Usuários sem perfil de coordenação/administração consultam os serviços vinculados ao próprio profissional. Coordenadores e administradores podem alternar entre **Meus serviços** e **Todos os profissionais**.

### Como fazer

**Marcar comparecimento**

1. Abra **Agendas › Presenças**.
2. Selecione a data.
3. Localize o serviço pelo horário, atividade e local.
4. Clique em **Presente** ou **Faltou**.
5. Aguarde a conclusão antes de realizar outra ação na mesma marcação.

**Corrigir uma marcação**

1. Localize o serviço na data correta.
2. Clique no outro estado para substituir a marcação.
3. Para remover o registro, use o botão com o título **Limpar marcação**.
4. Confira se o serviço voltou a ficar sem indicação de presença ou falta.

**Consultar períodos maiores**

1. Escolha **Semana** para conferir os dias do período.
2. Expanda o dia desejado para detalhar os serviços.
3. Escolha **Mês** para consultar o resumo mensal.
4. Clique em um dia para abrir seu detalhamento.
5. Quando autorizado, ajuste **Meus serviços** ou **Todos os profissionais**.

### Regras e validações

- A marcação corresponde à combinação do serviço com a data.
- **Presente** registra comparecimento; **Faltou** registra ausência.
- **Limpar marcação** remove o registro de comparecimento daquela data.
- Um item sem marcação não é automaticamente uma falta.
- As exceções cadastradas para a recorrência são consideradas na listagem.
- O resumo mensal diferencia total de serviços, marcações, presenças e faltas.
- Os botões de marcação ficam desabilitados durante o processamento.
- A seleção de todos os profissionais é uma capacidade de gestão, não um filtro disponível para todos.

### Erros comuns

- **“Erro ao marcar presença”** — a alteração não foi concluída; consulte o motivo retornado.
- Um dia sem serviços pode decorrer da data, do escopo do profissional ou das exceções de recorrência.
- Não conte um item sem marcação como falta sem registrá-la.
- **Limpar marcação** não exclui o horário da agenda: remove somente a indicação de comparecimento.

### Perguntas frequentes

**1. Posso corrigir de “Faltou” para “Presente”?**  
Sim. Selecione o estado correto no serviço e na data correspondentes.

**2. Limpar marcação cancela o serviço?**  
Não. Remove apenas a marcação de comparecimento.

**3. Esta tela é a presença dos treinos da grade?**  
Não. Ela trabalha com os serviços da agenda. A Agenda de Treinos possui seus próprios agendamentos e estados.

**4. Posso ver todos os profissionais?**  
Somente quando o filtro estiver disponível ao seu perfil de gestão.
