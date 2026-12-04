# Calendário da Equipe — Fase 1 (somente leitura + filtros)

## O que foi conferido no banco e no código (hoje)
- `agenda_servicos`: `atividade, tipo ('fixo'|'avulso'), dia_semana, horario_inicio/fim (time), data_especifica (date), data_inicio (date), profissional_id, consultor_id, aluno_id, local, observacoes`.
- Contagem atual: avulsos com aluno — Treino Experimental 92 (58 com consultor), Avaliação Funcional 46 (31 com consultor), Nutrição 29, Reabilitação 96, Recovery 4. Fixos (grade): Nutrição 20, Reabilitação 21, Recovery 37.
- Existem 12 avulsos **sem aluno** (1 AF, 1 Nutrição, 9 Reabilitação): são as substituições criadas pela edição "avulsa" (linha avulsa + exceção). Não entram como agendamento; entram como grade daquele dia (ver abaixo).
- `agenda_servicos_excecoes (agenda_id, data_excecao)` cancela um fixo numa data.
- `is_staff(uuid)` já existe (papéis de equipe + perfil ativo); `is_admin` existe. `AddAgendaDialog` recebe `editEvent` (hoje `any`) e é aberto em `src/pages/Agenda.tsx:648`.
- Menu: `src/components/AppSidebar.tsx`; não há um grupo literalmente chamado "Equipe" — ver Decisões.
- Última migração: `0338`; a nova será `0339`.

## Migração 0339_fn_calendario_equipe.sql
```sql
CREATE INDEX IF NOT EXISTS idx_agenda_servicos_avulso_data
  ON public.agenda_servicos (data_especifica) WHERE tipo = 'avulso';
CREATE INDEX IF NOT EXISTS idx_agenda_excecoes_agenda_data
  ON public.agenda_servicos_excecoes (agenda_id, data_excecao);

CREATE OR REPLACE FUNCTION public.fn_calendario_equipe(
  p_inicio timestamptz, p_fim timestamptz, p_incluir_grade boolean DEFAULT false)
RETURNS TABLE (origem text, id uuid, tipo text, titulo text,
  inicio timestamptz, fim timestamptz, aluno_nome text,
  profissional_id uuid, consultor_id uuid, participantes uuid[],
  cor text, meu boolean, grade boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ver_tudo boolean;
  d_ini date := (p_inicio AT TIME ZONE 'America/Sao_Paulo')::date;
  d_fim date := (p_fim    AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  IF v_uid IS NULL OR NOT public.is_staff(v_uid) THEN
    RAISE EXCEPTION 'acesso negado' USING ERRCODE = '42501';
  END IF;
  IF p_fim <= p_inicio OR p_fim - p_inicio > interval '62 days' THEN
    RAISE EXCEPTION 'intervalo inválido' USING ERRCODE = '22023';
  END IF;
  v_ver_tudo := public.has_role(v_uid,'admin') OR public.has_role(v_uid,'coordenador');

  RETURN QUERY
  WITH ag AS (   -- agendamentos reais
    SELECT a.*, a.data_especifica AS dia FROM agenda_servicos a
    WHERE a.tipo='avulso' AND a.aluno_id IS NOT NULL
      AND a.data_especifica BETWEEN d_ini AND d_fim
  ), grade AS ( -- fixos expandidos por data, menos exceções, + avulsos sem aluno
    SELECT a.*, g::date AS dia FROM agenda_servicos a
    CROSS JOIN generate_series(d_ini, d_fim, interval '1 day') g
    WHERE p_incluir_grade AND a.tipo='fixo'
      AND extract(dow FROM g)::int = a.dia_semana
      AND (a.data_inicio IS NULL OR g::date >= a.data_inicio)
      AND NOT EXISTS (SELECT 1 FROM agenda_servicos_excecoes e
                      WHERE e.agenda_id=a.id AND e.data_excecao=g::date)
    UNION ALL
    SELECT a.*, a.data_especifica FROM agenda_servicos a
    WHERE p_incluir_grade AND a.tipo='avulso' AND a.aluno_id IS NULL
      AND a.data_especifica BETWEEN d_ini AND d_fim
  ), tudo AS (
    SELECT ag.*, false AS eh_grade FROM ag UNION ALL SELECT grade.*, true FROM grade
  )
  SELECT 'servico', t.id, t.atividade, t.atividade,
    (t.dia + t.horario_inicio) AT TIME ZONE 'America/Sao_Paulo',
    (t.dia + t.horario_fim)    AT TIME ZONE 'America/Sao_Paulo',
    al.nome, t.profissional_id, t.consultor_id,
    array_remove(ARRAY[t.profissional_id, t.consultor_id], NULL),
    CASE t.atividade WHEN 'Treino Experimental' THEN '#2563EB'
      WHEN 'Avaliação Funcional' THEN '#EA580C' WHEN 'Nutrição' THEN '#16A34A'
      WHEN 'Reabilitação' THEN '#0D9488'
      WHEN 'Recovery (Bota de Compressão)' THEN '#DB2777' ELSE '#64748B' END,
    (v_uid IN (t.profissional_id, t.consultor_id)),
    t.eh_grade
  FROM tudo t LEFT JOIN alunos al ON al.id = t.aluno_id
  WHERE v_ver_tudo
     OR t.atividade = 'Recovery (Bota de Compressão)'
     OR (t.atividade IN ('Treino Experimental','Avaliação Funcional')
         AND v_uid IN (t.profissional_id, t.consultor_id))
     OR (t.atividade IN ('Nutrição','Reabilitação') AND t.profissional_id = v_uid)
     OR (t.eh_grade AND t.profissional_id = v_uid);   -- própria grade
END $$;

REVOKE ALL ON FUNCTION public.fn_calendario_equipe(timestamptz,timestamptz,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_calendario_equipe(timestamptz,timestamptz,boolean) TO authenticated, service_role;
```
Notas:
- `profissional_id`/`consultor_id` são `auth` user ids (mesmo valor usado hoje pela Agenda) — confirmo na execução antes de aplicar; se forem `profiles.id`, a comparação passa a ser via `profiles.user_id`.
- Fuso: `date + time` é hora de parede de Brasília convertida para `timestamptz` com `AT TIME ZONE 'America/Sao_Paulo'`; a tela recebe ISO e exibe com `toZonedTime(…,'America/Sao_Paulo')`. O intervalo de entrada é convertido para datas locais antes de filtrar.
- Exceções: só afetam a grade (fixos). Agendamentos avulsos com aluno são linhas próprias e não são cancelados por exceção.
- Limite de 62 dias evita expansões grandes (visão Mês pede ~6 semanas).
- Fase 2: a coluna `origem` + `participantes[]` já existe; a Fase 2 troca o corpo por `servicos UNION ALL eventos` sem mudar a assinatura nem a tela.
- Grade também segue visibilidade: admin/coord veem toda; demais veem Recovery e a própria.

## Arquivos novos
- `src/lib/calendarioEquipe.ts` — tipos (`ItemCalendario` a partir de `types.ts`), cores/estilos AA (fundo `cor`+10% / texto tom 800), filtros puros (`aplicarFiltros`, `agruparPorProfissional` com marca "consultor", `diasVisiveis(semFimDeSemana)`), `carregarFiltrosSalvos/salvarFiltros` (localStorage por `user.id`, try/catch).
- `src/hooks/useCalendarioEquipe.ts` — `useQuery` chamando `supabase.rpc('fn_calendario_equipe', …)` pelo intervalo visível.
- `src/pages/CalendarioEquipe.tsx` — cabeçalho (navegação, Hoje, seletor Dia/Semana/Mês/Lista, "Equipe lado a lado" no Dia só admin/coord).
- `src/components/calendario-equipe/`: `FiltrosPainel.tsx` (Visualizar, Tipos com cor, Cargo, Pessoas com busca via `fn_listar_profissionais`, grade, fim de semana), `VisaoGrade.tsx` (Dia/Semana, 06:00–21:00, seg–sex por padrão), `VisaoMes.tsx`, `VisaoLista.tsx`, `VisaoLadoALado.tsx` (coluna por profissional + coluna fixa "Recovery (bota)"), `BlocoItem.tsx`, `AGENTS.md`.
- "Equipe toda" e "lado a lado" ficam ocultos para quem não é admin/coord; mesmo assim a função já só devolve o permitido.

## Arquivos alterados
- `src/App.tsx`: rota `/calendario-equipe` dentro de `ProtectedRoute requireStaff` (passa pelo MfaGate como as demais telas da equipe), lazy.
- `src/components/AppSidebar.tsx`: item "Calendário da Equipe" (ícone `CalendarDays`) no grupo da Agenda de Serviços/Agenda de Treinos, visível a todos os papéis de equipe.
- `src/components/agenda/AddAgendaDialog.tsx`: só o tipo de `editEvent` sai de `any` para um tipo exportado (sem mudar comportamento).
- `AGENTS.md` raiz: linha no índice apontando para `src/components/calendario-equipe/AGENTS.md`. `roadmap.md`: só acrescentar linhas (Fases 2–4).

## Clique no serviço
- Ao clicar, a tela busca a linha completa (`select * from agenda_servicos where id=…`, já liberada pelo RLS de equipe) e abre `<AddAgendaDialog open editEvent={linha} cellDate={dia} onSaved={refetch} />`, o mesmo diálogo da Agenda. Assim toda regra de créditos, escopo avulso/recorrente e push continua a do diálogo.
- Se o RLS de `agenda_servicos` não permitir a edição àquele papel, o diálogo se comporta como hoje na Agenda (sem regra nova). Itens de grade abrem o diálogo com `prefill` igual à Agenda.

## Testes (escritos primeiro, falhando antes)
Banco — `src/test/calendarioEquipeFuncao.test.ts`: lê o SQL da migração e roda num Postgres local (pg-mem não suporta plpgsql; usarei o padrão já existente no projeto para testes de SQL — se não houver, executo a função contra a nuvem com `set_config('request.jwt.claims', …)` dentro de transação com ROLLBACK, e o teste vitest cobre a regra pura espelhada). Um caso por papel:
1. professor vê só seus Experimentais/AF + Recovery;
2. consultor recebe `meu=true` nos agendamentos em que é consultor;
3. nutricionista só a própria Nutrição + Recovery;
4. fisioterapeuta só a própria Reabilitação + Recovery;
5. todos veem Recovery com nome do aluno;
6. admin e coordenador veem tudo;
7. aluno (e anônimo) recebe erro 42501;
8. exceção remove o fixo da grade naquela data; fixo com `data_inicio` futura não aparece;
9. horário 07:00 em Brasília volta como 10:00Z.
Tela — `src/test/calendarioEquipe.test.ts(x)`: filtros (Só os meus inclui consultor; tipos; cargo; pessoas), dias seg–sex/fim de semana, lado a lado com coluna Recovery e marca "consultor", filtros salvos com localStorage quebrado não derrubam a tela, clique abre `AddAgendaDialog` com o `editEvent` certo.
Depois: `bunx vitest run`, `tsc -p tsconfig.app.json --noEmit`, `eslint` nos alterados, build.

## Riscos
- Desempenho no Mês com grade ligada: ~78 fixos × 42 dias ≈ 3.300 linhas — aceitável; índices acima cobrem os avulsos.
- Edição pelo diálogo para papéis sem permissão de escrita: comportamento igual ao da Agenda atual.
- Nome de atividade é texto livre; atividades fora das 5 conhecidas aparecem só para admin/coord, em cinza.

## Decisões / pontos de discordância
1. **Tema:** a memória do projeto registra o software no tema escuro (`.dark`, fundo hsl(220 20% 8%)) e `src/index.css` tem os dois temas. Vou usar só os tokens (funciona nos dois); as cores de bloco "fundo claro + texto escuro" ficam com contraste AA no claro e, no escuro, uso fundo do tom a 20% e texto tom 200. Confirme se é isso.
2. **Menu:** não existe grupo "Equipe" no menu; proponho ao lado da Agenda de Serviços. Alternativa: junto de "Equipe Ponto" (mas esse grupo é só coordenação).
3. **Grade de disponibilidade** respeita a mesma visibilidade (não-admin vê só a própria + Recovery). Se quiser grade de todos para todos, é uma linha a mudar.
4. **Avulsos sem aluno** (substituições) tratados como grade, não como agendamento.
5. Parâmetro extra `p_incluir_grade` (padrão false) além dos dois pedidos, para não expandir fixos à toa.
