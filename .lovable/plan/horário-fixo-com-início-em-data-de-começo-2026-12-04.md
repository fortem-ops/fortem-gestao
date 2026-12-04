# Horário fixo com "Início em" (data de começo)

## O que existe hoje
- Em Novo Horário, o tipo "Fixo (semanal)" já existe (`AddAgendaDialog.tsx:726`), mas só pede dia da semana e horário — não há campo de data de início.
- A tabela `agenda_servicos` não tem coluna de início (só `data_especifica`, usada por avulsos). Um fixo aparece em todas as semanas, inclusive as passadas (`Agenda.tsx:346`).

## O que muda para a equipe
- Ao escolher "Fixo (semanal)", aparece o campo **Início em** (data), já preenchido com hoje.
- O horário só aparece na grade, no app do aluno e nos avisos a partir dessa data; semanas anteriores ficam sem ele.
- Na edição de um fixo, a data de início pode ser alterada.
- Fixos já existentes continuam valendo como hoje (sem início = sempre).

## Passos
1. Migração: coluna `data_inicio date null` em `agenda_servicos`.
2. `AddAgendaDialog.tsx`: campo "Início em" no modo fixo (inclusive lote), gravado em todos os horários criados; carregado na edição.
3. Filtrar `data_inicio <= dia exibido` em todos os pontos que expandem fixos: `Agenda.tsx`, `PortalAgenda.tsx`, `AgendarServicoDialog.tsx`, funções `notify-agenda-diaria`, `notify-agenda-proximos`, `whatsapp-resumo-agenda-amanha`, `agenda-ics`, `_shared/agenda-template.ts`, `mcp agenda-do-dia`, e no banco `fn_agendar_servico`, `fn_agendar_servico_equipe`, `fn_presencas_auto`, `fn_ponto_janelas_dia` (recusar/ignorar datas antes do início).
4. Regra única `fixoValeNaData(evento, data)` em `src/lib/` usada pelo front.

## Testes
- `src/test/agendaFixoInicio.test.ts`: fixo com início 10/12 não aparece em 03/12, aparece em 10/12 e 17/12; sem início aparece sempre.
- Teste do diálogo: criar fixo envia `data_inicio` escolhida.
- Rodar vitest completo, tsc estrito e eslint.

## Pergunta em aberto
Se a dificuldade for outra (ex.: botão Salvar não habilita ao escolher Fixo), ajusto o plano.
