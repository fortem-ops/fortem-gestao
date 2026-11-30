# Plano — desempenho da home pública (soufortem.com.br)

Meta: celular ≥ 85, LCP ≤ 2,5 s, TBT ≤ 200 ms. Uma etapa por vez, com aprovação antes da seguinte. Cada correção traz seu teste de regressão no mesmo commit.

## Etapa 1 — JavaScript (causa principal do LCP)

Causa confirmada: `src/App.tsx:5-24` importa direto (sem lazy) código do sistema e do portal, que vai para o chunk inicial de toda rota, inclusive `/`: `Login` (traz framer-motion/motion-dom), `AppLayout` (sidebar, radix), `PortalLayout`, `StudentPortalProvider`, `RequireStudent`/`PortalInicio`, `AgendaGuard`, `ProtectedRoute`, `AppEquipeGuard`, `CartProvider`, `DiagnosticoSessao`, `OAuthPortalReturn`, `AuthProvider` envolvendo tudo. A home já é lazy (`SitePaginas`), então o `<img>` do hero só aparece depois do chunk principal (~977 KB bruto) + chunk do site: é o "atraso de renderização" de 1,7 s.

Correção:
- Trocar os imports diretos acima por `lazyWithReload` (já existe em `src/lib/lazyWithReload`).
- Separar a árvore: rotas públicas sem `AuthProvider`/`StudentPortalProvider`/`CartProvider`; esses providers passam a envolver só `/equipe/*`, `/portal/*`, `/store`. Antes, mapear quais páginas públicas usam `useAuth` (ex.: `/planos`, `/corrida`) e mantê-las com o provider.
- `manualChunks` em `vite.config.ts` só se ainda sobrar vendor grande.
- Pré-renderização da home: avaliar depois (o template atual é SPA; pré-render estático do HTML de `/` com o hero já dentro). Custo médio; só se a etapa 1 não bastar.

Arquivos: `src/App.tsx`, eventualmente `src/components/AppInstalavelSync.tsx`, `vite.config.ts`.

Testes:
- `src/test/homeSemSistema.test.ts` (node): percorre o grafo de imports estáticos a partir de `src/site/` e da parte síncrona de `App.tsx` e falha se alcançar `src/pages/portal`, `src/components/portal`, `AppLayout`, `pages/Login`, `framer-motion`.
- Teste de build (`scripts/` + vitest lendo `dist/.vite/manifest.json`): chunk de entrada + chunk de `/` ≤ **180 KB gzip** (hoje ~294 KB só no principal).

Riscos: tela branca curta em rotas do sistema (mitigado por `Suspense` com skeleton); redirecionamentos OAuth/app instalado que dependem de `AuthProvider` global — testar `/portal/login`, `/equipe`, atalho do app.

## Etapa 2 — Imagens

Causa: fotos servidas pela CDN sem `srcset` fora do hero; `estrutura-vestiarios-1.webp` com 1,17 MB. A CDN já aceita `?w=N` (confirmado na etapa 4-2). Hero já tem srcset + preload + fetchpriority (feito).

Correção:
- Em `src/site/fotos.ts`, helper `srcSetCdn(url)` → `?w=400 400w, ?w=800 800w, ?w=1280 1280w`; `PlaceholderFoto` aplica por padrão às fotos estáticas (mantendo a regra: nunca em foto trocada pela equipe), com `sizes` por página (ex. grade 3 colunas: `(min-width:1024px) 33vw, 100vw`).
- Garantir `width`/`height` no registro de fotos (já tem dimensões intrínsecas) em toda `<img>` do site.
- Vestiário: reenviar versão comprimida (≤ 300 KB original, WebP q≈75, 1920px) via novo upload de asset e trocar o ponteiro.

Arquivos: `src/site/fotos.ts`, `src/site/components/PlaceholderFoto.tsx`, páginas de Estrutura/Equipe/Home em `src/site/`, ponteiro do vestiário.

Testes:
- `src/test/siteImagens.test.tsx` (jsdom): renderiza Home, Estrutura e Equipe e falha se alguma `<img>` estática não tiver `srcset`, `width` e `height`.
- Limite de peso: teste que lê os `.asset.json` (campo de tamanho, se existir; senão script opcional que faz HEAD na CDN, fora da suíte padrão) e falha acima de 150 KB para a variante ≤ 800w.

Risco: baixo; foto trocada pela equipe continua sem srcset.

## Etapa 3 — CSS e fontes que bloqueiam renderização

Uso encontrado: Archivo (site público, comercio, cookies — 18 ocorrências), DM Sans e Inter (sistema, via `tailwind.config.ts`), Manrope (2 refs em `src/index.css`, verificar se ainda é usada).

Correção:
- Site público: só Archivo 400/500/700 (confirmar 600/800/900). DM Sans/Inter/Manrope saem do `index.html` e passam a ser carregadas só pelo sistema/portal (link injetado no layout do sistema) ou removidas se sem uso.
- Self-host de Archivo (woff2 subset latin) com `font-display: swap` e `<link rel="preload" as="font" crossorigin>`; remove 2 conexões externas.
- CSS crítico inline: avaliar só depois da etapa 1 (o CSS do site já é escopado); provável ganho pequeno.

Arquivos: `index.html`, `src/index.css`, `src/site/site.css`, layout do sistema/portal, `public/fonts/`.

Teste: atualizar `src/test/indexHtmlDesempenho.test.ts` — sem `fonts.googleapis.com` no `index.html`, preload da fonte Archivo presente, `@font-face` com `font-display: swap`.

Risco: médio — sistema da equipe ficar com fonte errada se o carregamento separado falhar; conferir telas do sistema e portal.

## Etapa 4 — Google Tag em dobro e antes do consentimento

Já confirmado: `iniciarGtag` tem trava `gtagIniciado` (`src/site/rastreamento.ts:58-64`) e não há `StrictMode` em `src/main.tsx`, então o código não injeta 2 vezes. Hipótese a verificar primeiro: a segunda carga de ~162 KB é o próprio gtag puxando o destino vinculado (conta Google Ads ligada a GA4/outro AW), não o nosso código. Verificação: rodar a home no navegador, contar `<script src*="gtag/js">` no DOM e as requisições de rede (se 1 script no DOM e 2 requisições → origem é a conta Google).

Correção:
- Carregar o gtag só após "Aceitar" (hoje é carregado já com Consent Mode negado em `RastreamentoPublico.tsx:41`). Decisão do dono: isso perde a modelagem de conversões do Consent Mode; confirmar antes.
- Trava também pelo DOM (`document.querySelector('script[src*="gtag/js"]')`) além da variável.
- Se a 2ª carga vier da conta: desvincular o destino no Google Ads (ação do dono, fora do código).

Arquivos: `src/site/rastreamento.ts`, `src/site/RastreamentoPublico.tsx`, `src/site/AGENTS.md`.

Teste: `src/test/rastreamentoGtagUnico.test.ts` (jsdom): chamar `iniciarGtag()` 2× → 1 script; sem consentimento → 0 scripts; após aceitar → 1.

Risco: médio — menos dados de conversão de quem não aceita.

## Etapa 5 — Lighthouse CI

- `lighthouserc.json`: `collect.url = ["https://soufortem.com.br/"]`, `numberOfRuns: 3`, preset celular; `assert`: `categories:performance ≥ 0.85`, `largest-contentful-paint ≤ 2500`, `total-blocking-time ≤ 200`, `cumulative-layout-shift ≤ 0.1` (todos `error`, mediana das 3).
- Rodar via GitHub Actions (`.github/workflows/lighthouse.yml`) após o publish — exige o repositório conectado ao GitHub e um gatilho (manual/agendado diário, já que o publish do Lovable não dispara Action). Alternativa: rodar `bunx @lhci/cli autorun` localmente após cada etapa.
- Começar com `warn` e virar `error` depois da etapa 3.

Risco: variação do PageSpeed entre execuções; por isso mediana de 3.

## Ordem e verificação de cada etapa
Etapa 1 → 2 → 3 → 4 → 5. Em cada uma: teste novo falha antes e passa depois, `bunx vitest run`, `tsc` estrito, eslint dos arquivos, `vite build`, e medição no PageSpeed do celular após publicar.
