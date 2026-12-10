# Dashboard notificar

## Dashboard (Principal › Dashboard)

### Para que serve

Reunir indicadores e atalhos de acompanhamento em uma página inicial da equipe. O conteúdo é organizado em cartões e blocos, com composição ajustada ao contexto e às permissões do usuário.

A página permite personalizar a disposição dos blocos e retornar ao layout padrão.

### Quem acessa

O item **Dashboard** aparece na navegação principal da equipe. A rota exige usuário autenticado reconhecido como integrante da equipe e passa pela verificação de segurança da sessão.

A existência do menu não significa que todos os perfis recebam os mesmos indicadores ou filtros. A página e seus componentes aplicam condições próprias de exibição.

### Como fazer

**Consultar o painel**

1. Abra **Principal › Dashboard**.
2. Confira os indicadores e blocos disponíveis para seu perfil.
3. Admin abre sempre em **Todos os professores**; coordenador e demais abrem na própria carteira. Quando o seletor estiver disponível, escolha um professor para reduzir o painel.
4. Utilize os atalhos dos blocos para abrir a área correspondente.

**Personalizar a disposição**

1. Clique em **Personalizar**.
2. Reorganize os blocos que permitem movimentação.
3. Clique em **Salvar**.
4. Aguarde **Layout do dashboard salvo**.

**Retornar à organização inicial**

1. Entre em **Personalizar**.
2. Clique em **Restaurar padrão**.
3. Confira a organização restaurada.

### Regras e validações

- Os blocos disponíveis não são necessariamente iguais para todos os usuários.
- O filtro de professor deve ser utilizado somente quando estiver apresentado.
- A personalização modifica a organização do painel; não concede permissões nem altera os registros operacionais de origem.
- A restauração utiliza a configuração padrão de layout.
- Os indicadores são resumos: para tratar uma ocorrência, abra sua área de origem.

### Erros comuns

- **“Layout do dashboard salvo”** e **“Layout padrão restaurado”** são confirmações de sucesso, não avisos de falha.
- Um bloco ausente pode decorrer das condições de exibição e do perfil; não significa automaticamente perda de dados.
- Não há uma mensagem única de falha definida na página para todos os carregamentos e componentes do painel.

### Perguntas frequentes

**1. Posso mudar a disposição dos blocos?**  
Sim. Use **Personalizar** e depois **Salvar**.

**2. Posso desfazer uma organização que não gostei?**  
Use **Restaurar padrão**.

**3. Todos enxergam os mesmos indicadores?**  
Não necessariamente. A exibição depende do contexto e das condições dos componentes.

**4. Personalizar muda os dados dos alunos ou da equipe?**  
Não. A personalização é de layout.

## Notificar (Principal › Notificar)

### Para que serve

Enviar e acompanhar comunicações internas em formato de conversa. A área reúne recebimentos, envios, respostas, prioridades, prazos, arquivamento e organização por categorias.

As pastas incluem **Caixa de entrada**, **Enviadas**, **Aguardando resposta** e **Arquivadas**.

### Quem acessa

O item está disponível na navegação principal da equipe. A rota exige autenticação de equipe e verificação de segurança da sessão.

As ações variam conforme a participação do usuário: ser destinatário e ser criador da conversa são condições diferentes. Algumas ações em lote ignoram itens nos quais o usuário não é destinatário.

### Como fazer

**Enviar uma comunicação**

1. Abra **Principal › Notificar**.
2. Clique em **Nova Notificação**.
3. Preencha **Título \*** e **Descrição \***.
4. Escolha **Tipo**, **Categoria** e **Prioridade**.
5. Se o tipo for reunião, preencha **Data/Hora da reunião** e **Local**, quando necessário.
6. Informe **Prazo (opcional)** e **Aluno vinculado (opcional)**, se aplicáveis.
7. Em **Destinatários**, selecione os destinatários ou grupos.
8. Clique em **Enviar**.
9. Aguarde **Notificação enviada**.

**Localizar uma conversa**

1. Escolha a pasta desejada.
2. Utilize a busca.
3. Aplique **Todas**, **Não lidas**, **Alta prioridade** ou **Com prazo**.
4. Ajuste a categoria, se necessário.
5. Abra a conversa para consultar o conteúdo e responder.

**Organizar mensagens**

1. Selecione as conversas desejadas.
2. Utilize a ação disponível para marcar leitura, fixar ou arquivar.
3. Confira os avisos de itens ignorados.
4. Se o arquivamento envolver conversa criada por você, leia a confirmação antes de prosseguir.

### Regras e validações

- O título é obrigatório e aceita até 150 caracteres.
- A descrição é obrigatória e aceita até 10.000 caracteres.
- É obrigatório selecionar pelo menos um destinatário.
- Prazo e aluno vinculado são opcionais.
- Os campos de reunião aparecem quando o tipo correspondente está selecionado.
- Vincular aluno também pode registrar a comunicação no histórico profissional.
- **Alta prioridade** inclui prioridades alta e urgente.
- **Aguardando resposta** considera conversas enviadas sem comentário de outra pessoa.
- Fixação e marcação de leitura dependem de ser destinatário.
- O arquivamento pode ter alcance diferente para criador e destinatário; por isso algumas ações exigem confirmação.
- Uma seleção em lote é limpa quando o usuário altera pasta, busca ou filtros.

### Erros comuns

- **“Informe um título”** — preencha **Título \***.
- **“Informe a descrição”** — preencha **Descrição \***.
- **“Selecione ao menos um destinatário”** — selecione quem receberá a comunicação.
- **“Erro ao enviar”** — o envio não foi concluído; o sistema pode apresentar uma mensagem mais específica.
- **“Erro ao comentar”**, **“Erro ao arquivar”** ou **“Erro ao fixar”** — falha na ação correspondente.
- **“Erro ao aplicar ação em lote”** — a operação conjunta falhou.
- O aviso **“ignoradas (você não é destinatário)”**, acompanhado da quantidade, informa que parte da seleção não aceita aquela ação.

### Perguntas frequentes

**1. Preciso vincular um aluno para enviar?**  
Não. **Aluno vinculado (opcional)** não é obrigatório.

**2. Abrir uma conversa equivale a responder?**  
Não. Leitura e comentário são ações distintas.

**3. Por que uma mensagem aparece em “Aguardando resposta”?**  
Porque está entre as enviadas e ainda não possui comentário de outra pessoa considerado pelo filtro.

**4. Posso marcar como lida qualquer conversa enviada por mim?**  
As ações de leitura dependem também da condição de destinatário.

**5. Arquivar é o mesmo que excluir?**  
Não. As conversas arquivadas continuam organizadas em **Arquivadas**, com ações de desarquivamento quando disponíveis.

## Comissionamentos (Principal › Comissionamentos)

### Para que serve

Abrir a área de **Comissionamentos** a partir da navegação principal.

Este documento cobre somente a localização e o acesso ao item. Não descreve cálculos, lançamentos, demonstrativos ou informações remuneratórias.

### Quem acessa

O item aparece entre os links principais da equipe, sem condicionamento de exibição exclusivo a coordenadores ou administradores no menu.

A rota está dentro da área autenticada de equipe e passa pela verificação de segurança da sessão. A presença do link não deve ser interpretada como autorização irrestrita para todas as informações ou ações internas da página.

### Como fazer

1. Acesse a aplicação com uma conta da equipe.
2. Abra o grupo **Principal**.
3. Clique em **Comissionamentos**.
4. Se houver impedimento de acesso, confira a conta e as permissões com a administração.
5. Para sair da área, escolha outro item do menu.

### Regras e validações

- A navegação leva à rota interna de **Comissionamentos**.
- Conhecer o endereço não substitui a autenticação de equipe.
- O escopo deste guia é exclusivamente de navegação.
- Não utilize este texto como orientação para interpretar resultados ou executar operações dessa área.

### Erros comuns

- Não foi identificada uma mensagem específica produzida pelo próprio link de navegação.
- Se a entrada for interrompida pela autenticação ou pela verificação de segurança, conclua essas etapas antes de tentar abrir novamente.
- Link visível não é garantia de acesso irrestrito às operações internas.

### Perguntas frequentes

**1. Em qual grupo fica o item?**  
Em **Principal**.

**2. Preciso entrar na área da equipe?**  
Sim. Não é uma página pública.

**3. Este guia explica os resultados da tela?**  
Não. A cobertura foi limitada à navegação.

## Sugestões (Sistema › Sugestões)

### Para que serve

Avaliar as sugestões enviadas pelos alunos pelo portal, registrar uma resposta e aprovar ou recusar o pedido.

A página é apresentada como **Sugestões de Melhorias** e informa a quantidade de sugestões pendentes.

### Quem acessa

Coordenadores e administradores. O menu é reservado a esses perfis e a página também verifica a autorização.

Usuários sem o perfil necessário recebem **Acesso restrito a coordenadores e administradores.**

### Como fazer

**Localizar sugestões**

1. Abra **Sistema › Sugestões**.
2. No filtro de status, escolha **Em análise**, **Aprovadas**, **Recusadas** ou **Todos os status**.
3. Se necessário, filtre a categoria.
4. Use **Todas as categorias** para remover essa restrição.
5. Clique no cartão para ler o conteúdo completo.

**Responder**

1. Abra uma sugestão.
2. Leia a descrição.
3. Preencha **Resposta ao aluno (obrigatória ao recusar)**.
4. Clique em **Aprovar** ou **Recusar** no diálogo.
5. Aguarde a confirmação de que a sugestão foi tratada e o aluno notificado.

### Regras e validações

- O filtro inicial mostra as sugestões em análise.
- A resposta é obrigatória para recusar.
- Na aprovação, a resposta pode ficar vazia.
- O texto da resposta aceita até 2.000 caracteres.
- O salvamento utiliza a sugestão aberta no diálogo.
- Os cartões podem apresentar a resposta anterior e as informações de quando foram respondidos.
- A aprovação ou recusa registra a decisão e aciona a notificação ao aluno.

### Erros comuns

- **“Nenhuma sugestão encontrada para os filtros selecionados.”** — ajuste os filtros; não representa necessariamente falha.
- **“Nenhuma sugestão selecionada.”** — reabra o cartão antes de responder.
- **“Informe uma resposta ao recusar a sugestão.”** — acrescente a justificativa da recusa.
- **“A resposta pode ter no máximo 2000 caracteres.”** — reduza o texto.
- **“Não foi possível salvar a resposta.”** — a decisão não foi concluída.
- **“Escolha Aprovada ou Recusada.”** — a situação enviada não é aceita pela validação.

### Perguntas frequentes

**1. Toda decisão exige uma resposta escrita?**  
A recusa exige; a aprovação não.

**2. O aluno é avisado?**  
Sim. A confirmação informa que o aluno foi notificado.

**3. Por que não vejo uma sugestão já aprovada?**  
O filtro inicial é **Em análise**. Selecione **Aprovadas** ou **Todos os status**.

**4. Esta é a tela para o aluno enviar uma sugestão?**  
Não. É a área de análise da equipe; o envio ocorre no portal.
