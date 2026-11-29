# Decisões técnicas

## Regras de trabalho

- Toda correção de bug vem acompanhada de um teste de regressão que reproduz o bug (falha antes da correção e passa depois), entregue no mesmo commit. Por quê: o mesmo bug não pode voltar sem ser detectado.
- Antes de concluir qualquer mudança de código, rodar `bunx vitest run` e informar no resumo quantos arquivos e testes rodaram e se todos passaram; se algum falhar, a tarefa não está concluída — corrigir ou reportar a falha. Testes `.test.ts` rodam em ambiente node; se um precisar de DOM, usar `// @vitest-environment jsdom` na primeira linha. Por quê: a suíte só protege o sistema se rodar sempre.
- Código novo ou alterado não usa `any` (usar tipos de `src/integrations/supabase/types.ts`, `unknown` + validação, ou tipos próprios) e não pode deixar erro de lint: rodar `bunx eslint <arquivos alterados>` antes de concluir. Os `any` antigos saem aos poucos, quando o arquivo for mexido. Por quê: tipos corretos pegam erros de dado nulo ou campo errado antes de chegarem à equipe ou aos alunos.

## Decisões

- Portal semestral offers use authenticated actions in promo10-publico and a service-only account resolver delegating to the existing offer/interest RPCs; catalog deadlines and origin live server-side. Why: reuse eligibility and team alerts without exposing another student's prices or accepting a client student ID.

- Student calendar integration uses the existing personal ICS feed, server-generated tokens and account-scoped RPCs; recognized calendar GET requests record first access, manual confirmation is the fallback, and rotation invalidates the previous token. Why: consistent state across devices without retaining device identifiers or treating browser previews as subscriptions.

- Technical task eligibility is enforced by the database task guard using both student status and inactive pipeline membership; workout reports link to the prescribed workout, and assessment inserts/finalization notify protected staff roles. Why: cover every writer, preserve authorship, and avoid orphaned or duplicate technical reminders.
- Workout prescription callbacks use the shared report-navigation hook; existing session autosaves do not reopen reports. Why: keep all prescription methods consistent without interrupting training logs.

- The anniversary retrospective gallery uses the existing public event-photo endpoint and its signed thumbnail/preview URLs, never direct table or storage reads. Why: preserve moderation and private storage while keeping the public page light.

### Onde estão as demais regras (ler o arquivo da área ANTES de mexer, inclusive em SQL, RPCs, migrações e edge functions)
- Planos, contratos, vendas, descontos, créditos, Recovery e serviços pagos: `src/components/planos/AGENTS.md`.
- Financeiro (despesas, Pix, conciliação, encargos, "Cliente desde"): `src/lib/AGENTS.md`.
- Clube, Comunidade, Indicações e pagamentos/desafios do portal: `src/components/clube/AGENTS.md`.
- Site público, rastreamento, fotos e Festa: `src/site/AGENTS.md`.
- Disparo de Mensagens e WhatsApp: `src/components/disparos/AGENTS.md`.
- Avaliações: `src/components/student/assessment/AGENTS.md`.

- Facial: checked RPCs, service-only queue/import, 120s photos, portal flag. Guardian links: staff-issued, hash-only, atomic service consumption, no public tracking. Desk shares app/guardian terms; team keeps its own. Why: protect minors and consistent consent.
- Read scoped AGENTS.md before editing (also src/lib/AGENTS.md, which holds the despesas/Pix payout rules). Consultation F2: `supabase/functions/planos-consultas-previa/AGENTS.md`; monthly card cron: `supabase/functions/planos-recorrencia-diario/AGENTS.md`.
- Checkout /planos rules live in `supabase/functions/planos-checkout/AGENTS.md`.
- Recorrência automática só em planos 2027 (cron `planos-recorrencia-diario`); legado nunca, e `cobrar-recorrencias-diario` fica active=false sem enxergar vendas 2027. Por quê: regra permanente do dono.
- Pix group renewal uses `pix_aut_renovacoes`: prepare inactive plans/suspended cycles eight days early and activate them atomically on their start date through `fn_pix_aut_renovacoes_diario` before normal renewal; never pass a future date to normal renewal. Why: financial preparation must not interrupt current access or release next-cycle benefits early.
- Database grants: new SECURITY DEFINER functions are not executable by `anon` (default privileges revoked); grant `anon` only for public pages, and views must use `security_invoker = on`. Why: views and definer functions bypass RLS and leaked sales/contract data to visitors.
- Staff 2FA: staff routes (ProtectedRoute requireStaff) pass through MfaGate requiring aal2; students and role-less users never see it; 2FA reset only via admin-users reset-mfa (admin, not self, staff target, audit_log). Why: protect team data without affecting the student portal.
- User deletion (admin-users delete) checks linked rows first and only then calls auth deleteUser; profile/roles are cleaned after success. Linking alunos.user_id grants the aluno role by trigger; the Users screen hides aluno-only accounts. Why: no half-deleted users and students never listed as team.
- Home-screen shortcuts: two manifests (aluno id `/portal`, kept for installed shortcuts; equipe `/?app=equipe`), scope `/`; `AppInstalavelSync` picks by route and `AppLayout` forces equipe; equipe is installed from static `public/equipe-app.html`; the `fortem_app` mark is set there and on confirmed staff in standalone (sessionStorage always, localStorage only on iOS, where each shortcut has its own storage) and `AppEquipeGuard` keeps the standalone equipe app off `/portal`. Role checks go through `checarPapelEquipe` (confirmed session; empty list retried) and a non-staff user on a staff route sees `AreaDaEquipe`, never an automatic portal redirect; `/diagnostico-app` shows the allow-listed open/redirect log. Why: iOS ignores JS manifest swaps, Android shortcuts share storage, and a token-less query returns empty roles under RLS.

- Portal push activation shares device subscription state through TanStack Query; incentives use local dismissal and session context limits, and administrative adoption reads existing staff-protected tables without subscription keys. Why: prevent cross-device false positives and preserve notification triggers.
