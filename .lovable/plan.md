# Promoção do Semestral da /corrida: "feche 6 meses e o 7º é cortesia"

Nada foi alterado. Abaixo: o que existe hoje (conferido no código e no banco), a proposta e as decisões que dependem do dono.

## 1. O que existe hoje (conferido)

- **Preço do Semestral (catálogo, 6 meses):** Prospect e Sem Plano R$ 1.080; Start e Start+ R$ 960; Power R$ 900; Pro R$ 840. Não existe "Corrida - Max" no catálogo, apesar de o site aceitar esse nível.
- **Venda pelo site:** `corrida-criar-pedido` cria aluno, plano, contrato, documentos e venda. A data final é "hoje + 6 meses", gravada em `planos.data_fim`, `planos.proxima_renovacao` e `contratos.data_fim`. Semestral nasce sem renovação automática, no cartão em até 6x ou Pix à vista.
- **Cobrança:** cartão (`corrida-cobrar-pedido`) e Pix (`corrida-criar-pix`) leem só `vendas.valor_final` e `vendas.parcelas`. Depois de aprovado, os dois passam por `_shared/corrida-pagamento-aprovado.ts` (vaga NB, ativa contrato, encerra link, dispara e-mail).
- **Fim do plano:** `fn_desativar_planos_vencidos` encerra pelo `data_fim`. Ou seja, estender `data_fim` é o que de fato dá o 7º mês.
- **Resumo, e-mail e link de pagamento:** os três mostram as linhas do resumo do pedido; linha com valor zero já aparece como "Cortesia". O aviso interno da venda da corrida sai do próprio `corrida-enviar-confirmacao-email` (`notificar-venda-paga` pula a corrida de propósito).
- **Contrato (modelos "Parcelado no Cartão", v2):** usa "período contratual de %VIGENCIA_TEXTO%" e "renovado por igual período"; a multa de 15% cita "6 (seis) ou 12 (doze) meses".
- **Histórico:** nenhuma venda semestral foi feita pelo site até hoje (as 6 vendas do site são anuais). Há 7 planos de corrida de 6 meses ativos, todos vendidos pela equipe.
- **Campanha NB 50%:** linha `cortesia_nb` com validade 30/11/2026 e 1 de 10 vagas usadas. No configurador ela já some sozinha pela data. **Na FAQ ela continua aparecendo** (a pergunta só confere se o valor é maior que zero, não a data) e ainda diz "válidas até 30/11".

### Achado fora do pedido (importante)
`corrida-criar-pedido` usa o **total enviado pelo navegador** (`pedidoResumo.total`) como valor da venda, sem recalcular no servidor. Alguém mal-intencionado poderia criar um pedido com valor menor. Não faz parte desta promoção, mas recomendo corrigir em tarefa separada (ver pergunta P9).

## 2. Proposta

### 2.1 Regra
- Vale só para o período **Semestral** da /corrida. Mensal e Anual não mudam.
- O valor cobrado continua o do catálogo de 6 meses (ex.: R$ 1.080 no Prospect), em Pix à vista ou cartão em até 6x. Nada muda em valor, parcelas ou cobrança.
- A vigência passa a ser de 7 meses: `planos.data_fim`, `planos.proxima_renovacao` e `contratos.data_fim` = início + 7 meses. `duracao_meses` continua 6 e `vigencia_tipo` continua "semestral" (o preço mensal exibido, relatórios e ticket médio continuam calculados sobre 6 meses pagos).
- A decisão é do **servidor**, no momento em que o pedido é criado; o navegador só exibe. O bônus fica registrado na venda (`observacoes`: `bonus_semestral: true`, meses de bônus e data final) e nas observações do contrato.

### 2.2 Onde ligar/desligar a promoção
Uma linha nova em `corrida_campanha_itens` (tipo `bonus_semestral`), reaproveitando os campos que já existem: `ativo`, `valido_ate`, `vagas_totais`, `vagas_utilizadas`. Com isso a equipe controla validade e vagas sem mexer em código, do mesmo jeito que fazia com a NB.
- Se houver limite de vagas: função própria e atômica para consumir a vaga (cópia do padrão de `fn_corrida_consumir_vaga_nb`), chamada só com pagamento aprovado, em `corrida-pagamento-aprovado.ts`.
- Se a vaga acabar entre o pedido e o pagamento: recomendo **honrar o bônus** (o contrato aceito já diz 7 meses) e registrar um aviso para a equipe.

### 2.3 Arquivos e tabelas

| Onde | Mudança |
|---|---|
| Migração | Linha `bonus_semestral` em `corrida_campanha_itens`; função de consumo de vaga (só servidor); conferir antes se a tabela restringe os valores de `tipo` |
| `supabase/functions/_shared/` (novo módulo puro) | Cálculo da vigência da corrida (meses pagos, meses de bônus, data final) e "promoção disponível?"; usado pelo pedido e testado |
| `corrida-criar-pedido` | Consulta a promoção; se Semestral e disponível, grava data final com +1 mês, marca o bônus na venda/contrato e preenche o texto do contrato; devolve o bônus na resposta. Corrige também o nome da venda, que hoje grava "(anual)" para semestral |
| `_shared/corrida-pagamento-aprovado.ts` | Consome a vaga do bônus (se houver limite) |
| `corrida-enviar-confirmacao-email` | Linha "Vigência: dd/mm/aaaa a dd/mm/aaaa (6 meses + 7º mês de cortesia)" no e-mail do aluno e no aviso interno, lida do contrato (não do navegador) |
| `validar-link-pagamento` | Mostra a mesma linha de cortesia no resumo do link, lida da venda |
| `src/lib/corridaPreco.ts` | Linha "7º mês de cortesia" (valor zero) no resumo quando Semestral e promoção disponível |
| `CorridaConfigurator.tsx` | Selo "+1 mês de cortesia" no botão Semestral e, no cartão de preço, "6 meses + 1 de cortesia · até dd/mm/aaaa"; some sozinho quando a promoção acabar |
| `PagamentoStep.tsx` | Mesma linha no resumo final (vem do resumo) |
| `CorridaFaqSection.tsx` | Ver item 2.5 |
| `NbCortesiaBanner.tsx` | Passa a ler a promoção: fora da validade/sem vagas, volta a um texto neutro (definir com o dono, P8) |
| Ficha do aluno / Portal | Nenhuma mudança: já mostram a data final gravada |

### 2.4 Contrato
Recomendação: o contrato continua dizendo **6 (seis) meses** de período contratado e ganha um parágrafo de condição promocional: "Como condição promocional, a CONTRATADA concede 1 (um) mês adicional de cortesia, sem custo, ao final do período, encerrando-se a prestação em dd/mm/aaaa. O mês de cortesia não tem valor financeiro, não gera restituição e não entra no cálculo de multa." Assim a multa de 15% e a cláusula de renovação "por igual período" continuam valendo sobre os 6 meses pagos.
Forma: nova versão (v3) dos dois modelos "Parcelado no Cartão" com um campo `%CONDICAO_PROMOCIONAL%` (vazio quando não há promoção), desativando a v2 antes de inserir a v3. Contratos já aceitos não mudam.

### 2.5 FAQ e campanha NB antiga
- **FAQ:** remover a pergunta da NB 50% (e a consulta ao banco que ela faz) e incluir "Como funciona o 7º mês de cortesia?", exibida só enquanto a promoção estiver disponível. A resposta sobre cancelamento hoje cita só "planos anuais", mas o contrato cobra multa também no semestral: proponho ajustar o texto (P7).
- **Configurador:** nada a fazer; a oferta da NB já some pela data. Manter o código, porque a linha `cortesia_nb` também dá o valor da cláusula de provas e a regra de vagas.
- **Banco:** não apagar a linha `cortesia_nb` nem `fn_corrida_consumir_vaga_nb`. Vendas já feitas guardam o próprio resumo e não dependem da tela.
- **Painel interno "Vagas NB" (Inscrições da Corrida):** manter como histórico com a etiqueta "Campanha encerrada" e sem edição; ao lado, um cartão igual para as vagas do bônus semestral (se houver limite).

### 2.6 Testes
- Resumo: Semestral com promoção mostra a linha de cortesia e o total não muda; Mensal/Anual nunca mostram; promoção vencida ou sem vagas não mostra.
- Vigência: Semestral com promoção = início + 7 meses; sem promoção = + 6; Anual = + 12; viradas de mês (ex.: 31/08).
- Vaga: consumo atômico, não passa do limite, só com pagamento aprovado (banco local de teste).
- Contrato gerado contém o parágrafo só quando há bônus.
- Nada escrito no banco da nuvem nos testes; sem cobrança real.

### 2.7 Ordem de execução (após aprovação)
1. Conferências que faltam (somente leitura): restrição de `tipo` em `corrida_campanha_itens`; como nascem as cobranças do contrato parcelado da corrida e se alguma data depende de `data_fim`; como `fn_calcular_rescisao` e `fn_recovery_mensal` tratam a corrida.
2. Migração (linha da promoção, função de vaga, modelos v3).
3. Servidor (pedido, pós-pagamento, e-mail, link) e implantação.
4. Telas (resumo, configurador, FAQ, banner, painel interno).
5. Testes, verificação no banco e relatório.

## 3. Riscos

- **Loja:** não é tocada. Ela compartilha com a corrida só o limite de acessos, o Pix e o webhook, e nenhum deles muda.
- **Links de pagamento:** o link cobra uma venda já criada, então herda o bônus decidido na criação do pedido, mesmo se pago depois do fim da promoção (P5).
- **Renovação:** Semestral do site não renova sozinho; o plano encerra na data final (agora no 7º mês). A renovação antecipada feita pela equipe já usa a data final, então continua correta. A próxima compra pelo site só ganha o bônus se a promoção ainda valer.
- **Cancelamento/rescisão:** se o cálculo usar a data final, o mês grátis entraria como "período não utilizado" e aumentaria a devolução. Será conferido no passo 1 e tratado para o mês de cortesia não gerar valor.
- **Recovery mensal da Corrida:** o aluno recebe um ciclo a mais de créditos no 7º mês (custo da cortesia). Confirmar se é o desejado (P6).
- **Previsibilidade financeira:** receita e parcelas não mudam; muda só a data em que o aluno sai da base ou renova (um mês depois). Relatórios por duração continuam em 6 meses.
- **Aluno com plano de treino (Start a Pro):** o preço da corrida depende de ele ter o plano base; o 7º mês pode ultrapassar o fim do plano base (P3).
- **Venda pela equipe (balcão):** hoje usa outro caminho (`fn_criar_contrato_tradicional`), que não receberia o bônus automaticamente (P4).

## 4. Decisões do dono

- **P1. Validade:** até que data a promoção vale? (ou sem data, até desligar manualmente)
- **P2. Vagas:** o banner diz "Vagas limitadas". Quantas? Ou sem limite numérico (e tiramos a frase)?
- **P3. Quem ganha:** todos os Semestrais (Prospect, Sem Plano, Start, Start+, Power, Pro) ou só Prospect/Sem Plano? "Max" não existe no catálogo da corrida: criar ou tirar do site?
- **P4. Balcão:** a venda de Corrida Semestral feita pela equipe também ganha o 7º mês? (recomendo sim, numa segunda etapa, para não haver duas regras)
- **P5. Pedido não pago:** o bônus vale se o pedido foi criado na promoção e pago depois? Recomendo sim, com prazo (ex.: 7 dias).
- **P6. 7º mês completo:** inclui tudo o que o plano dá (treinos, Recovery mensal)? Recomendo sim.
- **P7. Cancelamento:** confirma que o mês de cortesia não gera devolução nem entra na multa, e que posso ajustar o texto da FAQ para citar semestral e anual?
- **P8. Contrato e banner:** aprova o parágrafo do item 2.4 (ou envia o texto do jurídico)? E qual texto o banner mostra quando a promoção acabar?
- **P9. Segurança do valor do pedido:** autoriza uma tarefa separada para o servidor recalcular o total do pedido da /corrida em vez de confiar no navegador?
- **P10. Alunos atuais:** os 7 alunos com Corrida de 6 meses já ativa ganham algo? Recomendo não (promoção só para novas vendas).

## Ideias opcionais
- Coluna própria `contratos.meses_bonus` para relatórios, em vez de guardar o bônus só nas observações.
- Aviso automático à equipe 30 dias antes do fim do 7º mês para oferecer a renovação.
