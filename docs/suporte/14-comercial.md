# Comercial

## Pipeline (Comercial › Pipeline)
### Para que serve
Acompanhar a jornada comercial em funis e etapas.

### Quem acessa
O menu apresenta Pipeline somente ao Administrador. A rota integra a área autenticada da equipe; a página não tem redirecionamento próprio que limite toda a visualização a administrador. A verificação de administrador controla “Importar do Pipedrive” e “Gerenciar funis e etapas”.
### Como fazer
1. Abra Comercial › Pipeline.
2. Escolha “Kanban” ou “Lista”.
3. Ajuste os filtros e localize o registro.
4. Clique no título de um funil para recolher ou expandir suas etapas.
5. No Kanban, movimente o cartão para a etapa desejada e aguarde o resultado.
6. Use “Recalcular status” para atualizar situações calculadas.
7. Como administrador, abra “Gerenciar funis e etapas” para configuração ou “Importar do Pipedrive” para a integração.
8. Nos controles de tarefas associados ao acompanhamento individual, use “Agendar tarefa”, preencha “Tipo de atividade”, “Título”, “Data” e “Prioridade”; posteriormente reagende ou conclua conforme a necessidade.
### Regras e validações
A preferência Kanban/Lista é guardada neste navegador. Os funis e etapas são configuráveis, não uma lista universal fixa. Ao abrir, a página tenta sincronizar situações com as datas dos planos. Recalcular não importa registros externos. Uma movimentação só está confirmada após resposta de sucesso. Tarefa exige título.
### Erros comuns
“Erro ao executar scan”; “Erro ao mover: …”; “Informe um título”; “Erro ao salvar”. O recálculo pode apresentar a mensagem específica recebida. O sucesso do recálculo resume quantidades de risco, renovação e inativo.

### Perguntas frequentes
- Trocar para Lista altera os registros? Não, somente a apresentação.
- Recalcular importa do Pipedrive? Não.
- Por que não vejo botões de configuração? Dependem da verificação de administrador.

## Disparo de Mensagens (Comercial › Disparo de Mensagens)
### Para que serve
Cadastrar modelos, selecionar público, testar, preparar campanhas e consultar resultados.

### Quem acessa
Somente Administrador. Há verificação própria e redirecionamento dos demais para a página inicial da equipe.
### Como fazer
1. Em “Modelos”, clique em “Novo modelo”.
2. Informe “Nome interno” e “Canal”. Para WhatsApp, confira “Nome do modelo na Meta”, “Idioma”, “Categoria”, “Texto aprovado” e cada variável.
3. Se houver botão, registre-o em “Botão (definido na Meta; aqui só registro)”.
4. Em “Avulsos”, prepare a campanha e escolha o público.
5. Selecione “Modelo de WhatsApp (aprovado)”.
6. Use “Enviar teste”, informe telefone com DDD e verifique o recebimento no destino de teste; solicitação aceita não dispensa essa conferência.
7. Na revisão, confira “Resumo” e “Conferir antes de enviar”.
8. Use “Preparar disparo”; confira total preparado e duplicados removidos.
9. Se o envio real estiver liberado, preencha “Digite o total exato para confirmar” e envie o primeiro lote com o tamanho exibido.
10. Acompanhe resultados e use “Enviar próximo lote” quando disponível.
11. Em “Histórico”, consulte os destinatários e “Cancelar disparo” quando permitido.
12. Para exclusões de contato, abra “Gerenciar opt-out”, escolha “Canal”, informe o contato e clique em “Adicionar”.
### Regras e validações
“Automáticos” mostra “Em breve”. Embora existam modelos de E-mail, o fluxo examinado de preparação e envio real trabalha com WhatsApp aprovado e ativo; não prometer campanhas por email nesse fluxo. Aprovação registrada no sistema não substitui aprovação da Meta. Texto, variáveis e botão devem corresponder ao modelo aprovado. A indicação de teste enviado é informativa e não representa, sozinha, todas as condições de habilitação. Confirmados da festa e opt-outs saem do público no envio. Há deduplicação por telefone normalizado. O envio é em lotes; o tamanho deve ser lido na tela, não presumido como configuração imutável. “Envio real bloqueado nesta fase.” não pode ser liberado por botão desta interface. O total digitado é o total exato preparado, não o saldo restante. Depois de resultados de envio ou falha, não é possível simplesmente preparar novamente como um rascunho novo. Cancelar não recolhe mensagens já enviadas.
### Erros comuns
“Informe o nome interno.”; “Para marcar como aprovado, informe o nome do modelo na Meta.”; “Informe assunto e corpo do e-mail.”

### Perguntas frequentes
- Envia tudo em um clique? Não, trabalha em lotes.
- Posso liberar envio real na tela? Não.
- Por que o total diminuiu? Podem ter sido retirados duplicados e inelegíveis.

## WhatsApp (Sistema › WhatsApp)
### Para que serve
Centralizar atendimento, avisos automáticos e configuração do canal nas abas “Chat”, “Disparos Automáticos” e “Configurações”.

### Quem acessa
O menu aparece para Coordenador e Administrador. a visualização protegida de mídias também considera esses perfis.
### Como fazer
1. Abra Sistema › WhatsApp e selecione “Chat”.
2. Abra a conversa, confira o histórico e utilize os controles disponíveis para resposta.
3. Em “Disparos Automáticos”, localize o aviso e use o controle de ativação.
4. Para editar, abra “Editar template — …”, altere “Template”, utilize “Variáveis disponíveis (clique para inserir)” e confira “Prévia com valores de exemplo”.
5. Clique em “Salvar”.
6. Em “Configurações”, confira o estado da integração, eventos e testes, sem expor informações de configuração fora do atendimento autorizado.
### Regras e validações
Campanhas de Disparo de Mensagens não são esses avisos. Avisos de ponto foram retirados da interface, sem retirar o resumo de agenda do dia seguinte. A prévia usa exemplos, não é envio. Alterar template interno não aprova modelo na Meta. Mídias recebidas têm acesso protegido. Solicitação de teste aceita não comprova entrega no aparelho nem disponibilidade permanente do canal.
### Erros comuns
“Erro ao alterar: …”; “Erro ao salvar: …”; “Não foi possível copiar. Copie manualmente.”; “Falha ao enviar teste”. Mensagens de ativação/desativação ou de teste descrevem o resultado da operação; confirme o recebimento quando relevante.

### Perguntas frequentes
- É a mesma função das campanhas? Não.
- Prévia envia mensagem? Não.
- Onde estão os avisos de ponto? Foram removidos da interface.

## Inscrições Corrida (Comercial › Inscrições Corrida)
### Para que serve
Consultar inscrições da jornada de corrida, progresso, provas, aceites e pedido.

### Quem acessa
O menu é de Coordenador e Administrador. edição dos cartões e determinados campos depende explicitamente de coordenação/administração.
### Como fazer
1. Abra Comercial › Inscrições Corrida.
2. Use “Buscar por nome, sobrenome ou e-mail...” e o filtro de rota, ou “Todas as rotas”.
3. Abra a inscrição e confira “Progresso”, “Perfil de corrida”, “Provas”, “Aceites” e “Pedido”.
4. Consulte a situação do pagamento antes de anunciar conclusão da compra.
5. No cartão do Semestral, ligue ou desligue a promoção quando autorizado.
6. Consulte “Vagas NB 42k 2027 (inscrição 50% OFF)” observando “Campanha encerrada”.
### Regras e validações
O mês adicional do Semestral depende de campanha ativa e rotas elegíveis Prospect ou Sem Plano. Não é universal. O benefício altera a vigência final, não o número de meses pagos. Preço e itens válidos são reconferidos no fechamento. Banner não comprova concessão. NB 42k saiu da oferta pública, mas pedidos e inscrições antigos permanecem. A edição do total NB não é apresentada quando a campanha está encerrada. Inscrição iniciada ou pedido pendente não confirma recebimento.
### Erros comuns
“Promoção não encontrada.”; quando a edição de vagas é aplicável, “Informe um número inteiro de vagas.” e aviso de que o total não pode ser inferior ao já utilizado. “Promoção do Semestral ligada.” ou “Promoção do Semestral desligada.” confirmam somente a configuração.

### Perguntas frequentes
- Todos ganham o mês adicional? Não.
- Desligar a campanha apaga pedidos antigos? Não.
- NB continua à venda na página pública? Não.

## Festa 10 anos (Comercial › Festa 10 anos)
### Para que serve
Administrar confirmações, inclusões manuais, recebimentos declarados, fotos históricas e vouchers.

### Quem acessa
Coordenador e Administrador. Os demais recebem “Esta tela é restrita à gestão (coordenação e administração).”
### Como fazer
1. Em “Confirmações”, filtre situação, vínculo e origem e abra o registro.
2. Para inclusão presencial, abra “Adicionar manualmente”.
3. Preencha os campos solicitados e selecione “Aguardando pagamento”, “Pago” ou “Isento”; em edição também existe “Cancelado”.
4. Ao registrar “Pago”, informe “Fora do PIX do site”, “Dinheiro” ou “PIX”, conforme o recebimento efetivamente conferido.
5. Salve e aguarde “Confirmação salva.”
6. Para trocar cobrança, utilize a ação “Cancelar o PIX e gerar um novo?” e confirme somente após ler os efeitos.
7. Em “Fotos da história”, envie as imagens no ano correto, edite “Descrição da foto”, reordene e modere comentários.
8. Em “Voucher's”, use “Novo voucher”, informe “Código”, “Descrição” e “Desconto por pessoa (R$)”; clique em “Salvar”.
### Regras e validações
Não pode haver confirmação ativa duplicada para o mesmo WhatsApp. Edição que depende de cancelar Pix não deve prosseguir parcialmente se esse cancelamento falhar. Voucher exige código com pelo menos três caracteres e desconto positivo. Consulte os valores e condições vigentes na configuração/interface responsável; não usar valores iniciais do código como preços atuais. Fotos históricas aceitam JPG, PNG e WebP até 10 MB por arquivo. Excluir comentário e remover foto têm confirmações próprias. Registro manual de pagamento não substitui conferência do recebimento externo.
### Erros comuns
“Já existe uma confirmação ativa para este WhatsApp.”; “Não foi possível cancelar o PIX no banco. Nada foi alterado.”; “Não foi possível salvar.”; “Não foi possível gerar o PIX agora.”; “Informe o desconto em reais.” Nos arquivos: “use JPG, PNG ou WebP.”, “máximo 10 MB.” e “falha no envio.”, acompanhados do nome do arquivo.

### Perguntas frequentes
- Posso incluir sem inscrição no site? Sim, manualmente.
- Isento equivale a Pago? Não.
- Trocar Pix mantém o anterior? O fluxo prevê cancelá-lo antes.

## Promoções 10 anos (Comercial › Promoções 10 anos)
### Para que serve
Acompanhar interesses nas ofertas de aniversário, resumos por situação e segmento, detalhes da condição e evolução do contato comercial.

### Quem acessa
Somente Administrador, com verificação própria e redirecionamento dos demais.
### Como fazer
1. Abra Comercial › Promoções 10 anos e consulte os cartões.
2. Use “Buscar por nome do aluno ou código P10-xxxx...”.
3. Ajuste “Status” e “Segmento”.
4. Abra o interesse e confira oferta, referência e cálculo apresentados.
5. Utilize o recálculo para conferir disponibilidade atual.
6. Atualize “Status” e “Observação” e salve.
7. Utilize o atalho de WhatsApp quando precisar contatar a partir do contexto da oferta.
### Regras e validações
Interesse não é venda paga. Segmento e elegibilidade influenciam a condição. Valor histórico e recálculo atual não são a mesma informação. Não reconstruir preço a partir de percentuais isolados nem afirmar valor padrão de código como atual. Consulte a oferta vigente na interface. Mudar status de atendimento não efetiva contratação ou recebimento.
### Erros comuns
“Não foi possível salvar as alterações”. “Interesse atualizado” confirma apenas a edição do acompanhamento. Oferta indisponível no recálculo não deve continuar sendo prometida com base no histórico. Busca vazia pode decorrer dos filtros.

### Perguntas frequentes
- Interesse já é venda? Não.
- Posso buscar pelo código? Sim.
- Mudar status cobra o aluno? Não.

## Fotos do site (Comercial › Fotos do site)
### Para que serve
Trocar imagens configuradas do site e ajustar enquadramento sem editar páginas públicas.

### Quem acessa
O item aparece somente para Administrador na área da equipe.
### Como fazer
1. Abra Comercial › Fotos do site e localize a imagem.
2. Ajuste o enquadramento e use “Salvar”.
3. Para outro arquivo, use “Trocar foto”.
4. Para reiniciar o recorte, use “Enquadramento original”.
5. Quando houver substituição salva, use “Voltar à foto original” para restaurar o arquivo de origem.
6. Confira a página pública após a atualização.
### Regras e validações
Aceita JPG, PNG e WebP até 5 MB. Recorte e arquivo são operações diferentes. Reiniciar enquadramento não equivale a restaurar arquivo. Restauração aparece quando aplicável. Sites já abertos podem levar segundos para refletir a alteração.
### Erros comuns
“Use JPG, PNG ou WebP.”; “A foto deve ter até 5 MB.”; “Falha ao enviar a foto: …”; “Não foi possível salvar: …”. Sucesso: “Foto salva. Pode levar alguns segundos para aparecer em sites já abertos.”

### Perguntas frequentes
- O limite é o mesmo da festa? Não.
- Enquadramento original restaura o arquivo? Não é a mesma ação.
- Aba pública antiga atualiza instantaneamente? Pode levar segundos.

## Fotos de Eventos (Técnico › Fotos de Eventos)
### Para que serve
Gerenciar eventos fotográficos, lotes, indexação, capa e moderação.

### Quem acessa
Menu para Coordenador, Administrador ou moderador de fotos autorizado. Gestão possui “Novo evento”, “Editar”, “Painel” e “Enviar fotos”; moderação possui “Moderação”. Ser moderador não concede toda a gestão.
### Como fazer
1. Abra Técnico › Fotos de Eventos e selecione o evento.
2. Para criar, use “Novo evento” e preencha nome, endereço público e data.
3. Em “Enviar fotos”, use “Escolher fotos” e acompanhe preparação e envio.
4. No “Painel”, confira a indexação. Use “Indexar todas agora”, “Pausar” ou “Reprocessar com erro” conforme o estado.
5. Defina uma foto aprovada como capa; “Remover capa” retira a seleção.
6. Em “Moderação”, use “Marcar todas”, “Marcar grupo” ou seleção individual.
7. Use “Aprovar marcadas” ou “Rejeitar marcadas”; “Limpar” desfaz a seleção.
8. Em “Tela cheia”, utilize “Aprovar (A)” ou “Rejeitar (R)”.
9. Para corrigir a grade, use “Gerar miniaturas que faltam”.
### Regras e validações
Nome, endereço e data obrigatórios. Endereço aceita letras minúsculas, números e hífen e deve ser único. Enviar, aprovar e indexar são etapas distintas. Lote pode ter falhas individuais. Indexação pode ser pausada e retomada. Aprovação pode ocorrer com falha posterior de indexação. “Original” é restrito à gestão. Confira formato/tamanho aceitos pelo seletor; não reutilizar automaticamente o limite de outro módulo de fotos.
### Erros comuns
“Preencha nome, endereço (letras minúsculas, números e hífen) e data.”; “Já existe um evento com esse endereço.”; “Envio interrompido: …”; “Indexação interrompida: …. Clique em continuar para retomar.”; “Não foi possível moderar: …”; arquivo com “formato ou tamanho não aceito”; “miniatura(s) não puderam ser geradas. Tente de novo.”

### Perguntas frequentes
- Aprovação garante indexação? Não.
- Moderador cria evento? Não por essa autorização isolada.
- Posso pausar indexação? Sim.
