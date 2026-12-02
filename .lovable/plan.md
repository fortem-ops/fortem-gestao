# Sessão da equipe caindo no app do iPhone (2FA pedido a cada abertura)

O 2FA continua obrigatório (MfaGate/decidirMfa e Fase 2 intocados). Objetivo: a sessão só termina num logout de verdade ou num token definitivamente inválido.

## O que os dados mostram (consultado agora)

auth.sessions dos professores citados:
- As sessões antigas **continuam vivas no servidor**: aal2, `not_after` nulo, nenhuma apagada. Ex.: 0ee27071 tem sessão de 23/11 renovada até 30/11 10:02, e uma nova criada 10:02:09 — 4 s depois.
- Mesmo padrão: renovação em 01/12 20:00:49 → sessão nova 20:00:51; renovação 30/11 13:01:46 → nova 13:01:49.
- Em cada sessão, tokens revogados = total − 1: cadeia normal de renovação. **Não há revogação por reuso** (ela apagaria a sessão inteira).
- `not_after` nulo: não há limite de tempo de sessão; os ~23 h não vêm de configuração, vêm do app abandonando a sessão.

Conclusão: o servidor não derruba ninguém. É o app no iPhone que, ao reabrir, perde a sessão local e manda a pessoa ao login, deixando a sessão antiga órfã no servidor.

Limite: os logs de autenticação guardam só alguns minutos; não consegui ver os pedidos de renovação de 30/11–01/12 (erros 400 etc.). As configurações de tempo do token não foram lidas.

## Causa raiz (arquivo e linha)

1. `src/contexts/AuthContext.tsx:81-87` — "safety" de 4 s: ao reabrir o app do segundo plano, o iOS demora a liberar a rede; `getSession()` ainda está renovando o token (o servidor recebe a renovação, como mostram os horários) e o safety marca `isReady` com `user = null`.
2. `src/components/ProtectedRoute.tsx:108` — com `isReady && !user`, redireciona para `/login` (já registrado como `sem_sessao` no diagnóstico local).
3. `src/contexts/AuthContext.tsx:69-73` + `31-38` — se `getSession()` rejeita (erro de rede passageiro), `clearLocalAuthSession()` **apaga primeiro as chaves sb-*-auth-token** e só depois chama `signOut({scope:'local'})`, que então não tem mais token para enviar: a sessão some do celular e fica viva no servidor — exatamente o que os dados mostram.
4. `src/contexts/AuthContext.tsx:97` — no login, `signIn` chama `clearLocalAuthSession()` antes; se a renovação chegou nesse meio-tempo, é apagada também.

Itens descartados: corrida/reuso de token (cadeia normal, sem revogação em massa); service worker (não há de app); AppEquipeGuard/AppInstalavelSync não chamam signOut; "Limpar sessão" e Sair só agem por clique. Armazenamento: o app instalado no iOS tem localStorage próprio, separado do Safari — por isso entrar no Safari não ajuda o app, mas nada no código apaga as chaves fora dos pontos acima.

## Correção

`src/contexts/AuthContext.tsx`:
- `.catch` do `getSession`: só limpar sessão quando o erro for **definitivo** (token inválido/ausente: `refresh_token_not_found`, `invalid_grant`, `session_not_found`, status 400/401/403 do auth). Erro de rede/timeout/aborted: manter tokens, manter estado "carregando" e tentar de novo (ao voltar a conexão `online` e ao `visibilitychange` visível, com até ~3 tentativas espaçadas).
- Safety de 4 s: se houver token salvo no storage, **não** marcar pronto com `user = null`; mostrar o carregador (com "Tentar de novo") até a renovação concluir ou falhar de forma definitiva. Sem token salvo, comportamento atual.
- Função pura nova `src/lib/sessaoAuth.ts`: `classificarErroSessao(erro) → "rede" | "definitivo"` e `deveLiberarSemUsuario({temTokenSalvo, getSessionTerminou})`.
- `clearLocalAuthSession`: chamar `signOut({scope:'local'})` **antes** de apagar as chaves (revoga de fato no servidor quando a limpeza é legítima, sem deixar órfãs).
- `signIn` (linha 97): só limpar a sessão anterior se ela existir e for de outro usuário ou já inválida; não apagar uma sessão válida recém-renovada.
- Ao voltar ao primeiro plano (`visibilitychange`): `startAutoRefresh()`; ao ir para segundo plano: `stopAutoRefresh()` — evita timers congelados disparando renovação sem rede.

Não muda: MfaGate, regras de papel, 2FA, Fase 2, gtag, telas.

## Coleta de dados do celular (opcional, recomendado)

Hoje `registrarDiag` grava só no aparelho. Proposta: enviar ao banco apenas eventos de sessão da equipe (`sessao_perdida_rede`, `sessao_invalida_definitiva`, `redirecionado_login_sem_sessao`, `safety_disparou`) numa tabela `diagnostico_sessao_app` (escrita por RPC com auth.uid() quando houver; sem tokens, sem e-mail; equipe admin só lê). Confirma em produção que a queda parou. Só entra se o dono aprovar.

## Testes de regressão (falham hoje, passam depois)

`src/test/authSessaoRede.test.tsx` (jsdom, client mockado):
1. `getSession` rejeita com erro de rede → chaves sb-*-auth-token continuam no storage e `signOut` não é chamado.
2. `getSession` demora mais de 4 s com token salvo → `isReady` não fica true com `user` nulo (não leva ao login); quando resolve, usuário aparece.
3. Erro definitivo (`refresh_token_not_found`) → sessão limpa, `signOut({scope:'local'})` chamado antes de remover as chaves.
4. `signIn` com sessão válida do mesmo usuário não apaga a sessão antes de autenticar.
`src/test/sessaoAuth.test.ts`: classificação rede × definitivo.

Depois: `bunx vitest run`, `bunx tsc -p tsconfig.app.json --noEmit`, `bunx eslint` nos arquivos alterados. Regra nova no AGENTS.md raiz (autenticação): falha de rede nunca apaga sessão.

## Riscos

- Sem rede de verdade, o professor vê "carregando/Tentar de novo" em vez do login — aceitável, e o login não funcionaria mesmo assim.
- Classificar errado um erro definitivo como rede deixaria a pessoa presa no carregador: mitigado por limite de tentativas e botão Sair.
- Sessões órfãs antigas continuam no servidor até expirarem; inofensivas, podem ser listadas depois.
- Verificação final só no iPhone real (fechar o app, esperar horas, reabrir sem pedir código).
