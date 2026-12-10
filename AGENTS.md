# Decisões técnicas

## Regras de trabalho

- Toda correção de bug vem acompanhada de um teste de regressão que reproduz o bug (falha antes da correção e passa depois), entregue no mesmo commit. Por quê: o mesmo bug não pode voltar sem ser detectado.
- Antes de concluir qualquer mudança de código, rodar `bunx vitest run` e informar no resumo quantos arquivos e testes rodaram e se todos passaram; se algum falhar, a tarefa não está concluída — corrigir ou reportar a falha. Testes `.test.ts` rodam em ambiente node; se um precisar de DOM, usar `// @vitest-environment jsdom` na primeira linha. Por quê: a suíte só protege o sistema se rodar sempre.
- Código novo ou alterado não usa `any` (usar tipos de `src/integrations/supabase/types.ts`, `unknown` + validação, ou tipos próprios) e não pode deixar erro de lint: rodar `bunx eslint <arquivos alterados>` antes de concluir. Os `any` antigos saem aos poucos, quando o arquivo for mexido. Por quê: tipos corretos pegam erros de dado nulo ou campo errado antes de chegarem à equipe ou aos alunos.
- Antes de concluir qualquer mudança de código, rodar `bunx tsc -p tsconfig.app.json --noEmit` (modo estrito ligado); erro de tipo bloqueia a conclusão — corrigir com tipo correto ou checagem real, nunca com `as any` ou `@ts-ignore`. Por quê: o build não checa tipos, então só esta verificação pega valor nulo usado como se existisse.
- Decisão técnica nova vai no AGENTS.md da área (ver índice em Decisões); se a área não tiver arquivo, criar na pasta principal do código e acrescentar uma linha ao índice. Na raiz ficam só regras transversais: segurança, permissões do banco, autenticação/2FA, usuários e regras permanentes do dono. Por quê: a raiz é lida em toda tarefa e tem limite de tamanho.

## Decisões

### Onde estão as demais regras (ler o arquivo da área ANTES de mexer, inclusive em SQL, RPCs, migrações e edge functions)
- Planos 2027, catálogo, contratos, site /planos, preços, descontos, vendas retroativas e promoções: `src/components/planos/AGENTS.md`.
- Plano Semestral, pagamento manual do 1º ciclo e vendas no balcão (planos e produtos): `src/components/student/venda/AGENTS.md`.
- Renovações, créditos mensais, Recovery, serviços pagos e renovação Pix Automático: `supabase/functions/renovar-planos-mensais/AGENTS.md`.
- Financeiro (despesas, Pix, conciliação, encargos, "Cliente desde"): `src/lib/AGENTS.md`.
- Clube, Comunidade, Indicações e pagamentos/desafios do portal: `src/components/clube/AGENTS.md`.
- Site público, rastreamento, fotos e Festa: `src/site/AGENTS.md`.
- Corrida (/corrida, promoção do Semestral): `src/components/corrida/AGENTS.md`.
- Disparo de Mensagens e WhatsApp: `src/components/disparos/AGENTS.md`.
- Avaliações: `src/components/student/assessment/AGENTS.md`.
- Portal do aluno (calendário, push): `src/pages/portal/AGENTS.md`.
- Treinos, prescrição e tarefas técnicas: `src/components/student/workout/AGENTS.md`.
- Agenda de serviços: `src/components/agenda/AGENTS.md`.
- Calendário da Equipe: `src/components/calendario-equipe/AGENTS.md`.
- Suporte da equipe (chat com o Claude, base de conhecimento): `src/components/suporte/AGENTS.md`.
- Relatórios (Análise): `src/pages/relatorios/AGENTS.md`.

- Facial: checked RPCs, service-only queue/import, 120s photos, portal flag. Guardian links: staff-issued, hash-only, atomic service consumption, no public tracking. Desk shares app/guardian terms; team keeps its own. Why: protect minors and consistent consent.
- Read scoped AGENTS.md before editing (also src/lib/AGENTS.md, which holds the despesas/Pix payout rules). Consultation F2: `supabase/functions/planos-consultas-previa/AGENTS.md`; monthly card cron: `supabase/functions/planos-recorrencia-diario/AGENTS.md`.
- Checkout /planos rules live in `supabase/functions/planos-checkout/AGENTS.md`.
- Recorrência automática só em planos 2027 (cron `planos-recorrencia-diario`); legado nunca, e `cobrar-recorrencias-diario` fica active=false sem enxergar vendas 2027. Por quê: regra permanente do dono.
- Database grants: new SECURITY DEFINER functions are not executable by `anon` (default privileges revoked); grant `anon` only for public pages, and views must use `security_invoker = on`. Why: views and definer functions bypass RLS and leaked sales/contract data to visitors.
- Staff 2FA: staff routes (ProtectedRoute requireStaff) pass through MfaGate requiring aal2; students and role-less users never see it; 2FA reset only via admin-users reset-mfa (admin, not self, staff target, audit_log); a staff member may delete one of their own devices via admin-users remove-own-mfa only while another verified device remains and right after confirming that device's code (client verifies, server checks aal2 + fresh TOTP, audit_log). Why: protect team data without affecting the student portal.
- User deletion (admin-users delete) checks linked rows first and only then calls auth deleteUser; profile/roles are cleaned after success. Linking alunos.user_id grants the aluno role by trigger; the Users screen hides aluno-only accounts. Why: no half-deleted users and students never listed as team.
- Home-screen shortcuts: two manifests (aluno id `/portal`, kept for installed shortcuts; equipe `/?app=equipe`), scope `/`; `AppInstalavelSync` picks by route and `AppLayout` forces equipe; equipe is installed from static `public/equipe-app.html`; the `fortem_app` mark is set there and on confirmed staff in standalone (sessionStorage always, localStorage only on iOS, where each shortcut has its own storage) and `AppEquipeGuard` keeps the standalone equipe app off `/portal`. Role checks go through `checarPapelEquipe` (confirmed session; empty list retried) and a non-staff user on a staff route sees `AreaDaEquipe`, never an automatic portal redirect; `/diagnostico-app` shows the allow-listed open/redirect log. Why: iOS ignores JS manifest swaps, Android shortcuts share storage, and a token-less query returns empty roles under RLS.
- `alunos` self-update: students can only change allowlisted columns (`nome`, `telefone`, `email`, `updated_at`, plus initial `user_id` linking) enforced in `alunos_block_self_sensitive_updates` (new columns default to blocked); `alunos_self_select` stays because policies on other tables query `alunos`. Why: prevent students from altering `is_equipe`, `consultor_id`, or internal notes.
- Internal student notes (`observacoes`, `motivo_perda`) live in `alunos_notas_internas` (staff-only RLS, no student policy); legacy columns on `alunos` stay retired/null after Phase 2. Why: students read their own `alunos` row via `alunos_self_select`, which 27 policies require.
- Portal app adoption uses staff-only SELECT grants/RLS and an authenticated self-scoped write RPC; the dashboard cohort mirrors its latest-active-plan definition and excludes team records. Why: prevent student data access and inconsistent adoption totals.
- Auth session resilience: network/timeout errors during `getSession` or background resume must never clear stored `sb-*-auth-token` keys or call `signOut`, and the 4s safety timer must not mark auth ready with `user = null` while a stored token exists; only definitive token errors clear the session (calling `signOut({ scope: "local" })` before removing keys). Why: transient offline/resume states on iOS PWA were dropping valid aal2 sessions and forcing repeated 2FA prompts.
- Social login returns at the root and portal login share confirmed role validation; student linking and audit insertion are best-effort with a shared three-second deadline and failures recorded through registrarDiag, never preventing navigation to the confirmed destination. URL/flag/recent sign-in detect returns, completed sessions stay on voluntary home visits, and standalone students enter the portal. Why: the portal retries linking on load, so optional requests must not strand authenticated users at the root.
- Automatic student linking runs server-side via trigger on `auth.users` (`AFTER INSERT` / `AFTER UPDATE OF email_confirmed_at` → `fn_portal_vincular_por_email`), requiring a confirmed email, a single unlinked non-team student row, and no staff role, with exceptions caught and logged so signup/login never blocks. Role-less accounts stay out of the main team list and are resolved by admins in "Contas sem vínculo" (`admin-users` `link-aluno`). Why: browser-only linking missed users who closed the app before reaching the portal.
