# Livre no portal: agendar sem crédito e mostrar "Livre"

## Verificado agora (banco e código)
- `fn_agendar_treino` (portal): após vagas, se não for corrida busca ciclo ativo com saldo > 0; sem ciclo → `sem_creditos`. Sem regra Livre.
- `fn_saldo_creditos_treino_aluno`: critério Livre = contrato `status='ativo'`, `frequencia_semanal=5`, `data_fim IS NULL OR data_fim >= CURRENT_DATE`; retorna `tipo:'livre'`, saldo NULL. **Só para equipe** (exige admin/coordenador/professor → `sem_permissao` para aluno). O portal não a usa.
- Portal lê o saldo direto de `ciclos_credito` (`PortalHome.tsx:91-103, 258-262, 396`; `PortalAgenda.tsx:140-160, 856`). Na agenda, `semCreditos = !isCorrida && saldo <= 0` (`PortalAgenda.tsx:1124`) bloqueia o horário na tela antes mesmo da RPC. O aviso do recesso aparece quando há ciclo (`PortalAgenda.tsx:160`, `PortalHome.tsx:265`).
- `fn_cancelar_treino_agendamento`: só devolve crédito se `credito_debitado AND ciclo_id IS NOT NULL` → Livre (false/NULL) **nunca gera saldo**. Ressalva: grava `credito_estornado = _dentro_prazo` e a mensagem diz "crédito estornado" mesmo sem débito — só texto; fica como está (fora do escopo), ver Opcional.

## Helper único — é seguro
`fn_aluno_eh_livre(p_aluno_id uuid) RETURNS boolean`, `STABLE SECURITY DEFINER`, `search_path public, pg_temp`, mesmo critério. Execução **só service_role** (revogada de PUBLIC/anon/authenticated): é chamada de dentro de funções DEFINER, então não precisa de grant e não expõe dado de outro aluno. Trocar as três funções por chamada ao helper é seguro porque o critério é idêntico; `fn_agendar_treino_equipe` e `fn_saldo_creditos_treino_aluno` são recriadas a partir do `pg_get_functiondef` atual trocando **somente** o bloco `SELECT EXISTS(...) INTO _eh_livre` por `_eh_livre := public.fn_aluno_eh_livre(...)` (teste confere que o resto é igual).

Para o front: `fn_portal_treino_livre() RETURNS boolean` = `fn_aluno_eh_livre(fn_current_aluno_id())`, grant `authenticated` (só responde sobre o próprio aluno).

## SQL da migração `0326_portal_agendar_treino_livre.sql`
```sql
CREATE OR REPLACE FUNCTION public.fn_aluno_eh_livre(p_aluno_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public','pg_temp' AS $f$
  SELECT EXISTS (
    SELECT 1 FROM public.contratos c
    WHERE c.aluno_id = p_aluno_id AND c.status = 'ativo' AND c.frequencia_semanal = 5
      AND (c.data_fim IS NULL OR c.data_fim >= CURRENT_DATE));
$f$;
REVOKE ALL ON FUNCTION public.fn_aluno_eh_livre(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_aluno_eh_livre(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.fn_portal_treino_livre()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public','pg_temp' AS $f$
  SELECT COALESCE(public.fn_aluno_eh_livre(public.fn_current_aluno_id()), false);
$f$;
REVOKE ALL ON FUNCTION public.fn_portal_treino_livre() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.fn_portal_treino_livre() TO authenticated, service_role;

-- fn_agendar_treino: corpo atual idêntico (linhas 1-91), acrescentando
-- no DECLARE: _eh_livre boolean := false;
-- e, entre o bloco de corrida (END IF) e o SELECT do ciclo:
  _eh_livre := public.fn_aluno_eh_livre(_aluno_id);
  IF _eh_livre THEN
    INSERT INTO treino_agendamentos (
      aluno_id, slot_id, data, horario_inicio, horario_fim,
      status, ciclo_id, credito_debitado, created_by
    ) VALUES (
      _aluno_id, p_slot_id, p_data, _horario_inicio, _horario_fim,
      'agendado', NULL, false, auth.uid()
    ) RETURNING id INTO _agendamento_id;
    RETURN jsonb_build_object('ok', true, 'agendamento_id', _agendamento_id, 'livre', true);
  END IF;
-- resto (ciclo, sem_creditos, débito, creditos_restantes) inalterado.
-- Mantidos os grants atuais de fn_agendar_treino(uuid, date).

-- fn_agendar_treino_equipe e fn_saldo_creditos_treino_aluno: CREATE OR REPLACE
-- com o corpo atual, trocando só o SELECT EXISTS ... INTO _eh_livre por
-- _eh_livre := public.fn_aluno_eh_livre(<param aluno>); grants mantidos.
```
Ordem respeita: somente_online, slot, dia, data/horário passado, 1 por dia, vagas, corrida → Livre → ciclo. Haroldo (Consultoria Online) continua `somente_online`.

## Front (portal)
- `src/pages/portal/PortalHome.tsx`: query `fn_portal_treino_livre`; se Livre, cartão "Créditos de treino" mostra **"Livre"** + rótulo do plano, sem número/barra/"de X restantes"; sem aviso de recesso (asterisco some).
- `src/pages/portal/PortalAgenda.tsx`: mesma query; contador mostra "Livre"; `semCreditos = !isCorrida && !livre && saldo <= 0`; toast de sucesso com `result.livre` → "Treino agendado." (sem contagem); aviso do recesso só se `!livre`.
- Novo `src/lib/portalTreinoLivre.ts`: `exibicaoSaldoTreino({livre, saldo})` → `{ texto: "Livre" | número, bloqueia: boolean }`, usado nas duas telas (testável).

## Testes de regressão (escritos antes; falham hoje)
- `src/test/portalAgendarTreinoLivre.test.ts` (lê a migração): helper com o critério exato; `fn_agendar_treino` chama `fn_aluno_eh_livre` depois de `ja_agendado_neste_dia`/`sem_vagas` e antes do `FROM ciclos_credito`; ramo Livre insere `NULL, false` e não faz `UPDATE ciclos_credito`; `sem_creditos` e `creditos_restantes`/débito de 1 continuam; `somente_online` continua primeiro; equipe e saldo chamam o helper; grants corretos.
- `src/test/portalTreinoLivreExibicao.test.tsx` (jsdom): Livre → "Livre", sem número, não bloqueia; não-Livre com 0 → bloqueia; com saldo → número.
- Banco em `BEGIN … ROLLBACK` após aplicar: como Airton/Luiz Felipe (Livre) agenda sem ciclo e sem débito; 2º no mesmo dia → `ja_agendado_neste_dia`; aluno não-Livre sem ciclo → `sem_creditos`; com saldo debita 1; Haroldo → `somente_online`. Se a sessão não puder simular `fn_current_aluno_id`, reporto.
- Depois: vitest, tsc, eslint, conferência dos 6 alunos citados.

## Riscos
- Fabricio (Start+ Livre com ciclo de 156) deixa de consumir crédito no portal — é a regra do dono (Livre não consome).
- Edna (Pro 2027 Livre) passa a agendar sem débito: coberto pela regra Livre, sem tocar vendas 2027.

## Opcional (não incluído)
- Cancelamento: gravar `credito_estornado = _dentro_prazo AND credito_debitado` para a mensagem não dizer "crédito estornado" a aluno Livre.
