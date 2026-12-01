# Correção: ciclos de crédito acompanham a data final do contrato

## O que a investigação confirmou
- `fn_criar_contrato_tradicional`: linha 128, `(p_data_inicio + INTERVAL '1 month')::date`. `v_data_validade` está na linha 101 e vai para o contrato na linha 118.
- `fn_criar_contrato_tradicional_retroativa`: linha 205, `(v_data_inicio + INTERVAL '1 month')::date`. `v_data_validade` está na linha 178 e vai para o contrato na linha 192.
- Cada função tem uma versão só (sem sobrecarga). `CREATE OR REPLACE` mantém os GRANTs que já existem.
- As rotinas que fazem UPDATE em `contratos.data_fim` são `aluno_licencas_extende_plano`, `fn_reativar_contrato`, `fn_semestral_liberar_ciclo`, `fn_semestral_cancelar` e `fn_semestral_encerrar_sem_pagamento`. Também há o gatilho BEFORE `fn_contratos_agregadora_mes`.
  - `fn_semestral_cancelar` e `fn_semestral_encerrar_sem_pagamento` só mexem em `planos.data_fim`, nunca em contratos. Não há risco.
  - **`fn_semestral_liberar_ciclo` (linha 40)** estende `contratos.data_fim` para `v_ini + 30` a cada ciclo de 30 dias do Semestral. Se o ciclo anterior terminar exatamente no `data_fim` antigo, o gatilho novo esticaria esse ciclo junto. Seriam 2 ciclos ativos e créditos válidos fora do mês. **Efeito indesejado: o gatilho precisa ignorar `semestral_2027`.**
  - **`fn_contratos_agregadora_mes`** recalcula `data_fim` para o fim do mês em todo UPDATE de Gympass/TotalPass (uma linha por check-in). O gatilho precisa ignorar essas linhas também.
  - Os planos 2027 (Start, Power, Pro, Consultoria) usam ciclos mensais de propósito: hoje há 10 ciclos `start_2027` com fim antes do contrato. O gatilho ignora `*_2027` para respeitar "não alterar planos 2027".
- **Reativação: com a regra proposta, o gatilho não faria nada.** `fn_reativar_contrato` só aceita contratos `encerrado`, e os 470 ciclos desses contratos estão `expirado`. Eles ficam fora do filtro `status IN ('ativo','suspenso')`, então o teste "Reativação → ciclo acompanha" falharia. Proposta: no caso de reativação (OLD.status = 'encerrado' → NEW.status = 'ativo'), o ciclo `expirado` com `data_fim = OLD.data_fim` também recebe a nova data e volta a `ativo`. Os outros ciclos expirados continuam intactos. **Decisão do dono.** Sem isso, a reativação fica de fora.
- Os 6 contratos da lista conferem (contrato, ciclo ativo e datas) com o que você passou.
- **Há mais 2 ciclos ativos desalinhados fora da lista:** THIAGO LOPES DUTRA (start, ciclo 2026-10-04 → 2026-11-04, contrato até 2026-12-03, ou seja, já sem créditos) e TALITHA PERALTA (outro, ciclo até 2026-08-01, contrato até 2027-01-01). Ficam fora do UPDATE, a menos que você inclua.

## SQL da migração (`drizzle/migrations/0325_ciclos_credito_data_fim_contrato.sql`)

Parte 1. As duas funções são o `pg_get_functiondef` atual, byte a byte, com uma única troca em cada uma:
```sql
-- fn_criar_contrato_tradicional (linha 128)
-            (p_data_inicio + INTERVAL '1 month')::date, 'ativo');
+            v_data_validade, 'ativo');
-- fn_criar_contrato_tradicional_retroativa (linha 205)
-      (v_data_inicio + INTERVAL '1 month')::date,
+      v_data_validade,
```

Parte 2. Gatilho:
```sql
CREATE OR REPLACE FUNCTION public.fn_contratos_ciclo_acompanha_data_fim()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $fn$
BEGIN
  IF NEW.plano_tipo LIKE '%\_2027' OR NEW.plano_tipo IN ('gympass','totalpass') THEN
    RETURN NEW;
  END IF;
  UPDATE public.ciclos_credito
     SET data_fim = NEW.data_fim
   WHERE contrato_id = NEW.id
     AND data_fim = OLD.data_fim
     AND status IN ('ativo','suspenso');
  -- Reativação (somente se aprovado):
  IF OLD.status = 'encerrado' AND NEW.status = 'ativo' THEN
    UPDATE public.ciclos_credito
       SET data_fim = NEW.data_fim, status = 'ativo'
     WHERE contrato_id = NEW.id
       AND data_fim = OLD.data_fim
       AND status = 'expirado';
  END IF;
  RETURN NEW;
END $fn$;
REVOKE ALL ON FUNCTION public.fn_contratos_ciclo_acompanha_data_fim() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_contratos_ciclo_acompanha_data_fim
AFTER UPDATE OF data_fim ON public.contratos
FOR EACH ROW
WHEN (OLD.data_fim IS DISTINCT FROM NEW.data_fim
      AND OLD.data_fim IS NOT NULL AND NEW.data_fim IS NOT NULL)
EXECUTE FUNCTION public.fn_contratos_ciclo_acompanha_data_fim();
```

Parte 3. Dados (só `data_fim`, sem mexer em créditos):
```sql
UPDATE public.ciclos_credito cc SET data_fim = v.novo
FROM (VALUES
  ('1a689048-22da-47fd-800f-41568a3bfd36'::uuid, date '2026-11-22', date '2026-12-08'), -- Marcos Fuhr
  ('7d35845c-8b15-46d4-887c-1e3a2cf28fcd', date '2026-12-03', date '2026-12-13'),       -- Laura Ferrari Montemezzo
  ('b7aecdcd-18af-45bb-94ba-84da4f69669b', date '2027-01-28', date '2027-02-13'),       -- Marcelo Melim
  ('f512deb2-dbb2-4740-a07e-c5bb69f579ac', date '2027-04-30', date '2027-05-10'),       -- Frederico Muller
  ('f3bb29f2-3b9e-4610-9158-6f36b1beda2a', date '2027-05-11', date '2027-05-26'),       -- Guilherme Zaffari
  ('a2f72ace-653e-4394-9b8b-6f8089cf8fe3', date '2027-05-11', date '2027-05-26')        -- Karina Nery
) AS v(contrato_id, antigo, novo)
WHERE cc.contrato_id = v.contrato_id AND cc.data_fim = v.antigo
  AND cc.status IN ('ativo','suspenso');
```

## Testes de regressão
1. `src/test/ciclosCreditoDataFimContrato.test.ts` (vitest, node), lendo a migração. Falha hoje porque o arquivo não existe. Verifica que:
   - as duas funções não têm `INTERVAL '1 month'` no INSERT em ciclos_credito e usam `v_data_validade`;
   - há `AFTER UPDATE OF data_fim ON public.contratos` com a cláusula WHEN, `data_fim = OLD.data_fim`, `status IN ('ativo','suspenso')`, a exclusão de `_2027`/agregadoras, `search_path` e REVOKE.
2. Cenários no banco: um script SQL em `BEGIN … ROLLBACK`, rodado antes da migração (para mostrar a falha) e depois, com a saída colada. Cobre:
   - venda anual → ciclo.data_fim = contrato.data_fim;
   - licença de N dias → ciclo +N; remoção da licença → volta;
   - reativação → ciclo acompanha (se aprovada);
   - ciclo anterior e ciclo expirado sem mudança;
   - Semestral e Start 2027 sem mudança.
3. Rodar `bunx vitest run`, tsc e eslint, e depois uma consulta que confirme os 6 ciclos alinhados.

## Riscos
- Edição manual do término também estende o ciclo. É o que a regra do dono quer.
- Encurtar o término (remover licença) também encurta o ciclo. É o esperado.

## Fora do escopo
- `fn_agendar_treino`, regra do Livre, ciclos ausentes (Alonso, David), planos 2027 e Semestral.
