# Ponto

## Ponto (Principal › Ponto)

### Para que serve

Registrar as etapas da própria jornada, acompanhar o dia de trabalho e consultar o histórico pessoal. A tela reúne a situação atual, a jornada prevista, os registros do dia, relatórios e informações de banco de horas.

O botão principal muda conforme a próxima ação disponível: **Iniciar jornada**, **Iniciar intervalo**, **Finalizar intervalo** ou **Encerrar jornada**.

### Quem acessa

A área exige autenticação de equipe e passa pela verificação de segurança da sessão.

O menu **Ponto** fica oculto para usuários exclusivamente de Nutrição/Fisioterapia que não sejam coordenadores ou administradores. Isso é uma condição do menu: a rota não possui um bloqueio adicional específico para esses perfis.

Coordenadores e administradores também recebem o seletor **Visualizar como**, para consultar um profissional. Essa consulta não deve ser confundida com autorização para bater o ponto em nome dele.

### Como fazer

**Registrar a jornada**

1. Abra **Principal › Ponto**.
2. Confira a situação atual e a previsão de horário.
3. Clique em **Iniciar jornada**.
4. Quando disponíveis, use **Iniciar intervalo** e depois **Finalizar intervalo**.
5. Ao terminar, clique em **Encerrar jornada**.
6. No diálogo **Encerrar jornada?**, confira as informações e preencha **Observação (opcional)**, se necessário.
7. Confirme em **Encerrar agora** ou escolha **Cancelar**.

**Registrar fora do local identificado**

1. Acione a próxima etapa da jornada.
2. Se aparecer **Você está fora da Fortem**, leia o aviso.
3. Use **Registrar assim mesmo** para prosseguir ou **Cancelar** para desistir.
4. Se estiver encerrando a jornada, conclua também a confirmação de encerramento.

**Consultar outro profissional, quando autorizado**

1. Em **Visualizar como**, selecione um profissional.
2. Consulte os dados apresentados.
3. Escolha **Meu perfil** ou clique em **Voltar** para retornar à própria visualização.

**Alterar o consentimento de localização**

1. Localize a indicação **Localização**.
2. Use **Ativar** ou **Revogar**, conforme a situação.
3. Leia o termo apresentado antes de registrar sua decisão.

### Regras e validações

- A tela oferece a próxima ação do fluxo, e não quatro botões independentes.
- Ao concluir o dia, o botão fica desabilitado com **Jornada encerrada**.
- A confirmação informa que novas batidas só serão possíveis no dia seguinte.
- O intervalo pode ser pulado conforme a jornada cadastrada: a implementação considera a ausência de intervalo previsto ou uma carga de até quatro horas. Sem horário individual, utiliza a configuração de carga disponível.
- A localização depende do consentimento e da disponibilidade do dispositivo.
- A falta de GPS não impede necessariamente o registro: a própria interface distingue registro aceito sem localização de falha ao registrar.
- O aviso preventivo do botão considera distância superior a 300 metros do local conhecido mais próximo. Não se deve confundir esse aviso com a configuração administrativa dos locais.
- Os locais oficiais são FORTEM MATRIZ, ORLA e PISTA RAMIRO SOUTO. Dentro do raio de 300 metros de qualquer um deles o registro é normal; o alerta só deve aparecer fora do raio de todos. Não substitua esses locais por coordenadas informais.
- A observação de encerramento é opcional.
- A previsão depende dos horários configurados em **Admin Ponto**.

### Erros comuns

- **“Sem jornada prevista para hoje (verifique Admin Ponto).”** — não há previsão individual disponível para o dia.
- **“Registrado sem localização”** — o registro foi aceito; a descrição informa: **“Sua batida foi aceita, mas sem GPS — o coordenador será notificado.”**
- **“Registrado fora do local”** — o registro foi aceito fora da área identificada; não significa que houve falha.
- **“Não foi possível registrar”** — a operação falhou; leia a descrição retornada pelo sistema antes de tentar novamente.
- **“Sem próxima ação disponível”** — não existe uma etapa válida para registrar naquele estado.

### Perguntas frequentes

**1. Preciso escolher manualmente o tipo de batida?**  
Não. O botão principal apresenta a próxima etapa disponível.

**2. O ponto falha se o GPS estiver indisponível?**  
Não necessariamente. A aplicação prevê o registro aceito sem GPS, com aviso à coordenação.

**3. Posso cancelar a confirmação de saída?**  
Sim. Use **Cancelar** antes de confirmar **Encerrar agora**.

**4. Por que o intervalo não apareceu?**  
A interface pode encaminhar diretamente para o encerramento conforme a previsão individual ou a carga configurada.

**5. “Visualizar como” registra ponto para outra pessoa?**  
Não trate esse recurso dessa forma. Ele serve à consulta dos dados do profissional selecionado.

## Equipe Ponto (Principal › Equipe Ponto)

### Para que serve

Acompanhar a situação de ponto da equipe em uma visão de supervisão. A página reúne indicadores de coordenação, acompanhamento ao vivo e alertas de ponto.

É o ponto de partida para identificar jornadas que precisam de conferência, sem substituir o relatório detalhado ou o fechamento mensal.

### Quem acessa

O menu é exibido para coordenadores e administradores. A página também verifica essa autorização.

Além do perfil de gestão, é necessário estar autenticado na área da equipe e cumprir a verificação de segurança da sessão.

### Como fazer

**Acompanhar o expediente**

1. Abra **Principal › Equipe Ponto**.
2. Confira os indicadores no início da página.
3. Consulte a tabela de acompanhamento ao vivo.
4. Verifique o painel de alertas.
5. Para investigar datas, registros e divergências em detalhe, abra **Relatório Ponto**.

**Encaminhar uma conferência**

1. Identifique a jornada ou situação que exige revisão.
2. Compare o acompanhamento com a previsão do profissional.
3. Consulte **Relatório Ponto** antes de realizar um ajuste.
4. Se a origem estiver na previsão de trabalho, confira o cadastro em **Admin Ponto**.

### Regras e validações

- O acesso gerencial não é concedido apenas por conhecer o endereço da página.
- Indicadores, acompanhamento ao vivo e alertas são componentes distintos da mesma página.
- Um alerta é um sinal para conferência; não deve ser interpretado automaticamente como erro de registro.
- O acompanhamento operacional não equivale à aprovação do fechamento mensal.
- A manutenção de horários, locais e vínculos fica em **Admin Ponto**, não nesta página.

### Erros comuns

- **“Acesso restrito a coordenadores e administradores.”** — o perfil atual não possui autorização para abrir a supervisão.
- Se o menu não estiver disponível, confirme o perfil de acesso; não procure resolver a ausência cadastrando horários ou repetindo batidas.
- Falhas específicas das consultas dependem do retorno do serviço. Não existe uma mensagem única que possa ser prometida para toda indisponibilidade.

### Perguntas frequentes

**1. Esta é a tela para iniciar minha jornada?**  
Não. Use **Ponto**.

**2. Ver um alerta significa que devo corrigir o ponto imediatamente?**  
Não. Confira a jornada e o contexto antes de qualquer ajuste.

**3. Esta página aprova o mês?**  
Não. A aprovação é feita em **Fechamento Ponto**.

**4. Onde altero o horário previsto de um profissional?**  
Em **Admin Ponto › Horários**.

## Relatório Ponto (Principal › Relatório Ponto)

### Para que serve

Consultar jornadas, divergências e histórico de ponto da equipe, com filtros por período e profissional. A página também disponibiliza a consulta de banco de horas.

As abas principais são **Diário / Período**, **Mensal (histórico)** e **Banco de horas**.

### Quem acessa

Coordenadores e administradores. O menu e a página verificam esse acesso.

A área exige sessão autenticada de equipe e a verificação de segurança correspondente.

### Como fazer

**Consultar um período**

1. Abra **Principal › Relatório Ponto**.
2. Entre em **Diário / Período**.
3. Preencha **Início** e **Fim**.
4. Em **Profissional**, selecione uma pessoa ou **Todos**.
5. Ajuste **Status** para reduzir os resultados.
6. Expanda uma jornada para consultar seus detalhes.

**Consultar o histórico mensal**

1. Abra **Mensal (histórico)**.
2. Selecione **Mês**.
3. Escolha o **Profissional**.
4. Confira as jornadas e os indicadores do mês escolhido.

**Ajustar um registro quando a ação estiver disponível**

1. Localize a jornada e abra a ação de ajuste.
2. Escolha o evento a corrigir e informe o horário solicitado.
3. Preencha o motivo com pelo menos dez caracteres.
4. Revise os dados antes de salvar.
5. Consulte novamente a jornada para conferir o resultado.

**Consultar o banco de horas**

1. Abra **Banco de horas**.
2. Ajuste os filtros disponíveis.
3. Consulte o histórico antes de solicitar ou efetuar um lançamento administrativo.

### Regras e validações

- O filtro de profissional permite consultar **Todos** ou uma pessoa específica.
- A aba mensal é uma consulta histórica; não substitui a aprovação em **Fechamento Ponto**.
- O motivo de ajuste exige pelo menos dez caracteres após a remoção dos espaços nas extremidades.
- O ajuste exige horário, salvo quando a alteração de partida prevista pelo diálogo já satisfaz a condição.
- A criação de uma jornada inexistente depende de o diálogo ter sido aberto com essa possibilidade e com um profissional definido.
- A aprovação do fechamento bloqueia as jornadas daquele mês para edição.
- Exportações e consultas podem conter informações internas; utilize somente os dados necessários à conferência.

### Erros comuns

- **“Acesso restrito a coordenadores e administradores.”** — perfil sem autorização.
- **“Motivo obrigatório (mín. 10 caracteres)”** — detalhe melhor a justificativa.
- **“Informe o horário”** — falta o horário necessário ao ajuste.
- **“Jornada inexistente”** — a operação não encontrou jornada e não está habilitada para criá-la.
- **“Falha ao salvar”** — o ajuste não foi concluído; consulte a descrição apresentada.

### Perguntas frequentes

**1. Posso consultar todos os profissionais juntos?**  
Sim. Use **Profissional › Todos**.

**2. Qual é a diferença entre as duas primeiras abas?**  
**Diário / Período** trabalha com datas inicial e final; **Mensal (histórico)** organiza a consulta pelo mês escolhido.

**3. Uma justificativa curta é aceita?**  
Não. O ajuste exige no mínimo dez caracteres.

**4. Posso corrigir livremente um mês aprovado?**  
Não. A aprovação do fechamento bloqueia os registros do mês.

**5. O banco de horas é consultado nesta página?**  
Sim, pela aba **Banco de horas**.

## Fechamento Ponto (Principal › Fechamento Ponto)

### Para que serve

Gerar ou recalcular os fechamentos de ponto de um mês, conferir os resultados por profissional e aprovar o fechamento.

A aprovação é uma etapa de bloqueio: não é apenas uma marca visual de conferência.

### Quem acessa

Coordenadores e administradores. O item aparece no menu desses perfis e a página verifica a autorização.

### Como fazer

**Gerar um mês ainda sem fechamento**

1. Abra **Principal › Fechamento Ponto**.
2. Escolha **Mês**.
3. Se aparecer **Nenhum fechamento gerado para este mês ainda.**, clique em **Gerar agora**.
4. Aguarde a geração e confira as linhas apresentadas.

**Recalcular e conferir**

1. Selecione o mês correto.
2. Clique em **Recalcular mês**.
3. Confira os resultados por profissional.
4. Use **PDF**, quando necessário, para gerar o documento da linha.

**Aprovar o fechamento**

1. Revise os dados antes de aprovar.
2. Na linha do profissional, clique em **Aprovar**.
3. Leia a confirmação de bloqueio.
4. Use **Aprovar e bloquear** para concluir ou **Cancelar** para retornar.
5. Após a aprovação, a linha apresenta **Bloqueado**.

### Regras e validações

- O recálculo é executado para os professores do mês selecionado.
- Geração, exportação em PDF e aprovação são operações separadas.
- Durante o processamento, os botões correspondentes ficam indisponíveis para evitar repetição da ação.
- A aprovação bloqueia todas as jornadas daquele profissional no mês.
- O diálogo informa que a ação não pode ser desfeita.
- Uma linha já aprovada não continua oferecendo a mesma ação de aprovação.
- A ciência do colaborador é um registro distinto da aprovação realizada pela gestão.

### Erros comuns

- **“Nenhum fechamento gerado para este mês ainda.”** — estado vazio; utilize **Gerar agora**.
- **“Falha”** — ocorreu erro na geração ou no recálculo; a descrição traz o motivo retornado.
- **“Falha ao aprovar”** — a aprovação não foi concluída.
- **“Erro ao gerar PDF”** — o documento não foi gerado; confira a descrição da falha.
- **“Bloqueado”** — não é erro: identifica o fechamento aprovado.

### Perguntas frequentes

**1. Recalcular mês também aprova o fechamento?**  
Não. A aprovação exige uma ação separada.

**2. O que acontece depois de “Aprovar e bloquear”?**  
As jornadas do mês ficam bloqueadas para edição.

**3. Posso desfazer a aprovação por esta tela?**  
O fluxo apresentado informa que a ação não pode ser desfeita.

**4. O PDF substitui a aprovação?**  
Não. Exportar o documento não aprova o fechamento.

## Admin Ponto (Sistema › Admin Ponto)

### Para que serve

Manter os cadastros e parâmetros utilizados no controle de ponto. A tela reúne **Vínculos**, **Horários**, **Locais**, **Feriados**, **Férias / Folgas**, **Substituições**, **Atividades especiais**, **Acordos de intervalo**, **Banco de horas** e **Consentimentos LGPD**.

Este guia descreve a operação administrativa sem reproduzir informações remuneratórias.

### Quem acessa

Coordenadores e administradores. O menu e a página verificam esse acesso.

### Como fazer

**Conferir o enquadramento do colaborador**

1. Abra **Sistema › Admin Ponto › Vínculos**.
2. Abra o cadastro trabalhista do colaborador.
3. Confira **Tipo de vínculo**, **Carga horária semanal (horas)** e **Limite diário (horas)**.
4. Revise **Regime banco de horas**, **Elegível ao controle de ponto** e **Art. 62 CLT (cargo de confiança)**.
5. Registre somente alterações autorizadas e salve o cadastro.

**Cadastrar a previsão semanal**

1. Abra **Horários**.
2. Em **Funcionário**, selecione o colaborador.
3. Ajuste os dias, horários e intervalos apresentados.
4. Quando aplicável, confira a frequência dos sábados.
5. Salve e confira a previsão exibida em **Ponto**.

**Manter locais e afastamentos**

1. Em **Locais**, abra o cadastro de um local ou a criação de um novo.
2. Preencha **Nome**, **Latitude**, **Longitude**, **Raio de tolerância** e **Ativo**.
3. Em **Feriados**, informe **Data**, **Descrição** e **Tipo**.
4. Em **Férias / Folgas**, selecione **Funcionário**, **Início**, **Fim** e **Tipo**.
5. Acrescente **Observação (opcional)** quando necessário.

**Registrar substituições e atividades especiais**

1. Abra **Substituições** e o diálogo **Nova substituição**.
2. Selecione **Substituto** e **Substituído**, que precisam ser pessoas diferentes.
3. Informe **Data**, **Início**, **Fim** e **Motivo**.
4. Confira os demais campos administrativos antes de registrar.
5. Para eventos específicos, use **Atividades especiais** e **Nova atividade especial**.
6. Cadastre os participantes e a quantidade de horas correspondente.

**Manter acordos e consentimentos**

1. Em **Acordos de intervalo**, selecione **Colaborador** e **Tipo de acordo**.
2. Informe **Vigência início** e, se necessário, **Vigência fim**.
3. Anexe o **PDF do acordo**, quando utilizado.
4. Em **Consentimentos LGPD**, use **Colaboradores** para consultar a situação dos consentimentos.
5. Em **Versões do termo**, mantenha o texto e a versão do termo apresentado à equipe.

### Regras e validações

- O horário previsto depende do colaborador e do dia da semana.
- Um local precisa de nome e coordenadas numéricas válidas.
- Feriado exige data e descrição.
- Afastamento exige funcionário e período; o fim não pode ser anterior ao início.
- A substituição exige profissionais diferentes, duração positiva e motivo com pelo menos três caracteres.
- A atividade especial exige nome com pelo menos três caracteres.
- A inclusão de participante em atividade especial exige profissional e quantidade de horas maior que zero e de no máximo oito.
- O acordo de intervalo exige colaborador e vigência inicial.
- O anexo de acordo aceita somente PDF de até 10 MB.
- A política do banco de horas oferece **Sem expiração**, **3 meses**, **6 meses**, **12 meses** e **24 meses**.
- Uma nova versão do termo precisa de número de versão não repetido e texto preenchido.
- Consentimentos podem ser filtrados por **Aceito**, **Recusado**, **Pendente** e **Versão desatualizada**.

### Erros comuns

- **“Acesso restrito a coordenadores e administradores.”** — perfil sem autorização.
- **“Informe o nome do local.”** e **“Latitude/longitude inválidas.”** — corrija os campos do local.
- **“Não foi possível obter sua localização atual.”** — não foi possível capturar as coordenadas do dispositivo.
- **“Informe data e descrição”** — cadastro de feriado incompleto.
- **“Funcionário e período são obrigatórios”** ou **“Data final menor que inicial”** — revise o afastamento.
- **“Substituto deve ser diferente do substituído”**, **“Horário inválido”** ou **“Motivo obrigatório”** — revise a substituição.
- **“Selecione o participante”** ou **“Horas devem ser entre 0 e 8”** — revise o participante da atividade especial.
- **“Selecione o colaborador”**, **“Informe a vigência inicial”**, **“Apenas arquivos PDF são aceitos”** ou **“PDF deve ter no máximo 10MB”** — revise o acordo.
- **“Informe o número da versão.”** e **“Texto do termo não pode ficar vazio.”** — complete a versão do termo.

### Perguntas frequentes

**1. Onde configuro a previsão que aparece no Ponto?**  
Em **Horários**, selecionando o funcionário.

**2. Férias e feriados são o mesmo cadastro?**  
Não. Existem abas separadas para **Feriados** e **Férias / Folgas**.

**3. Posso anexar imagem ao acordo de intervalo?**  
Não nesse campo. A validação aceita PDF de até 10 MB.

**4. Posso cadastrar a mesma pessoa como substituto e substituído?**  
Não. A validação impede essa combinação.

**5. Onde verifico quem precisa atualizar o consentimento?**  
Em **Consentimentos LGPD › Colaboradores**, usando **Versão desatualizada**.
