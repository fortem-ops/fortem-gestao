# Dashboard do admin em "Todos os professores" + relatório de Vencimento de Contratos

## 1. Dashboard inicial

Hoje a tela abre sempre na carteira de quem entrou, inclusive para o admin, que precisa trocar para "Todos os professores" a cada visita.

Mudança:
- Admin: a tela abre sempre em "Todos os professores". Ele ainda pode escolher um professor na lista durante o uso; ao voltar ao Dashboard, a visão volta para "Todos".
- Coordenador (sem ser admin): continua abrindo na própria carteira, podendo trocar, como hoje.
- Professor, nutricionista e fisioterapeuta: nada muda.

## 2. Relatório novo: Vencimento de Contratos

Nova aba "Vencimentos" em Análise › Relatórios, ao lado de "Cancelamentos".

Situação atual dos dados (conferida no banco hoje): 189 contratos ativos de alunos, todos com data final — 100 anuais, 82 mensais e 7 semestrais. Os mensais vencem todo mês e renovam sozinhos, então entram no relatório, mas ficam fora do filtro inicial para não esconder os anuais e semestrais.

### O que a tela mostra

```text
[Período: De __ Até __] [Este mês] [Próx. mês] [30d] [60d] [90d] [Ano]     [Exportar]
[Buscar aluno] [Vigência] [Plano] [Renovação] [Consultor] [Situação]

 Vencem no período | Próximos 30 dias | Já vencidos | Valor em contratos

 Vencimentos por mês   (barras: dez/26, jan/27, fev/27 ...)  -> clicar filtra o mês

 DEZEMBRO 2026 (5)
 Vencimento | Aluno | Plano | Vigência | Início | Faltam | Renovação | Consultor | Valor
 13/12/2026 | ...   | Start+| Anual    | ...    | 4 dias | Manual    | ...       | R$ ...
 JANEIRO 2027 (12)
 ...
```

- Período: datas "De/Até" livres e atalhos (este mês, próximo mês, 30, 60, 90 dias, ano). Abre nos próximos 90 dias.
- Filtros: busca por aluno; vigência (Anual, Semestral, Mensal — abre em Anual + Semestral); plano (Start, Start+, Power, Pro, Corrida etc.); renovação (automática ou manual); consultor; situação do contrato (ativo — padrão —, suspenso, encerrado, cancelado).
- Resumo no topo: quantos vencem no período, quantos nos próximos 30 dias, quantos já passaram da data e continuam ativos, e a soma do valor dos contratos listados.
- Gráfico de barras por mês; clicar em um mês filtra a lista.
- Lista agrupada por mês, ordenada pela data de vencimento, com cor de alerta: vermelho para vencido ou até 7 dias, amarelo até 30 dias. O nome do aluno abre a ficha dele.
- Exportação da lista filtrada (CSV/Excel), igual aos outros relatórios.
- Colaboradores cadastrados como alunos (equipe) ficam fora.
- Só leitura: o relatório não altera contratos nem planos.

Quem vê: admin e coordenação, que já são os únicos com acesso aos contratos. Para os demais, a aba mostra o aviso "Disponível para coordenação e administração".

## Detalhes técnicos

- `src/pages/Dashboard.tsx`: o estado inicial do seletor passa a depender do resultado de `is_admin`: admin -> `"todos"`; demais -> `user.id`. Ajustar o efeito de inicialização para aguardar a resposta de `is_admin` antes de fixar a visão (evita piscar a carteira própria) e atualizar o comentário.
- Sem migração: `contratos` já tem `data_fim`, `data_inicio`, `vigencia_tipo`, `status`, `plano_tipo`, `valor_cobrado`, e RLS de leitura para admin/coordenação. Não há contratos ativos sem `data_fim`, nem plano com mais de um contrato ativo, nem divergência entre data do plano e do contrato.
- Novo `src/lib/vencimentoContratos.ts` (funções puras, sem `any`): cálculo de dias restantes em America/Sao_Paulo com `now` injetável, faixa de alerta, aplicação dos filtros, agrupamento por mês, totais.
- Novo `src/pages/relatorios/Vencimentos.tsx`: consulta `contratos` com `alunos(nome, consultor_id, is_equipe)` e `planos(tipo, renovacao_automatica)`, nomes de consultores via `profiles`; usa `KpiCard`, `ExportMenu` e os componentes de tabela/seleção existentes; tipos de `src/integrations/supabase/types.ts`.
- `src/components/relatorios/RelatoriosLayout.tsx`: item "Vencimentos" (`/relatorios/vencimentos`); `src/App.tsx`: rota nova com carregamento sob demanda.
- Criar `src/pages/relatorios/AGENTS.md` com a regra do relatório (fonte = `contratos.data_fim`; mensal fora do filtro inicial; equipe fora) e acrescentar ao índice da raiz.

## Testes

- `src/test/dashboardVisaoAdmin.test.tsx`: admin abre em "Todos os professores"; coordenador e professor abrem na própria carteira.
- `src/lib/vencimentoContratos.test.ts`: dias restantes na virada do dia em Brasília; faixas de alerta (vencido, 7, 30 dias); filtro de período incluindo as duas pontas; filtros de vigência, plano, renovação, consultor e situação; agrupamento e ordem por mês; equipe fora; totais.
- Teste da tela com dados simulados: padrão Anual + Semestral, troca de filtro, clique no mês e linhas exportadas.
- Rodar `bunx vitest run`, `bunx tsc -p tsconfig.app.json --noEmit` e `bunx eslint` nos arquivos alterados; conferir a tela no preview.

## Fora do escopo

- Planos ativos sem contrato (12 hoje, principalmente Gympass/Total Pass), que não têm contrato para vencer.
- Avisos automáticos de vencimento e qualquer alteração em contratos, renovações ou no card de alertas do Dashboard.

## Optional ideas

- Aplicar a visão "Todos" também para a coordenação.
- Incluir os planos sem contrato em uma seção separada "Planos sem contrato".
