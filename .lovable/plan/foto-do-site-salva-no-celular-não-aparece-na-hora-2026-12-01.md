# Foto do site salva no celular não aparece na hora

## O que encontrei
- Ao salvar, a tela de fotos atualiza só a cópia guardada **naquela mesma aba** (`SiteFotosAdmin.tsx:74`).
- O site público guarda as fotos por **5 minutos** sem buscar de novo (`src/site/fotosAjuste.ts:50`, `staleTime: 5 * 60_000`). Se o site já estava aberto em outra aba ou no celular, ele continua com a foto antiga até passar esse tempo ou a página ser recarregada.
- Primeiro passo: reproduzir no navegador (site aberto numa aba, salvar o enquadramento do celular em outra, voltar ao site) para confirmar que é isso.

## Correção
1. Em `useAjustesFotosSite`: `staleTime` de 5 min para 30 s e `refetchOnWindowFocus: true`, para o site buscar de novo quando a pessoa volta para a aba ou abre o app no celular.
2. Na tela de fotos, depois de salvar, avisar outras abas do mesmo navegador (`BroadcastChannel("site-fotos")`) para recarregarem as fotos na hora.
3. Texto do aviso: "Foto salva. Pode levar alguns segundos para aparecer em sites já abertos."

## Teste de regressão
- `src/test/fotosAjusteAtualizacao.test.tsx`: com fake timers, garante que a consulta das fotos é refeita ao voltar o foco depois de 30 s (falha hoje com 5 min) e que a mensagem do outro aba dispara nova busca.

## Riscos
- Mais chamadas à função de fotos (uma a cada volta de foco após 30 s): impacto pequeno. Não muda o carregamento inicial da home.
