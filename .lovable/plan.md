# Calendário da Equipe: visão completa para professores

## Resultado solicitado
- Professores poderão escolher **Equipe toda** e ver todos os atendimentos e eventos internos do período, mesmo sem participar.
- Em **Só os meus**, um evento aparecerá apenas se o usuário estiver entre seus participantes. Ser o criador não será suficiente, inclusive para admin e coordenação.
- Nos atendimentos, profissional e consultor continuarão sendo os responsáveis considerados participantes.
- **Recovery permanece visível a todos**, como exceção já definida para esse serviço.
- Pauta, notas e combinados continuam restritos a participantes e gestores. Visualizar a equipe inteira não concede edição nem gestão.

## Situação confirmada
- `src/pages/CalendarioEquipe.tsx` usa a mesma condição de admin/coordenação tanto para visualizar a equipe quanto para gerenciar eventos.
- `FiltrosPainel.tsx` oculta “Equipe toda” quando essa condição é falsa; `aplicarFiltros` força “Só os meus” nesse caso.
- No banco, `fn_eq_itens_do_usuario` limita os itens dos professores e marca eventos como pessoais quando são participantes **ou criadores**.
- As políticas de eventos, participantes, notas e combinados dependem de `fn_eq_pode_ver`. Não serão ampliadas para liberar conteúdo privado.

## Implementação

### 1. Separar visualização de gestão
Em `src/pages/CalendarioEquipe.tsx` e `src/components/calendario-equipe/FiltrosPainel.tsx`:
- Verificar o papel professor pela autenticação confirmada e pelo servidor, incluindo pessoas com mais de um cargo.
- Disponibilizar “Equipe toda” para professor, coordenador e admin.
- Manter criação, edição, tipos, filtros de Cargo/Pessoas e visão lado a lado com suas permissões atuais de gestor.
- Preservar o filtro salvo e a abertura padrão atual dos professores em “Só os meus”.
- Incluir o usuário e o escopo de acesso na chave da consulta do calendário para evitar reaproveitamento de resultados entre contas.

### 2. Entregar a equipe inteira pelo servidor
Criar uma migração após a última existente (atualmente `0347`):
- Adaptar `fn_eq_itens_do_usuario` para aceitar uma opção interna de visão completa, desativada por padrão, mantendo compatibilidade com chamadas existentes.
- Em `fn_calendario_equipe`, validar a sessão e autorizar a visão completa para professor/admin/coordenador. Nutricionistas e fisioterapeutas sem esses papéis mantêm sua visibilidade atual.
- Na resposta destinada à tela, calcular `meu` dos eventos exclusivamente pela lista de participantes, sem considerar `criado_por`.
- Preservar intervalos, fuso, cancelados fora da tela, cores, recorrências, exceções e grade opcional.
- Manter a função interna restrita ao servidor, sem conceder acesso anônimo ou permitir escolher outro usuário pela tela.
- Não alterar registros de eventos nem adicionar/remover participantes.

### 3. Preservar os detalhes privados
Em `src/pages/CalendarioEquipe.tsx`:
- Para um professor que não participa do evento, mostrar o bloco com título, tipo e horário, sem abrir o painel privado ao clicar.
- Participantes e gestores continuam abrindo o painel atual normalmente.
- Não ampliar as políticas de `equipe_eventos`, notas, combinados ou participantes: liberar a linha inteira de um evento também liberaria sua pauta.

### 4. Filtros e documentação
- Atualizar `src/lib/calendarioEquipe.ts` para respeitar a permissão de visualização separada da gestão e documentar a regra de participação.
- Atualizar as decisões da área em `src/components/calendario-equipe/AGENTS.md`.
- Registrar a tarefa no roadmap sem apagar pendências anteriores.

## Testes e conferência
Adicionar regressões que falhem antes da mudança:
1. Professor pode selecionar “Equipe toda” e ver atendimentos e eventos alheios.
2. “Só os meus” inclui participante e exclui criador não participante, para professor e gestores.
3. Criador que também participa continua incluído.
4. Profissional/consultor continuam incluídos nos atendimentos próprios; Recovery mantém a exceção.
5. Professor não ganha ações de gestão nem acesso a pauta, notas e combinados de eventos alheios.
6. Multicargo, filtros salvos, grade e restrições de alunos/anônimos continuam corretos.
7. Sincronização pessoal ICS continua com a visibilidade e o conteúdo anteriores, sem incluir a equipe inteira.

Usar os testes existentes em `src/test/calendarioEquipe*.test.*` e testes locais PGlite com as migrações atuais e a nova. Preservar os testes históricos das fases anteriores e acrescentar testes do comportamento final.

Antes de concluir, rodar a suíte Vitest completa com trabalhadores limitados, lint dos arquivos alterados, verificação de tipos pelo verificador disponível e conferir a compilação automática. Validar na tela com conta de teste de professor autenticada e 2FA, alternando os dois filtros; informar qualquer impedimento real dessa conferência.

## Limites da mudança
- Não alterar tarefas técnicas dos alunos, notificações, créditos, agenda de serviços, portal do aluno ou promoção da Corrida.
- A regra nova de “Só os meus” vale para a tela do Calendário da Equipe; o feed ICS não muda nesta tarefa.
- Nenhum dado será apagado. A execução exigirá aplicar a migração de funções no banco, após aprovação deste plano.
- Não publicar o app.
