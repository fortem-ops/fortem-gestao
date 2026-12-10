# Agenda de Treinos — tipo de cobrança, atividade avulsa e exclusão de horário

## Objetivo

1. Ao criar um horário/atividade na Agenda de Treinos, a equipe informa o nome da atividade, como ela é cobrada (créditos de treino, livre ou venda avulsa) e se é semanal ou avulsa (um único dia).
2. Ao editar um horário, passa a existir o botão "Excluir horário", com as opções "Cancelar", "Somente neste dia" e "Este e os próximos".
3. Atividade com venda avulsa pode ser comprada pelo aluno no portal (Pix ou cartão), no mesmo modelo da Avaliação Funcional.

## Como está hoje (conferido no código e no banco)

- A janela "Novos horários" só pergunta Modalidade (Treino ou Corrida), dias da semana, horários, capacidade, instrutor e observações. Não há nome da atividade.
- Treino sempre tenta usar crédito do aluno (exceto agregadores e planos livres); Corrida não usa crédito e exige plano de Corrida.
- Todo horário é semanal. Alteração de um único dia já existe ("Somente neste dia" / "Este e os próximos") e fica guardada como exceção daquele dia.
- Não existe exclusão: só a chave liga/desliga na "Lista por dia", que não trata os alunos já marcados.
- Hoje há 143 horários ativos (134 Treino, 9 Corrida), 4 exceções e 62 marcações futuras.

## O que muda na tela da equipe

### Janela "Novos horários"

Novos campos, na ordem:

- **Nome da atividade** (opcional; vazio = "Treino" ou "Corrida", como hoje). Ex.: "Aulão de Mobilidade".
- **Como o aluno participa?**
  - "Usa créditos de treino" (padrão; regra atual)
  - "Livre (gratuito)" — não desconta crédito de ninguém
  - "Venda avulsa" — abre o campo **Valor por aluno (R$)**, obrigatório e maior que zero
- **Esta atividade é…**
  - "Recorrente (toda semana)" — mantém a escolha de dias da semana, como hoje
  - "Avulsa (um único dia)" — troca os dias da semana por um campo **Data** (hoje ou futura)

Quando a Modalidade for Corrida, a pergunta de cobrança fica travada no texto atual (exige plano de Corrida, sem crédito), para não mudar a regra da Corrida.

### Janela "Editar horário"

- Mostra e permite alterar nome, forma de cobrança e valor (o tipo recorrente/avulsa não muda depois de criado).
- Novo botão vermelho **Excluir horário**, que abre a confirmação:
  - Título: "Excluir este horário?"
  - Texto com o impacto: "N alunos marcados terão a marcação cancelada, o crédito devolvido e serão avisados."
  - Botões: **Cancelar** · **Somente neste dia (dd/mm)** · **Este e os próximos**
  - Em atividade avulsa aparece só "Cancelar" e "Excluir".
  - Sem data de origem (aberto pela "Lista por dia"), a janela pede a data, como já faz a alteração pontual.
- Horários excluídos somem da grade e do portal a partir da data; o histórico anterior continua.

### Grade

- O cartão do horário mostra o nome da atividade e uma etiqueta "Livre" ou "Avulsa R$ X" quando for o caso.
- Atividade avulsa aparece apenas na semana da sua data.

## Regras da exclusão

- **Somente neste dia**: o horário não acontece naquela data; as outras semanas ficam iguais.
- **Este e os próximos**: o horário termina no dia anterior à data escolhida.
- Em ambos, para cada aluno marcado nas datas afetadas: marcação cancelada, crédito devolvido (mesma regra da remoção com devolução que a equipe já usa), aviso no portal/push, e saída da fila de espera.
- "Este e os próximos" também remove os horários fixos dos alunos naquele horário, para não serem remarcados sozinhos.
- Marcações pagas por venda avulsa são canceladas, mas o dinheiro **não** é devolvido sozinho: a confirmação lista esses alunos e a equipe faz o estorno pelo botão já existente.
- Só admin e coordenador excluem (mesma permissão de incluir/remover aluno do horário). Tudo registrado na auditoria.

## Regras de marcação por tipo

- **Créditos**: igual a hoje.
- **Livre**: qualquer aluno ativo marca sem desconto de crédito; respeita capacidade e fila de espera; não conta no limite de um treino por dia (primeiro passo da execução: conferir como esse limite é aplicado hoje).
- **Venda avulsa**:
  - Portal: o aluno toca no horário, vê o valor, escolhe Pix, Cartão 1x ou 2x; a vaga fica reservada por 2 horas; pago, a marcação é confirmada sozinha e segue e-mail de confirmação sem contrato; não pago, a vaga é liberada. Preço sempre calculado no servidor.
  - Equipe: ao incluir um aluno, gera a mesma cobrança e o link de pagamento para enviar; a vaga fica reservada pelo mesmo prazo.
  - Horário fixo não é oferecido para atividade livre avulsa nem para venda avulsa.

## Entrega em duas etapas

- **Etapa A**: nome, cobrança "créditos"/"livre", recorrente/avulsa, exclusão completa, portal exibindo nome e etiqueta. A opção "Venda avulsa" já aparece na criação, mas o horário fica oculto no portal até a Etapa B.
- **Etapa B**: compra da venda avulsa no portal e pela equipe (reserva, pagamento, confirmação, e-mail).

Cada etapa termina com testes, suíte completa, tipos e lint; o app não é publicado sem pedido.

## Detalhes técnicos

### Banco (migrações aditivas, sem apagar nada)

- `treino_slots`: `nome_atividade text`, `cobranca text not null default 'creditos'` (`creditos` | `livre` | `venda_avulsa`), `valor_avulso numeric`, `data_unica date` (nulo = semanal), `data_fim date` (nulo = sem fim). Validação por gatilho: valor obrigatório na venda avulsa; `data_unica` coerente com `dia_semana`.
- `treino_slot_excecoes`: `cancelado boolean not null default false`, `cobranca`/`nome_atividade` não entram (exceção não muda cobrança).
- Predicado único `fn_treino_slot_vale_em(slot_id, data)` (ativo, `data_unica`, `data_fim`, exceção cancelada), usado por todos os consumidores abaixo, para não repetir a regra em cada função.
- Atualizar para usar o predicado e a cobrança: `fn_agendar_treino`, `fn_agendar_treino_equipe`, `fn_fila_espera_entrar_treino`, `fn_processar_horarios_fixos`, `trg_fila_espera_treino_agendamento`, `trg_fila_espera_treino_slot_excecao` e a função de ocupação do portal. `cobranca = 'livre'` pula o débito; `venda_avulsa` recusa marcação direta (`pagamento_obrigatorio`).
- Nova `fn_staff_excluir_horario_treino(p_slot_id, p_data, p_escopo, p_previa)`: `SECURITY DEFINER`, admin/coordenador, sem `anon`; com `p_previa = true` só devolve a contagem de afetados (inclusive pagos por venda avulsa); senão executa tudo numa transação reaproveitando a devolução de crédito existente e grava `audit_log`.
- Etapa B: item de catálogo `atividade_avulsa_portal` (fora do balcão), tabela `portal_atividade_reservas` (RLS só leitura da equipe, índice único parcial por aluno/horário/data), `fn_portal_atividade_comprar`, `fn_staff_atividade_cobrar` e gatilho pós-pagamento em `vendas`, espelhando `portal_avaliacao_reservas` e seu gatilho; a capacidade passa a contar reservas pendentes.
- SQL validado antes em PGlite local; migração aplicada só depois dos testes passarem.

### Código

- `src/pages/AgendaTreinos.tsx`: campos novos em `SlotDialog`, botão e confirmação de exclusão, etiquetas na grade, filtro por `data_unica`/`data_fim`/exceção cancelada. A lógica pura vai para `src/lib/treinoSlotExcecoes.ts` (`slotValeEm`, rótulo da atividade, validação do formulário), sem `any` no código tocado.
- `src/pages/portal/PortalAgenda.tsx`: mesmo filtro, nome da atividade, etiqueta "Livre"/valor, bolinhas do calendário considerando avulsas; Etapa B: fluxo de pagamento reaproveitando os componentes da Avaliação Funcional.
- `src/components/student/HorarioFixoManager.tsx` e `IncluirAlunoHorario.tsx`: respeitar os novos tipos.
- `PagamentoLink.tsx`, `cobrar-link-pagamento` e `corrida-enviar-confirmacao-email` (Etapa B): retorno ao portal e e-mail com data/horário da atividade.
- Regras registradas em `src/components/agenda/AGENTS.md`; textos do Suporte (`docs/suporte/05-agenda-treinos-presencas.md`) atualizados e base regenerada.

### Testes

- PGlite: crédito desconta, livre não desconta, venda avulsa recusa marcação direta; avulsa só vale na data; exclusão "somente neste dia" e "este e os próximos" (cancelamento, devolução de crédito, horário fixo removido, fila limpa, histórico preservado, prévia com contagem, permissão negada para professor/aluno); Etapa B: compra Pix e cartão 2x confirmando, reserva liberada após 2 h, capacidade com reservas pendentes.
- Tela: perguntas novas na criação, valor obrigatório, troca dias da semana/data, botões "Cancelar"/"Somente neste dia"/"Este e os próximos", avulsa fora das outras semanas.
- `bunx vitest run`, `tsc`, `eslint` e build ao fim de cada etapa.

## Riscos

- Várias funções leem os horários de forma independente: esquecer uma faria o portal aceitar marcação em horário excluído. Mitigação: predicado único e teste por consumidor.
- Exclusão com muitos alunos é difícil de desfazer: prévia obrigatória com contagem antes de confirmar.
- Os 143 horários atuais recebem "créditos" por padrão e as Corridas mantêm a regra própria: comportamento atual não muda.

## Decisões que estou assumindo (diga se quiser diferente)

1. Atividade "Livre" vale para qualquer aluno ativo, inclusive agregadores, e não conta no limite de um treino por dia.
2. Venda avulsa: valor definido por horário, Pix ou cartão em até 2x, reserva de 2 horas.
3. Excluir horário com aluno que pagou venda avulsa cancela a marcação, mas o estorno é manual pela equipe.
4. A chave liga/desliga da "Lista por dia" continua existindo, sem alteração.
