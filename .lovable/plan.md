# Suporte da equipe: base de conhecimento com passo a passo

## Objetivo
Fazer o Suporte ensinar a usar o Fortem Gestão: cada item do menu lateral ganha passo a passo, regras, erros comuns e perguntas frequentes, sempre tirados do código das telas. Nada muda no chat, no limite diário, nas permissões nem no banco.

## Situação atual (conferida)
- `docs/suporte/` tem 5 arquivos, 16 mil caracteres (cerca de 5 mil tokens). Quase tudo é "onde fica e quem acessa".
- O menu tem 57 itens. O teste de cobertura exige que o título de cada um apareça na base.
- A base inteira vai em toda mensagem, em bloco separado com cache; o histórico enviado é de até 20 mensagens e a resposta tem teto de 900 tokens.
- O prompt já manda responder só pela base e dizer quando o passo a passo não existe. Ele não muda.

## Formato de cada tela
Título com o caminho do menu, depois sempre na mesma ordem: Para que serve · Quem acessa · Como fazer (tarefas numeradas, com nomes de botões, abas e campos entre aspas) · Regras e validações · Erros comuns · Perguntas frequentes (3 a 5) · A confirmar (só quando houver). Telas pouco usadas recebem versão curta (para que serve, quem acessa, 1 ou 2 tarefas).

## Arquivos e o que cada um cobre
| Arquivo | Telas | Tarefas principais |
|---|---|---|
| 01-visao-geral | menu, cargos, entrada, 2FA, app da equipe, busca do topo, Suporte | entrar, instalar o app, item que não aparece |
| 02-ponto | Ponto, Equipe Ponto, Relatório Ponto, Fechamento Ponto, Admin Ponto | bater ponto, alerta de local, ajustar registro, fechar o mês |
| 03-dashboard-notificar | Dashboard, Notificar, Comissionamentos (só o que a tela é), Sugestões | visão por professor, enviar e ler avisos, ativar avisos no aparelho |
| 04-agenda-servicos | Agenda de Serviços | cadastrar horários livres e fixos, agendar, remarcar, cancelar, exceções, visível no portal |
| 05-agenda-treinos-presencas | Agenda de Treinos, Presenças | agendar e remarcar aula, marcar presença e falta, reposição |
| 06-calendario-equipe | Calendário da Equipe | criar evento, participantes, filtros "Equipe toda" e "Só os meus", sincronizar com Google/iPhone |
| 07-cadastros | Leads, Prospects, Alunos Ativos, Inativos, Clientes Avulsos, Alunos Perdidos, Carteira Consultor, Anexos Jurídicos | cadastrar aluno e prospect, importar planilha, filtrar, excluir, converter prospect |
| 08-ficha-do-aluno | abas Resumo, Pipeline, Clube FORTEM, Frequência, Registros, Facial | editar dados, licença, notas internas, rosto e consentimento, situação do app do aluno |
| 09-planos-e-contratos | aba Plano & Financeiro, Contratos, Propostas de contratos, Templates de Contratos | lançar venda de plano, renovar, enviar contrato para aceite, assinatura presencial, cancelar, Semestral |
| 10-cobranca | cobrança na ficha, Receitas, Cartões de Crédito, Pagamentos Pix | cobrar por Pix e cartão, link de pagamento, baixa manual, estorno |
| 11-creditos-e-servicos | créditos de treino e de serviços, Recovery, Avaliação Funcional | conferir saldo, agendar serviço pela ficha, compra avulsa |
| 12-treinos-e-prescricao | aba Treinos, Banco de Treinos, Banco de Exercícios, Meus Treinos, Arquivos Metodológicos, Carteira de Alunos | prescrever, usar modelo, trocar treino, tarefas técnicas |
| 13-avaliacoes | Relatórios (Técnico), Avaliações, Config. Mapa Corporal | criar, finalizar e comparar avaliações |
| 14-comercial | Pipeline, Disparo de Mensagens, WhatsApp, Inscrições Corrida, Festa 10 anos, Promoções 10 anos, Fotos do site, Fotos de Eventos | mover etapa, disparo, inscrições da corrida |
| 15-loja-e-clube | Loja, Clube FORTEM, Parceiros, Painel Parceiro | vender produto no balcão, pedidos, pontos e resgates |
| 16-financeiro-gestao | Previsibilidade, Conciliação Bancária, LTV de Alunos, Despesas (sem folha), Adquirente | lançar despesa, conciliar; versão curta nas demais |
| 17-analise-e-sistema | Relatórios (Análise, com Vencimentos), Administração, Notificações por Email, Push da equipe, Configurações › Portal, Base de Conhecimento | filtros e exportação, criar usuário e cargo, redefinir 2FA, contas sem vínculo |
| 18-portal-do-aluno | portal visto pela equipe | primeiro acesso, Meu Plano, agenda, treinos, pagamentos, calendário no celular, Avaliação Funcional, avisos |

Os 4 arquivos antigos (02 a 05) são substituídos por estes; o conteúdo correto deles é reaproveitado.

## Exemplo completo, no formato final (conferido no código)
```text
## Alunos Ativos (Cadastros › Alunos Ativos)

Para que serve: lista dos alunos com plano vigente, com status, plano, frequência, professor, início e final do plano, última avaliação funcional e serviços. Clicar em um aluno abre a ficha.

Quem acessa: toda a equipe vê a lista. Só coordenador e admin veem os botões "Novo Aluno", "Importar CSV / Excel" e "Excluir selecionados".

Como cadastrar um aluno
1. Abra Cadastros › Alunos Ativos e clique em "Novo Aluno" (canto superior direito).
2. Na janela "Cadastrar Novo Aluno", preencha "Nome" (obrigatório). "Email", "Telefone" e "Data de Nascimento" são opcionais.
3. Escolha "Status" (Ativo, Licença ou Encerrado) e "Frequência Semanal" (1x a 4x por semana ou Livre). O formulário abre em Ativo e 3x.
4. Escolha "Professor Responsável" e "Consultor Responsável". Sem professor escolhido, o responsável passa a ser quem está cadastrando.
5. Em "Plano", escolha o plano, se já houver. Aparecem "Valor do Plano (R$)" e "Aluno desde", e um quadro com Vigência, Data Final e Serviços inclusos. No Power e no Pro, escolha o tipo de consulta.
6. Em "Origem do lead", diga como a pessoa conheceu a FORTEM. Se for "Indicação", aparece "Indicado por": busque o indicador por nome ou telefone (mínimo 3 letras).
7. "Observações" é uma nota interna: o aluno não vê.
8. Clique em "Cadastrar". Aparece "Aluno cadastrado com sucesso!" e a lista atualiza.

Como importar vários alunos de uma planilha
1. Clique em "Importar CSV / Excel".
2. Baixe o modelo em "Baixar modelo CSV" ou "Baixar modelo XLSX" e preencha. Só a coluna nome é obrigatória.
3. Envie o arquivo, confira as linhas e clique em "Importar N alunos".

Como excluir cadastros
1. Marque as caixas à esquerda dos nomes.
2. Clique em "Excluir selecionados" e confirme.

Regras e validações
- Nome precisa de pelo menos 2 letras. Email, se preenchido, precisa ser válido.
- Cadastro sem plano entra no Pipeline na etapa "Novo lead".
- Vigência no cadastro: Start, VIP, Gympass/Wellhub e Total Pass, 1 mês; Start+, Power e Pro, 12 meses.
- Na importação, e-mail ou telefone repetido gera só aviso; o botão de importar fica desabilitado enquanto não houver linha válida.
- "Recalcular status" revisa quem deve ser reativado, inativado, ir para renovação ou para risco.

Erros comuns
- "Informe quem indicou (campo Indicado por)": a origem é Indicação e falta escolher o indicador.
- "Aluno cadastrado, mas as observações não foram salvas" ou "... a indicação não foi registrada": o cadastro foi feito; abra a ficha e complete o que faltou.
- "Não foi possível excluir: há registros vinculados (planos, pagamentos, agenda). Considere encerrar o cadastro.": aluno com histórico não é apagado; encerre o cadastro.
- "Planilha vazia ou sem linhas de dados.": o arquivo só tem o cabeçalho.

Perguntas frequentes
- Não vejo o botão "Novo Aluno". Ele aparece só para coordenador e admin.
- Preciso informar o plano no cadastro? Não. Sem plano, o cadastro vai para o Pipeline como "Novo lead".
- Posso trocar quem indicou depois? Sim, em Clube FORTEM › Indicações.
- Cadastrei em dobro. Peça a um coordenador ou admin para excluir o repetido, se ele não tiver histórico.

A confirmar
- O formulário ainda oferece o plano "Max", que foi descontinuado.
- O plano escolhido aqui é criado sem venda e sem contrato; a venda completa fica em Plano & Financeiro (ver "Planos e contratos").
```

## Tamanho e custo
- Tamanho previsto: 130 a 150 mil caracteres, cerca de 40 a 45 mil tokens (hoje, cerca de 5 mil). Teto proposto: 180 mil caracteres, travado por teste.
- Custo da base por mensagem, pela tabela pública do modelo usado (entrada US$ 3 por milhão de tokens; leitura de cache 10%; gravação de cache 125%). Confirmo a tabela vigente antes de fechar.

| Situação | Hoje | Depois |
|---|---|---|
| Mensagem dentro de 5 min da anterior (cache lido) | US$ 0,0015 | cerca de US$ 0,013 |
| Primeira mensagem após 5 min sem uso (cache gravado) | US$ 0,019 | cerca de US$ 0,16 |
| Conversa de 5 mensagens seguidas, com respostas | cerca de US$ 0,09 | cerca de US$ 0,29 |

- O cache vale para toda a equipe, pois a base é igual para todos. O custo que pesa é a primeira pergunta depois de uma pausa.
- No pior caso (40 mensagens de uma pessoa, todas espaçadas), cerca de US$ 6,50 por dia; o uso normal fica bem abaixo.
- A resposta pode demorar um pouco mais na primeira pergunta após uma pausa.

## Itens que ficam como "a confirmar" ou de fora
A confirmar (já identificados; outros entram conforme eu ler cada tela, e eu devolvo a lista final):
- plano "Max" ainda oferecido no cadastro de aluno, e o plano criado ali sem venda nem contrato;
- consultas de Power e Pro no cadastro de aluno diante das regras dos planos 2027;
- prazos e horários de rotinas automáticas (renovação, encerramento de plano vencido, avisos), quando a tela não os mostra;
- tempo de confirmação do Pix, recusas do cartão, conexão do WhatsApp e leitor facial da porta, que dependem de serviços externos;
- entrega de avisos no celular, que depende do aparelho;
- "estagiária": não existe cargo próprio no sistema;
- 7º mês na venda de balcão do Semestral (ainda não implementado) e base da multa de rescisão do Semestral (cálculo ainda usa 12 meses).

De fora, por regra: dados de pessoas, valores e regras de comissão, folha de pagamento, taxas da adquirente, chaves, nomes de tabelas e funções.

## Como vou trabalhar e verificar
1. Ler cada tela e seus diálogos (rota, botões, campos, validações, mensagens) e as regras de cada área; escrever só o que o código confirma.
2. Começar pelas áreas do dia a dia (arquivos 02, 04 a 12 e 18), depois as demais.
3. Regerar a base com o script e rodar testes, tipos e lint.
4. Conferência por amostragem: para 2 tarefas de cada arquivo, reler o texto contra o código.
5. Fazer 5 perguntas reais ao Suporte, se o ambiente permitir chamar a função; senão, digo que não testei.

## Detalhes técnicos
- Alterados: `docs/suporte/*.md` (18 arquivos), `supabase/functions/suporte-equipe-chat/base.gerada.ts` (regerado) e reimplantação da função `suporte-equipe-chat`.
- `src/test/suporteEquipeBase.test.ts`: mantém os 3 testes e ganha 2: teto de 180 mil caracteres, e toda tela do menu com as seções "Para que serve" e "Quem acessa".
- `src/components/suporte/AGENTS.md`: regra do formato por tela e do teto de tamanho. `roadmap.md`: baixa da pendência.
- Sem mudança em `prompt.ts`, `fluxo.ts`, banco, portal do aluno ou `assistant-chat`.

## Ideias opcionais (não incluídas)
- Cache de 1 hora em vez de 5 minutos: a gravação custa mais, mas as pausas curtas deixam de pagar gravação.
- Registrar os tokens usados em cada resposta para medir o custo real.
