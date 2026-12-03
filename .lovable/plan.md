# Conciliação e Pix programado: causas e correção

## O que foi confirmado (consultas de hoje, nada alterado)

**Causa 1: as rotinas automáticas estão sendo barradas (principal)**
- Todas as chamadas agendadas para as funções voltam com **401 Unauthorized** (registro de respostas do agendador, das 17:00 às 18:20 de hoje, a cada 5 e 30 min). O agendador marca "succeeded" porque a requisição sai, mas a função recusa.
- O registro de chamadas das funções `inter-extrato-sync` e `conciliar-extrato-diario` nos últimos 5 dias só mostra as execuções manuais de hoje às 15:17. Nenhuma das execuções das 08:00/08:10 chegou.
- `verificar-pagamentos-pix-30min` usa a chave de serviço guardada no cofre (`vault.SUPABASE_SERVICE_ROLE_KEY`), que não é mais aceita. Por isso os 13º pagos em 30/11 continuam "Aguardando aprovação": Bruno, Gustavo, Cristiano, Jonas, Vanessa e Thaís, todos com `pix_data_agendada = 30/11`.

**Causa 2: o casamento por nome dá "múltiplos" e não baixa**
- Arquivo `supabase/functions/conciliar-extrato-diario/index.ts`, linhas 101-103 (`baixarPendente`): basta **uma** palavra do nome em comum. Por isso:
  - a saída "Thais dos Santos Bob" casa com Thaís **e** com Jonas Santos Hubner (palavra "santos"), e vice-versa;
  - Cristiano e Vanessa têm, na mesma janela de ±3 dias, uma segunda despesa pendente de R$ 222,60 (01/12).
- O resultado é "multiplos" e a despesa é pulada, mesmo quando valor e data batem exatamente (ex.: R$ 864,50 em 30/11). Confirmado: as 4 saídas de 30/11 estão sem vínculo, e a execução manual de hoje também não as baixou.

**Entradas (créditos) a partir de 30/11**
- Recebimentos de cartão e Pix recebidos não têm receita correspondente com o mesmo valor (só a Gabriela, R$ 599, tem 2 receitas possíveis → "múltiplos"). Eles aparecem na lista de pendentes para conciliação manual; não são erro do sistema.

**Pix programado de hoje (salários de 05/12)**
- 4 foram aceitos pelo Inter (aguardando sua aprovação no app Inter Empresas). Os 4 seguintes voltaram com o erro do Inter `422 PIXP97` ("tente novamente mais tarde"), com chaves no mesmo formato dos que passaram. O padrão (primeiros passam, o resto falha) indica um limite do Inter (valor diário de Pix pela API ou envios seguidos). Não há como confirmar isso pelo sistema.

## Correção proposta

1. **Restaurar a autorização das rotinas agendadas**
   - Reparar a credencial gerenciada do agendador (rebind `cron_auth`) e recriar, pelo mecanismo gerenciado, os jobs que chamam funções e hoje usam a chave antiga ou o `apikey`: `inter-extrato-sync-diario`, `conciliar-extrato-diario`, `verificar-pagamentos-pix-30min` e os demais que hoje dão 401, mantendo horários e corpos iguais.
   - Funções que aceitam `x-webhook-secret` continuam aceitando. `verificar-pagamentos-pix-diario` passa a aceitar a credencial das rotinas, além de admin (hoje só `exigirAdmin`/chave de serviço).
2. **Casamento por nome mais preciso em `baixarPendente`**
   - Pontuar pelo número de palavras do nome em comum e exigir ao menos 2 palavras (ou o nome inteiro, quando a pessoa tiver 1 palavra útil).
   - Entre os empatados, escolher o de **valor exato**. Se ainda houver mais de um, continua "múltiplos" (sem baixa às cegas).
3. **Pix programado (sem mudar a regra de dinheiro)**
   - Envio do lote em sequência com pausa curta entre os Pix. Em `PIXP97`, a despesa fica "ERRO" com uma mensagem clara ("Inter recusou: possível limite diário; verifique no Inter Empresas e reenvie"). **Nenhuma** nova tentativa automática (regra de pagamentos).
4. **Recuperar o atraso (depois de aprovado)**
   - Rodar uma vez `verificar-pagamentos-pix-diario`, que consulta o Inter e baixa os 13º confirmados como pagos.
   - Rodar `inter-extrato-sync` (dias=10) e `conciliar-extrato-diario`.
   - Antes, listar os registros que serão tocados, para sua aprovação.

## Testes de regressão (escritos antes e falhando)
- `src/test/conciliacaoNome.test.ts`: "Thais dos Santos Bob" escolhe Thaís, não Jonas; Cristiano R$ 864,50 escolhe o 13º, não os R$ 222,60; dois candidatos com o mesmo valor e o mesmo nome → "multiplos".
- `src/test/cronAutorizacao.test.ts`: a checagem de chamador da verificação Pix aceita a credencial das rotinas e recusa a ausência dela.
- `src/test/pixErroInter.test.ts`: `PIXP97` vira status ERRO com a mensagem de limite e sem reenvio.

## Riscos
- Recriar jobs: um horário errado dispara a cobrança em hora indevida. Mitigação: mesmos horários e corpos, conferidos linha a linha antes e depois.
- Regra de nome mais rígida pode deixar mais saídas para conciliação manual, mas não baixa a despesa errada.
- O limite do Inter precisa ser ajustado por você no app Inter Empresas; o sistema não muda limite.

## Detalhes técnicos
- Evidência 401: `net._http_response` com `{"error":"Unauthorized"}` a cada execução; `function_edge_logs` sem chamadas às 08:00/08:10.
- Arquivos: `conciliar-extrato-diario/index.ts`, `verificar-pagamentos-pix-diario/index.ts`, `enviar-pagamentos-pix/index.ts`, migração para os jobs; nota em `src/lib/AGENTS.md`; linha acrescentada ao `roadmap.md`.
