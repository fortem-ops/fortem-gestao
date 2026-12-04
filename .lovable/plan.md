# Calendário da Equipe — Fase 2 (eventos internos: reuniões, conversas, notas, combinados)

Somente Fase 2. Push imediato e lembrete das 07:30 (Fase 3) e ICS (Fase 4) ficam fora; os campos `avisar_push` e `incluir_lembrete` só são gravados.

## O que confirmei no projeto
- `fn_calendario_equipe(p_inicio, p_fim, p_incluir_grade)` (0339) devolve `origem, id, tipo, titulo, inicio, fim, aluno_nome, profissional_id, consultor_id, participantes[], cor, meu, grade`; cores dos 5 serviços estão fixas num `CASE`. Acrescentar `evento` por `UNION ALL` não muda a assinatura.
- Permissões usam `is_staff(uid)` e `has_role(uid, 'admin'|'coordenador')`. "Funcionário ativo" = `profiles.ativo = true` + papel de equipe.
- `tarefas` tem `responsavel_id`, `criado_por_id` (obrigatórios), `data_limite date`, `descricao`, `origem` com CHECK só `('tecnico','pipeline')` e `tipo_atividade` CHECK que já aceita `'reuniao'`. **Hoje não existe origem para o calendário** — ver Decisão 1.

## Migração 0340_equipe_eventos (uma só)
Tabelas (todas com GRANT a `authenticated`/`service_role`, sem `anon`, RLS ligada):
- `equipe_evento_tipos`: id, nome (único), cor (`^#[0-9A-Fa-f]{6}$`), duracao_padrao_min (5–480), permite_notas, envia_push, ativo, sistema, timestamps. Seed: Reunião #64748B 60; Reunião Técnica #4F46E5 60; Reunião Administrativa/Comercial #92400E 60; Conversa #9333EA 30 — todos permite_notas, envia_push, ativo, sistema=true.
- `equipe_eventos`: id, tipo_id → tipos (RESTRICT), titulo, inicio, fim timestamptz (CHECK fim > inicio), local, pauta, status (`agendado|realizado|cancelado`, default agendado), criado_por, serie_id uuid null, serie_regra text null (`semanal|quinzenal|mensal`), serie_ate date null, avisar_push, incluir_lembrete (default false), timestamps. Índices: (inicio), (serie_id, inicio).
- `equipe_evento_participantes`: (evento_id → eventos CASCADE, user_id) PK composta; índice (user_id, evento_id).
- `equipe_evento_notas`: evento_id PK (uma por evento), texto, editado_por, editado_em.
- `equipe_evento_combinados`: id, evento_id CASCADE, texto, responsavel_id, prazo date, feito, tarefa_id → tarefas (SET NULL), criado_por, timestamps; índice único parcial em tarefa_id.
- `equipe_servico_cores` (Decisão 2): atividade PK, cor — seed com as 5 cores atuais.

Helpers SECURITY DEFINER (criados antes das políticas): `fn_eq_gestor(uid)` = admin ou coordenador; `fn_eq_participa(evento, uid)`.

RLS (todas `TO authenticated`):
- tipos: SELECT `is_staff`; INSERT/UPDATE `fn_eq_gestor`; sem DELETE (desativar). Tipos `sistema` não podem ser renomeados por trigger, só cor/duração/ativo.
- eventos e participantes: SELECT gestor ou participante; INSERT/UPDATE/DELETE só gestor. Na prática a escrita vai pelas RPCs abaixo.
- notas: SELECT gestor/participante; INSERT/UPDATE gestor/participante, `editado_por/editado_em` forçados por trigger. Bloqueado se o tipo não `permite_notas` ou o evento estiver cancelado.
- combinados: SELECT gestor/participante; INSERT/UPDATE gestor/participante (participante pode criar e marcar feito); DELETE gestor; `tarefa_id` só alterável pela RPC.

RPCs (SECURITY DEFINER, `search_path=public`, REVOKE de PUBLIC/anon, GRANT authenticated; todas recusam não-gestor com 42501 quando escrevem):
- `fn_equipe_evento_salvar(p_id, p_tipo_id, p_titulo, p_inicio, p_fim, p_local, p_pauta, p_participantes uuid[], p_repetir, p_ate date, p_avisar_push, p_incluir_lembrete, p_escopo 'este'|'proximos')` — cria (materializa a série) ou edita; valida ≥1 participante, todos staff ativos, tipo ativo.
- `fn_equipe_evento_status(p_id, p_status, p_escopo)` — realizado/cancelado (cancelar com escopo).
- `fn_equipe_evento_conflitos(p_inicio, p_fim, p_participantes, p_ignorar_evento)` — só gestor; devolve user_id, nome, origem, título/aluno, horário. Conta serviços avulsos com aluno em que a pessoa é profissional ou consultor (Recovery excluído) e eventos não cancelados. Só avisa.
- `fn_equipe_combinado_criar_tarefa(p_combinado)` — gestor ou participante; `SELECT ... FOR UPDATE`; se já há `tarefa_id`, devolve o existente; senão insere em `tarefas` (titulo = texto, responsavel_id, criado_por_id = auth.uid(), data_limite = prazo, descricao "Combinado do evento «título» de dd/mm/aaaa", tipo_atividade 'reuniao', origem conforme Decisão 1) e grava `tarefa_id`. Exige responsável.
- `fn_equipe_conversas_anteriores(p_evento)` — eventos anteriores, não cancelados, com exatamente o mesmo conjunto de participantes (comparando arrays ordenados), visíveis ao chamador, últimos 20.

`fn_calendario_equipe` (CREATE OR REPLACE, mesma assinatura): acrescenta `UNION ALL` de `equipe_eventos` não cancelados no intervalo (cancelados ficam fora; Decisão 4), com `origem='evento'`, `tipo` = nome do tipo, `cor` do tipo, `participantes` = array dos user_id, `profissional_id/consultor_id` nulos, `aluno_nome` nulo, `meu` = chamador participa, `grade=false`; visível se gestor ou participante. Cor dos serviços passa a vir de `equipe_servico_cores` com o `CASE` atual como reserva.

## Recorrência
- Ocorrências materializadas com o mesmo `serie_id`; regra e data final guardadas na linha. Data final obrigatória; máximo 26 ocorrências e 1 ano; mensal usa o mesmo dia do mês e pula meses sem esse dia (ex.: 31). Horário de Brasília preservado em cada ocorrência.
- Editar/remarcar/cancelar uma ocorrência pergunta "Somente este" ou "Este e os próximos", no padrão da Agenda. "Somente este" altera só a linha (continua na série). "Este e os próximos" aplica a mudança a todas as ocorrências da série com início ≥ a escolhida e não realizadas; mudança de horário desloca cada uma pelo mesmo intervalo; troca de participantes substitui a lista nelas. Mudar a regra/data final em "este e os próximos" apaga as futuras não realizadas e recria a partir da escolhida, sob novo `serie_id`.
- Ocorrências passadas e realizadas nunca são reescritas.

## Telas (tema claro primeiro, tokens atuais)
Novos em `src/components/calendario-equipe/`:
- `NovoEventoDialog.tsx` — tipo (fim pela duração), título, data, início/fim, repetir + até, local, participantes com busca e atalhos "Todos os professores", "Coordenação", "Equipe toda" (só ativos), pauta, as duas caixas; aviso de conflito em amarelo ao vivo (debounce), sem bloquear; escolha de escopo ao editar série.
- `EventoDetalhePainel.tsx` — dados, status, Marcar como realizada/Remarcar/Editar/Cancelar (só gestor), participantes, pauta, `EventoNotas.tsx` (salvamento automático com debounce de 1 s, "Editado por X às hh:mm"), `EventoCombinados.tsx` (feito, responsável, prazo, botão "Criar tarefa no módulo Tarefas" que vira "Tarefa criada"), conversas anteriores com link que abre o painel delas.
- `TiposEventoDialog.tsx` — lista, criar/editar/desativar tipos de evento; os 5 serviços aparecem em seção "Agenda de Serviços" só com troca de cor.
Alterados: `src/pages/CalendarioEquipe.tsx` (botão "+ Novo evento" para gestor, clique por origem: serviço → `AddAgendaDialog` como hoje, evento → painel), `FiltrosPainel.tsx` (tipos vindos do banco, "Gerenciar tipos" para gestor), `VisaoGrade.tsx` (evento na coluna de cada participante em "Equipe lado a lado"), `src/lib/calendarioEquipe.ts` (tipos, regras puras de recorrência/escopo, cores dinâmicas, "Só os meus" via `meu`), novo `src/lib/equipeEventos.ts` (chamadas das RPCs), `src/components/calendario-equipe/AGENTS.md`, linha acrescentada ao `roadmap.md`.
Módulo Tarefas: nenhuma mudança de código além do que a Decisão 1 exigir.

## Testes
PGlite local (como 0339), sem tocar no banco da nuvem — `src/test/equipeEventosBanco.test.ts`:
- professor/nutri/fisio não criam, editam, remarcam, cancelam nem criam tipo; admin e coordenador fazem tudo; aluno e anônimo recusados em todas as RPCs e tabelas.
- professor vê só eventos de que participa; não-participante não vê evento, participantes, notas nem combinados.
- participante escreve nota (autor/hora gravados) e cria/marca combinado; não-participante não; nota recusada em tipo sem notas.
- recorrência: semanal/quinzenal/mensal geram a quantidade e as datas certas (inclui dia 31 e virada de horário), limite de 26, data final obrigatória; "somente este" e "este e os próximos" em edição, remarcação e cancelamento, sem reescrever passadas/realizadas.
- conflito: avisa serviço como profissional e como consultor e outro evento, com nome do aluno/evento; ignora Recovery e eventos cancelados; o salvamento continua permitido.
- combinado → tarefa: cria uma vez (chamada dupla devolve a mesma), campos certos, recusa sem responsável.
- `fn_calendario_equipe`: evento aparece para participante (`meu=true`) e gestor (`meu=false` se não participa), não aparece para outros; cancelado fora; regras de serviço/Recovery da Fase 1 inalteradas (os 12 testes atuais continuam).
- conversas anteriores: mesmo conjunto exato, não subconjunto.
Vitest puro: geração de ocorrências e escopos, colunas por participante na "Equipe lado a lado", atalhos de participantes só com ativos. Componentes (jsdom): botão e ações só para gestor, aviso de conflito não desabilita Salvar, botão de tarefa some após criada.
Ao fim: `bunx vitest run`, `bunx tsc -p tsconfig.app.json --noEmit`, `bunx eslint` nos alterados, build.

## Decisões que preciso de você
1. **Origem da tarefa criada.** `tarefas.origem` só aceita `tecnico`/`pipeline`. Recomendo acrescentar `calendario` à regra do banco (mudança aditiva) e verificar antes se a tela de Tarefas filtra por origem; se filtrar, a tarefa do calendário entra na lista técnica (ou ganho sua orientação). Alternativa sem mexer na regra: gravar `origem='tecnico'` e identificar pelo texto da descrição — menos confiável.
2. **Cor dos serviços.** Recomendo tabela pequena `equipe_servico_cores` lida pela `fn_calendario_equipe`, com as cores atuais de reserva: permite a troca de cor pedida sem mexer na Agenda de Serviços (a Agenda continua com suas próprias cores). Sem isso, a tela de tipos só listaria os 5 serviços.
3. **Cancelados no calendário.** Proponho não exibi-los (somem da agenda e não geram conflito); continuam acessíveis nas "conversas anteriores"? Proponho que não. Confirma, ou prefere mostrá-los riscados?
4. **Notas de evento cancelado.** Proponho somente leitura após cancelar; realizados continuam editáveis.

## Riscos
- Edição "este e os próximos" com mudança de regra recria ocorrências: notas/combinados de ocorrências futuras ainda não realizadas seriam perdidos — o diálogo avisará; alternativa é bloquear mudança de regra em séries com notas.
- Eventos de dia inteiro não existem nesta fase (sempre com horário, dentro de 06:00–21:00 na grade; fora da faixa só na Lista).
- Teste visual real continua bloqueado pelo 2FA; a tela é verificada por testes de componente.
