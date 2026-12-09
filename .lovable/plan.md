# Portal › Home: card "Avaliação Funcional" com agendamento e compra

## O que foi conferido antes de planejar

- A compra avulsa de Recovery funciona assim: o aluno escolhe o horário, vai para a página de pagamento (Pix ou cartão), a venda fica paga, o crédito nasce só nesse momento e o agendamento é feito em seguida. O e-mail sai sem contrato e o estorno usa o botão já existente na ficha do aluno. Tudo isso será reaproveitado.
- **A "reserva" do Recovery não bloqueia o horário**: a escolha fica guardada só no celular do aluno por 2 horas. Se outra pessoa pegar o horário nesse meio-tempo, o crédito fica salvo e ele escolhe outro.
- **Hoje não existe nenhum horário livre de Avaliação Funcional na agenda.** As 46 avaliações registradas foram marcadas direto pela equipe, sempre com 60 minutos, de segunda a sexta, entre 07:00 e 19:00, e em 41 delas o profissional era o responsável do aluno. Nutrição, Reabilitação e Recovery têm horários livres cadastrados; Avaliação não.
- Tipos de plano ativos: Start (22), Start+ (56), Power (26), Pro (12), VIP (6), Wellhub (41), Total Pass (15), Corrida (21), Consultoria Online (2). Não existe plano "Max" ativo.
- 259 de 260 alunos ativos têm professor responsável.
- O cartão hoje usa o número de parcelas gravado na venda; a página de pagamento não deixa escolher.
- O professor já é avisado sozinho quando entra uma Avaliação Funcional na agenda (aviso interno e WhatsApp).

## Decisões para você confirmar (sigo com a recomendada se aprovar o plano sem comentar)

1. **De onde vêm os horários livres.** Recomendo: cada professor (ou a coordenação) cadastra na Agenda de Serviços os horários livres de Avaliação Funcional, como já é feito para Nutrição e Recovery. Enquanto um professor não tiver horários cadastrados, os alunos dele verão "Sem horários com seu professor. Fale com a equipe". Não há outra fonte confiável: a jornada cadastrada no Ponto existe só para uma pessoa.
2. **Reserva do horário durante o pagamento.** Você pediu que o horário fique reservado. Recomendo uma reserva de verdade por 2 horas (mesmo tempo do Recovery): o horário some para os outros alunos e, se o pagamento não entrar, volta sozinho. A alternativa é copiar o Recovery ao pé da letra (sem bloqueio).
3. **Preço para VIP e Start+.** Recomendo Start+ = R$ 200 (igual ao Start). VIP, pela sua regra de "qualquer outro caso", ficaria em R$ 250; se preferir R$ 150 como o Pro, é só dizer. Corrida sozinha e Consultoria Online ficam em R$ 250.
4. **Cartão em 2x.** Recomendo o aluno escolher "Pix", "Cartão 1x" ou "Cartão 2x" no portal, antes de abrir o pagamento, sem mexer na página de pagamento.
5. **Link "planos" do aluno de agregador.** Recomendo abrir a página pública /planos.

## O que o aluno vai ver

Card "Avaliação Funcional", logo abaixo de "Créditos de treino", para todos os alunos:

```text
AVALIAÇÃO FUNCIONAL
Última avaliação: 12/08/2026          (ou "Você ainda não fez sua avaliação funcional")

1 avaliação disponível no seu plano   |   Avaliação Funcional: R$ 180
[ AGENDAR AVALIAÇÃO ]                 |   [ COMPRAR E AGENDAR ]

(só agregador) Aluno FORTEM tem mais desconto: a partir de R$ 150 · Ver planos
Ver avaliações >
```

- Com avaliação disponível (do plano ou comprada, incluindo o Pro com 2 por ano e 1 sobrando): quantidade + AGENDAR AVALIAÇÃO.
- Sem avaliação disponível: preço conforme o plano principal vigente + COMPRAR E AGENDAR.
- Se já houver avaliação marcada no futuro, o card mostra a data e o horário no lugar do botão.
- "Ver avaliações" abre /portal/avaliacoes.

Tela de escolha de horário (abre pelos dois botões):

- Lista os próximos 21 dias com os horários livres do professor responsável.
- Sempre tem o botão "Nenhum horário serve? Falar com a equipe" (WhatsApp 555135199451, mensagem "Olá! Quero agendar minha Avaliação Funcional em outro horário.").
- Sem horário em 21 dias ou aluno sem responsável: "Sem horários com seu professor. Fale com a equipe" + botão de WhatsApp ("Olá! Quero agendar minha Avaliação Funcional."). A equipe recebe um aviso interno (coordenação e o responsável, se houver), no máximo um por aluno a cada 7 dias.
- Com crédito: confirma, agenda e debita 1 crédito, como nos outros serviços.
- Sem crédito: escolhe Pix, Cartão 1x ou Cartão 2x e vai para a página de pagamento já existente. Pago: venda paga, crédito criado e consumido, avaliação confirmada sem o aluno precisar voltar ao app, e-mail de confirmação sem contrato (com a data e o horário). Não pago em 2 horas: o horário é liberado.
- Se o pagamento entrar depois das 2 horas e o horário já tiver sido ocupado, o crédito fica salvo e o aluno escolhe outro horário (igual ao Recovery).

## O que a equipe vai ver

- Configurações › Portal: bloco "Preço da Avaliação Funcional no portal", editável só por admin (Agregador, Start, Power, Pro, Max, Demais casos e o "a partir de").
- O professor recebe o aviso de novo agendamento pelos caminhos que já existem.
- Estorno: mesmo botão de hoje na venda. Como no Recovery, o estorno devolve o dinheiro; se a avaliação já estiver marcada, a equipe desmarca na agenda.

## Etapas

1. Banco: configuração de preços, item de venda próprio do portal, reservas e as funções do aluno (resumo, horários, agendar, comprar).
2. Card na Home e tela de escolha de horário.
3. Confirmação automática ao pagar e e-mail com data e horário.
4. Bloco de preços em Configurações › Portal.
5. Testes, vitest completo, tipos e eslint.

## Detalhes técnicos

Migração nova (0349), aditiva:

- `sistema_config`, chave `avaliacao_funcional_precos`: `{"agregador":250,"start":200,"power":180,"pro":150,"max":150,"outros":250,"a_partir_de":150}`. O aluno não lê a tabela (só equipe lê, só admin grava); o preço chega por função.
- `servicos_catalogo`: item novo `codigo = 'avaliacao_funcional_portal'`, atividade "Avaliação Funcional", 1 sessão, `liberar_apos_pagamento = true`. O item "Avaliação Funcional" de R$ 250 do balcão e o Recovery não mudam. Na implementação confiro que o item novo não aparece na venda de balcão; se aparecer, fica fora por filtro de código.
- Tabela `portal_avaliacao_reservas` (aluno, modelo de horário, data, horário, profissional, venda, status `pendente/confirmada/liberada`, `expira_em`), com GRANTs, RLS só de leitura para a equipe e índice único parcial por profissional+data+horário enquanto pendente. Reserva vencida é ignorada pela data, sem rotina agendada.
- `fn_portal_avaliacao_resumo()`: saldo de avaliação (mesma conta de `fn_agendar_servico`: plano principal + créditos), categoria do plano por `fn_plano_principal_ativo` e `fn_is_agregadora`, preço da configuração, se há responsável, próxima avaliação marcada e reserva pendente.
- `fn_portal_avaliacao_horarios()`: horários livres de "Avaliação Funcional" com `profissional_id = alunos.responsavel_id`, 21 dias, respeitando `visivel_portal`, `data_inicio`, exceções, ocupação do profissional e reservas pendentes.
- `fn_portal_avaliacao_agendar(agenda_id, data)`: confere que o horário é do responsável e delega para `fn_agendar_servico` (crédito, vaga, débito e aviso continuam num lugar só).
- `fn_portal_avaliacao_comprar(agenda_id, data, parcelas 1|2)`: recalcula o preço no servidor, cria a reserva, a venda `origem = 'portal_avulso'` e o link de pagamento válido até o fim da reserva.
- `fn_portal_avaliacao_sem_horario()`: aviso à equipe com deduplicação de 7 dias.
- Gatilho em `vendas` executado depois de `trg_vendas_credito_apos_pagamento`: venda paga com reserva pendente insere o agendamento (o gatilho de débito consome o crédito recém-criado), marca a reserva como confirmada e dispara o aviso ao profissional. Qualquer erro é capturado e registrado em `system_logs`, sem nunca impedir a baixa do pagamento.
- Funções do aluno: SECURITY DEFINER, `authenticated` apenas, sempre pelo aluno da sessão.

Código:

- `src/lib/portalAvaliacaoFuncional.ts`: regras puras (categoria do plano, texto do card, links de WhatsApp).
- `src/components/portal/PortalAvaliacaoFuncionalCard.tsx` e `PortalAvaliacaoAgendar.tsx`; inclusão em `PortalHome.tsx` abaixo dos créditos.
- `supabase/functions/corrida-enviar-confirmacao-email`: no ramo `portal_avulso`, linha com data e horário quando houver reserva confirmada. `validar-link-pagamento`, Pix, cartão e estorno ficam como estão; `PagamentoLink.tsx` só ganha o retorno para a Home.
- Bloco de preços na tela Configurações › Portal.
- Regras registradas em `src/pages/portal/AGENTS.md` e `supabase/functions/renovar-planos-mensais/AGENTS.md`.

Testes (PGlite local e telas com dados simulados; nada escrito na nuvem):

- Preço por plano: agregador 250 com a frase de desconto, Start 200, Power 180, Pro 150, Max 150, só Corrida e sem plano 250; mudar a configuração muda o preço.
- Só aparecem horários do responsável; horário ocupado ou reservado some.
- Agendamento com crédito debita 1; Pro com 1 de 2 disponível agenda sem pagar.
- Compra com Pix e com cartão 2x: venda paga cria e consome o crédito e confirma a avaliação.
- Reserva liberada após 2 horas sem pagamento; pagamento tardio com horário ocupado mantém o crédito.
- Aluno sem responsável e professor sem horários: mensagem, WhatsApp e aviso único à equipe.
- Os dois botões de WhatsApp com as mensagens exatas.
- Recovery avulso continua igual (teste de não regressão).

## Riscos

- Sem horários cadastrados pelos professores, todos os alunos caem na mensagem de "Sem horários" (decisão 1).
- A conferência de vaga existente compara só o horário de início; uma avaliação de 60 minutos pode encostar em outro compromisso que comece 30 minutos depois.
- A conferência nas telas com login pode ficar limitada, como nas últimas entregas.

## Ideias opcionais

- Bloquear também compromissos que se sobrepõem parcialmente ao horário da avaliação.
- Cancelar a venda pendente quando a reserva vence.
