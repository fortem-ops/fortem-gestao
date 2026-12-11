# Financeiro gestao

## Previsibilidade (Financeiro › Previsibilidade)

### Para que serve
Consultar entradas previstas, calendário, recebíveis e risco.

### Quem acessa
Admin/coordenação.

### Como fazer
1. Abra “Previsibilidade”.
2. Em “Visão geral”, consulte “A receber este mês”, “Próximos 30 dias”, “Próximos 60 dias”, “Próximos 90 dias”, “Total (1 ano)” e “Em atraso”.
3. Abra os indicadores interativos para conferir composição.
4. Ative “Projeção de vendas” apenas para incluir a estimativa adicional.
5. Consulte “Dias úteis”.
6. Em “Calendário”, navegue entre meses.
7. Em “Recebíveis”, confira os itens.
8. Use “Risco” para analisar exposição. Não há confirmação de pagamento a executar nessa consulta.

### Regras e validações
Mensal cobre 12 meses. Projeção é opcional. Mês usa recebimento previsto; janelas de dias usam vencimento. Indicadores se sobrepõem, não somar 30/60/90. Previsão não é saldo bancário.

### Erros comuns
Separe projeção de contratado e vencimento de recebimento.

### Perguntas frequentes
- Projeção obrigatória? Não.
- Somo janelas? Não.
- Investigo total? Abra composição/recebíveis.
## Conciliação Bancária (Financeiro › Conciliação Bancária)

### Para que serve
Vincular movimentos a recebimentos/despesas, sem repetir transação.

### Quem acessa
Admin/coordenação autorizados.

### Como fazer
1. Localize o movimento e confira sentido, data, descrição e valor.
2. Abra o vínculo disponível.
3. Para saída, confira “Conciliar saída de … em …”.
4. Escolha “Despesa existente”, “Várias despesas (soma)” ou “Nova despesa”.
5. Em existente sem diferença, conclua em “Conciliar”.
6. Com diferença no ramo individual, o botão é “Ajustar valor e conciliar”; leia o valor anterior e o valor bancário antes de confirmar.
7. No ramo de soma, use “Associar à soma”.
8. Em “Nova despesa”, preencha categoria e descrição e use “Criar despesa e conciliar”.
9. Para reversão elegível de saída, use “Desfazer”.

### Regras e validações
Individual pode ajustar valor da despesa após aviso; anterior preservado para reversão. Soma não ajusta itens. Despesa já conciliada tem tratamento próprio. Desfazer vínculo não desfaz pagamento.

### Erros comuns
Não vincule só por valor ou duplique despesa existente; leia ajuste antes de confirmar.

### Perguntas frequentes
- Movimenta dinheiro? Não.
- Valor pode mudar? No ramo com ajuste.
- Desfazer altera banco? Não.
## Várias despesas (soma) (Financeiro › Conciliação Bancária)

### Para que serve
Associar saída a despesas menos créditos de devolução.

### Quem acessa
Admin/coordenação autorizados.

### Como fazer
1. Abra a saída e “Várias despesas (soma)”.
2. Use “Buscar por descrição, conta ou forma (ex.: C6)”.
3. Selecione os itens componentes.
4. Inclua créditos de devolução quando aplicáveis e confira descrição e valor.
5. Revise soma, créditos e “Diferença”.
6. Quando o fechamento estiver válido, clique em “Associar à soma”.
7. Aguarde “Saída ligada às despesas selecionadas”.

### Regras e validações
Soma deve fechar na tolerância; botão bloqueia diferença, poucos itens ou créditos inválidos. Não ajusta cada despesa. Crédito financeiro não é serviço de aluno.

### Erros comuns
Não selecione fatura e mesmas compras duplicadas; revise composição.

### Perguntas frequentes
- Uma saída/múltiplos itens? Sim.
- Ajusta individuais? Não.
- Devoluções entram? Pelos créditos do diálogo.
## LTV de Alunos (Financeiro › LTV de Alunos)

### Para que serve
Consultar histórico consolidado, evolução e coortes.

### Quem acessa
Admin/coordenação; demais: “Acesso restrito a Admin/Coordenador.”.

### Como fazer
1. Abra “LTV de Alunos” e leia o aviso da origem histórica.
2. Consulte “LTV médio por cliente”, “Receita histórica total”, “Clientes únicos” e “Ticket médio anual”.
3. Observe “Evolução da receita por ano”.
4. Consulte “Coortes por ano de entrada”.
5. Use “Buscar por nome” para restringir a relação.
6. Leia “Ainda ativos” considerando a indicação de vínculos exibida.
7. Para totais oficiais, abra “Receitas”.

### Regras e validações
Histórico anterior 2019–2026; lista até 50. Busca restringe lista, não assumir todos KPIs recalculados. Ticket é média cliente-ano. Não é previsão ou receita oficial atual.

### Erros comuns
Não use para fechar mês nem trate 50 linhas como universo.

### Perguntas frequentes
- Só atuais? Não.
- Busca muda tudo? Não presumir.
- Receita oficial? Receitas.
## Despesas (Financeiro › Despesas)

### Para que serve
Lançar despesas operacionais e acompanhar vencimento/pagamento.

### Quem acessa
Admin/coordenação autorizados.

### Como fazer
1. Em “Lançamentos”, selecione o período e “Por vencimento” ou “Por pagamento”; use a busca e os filtros.
2. Clique em “Nova Despesa”.
3. Preencha “Fornecedor (opcional)”, “Categoria”, “Subcategoria” quando aplicável, “Descrição”, “Valor (R$)”, “Tipo” e “Data de vencimento”.
4. Revise “Status”, “Forma de pagamento”, “Conta”, “Valor pago (R$, opcional)” e “Data de pagamento (opcional)”.
5. Marque “Conciliado” só após conferência e clique em “Salvar”.
6. Impostos (só admin): “Lançar Impostos”, envie os PDFs das guias (DAS, DARF de INSS, FGTS Digital, ICMS), confira e use “Só lançar” ou “Lançar e programar no Inter”; depois aprove no Inter Empresas. Se já houver o lançamento pendente do imposto no mês, ele é atualizado.

### Regras e validações
Categoria/descrição/vencimento obrigatórios; subcategoria quando exigida. Valor positivo; pago válido não negativo. Categorias antigas ficam no histórico. Pendente agendada não recebe data de pagamento antecipada.

### Erros comuns
Confira filtro vencimento/pagamento e subcategoria; não duplique para corrigir.

### Perguntas frequentes
- Fornecedor obrigatório? Opcional na tela.
- Previsto/pago distintos? Sim.
- Conciliado é enviado? Não.
## Repetir lançamento e Dar baixa (Financeiro › Despesas)

### Para que serve
Repetir despesas e registrar pagamentos reais, individuais/lote.

### Quem acessa
Admin/coordenação autorizados.

### Como fazer
1. Em “Nova Despesa”, preencha a primeira ocorrência.
2. Marque “Repetir lançamento”.
3. Informe “Quantidade de vezes”, “Intervalo” e unidade “Dias” ou “Meses”.
4. Confira a primeira parcela e clique em “Salvar”.
5. Para pagamento individual, abra “Dar baixa”, informe “Data de pagamento”, “Valor pago”, “Forma de pagamento” e “Conta”.
6. Clique em “Confirmar pagamento”.
7. Para lote, selecione itens, use “Dar baixa”, confira “Dar baixa em lote”, data, “Forma” e “Conta”.
8. Conclua em “Confirmar baixa”.
9. Ao editar série, escolha “Só esta” ou “Esta e as futuras pendentes”.

### Regras e validações
2–120 ocorrências, intervalo inteiro ≥1. Futuras nascem pendentes. Alterar futuras não muda datas/status individuais nem pagas. Baixa exige data/valor válido; lote pode falhar parcialmente e não transfere.

### Erros comuns
Revise resultado parcial antes de repetir lote; não marque futuras como pagas.

### Perguntas frequentes
- Futuras pagas? Não.
- Edita já pagas? Não.
- Mantém forma/conta? Opção “Manter atual”.
## Categorias e Fornecedores (Financeiro › Despesas)

### Para que serve
Manter classificação e fornecedores operacionais.

### Quem acessa
Admin/coordenação autorizados.

### Como fazer
1. Em “Categorias”, localize a central e abra inclusão ou “Editar subcategoria”.
2. Preencha “Nome”, “Tipo” e “Ordem”, quando necessário.
3. Clique em “Salvar”.
4. Em “Fornecedores”, use busca ou “Novo fornecedor”.
5. Preencha os dados necessários no ambiente autorizado.
6. Revise “Categoria padrão”, “Ativo” e “Observação”.
7. Clique em “Salvar”.
8. Antes de enviar pagamento, verifique aptidão do meio de recebimento sem reproduzir dados em documentação.

### Regras e validações
Ordem inteira quando preenchida; atuais usam centrais/subcategorias. Antigas preservam histórico. Padrão facilita, exige conferência; fornecedor não cria despesa/transferência.

### Erros comuns
Busque antes de duplicar; confira pendências antes de desativar e aptidão antes de pagar.

### Perguntas frequentes
- Antigas aparecem? Histórico.
- Fornecedor cria despesa? Não.
- Ordena subcategoria? “Ordem” inteira.
## Importar Fatura de Cartão (Financeiro › Despesas)

### Para que serve
Ler/classificar fatura antes de lançar despesas.

### Quem acessa
Admin/coordenação autorizados.

### Como fazer
1. Clique em “Importar Fatura de Cartão”.
2. Em “Importar fatura de cartão”, forneça o PDF pelo mecanismo apresentado.
3. Se protegido, informe a senha e clique em “Abrir”.
4. Selecione o cartão; use “Novo” se for necessário criar a referência apropriada.
5. Confira itens, parcelas, datas, valores e categorias.
6. Se pertinente, use “Lembrar esta categoria para” para classificar ocorrências futuras pelo trecho indicado.
7. Use “Lançar” por item ou “Lançar todos (N)”. Exige categoria e vencimento; itens já lançados e operações em curso bloqueiam nova tentativa.
8. Use “← Trocar PDF” para reiniciar a seleção ou “Fechar” para encerrar.
9. Para saída agregada da fatura, utilize “Várias despesas (soma)”.

### Regras e validações
Reconhecimento não é infalível. Proteção de reimportação não dispensa revisão. Confira parcelas. Importação não paga/concili­a; regra de categoria deve usar trecho adequado.

### Erros comuns
Não lance manualmente o mesmo item nem concilie saída duas vezes.

### Perguntas frequentes
- Importar paga? Não.
- Reimporta duplica? Há proteção, revise.
- Saída agregada? “Várias despesas (soma)”.
## Adquirente (Financeiro › Adquirente)

### Para que serve
Manter adquirentes, bandeiras e prazos operacionais.

### Quem acessa
Admin/coordenação autorizados.

### Como fazer
1. Abra “Adquirente” e selecione o cadastro no campo “Adquirente”.
2. Para incluir, abra “Novo adquirente”, informe nome e clique em “Criar”.
3. Para bandeira, abra “Nova bandeira”, informe nome e clique em “Adicionar”.
4. Confira “Prazo (dias)”, “Unidade” e “Intervalo entre parcelas (dias)”, quando aplicáveis.
5. Em unidade, escolha “Corridos” ou “Úteis”.
6. Para gravar alterações do painel correspondente, clique em “Salvar alterações”.
7. Para abandonar mudanças locais, clique em “Descartar”.

### Regras e validações
Nome obrigatório; adquirente em minúsculas sem espaços. Corridos/úteis diferem. Salvar exige mudanças. Bandeira não aprova cartão; impacto retroativo a confirmar.

### Erros comuns
Confira unidade e salve antes de sair; evite nome duplicado.

### Perguntas frequentes
- Bandeira aprova? Não.
- Usa dias úteis? Em Unidade.
- Prazo muda pago? Não presumir.
