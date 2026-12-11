# Plano — importar recibos de férias em Lançar Folha

## Diagnóstico confirmado

O envio falha porque `ler-holerite` foi feito para tabelas de holerite e encerra com 422 quando não encontra itens no formato esperado. O arquivo enviado é outro formato: **AVISO E RECIBO DE FÉRIAS**, com 7 páginas, uma por funcionário.

O leitor do próprio app consegue extrair do PDF nome, CPF, proventos, descontos, líquido e as duas datas. A data correta para o lançamento é a do **RECIBO DE FÉRIAS** (18/12/2026), não a do aviso prévio (19/11/2026).

## Resultado esperado

Ao subir esse PDF em **Financeiro › Despesas › Lançar Folha**:

- Reconhecer o documento como férias e selecionar automaticamente o tipo **Férias**.
- Criar uma linha de revisão por funcionário, sem gravar nada durante a leitura.
- Associar cada nome ao funcionário ativo, usando CPF quando conferir e nome como alternativa.
- Preencher proventos, descontos, valor líquido, competência **12/2026** e data de pagamento prevista **18/12/2026**.
- Permitir revisar funcionário, valores e data antes de usar **Lançar** ou **Lançar todos**.
- Manter a trava atual contra duplicidade por funcionário, tipo e competência.
- Como 18/12/2026 é futuro, os lançamentos nascem **pendentes**, na fila de pagamento; a data efetiva de pagamento só é gravada na baixa. Nenhum Pix é enviado por esta importação.

Os sete resultados esperados são:

| Funcionário no recibo | Líquido |
|---|---:|
| Bruno Silva Funari | R$ 2.397,25 |
| Cristiano Ransolin | R$ 995,50 |
| Gustavo Caspani Dubois | R$ 2.384,73 |
| Jonas Santos Hubner | R$ 2.369,87 |
| Thais dos Santos | R$ 1.136,34 |
| Vanessa Moreira Coutinho | R$ 1.283,78 |
| Yasmim Rodrigues Avila | R$ 333,33 |

Todos estão cadastrados como funcionários ativos e têm subcategoria pessoal. Seis CPFs coincidem com o cadastro. O de Bruno diverge: a associação será feita pelo nome exato, mas marcada como **Confirme**, sem alterar o cadastro. Thaís dos Santos Bobroski será associada pelo CPF, apesar do nome resumido no recibo.

## Alterações

### 1. Leitor específico para recibos de férias

Criar um parser puro em `supabase/functions/ler-holerite/ferias.ts` e chamá-lo no início de `supabase/functions/ler-holerite/index.ts` quando o texto contiver o cabeçalho desse formato.

- Separar os blocos por **AVISO E RECIBO DE FÉRIAS**.
- Extrair funcionário, CPF, itens de proventos/descontos, totais e a data posterior ao trecho **RECIBO DE FÉRIAS**.
- Mapear Férias e Bolsa Auxílio Férias para o valor de férias, 1/3 para o terço constitucional, Previdência para INSS e Imposto de Renda para outros descontos.
- Conferir se proventos menos descontos fecha com o líquido; uma página inválida fica com erro próprio e não impede a revisão das demais.
- Devolver os registros no formato já usado pela tela, acrescentando `data_pagamento` e o tipo detectado `ferias`.
- Não usar IA nem alterar o caminho dos holerites, 13º e extratos atuais para esse formato já conhecido.

### 2. Tela de conferência e lançamento

Em `src/components/financeiro/LancarFolhaDialog.tsx`:

- Aceitar o novo tipo de retorno e abrir a lista de vários recibos de férias.
- Preencher a competência e a data vindas de cada recibo; deixar a data editável antes de salvar.
- Mostrar na linha resumida o líquido e a data de pagamento prevista.
- Usar CPF no pareamento quando disponível e sinalizar divergência entre CPF e nome.
- Manter os valores editáveis e o detalhamento da despesa com vencimentos, descontos e líquido.
- Atualizar os textos de upload de “Subir holerite” para algo que inclua também recibos de férias.

Não haverá migration nem mudança nas regras de despesas, Pix, conciliação ou categorias.

### 3. Regra técnica da área

Registrar em `src/lib/AGENTS.md` que recibos desse layout são reconhecidos separadamente, usam a data do recibo e preservam a regra de pagamento futuro nascer pendente.

## Testes de regressão

Criar `supabase/functions/ler-holerite/ferias.test.ts` com texto extraído pelo mesmo mecanismo do app e testes de apoio para o pareamento:

- O PDF de 7 páginas produz 7 funcionários, sem o erro 422 atual.
- Bruno fica com líquido de R$ 2.397,25, competência 12/2026 e data 2026-12-18.
- Yasmim lê corretamente **Bolsa Auxílio Férias** e R$ 333,33, sem exigir 1/3 ou INSS quando não existem.
- Proventos, descontos e líquido fecham em cada registro.
- A data usada é 18/12/2026, não 19/11/2026.
- Thaís é encontrada pelo CPF; Bruno exige confirmação pela divergência documental.
- Recibo com campo obrigatório ausente não gera valor silenciosamente errado.
- Holerite comum, 13º e extrato mensal continuam seguindo o caminho anterior.

O teste principal será executado antes da correção para registrar a falha e depois dela para comprovar a correção. Ao final: suíte completa `bunx vitest run`, `bunx tsc -p tsconfig.app.json --noEmit`, ESLint dos arquivos alterados e build.

## Verificação e riscos

- Implantar `ler-holerite` e testar o PDF real no fluxo autenticado, conferindo as 7 linhas antes de qualquer gravação.
- Se o 2FA impedir a conferência visual, informar explicitamente; os testes automatizados ainda deverão cobrir o parser e os dados de lançamento.
- Não lançar as despesas reais durante a verificação sem uma confirmação final na tela.
- Formatos de férias diferentes deste layout continuarão exigindo revisão ou preenchimento manual; não serão adivinhados.
- O app não será publicado sem pedido explícito.
