# Etapa 4-6 — Home pública: entrada com SiteHome (A1) + hero estático no HTML (A3)

## Passo 0 — resultado (já executado, só leitura)
- O HTML publicado em soufortem.com.br (entrada `index-BglQ_VT6.js`) é igual ao `index.html` do repositório: o Google Fonts já está como `<link rel="preload" as="style" ... onload="this.rel='stylesheet'">` + `<noscript>` (linhas 19-20). A publicação está em dia.
- Ou seja, quem acusa o arquivo `css2` como bloqueante é o próprio Lighthouse. Motivo técnico: quando o `onload` troca o `rel` para `stylesheet`, a folha passa a valer no `<head>` e o Chrome passa a esperá-la antes do próximo quadro. Se o CSS chega antes da primeira pintura, que sai em cerca de 1,5 s porque depende do JS, o trace marca a requisição como bloqueante. O modo simulado (Lantern) também trata como bloqueante qualquer folha de estilo ativa antes do FCP. Os 750 ms são estimados, não medidos.
- Isso só desaparece de verdade com fontes servidas pelo próprio site (Etapa 3 do plano anterior) ou com a primeira pintura antes do CSS chegar (A3 ajuda nisso). Não entra nesta etapa.

## Causa (reaproveitada do plano anterior)
Hoje o hero só existe depois desta fila: HTML → entrada → chunk `SitePaginas` (lazy em `src/App.tsx:112`) → React monta. O LCP simulado soma essa fila inteira, por isso varia de 3,8 a 5,1 s.

## A1 — SiteHome estático só na rota "/"
- `src/App.tsx`: `import { SiteHome } from "./site/pages/SiteHome"` direto. A rota "/" deixa de usar `Suspense`. As outras páginas de `SitePaginas` continuam lazy.
- Cuidado: o `SiteHome.tsx` puxa `CardEquipe`, `conteudo` e `fotos`. O grafo dele não pode alcançar Supabase nem o sistema. O `homeSemSistema.test.ts` já segura isso.
- Medir a entrada em gzip antes e depois. Hoje a entrada tem cerca de 125,7 KB e entrada + `/` tem 151,1 KB. Depois do A1, a entrada já passa a conter a home. A estimativa é de 150 a 160 KB, abaixo de 180 KB. Se passar de 180, a etapa para e eu reporto.
- Teste 1 (novo, `src/test/homeImportEstatico.test.ts`): lê `App.tsx` e exige o import estático de `./site/pages/SiteHome`. Também exige que não exista `lazyWithReload` para `SiteHome`. **Falha hoje.**

## A3 — Hero estático no index.html, só para "/"
- `index.html`: um script em linha, no começo do `<body>`, roda só quando `location.pathname === '/'` (sem barra extra e sem outros caminhos). Ele grava em `#root` o cabeçalho do site e o hero:
  - a `<img>` com o mesmo src, srcset, sizes (`100vw`), alt, width, height, `fetchpriority="high"`, `loading="eager"`, `decoding` e o mesmo enquadramento (`--fx-m`, `--fy-m` e `--fz-m` dentro de `style`);
  - o rótulo, o H1, o parágrafo e os links reais `<a href="https://wa.me/...">` (o mesmo destino e os mesmos textos do `BotaoWhats` de origem home) e `<a href="/planos">Ver planos</a>`.
  - Os valores ficam num único bloco JSON no próprio HTML, para o teste comparar sem ambiguidade.
- CSS crítico mínimo dentro de um `<style>` com escopo `.sp-estatico` (fundo preto, altura do hero, `object-fit` e `object-position`, tipografia com a fonte de reserva com métricas parecidas com Archivo, botões, cabeçalho). Estimativa: cerca de 1,5 a 2,5 KB a mais no HTML (cerca de 0,8 KB em gzip). O número exato entra no relatório.
- Troca sem piscar: o `createRoot().render` substitui o conteúdo de `#root`. O React desenha a mesma `<img>` com o mesmo src e srcset, já no cache, e na mesma caixa (as dimensões vêm do CSS crítico, que copia as regras de `.sp-home-hero` e `.sp-home-foto`). Assim não há salto de layout e o elemento LCP não muda de tamanho. Ressalva: o Chrome pode registrar um novo candidato a LCP com o mesmo tamanho. Isso não piora o valor, porque o candidato estático já foi pintado antes. Vou conferir no trace.
- Outras rotas: o script não faz nada fora de "/", então portal, equipe, /facial/responsavel/, /planos, /10anos etc. continuam com `#root` vazio. No PWA, o atalho do aluno (`/portal`) e o da equipe (`/?app=equipe`) passam pelo pathname "/" no segundo caso. Por isso a condição também exige que `location.search` não tenha `app=` (o mesmo critério do `AppInstalavelSync`), para o app da equipe não mostrar o hero do site. O `public/equipe-app.html` não é afetado.
- SEO: o H1 estático só existe até a montagem do React, que substitui `#root` inteiro. Por isso nunca há dois H1 ao mesmo tempo. O texto é o mesmo, garantido pelo teste 2. Robôs que não rodam JS veem o mesmo conteúdo que o React mostraria.
- Teste 2 (novo, `src/test/heroEstaticoHome.test.ts`): lê `index.html` e `SiteHome.tsx` e confere:
  - (a) que a inserção fica protegida por `pathname === '/'` e pela exclusão de `app=`;
  - (b) que src, srcset, sizes, alt, width e height são iguais aos de `FOTOS_SITE["home-hero"]` e à fórmula do srcset do `SiteHome`;
  - (c) que o rótulo, o H1, o parágrafo, o texto e o destino dos dois botões batem com o `SiteHome` (texto extraído do JSX) e com o `BotaoWhats`.
  - Um caso em jsdom roda o script com pathname `/`, `/planos`, `/facial/responsavel/x` e `/?app=equipe` e confere quando `#root` fica preenchido ou vazio.
  - **Falha hoje** (não há hero estático).
- Teste 3: o `indexHtmlDesempenho.test.ts` recebe só um caso a mais: o preload do hero e a `<img>` estática usam o mesmo `imagesrcset` e `srcset`.

## Risco de divergência no futuro
Se alguém mudar o texto, a foto ou um botão no `SiteHome` sem atualizar o `index.html`, o teste 2 falha. Ele também falha se trocarem o arquivo `home-hero`, porque o ponteiro em `FOTOS_SITE` muda. O que o teste não pega são mudanças só visuais (classes Tailwind ou espaçamento no `SiteHome`): o CSS crítico duplica algumas medidas. Nesse caso o pior efeito é um pequeno salto na montagem. Isso fica anotado no `src/site/AGENTS.md`, com a regra de mexer nos dois lugares. Quando a equipe troca a foto pelo painel, o HTML continua com a foto estática, e o React troca a imagem ao montar (é o comportamento de hoje, aceito).

## Arquivos
`src/App.tsx`, `index.html`, `src/site/AGENTS.md` e, em `src/test/`, os novos `homeImportEstatico.test.ts` e `heroEstaticoHome.test.ts`, além do ajuste em `indexHtmlDesempenho.test.ts`. Nada em supabase/, no banco, no portal nem no sistema da equipe. Dois commits: A1 (com o teste 1) e A3 (com os testes 2 e 3 e o AGENTS.md).

## Critérios de conclusão
- Os testes 1 e 2 escritos antes, com a falha registrada no código atual.
- `bunx vitest run --maxWorkers=2`, `bunx tsc -p tsconfig.app.json --noEmit`, `bunx eslint` nos arquivos alterados.
- `vite build` + `bun run check:bundle`, com a entrada em gzip antes e depois e menor ou igual a 180 KB.
- No navegador, em 412 px e 1280 px: captura antes e depois da montagem idênticas, CLS 0 (PerformanceObserver de layout-shift), JS bloqueado com os dois links funcionando, e /planos, /portal/login, /facial/responsavel/ e /?app=equipe sem o hero.
- Decisão registrada em `src/site/AGENTS.md`. Não publicar.

## Estimativa
A1 em cerca de 20 min. A3 (HTML, CSS crítico, testes e conferência visual) em cerca de 60 a 90 min.
