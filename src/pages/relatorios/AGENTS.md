# Relatórios (Análise › Relatórios)

- Vencimentos (`Vencimentos.tsx` + `src/lib/vencimentoContratos.ts`): source is `contratos.data_fim` only (plans without a contract are out); team members registered as students are excluded; monthly contracts are available but off in the initial filter; read-only; visible to coordination/admin (same as `contratos` RLS). Filters live in the URL. Why: monthly contracts renew every month and would hide the annual/semestral ones the owner needs to act on.
