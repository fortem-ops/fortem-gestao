# Analise e sistema

## Relatórios (Análise › Relatórios)
### Para que serve
Consultar “Visão geral”, “Vendas”, “Financeiro”, “Planos”, “Cancelamentos”, “Vencimentos”, “Serviços”, “CRM”, “Técnicos” e “Equipe”.

### Quem acessa
Menu para Coordenador e Administrador. As consultas continuam sujeitas às permissões das informações. Vencimentos segue acesso de coordenação/administração.
### Como fazer
1. Abra Análise › Relatórios.
2. Na “Visão geral”, confira últimos 30 dias, “Insights da Semana” e “Alertas técnicos”.
3. Escolha o assunto, ajuste período e filtros específicos e compare indicadores dentro do mesmo recorte.
4. Exporte quando houver controle disponível naquela página.
5. Em “Financeiro”, diferencie “Recebidos”, “Em aberto” e “Vencidos”.
6. Para movimentar registros de CRM, retorne ao Pipeline; para investigar pendências técnicas, consulte o contexto do aluno.
7. Em “Vencimentos”, ajuste “De”, “Até”, “Aluno”, “Plano”, “Renovação”, “Consultor” e “Situação”.
8. Confira a opção de incluir contratos mensais, inicialmente desligada.
9. Em “Vencimentos por mês”, selecione o mês para detalhar ou remova a seleção para ampliar.
10. Abra a ficha pelo vínculo disponível quando precisar agir operacionalmente.
### Regras e validações
Visão geral usa últimos 30 dias. Venda e recebimento são eventos distintos. Exportar não altera registros. Filtros variam por relatório. Vencimentos usa somente a data final dos contratos: plano sem contrato não entra. Cadastros de equipe como aluno são excluídos. Contratos mensais são opcionais, desligados inicialmente. Filtros ficam na URL. É somente leitura e não renova/cancela. Renovação separa “Automática” e “Manual”; consultor inclui “Sem consultor”. Não interpretar um recebimento externo como confirmado apenas por valor declarado.
### Erros comuns
“Nenhum insight gerado ainda.” é estado vazio. Resultado vazio pode decorrer de datas, situação ou mês selecionado. Plano ausente em Vencimentos exige conferir contrato, não só data do plano. Mensais ausentes podem decorrer do filtro inicial. Diferença entre Vendas e Recebidos não comprova duplicidade. Não há mensagem única universal de erro em todas as páginas.

### Perguntas frequentes
- São os relatórios técnicos de avaliação? Não.
- Vencimentos inclui todo plano? Não, exige contrato.
- Por que mensal não aparece? Está fora do filtro inicial.

## Administração (Sistema › Administração)
### Para que serve
Configurar o sistema e gerenciar usuários.

### Quem acessa
Menu para Coordenador e Administrador. “Usuários & Permissões”, “Planos”, “Serviços” e “Integrações” são exclusivas de Administrador. Coordenação utiliza as abas não exclusivas. Templates de Treino apresenta recurso futuro, não editor completo.
### Como fazer
Usuários e permissões
1. Abra Sistema › Administração › Usuários & Permissões.
2. Use “Buscar por nome ou e-mail...” e “Mostrar desativados” quando necessário.
3. Em “Novo Usuário”, preencha os campos obrigatórios e o papel adequado; confirme e aguarde “Usuário criado”.
4. Para papel adicional, clique em “Permissão”, escolha em “Selecione uma permissão” e use “Adicionar”.
5. Para retirar papel, use o controle correspondente e confira o resultado.
6. Use “Desativar” ou “Reativar” quando for essa a intenção; não substituir automaticamente por exclusão.

Dois fatores
1. Confira a identidade da pessoa pelo procedimento de atendimento.
2. Abra “Redefinir 2FA” na conta correta.
3. Leia “Redefinir 2FA de …?” e confirme em “Redefinir”.
4. Oriente novo cadastro do fator no próximo login.

Conta de aluno sem vínculo
1. Abra “Contas sem vínculo”.
2. Selecione a conta, use “Buscar aluno pelo nome...” e confira o cadastro correto.
3. Confirme e aguarde “Conta vinculada ao aluno”.
4. Peça reabertura do portal.
### Regras e validações
Papéis rotulados de equipe: Administrador, Coordenador, Professor, Nutricionista, Fisioterapeuta. Aluno-only não pertence à lista principal da equipe. Conta sem papéis deve ser tratada no vínculo, não receber professor para liberar aplicativo. Associação correta concede acesso de aluno. Não pode desativar a própria conta. Redefinição de 2FA é administrativa, para outra conta da equipe com fator, remove fatores e registra a ação; não muda senha. Lista de adição exclui papéis já presentes. Exclusão pode ser recusada por vínculos. Desativar, excluir, retirar papel e redefinir 2FA têm efeitos diferentes.
### Erros comuns
“Não é possível desativar o próprio usuário”; “Não foi possível redefinir o 2FA.”; “Conta não selecionada”; “Erro ao vincular conta”; “Erro ao criar usuário”. Confirmações: “Permissão adicionada com sucesso”, “Permissão removida” e “2FA redefinido. O usuário cadastra de novo no próximo login.”

### Perguntas frequentes
- Coordenação gerencia usuários? A aba é de administrador.
- Aluno-only aparece como equipe? Não.
- Redefinir 2FA troca senha? Não.

## Notificações por Email (Sistema › Notificações por Email)
### Para que serve
Configurar emails operacionais de agendamento, cancelamento, tarefas, notificações e agenda diária.

### Quem acessa
Menu para Coordenador e Administrador na área da equipe.
### Como fazer
1. Em “Remetente”, confira “Nome exibido” e “Email exibido”.
2. Em “Eventos e regras”, configure “Disparar ao agendar”, “Disparar ao cancelar” e “Exigir aluno vinculado”.
3. Em “Tarefas, notificações e agenda diária”, escolha os eventos.
4. Revise “Atividades monitoradas”.
5. Em “Destinatários”, confira os públicos e “Emails extras em cópia (CC)”.
6. Salve e aguarde “Configurações salvas”.
7. Em “Enviar email de teste”, informe um destino válido e envie.
8. Confira o recebimento; solicitação aceita não comprova entrega final.
### Regras e validações
Opções incluem “Nova tarefa criada”, “Incluir tarefas automáticas”, “Nova notificação (aguardando resposta)”, “Notificação respondida” e “Agenda diária do profissional”. Tarefas automáticas têm controle próprio. Exigir vínculo muda a elegibilidade. Evento, atividade e destinatário precisam corresponder. Teste não valida todos os filtros dos eventos futuros.
### Erros comuns
“Erro ao salvar: …”; “Informe um email válido para teste”; “Falha no teste: …”. “Email de teste enviado para …” indica o resultado informado pela solicitação; confira destino e recebimento.

### Perguntas frequentes
- Envia campanhas? Não.
- Toda tarefa automática entra? Depende da opção própria.
- Teste verifica filtros de todos os eventos? Não.

## Push da equipe (Sistema › Push da equipe)
### Para que serve
Consultar “Últimos 100 envios” e solicitar teste para a própria conta.

### Quem acessa
Administrador, com item exclusivo e verificação na página.
### Como fazer
1. Abra Sistema › Push da equipe.
2. Clique em “Enviar teste para mim”.
3. Confira o aparelho e a conta preparados para receber push.
4. Consulte “Últimos 100 envios” e o resultado informado.
5. Analise adesão do portal separadamente do teste da equipe.
### Regras e validações
Teste é para a própria conta. Histórico é limitado a 100 registros. Solicitação aceita ou envio registrado não garante alerta exibido. Permissão, inscrição do dispositivo e sistema operacional importam. Adesão de alunos não é adesão de equipe.
### Erros comuns
“Falha no teste: …”; “Teste enviado. Confira o celular.” Esta última mensagem exige conferir o celular e não autoriza afirmar entrega. Histórico vazio não demonstra falha geral.

### Perguntas frequentes
- Testa qualquer funcionário? Não, a própria conta.
- Histórico contém tudo? Não.
- Enviado garante alerta visível? Não.

## Configurações › Portal (Sistema › Configurações › Portal)
### Para que serve
Administrar preços da Avaliação Funcional do portal e revogar links pessoais de calendário.

### Quem acessa
Administrador. O item é exclusivo; revogação de calendário também exige administração.
### Como fazer
1. Abra Sistema › Configurações › Portal.
2. Em “Preço da Avaliação Funcional no portal”, consulte os valores vigentes por enquadramento.
3. Ajuste as faixas apresentadas e “Texto "a partir de"” quando necessário.
4. Salve e aguarde “Preços da Avaliação Funcional salvos.”
5. Em “Links de calendário do portal”, localize o cadastro.
6. Use “Revogar link” ou “Revogar”.
7. Aguarde “Link revogado”; se desejar reativar, o aluno deve gerar e adicionar outro link.
### Regras e validações
Nenhum preço de inicialização do código deve ser anunciado como atual. A fonte operacional é esta configuração e a oferta resolvida no portal. As faixas incluem grupos de plano e “Demais casos”; “Texto "a partir de"” alimenta comunicação, não preço final universal. Preço aplicável é resolvido pelo sistema. Revogar impede atualização pelo endereço antigo; não apaga cadastro. A equipe não precisa divulgar o link para revogá-lo.
### Erros comuns
“Não foi possível salvar os preços.”; “Não foi possível revogar o link”; mensagens específicas da validação dos valores. Alterar só “a partir de” não altera automaticamente todas as faixas.

### Perguntas frequentes
- Configura todos os preços do balcão? Não.
- Onde consultar o preço atual de avaliação do portal? Nesta configuração e na oferta do aluno.
- Revogar apaga aluno? Não.

## Base de Conhecimento (Agendas › Base de Conhecimento)
### Para que serve
Manter perguntas e respostas do Assistente FORTEM do aluno, com categorias, palavras-chave e variações.

### Quem acessa
Menu para Coordenador e Administrador. A página da equipe possui controles de manutenção, sem separação visual própria de leitor/editor; operações continuam sujeitas a autorização.
### Como fazer
1. Use “Buscar por pergunta ou resposta...” ou uma categoria.
2. Expanda para ler.
3. Em “Novo artigo”, preencha “Categoria”, “Pergunta principal” e “Resposta”.
4. Informe “Palavras-chave” por vírgula e “Variações da pergunta”.
5. Marque “Artigo ativo (visível para o assistente)” quando pronto.
6. Salve e confira “Artigo criado!” ou “Artigo atualizado!”.
7. Para retirar temporariamente, desative em vez de excluir sem necessidade.
### Regras e validações
Categoria, pergunta e resposta são obrigatórios indicados no editor. Palavras-chave e variações são normalizadas a partir de itens separados por vírgula. Busca visível considera pergunta e resposta. Inativo não deve ser tratado como publicado. Contadores acompanham a seleção carregada. Esta base é diferente do suporte interno da equipe. Não inserir casos individualizados em orientação geral.
### Erros comuns
Falhas de salvar mostram mensagem específica. “Artigo excluído” significa exclusão, não desativação. Busca vazia pode decorrer da categoria. Salvo e inativo não significa publicado.

### Perguntas frequentes
- É a base do suporte interno? Não.
- Como separar palavras-chave? Vírgulas.
- Posso guardar sem publicar? Sim, inativo.

## Auditoria (Sistema › Auditoria)
### Para que serve
Consultar inconsistências detectadas, verificar novidades e registrar análise/encerramento.

### Quem acessa
Menu para Coordenador e Administrador. A seleção e o encerramento administrativo de itens são condicionados a Administrador; não orientar coordenação a esperar os mesmos controles.
### Como fazer
1. Abra Sistema › Auditoria e confira abertos/críticos.
2. Ajuste categoria, severidade e status.
3. Use “Verificar agora” para uma nova verificação.
4. Abra o vínculo de contexto e investigue a causa no fluxo adequado.
5. Como administrador, resolva ou ignore registrando a nota correspondente.
6. Para lote, use “Selecionar todos os visíveis”, “Resolver selecionados” ou “Ignorar selecionados”.
7. Confira a confirmação ou use “Limpar seleção”.
### Regras e validações
Severidades: “Crítico”, “Atenção”, “Informativo”. Categorias incluem “Pagamentos”, “Integrações”, “Créditos”, “Agenda de Serviços”, “Pipeline”, “Contratos”. Estados: “Aberto”, “Resolvido”, “Ignorado”; filtro inicial de abertos. Só abertos são selecionáveis para encerrar. Trocar filtros limpa seleção. Todos os visíveis não inclui histórico oculto. Encerrar não corrige automaticamente causa. Verificar novidades não equivale a eliminar pendências anteriores.
### Erros comuns
“Falha ao executar a verificação”; “Nenhuma nova inconsistência encontrada”; “Nenhum item encontrado com esses filtros 🎉”. As duas últimas não provam inexistência de todo histórico. “1 item atualizado” ou “… itens atualizados” confirma registro de encerramento.

### Perguntas frequentes
- Verificar corrige tudo? Não.
- Resolver corrige a origem? Não automaticamente.
- Selecionar todos pega itens ocultos? Não.
