# Desempenho da home — Problemas A (atraso do hero) e B (fotos "duplicadas")

## O que a investigação confirmou

### Problema A — a hipótese da RPC NÃO se confirma
- `src/site/components/PlaceholderFoto.tsx:20-29`: o `<img>` é desenhado na hora com a foto padrão (`srcFinal = ajuste?.src ?? src`); não há `opacity`, `hidden` nem espera pela RPC. A RPC só troca a foto se a equipe tiver trocado (hoje não trocou).
- Medido no navegador (localhost): todas as 16 fotos entram no DOM no mesmo instante (1.781 ms); a RPC `fn_site_fotos_publico` só começa depois (1.862 ms). Zero desmontagens quando ela responde.
- Sem animações de entrada: `site.css` não tem `@keyframes`/`opacity` no hero; a home não usa framer-motion.
- Causa raiz real: o `<img>` do hero só existe depois que o JavaScript monta a página, e a página está numa cascata de arquivos:
  1. `index-*.js` (entrada) →
  2. `src/App.tsx:112` carrega `SiteHome` sob demanda (`lazyWithReload(() => import("./site/pages/SitePaginas"))`, com `Suspense fallback={null}` em `App.tsx:208`) →
  3. esse pedaço puxa mais 9 arquivos pequenos (SiteLayout, fotosAjuste, useQuery, useBaseQuery, config, ícones chevron/menu/x/star/message-circle).
  Na produção (medido): a foto termina de baixar em 884 ms, mas `SitePaginas` só chega em 856 ms e ainda falta executar. O preload faz a foto chegar cedo; quem atrasa é o JS. No celular do PageSpeed (CPU 4× mais lenta) isso vira os ~1,9 s de "atraso de renderização".
- O `client-*.js` (54,7 KB) carrega logo de cara por DOIS motivos, ambos ao montar a página:
  - `src/site/SiteLayout.tsx:64-80` (`useSessaoEquipe`): importa o client para ver se é alguém da equipe (atalho "painel").
  - `src/site/fotosAjuste.ts:48-55` (`useAjustesFotosSite`): importa o client para a RPC.
  Ele não bloqueia o desenho, mas disputa rede e processador com o hero no celular lento.
- Fontes: o CSS do Google Fonts (4 famílias) continua bloqueando a primeira pintura (FCP 3,1 s). Isso é a Etapa 3 do plano anterior; fica fora daqui.

### Problema B — duplicação NÃO reproduzida no app
- Na produção (Chromium, celular 412 px, rolando até o rodapé): 18 `<img>` no DOM = 16 fotos únicas + logo no cabeçalho e no rodapé. Cada foto de Estrutura e Equipe é baixada UMA vez (1 resposta 200 cada).
- MutationObserver desde o primeiro byte: nenhuma `<img>` desmontada/remontada quando a RPC responde; `SitePublicoShell` e o `Suspense` não remontam nada; as `key` são estáveis (`SiteHome.tsx:105` `key={f}`, `:123` `key={p.nome}`); não há carrossel.
- Única repetição real: `home-hero.webp?w=640` aparece 2× (preload do `index.html:10` + o `<img>`); a 2ª vem do cache em 1 ms, sem novo download.
- Lighthouse 12 rodado aqui contra a produção não listou as fotos (abaixo da dobra, `loading="lazy"`), então não consegui ver a lista dupla que o PageSpeed mostra. Provável explicação: o PageSpeed lista por ocorrência no relatório (e os "motivos" de cada foto aparecem como sub-linhas), não um download duplo. Sem o JSON do PageSpeed não confirmo; o 1º passo de B é conferir isso.

## Correções propostas

### A1 — hero sem cascata de JS
- Importar `SiteHome` de forma direta (não lazy) só para a rota `/` em `src/App.tsx`; as outras páginas institucionais seguem lazy. O hero passa a ser montado assim que a entrada executa.
- Custo: a entrada cresce o tamanho da home (estimado +20–30 KB gzip). Hoje está em 151 KB; o limite de 180 KB do `bundleHome.test.ts` continua valendo e vai acusar se estourar.
- Alternativa se estourar: manter lazy, mas adicionar `<link rel="modulepreload">` dos chunks da home no `index.html` (menos ganho).

### A2 — adiar o client e a RPC para depois do primeiro desenho
- Novo hook pequeno `src/site/useDepoisDoCarregamento.ts`: fica `true` após o evento `load` + `requestIdleCallback` (com `setTimeout` de reserva no Safari).
- `useAjustesFotosSite` e `useSessaoEquipe` ganham `enabled: pronto`. A foto trocada pela equipe e o atalho "painel" aparecem alguns instantes depois, sem bloquear o hero.
- Sem mudar `rastreamento.ts`/gtag.

### B1 — confirmar antes de corrigir
- Salvar o JSON do PageSpeed (botão "Ver relatório" → exportar) e conferir no `image-delivery-insight` se as linhas repetidas têm o mesmo `url` como itens separados ou são sub-itens de motivo. Se for só a apresentação do relatório, não há correção de código; o teste abaixo fica como proteção.
- Se o JSON mostrar dois downloads reais, investigar o ponto que ele indicar (nada no código atual remonta as fotos).

## Testes de regressão (escritos antes, falham no código atual)
1. `src/test/homeHeroImediato.test.tsx` (jsdom): renderiza `/` com o client mockado e a RPC pendente para sempre; o `<img>` do hero aparece com o src padrão na primeira renderização síncrona e o import do client NÃO foi chamado ainda. Falha hoje (o client é importado ao montar).
2. `src/test/homeEntradaContemHero.test.ts`: lê a parte síncrona de `App.tsx` e exige que `SiteHome` seja import estático (falha hoje, `App.tsx:112` é lazy). O `bundleHome.test.ts` existente segura o tamanho.
3. `src/test/homeFotosUnicas.test.tsx` (jsdom): renderiza a home, resolve a RPC com uma foto trocada e outra só com enquadramento; confere que cada `src` aparece no máximo 1× entre as fotos e que as `<img>` não trocadas são o mesmo nó antes e depois (sem desmontar). Hoje deve PASSAR (proteção, já que B não se reproduziu); deixo isso explícito no relato.

Depois: `bunx vitest run`, tsc estrito, eslint dos arquivos alterados, build + `bun run check:bundle`, conferência no navegador (hero antes da RPC; foto trocada aplicada depois) e nova medição no PageSpeed após publicar.

## Riscos
- A1 aumenta a entrada para todos que abrem o site, inclusive quem vai direto para /portal ou /equipe (alguns KB a mais).
- A2: quem é da equipe vê o atalho "painel" com pequeno atraso; foto trocada pela equipe pode "piscar" da padrão para a nova (mesmo enquadramento e tamanho, sem salto de layout).
- O PageSpeed usa estimativa; o ganho real de A pode ser menor que 1,9 s porque parte do atraso é a fonte bloqueante (Etapa 3).
- B pode não ter correção de código; depende do JSON do relatório.

## Arquivos
`src/App.tsx`, `src/site/fotosAjuste.ts`, `src/site/SiteLayout.tsx`, `src/site/useDepoisDoCarregamento.ts` (novo), 3 testes novos em `src/test/`, `src/site/AGENTS.md` (registrar a decisão), linha acrescentada ao `roadmap.md`. Sem banco, sem gtag.
