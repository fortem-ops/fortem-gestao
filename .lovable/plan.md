# Lançar Impostos (DAS, INSS, FGTS, ICMS) e programar o pagamento no Inter

## Resposta curta

Sim, dá para fazer. As quatro guias enviadas foram lidas com sucesso e todas trazem um código Pix (QR Code), que é o caminho que o Inter já usa hoje para pagar as despesas. O único ponto que só um teste real confirma é se o Inter aceita **agendar** esse tipo de Pix para uma data futura (ver "Primeiro passo").

## O que encontrei

Guias enviadas (lidas direto do arquivo, sem IA):

| Guia | O que é | Referência | Vencimento | Valor | Código Pix no arquivo |
|---|---|---|---|---|---|
| DARF | INSS retido da folha | 11/2026 | 18/12/2026 | R$ 1.746,37 | sim (QR) |
| DAS | Simples Nacional | 11/2026 | 21/12/2026 | R$ 10.537,41 | sim (QR) |
| GFD | FGTS Digital | 11/2026 | 18/12/2026 | R$ 2.229,41 | sim (QR e texto) |
| GA Sefaz-RS | ICMS (código 379) | 10/2026 | 23/12/2026 | R$ 13,13 | sim (QR) |

Situação atual em Despesas:

- Dezembro já tem dois lançamentos recorrentes pendentes com valor estimado: **DAS R$ 9.004,40 (21/12)** e **SEFAZ R$ 8,43 (23/12)**. INSS e FGTS de dezembro não têm lançamento.
- Categorias que já existem: Impostos › DAS (Simples Nacional), Impostos › SEFAZ, Recursos Humanos › INSS, Recursos Humanos › FGTS.
- O envio pelo Inter hoje só paga por **chave Pix do fornecedor**; guia não tem chave, tem código "copia e cola". A tela Pagamentos Pix só lista despesas com fornecedor e chave.
- A guia do ICMS avisa que o código de barras só é aceito em Banrisul, Sicredi e BB; por isso o caminho comum às quatro é o Pix, não o código de barras.

## Como vai funcionar

1. Em **Financeiro › Despesas**, novo botão **Lançar Impostos**, ao lado de "Lançar Folha" (só admin).
2. A pessoa sobe uma ou várias guias em PDF de uma vez.
3. O sistema reconhece o tipo de cada guia e mostra uma linha de conferência por guia: tipo, referência, vencimento, valor, número do documento e "Código Pix lido". Tudo editável antes de confirmar; se o código Pix não for lido, há um campo para colar o "Pix copia e cola".
4. Para cada guia, o sistema procura o lançamento pendente do mesmo imposto no mês do vencimento:
   - se existir (caso do DAS e do SEFAZ recorrentes), **atualiza** o valor e a data desse lançamento, em vez de criar outro;
   - se não existir (INSS e FGTS), **cria** a despesa na categoria certa.
   A tela mostra "Atualiza lançamento existente (R$ 9.004,40 → R$ 10.537,41)" ou "Novo lançamento" antes de confirmar.
5. Cada linha tem "Pagar em", preenchido com o vencimento (editável, nunca depois do vencimento nem no passado).
6. Dois botões no final:
   - **Só lançar**: grava as despesas como pendentes, com o código Pix guardado.
   - **Lançar e programar no Inter**: grava e, após uma tela de confirmação com a lista e o total, envia ao Inter para a data escolhida.
7. Como já acontece hoje, o pagamento fica **aguardando aprovação no app do Inter**. Depois de aprovado e pago, a rotina diária dá a baixa sozinha com a data confirmada pelo banco.
8. Em **Pagamentos Pix**, as guias aparecem em "Prontas para enviar" com a indicação "Guia (copia e cola)" no lugar da chave, e com o vencimento. Guia vencida fica bloqueada com o aviso "Guia vencida: emita uma nova".
9. Subir a mesma guia duas vezes não duplica: o número do documento identifica a guia.

## Primeiro passo (antes de construir o resto)

Confirmar com o Inter se o Pix "copia e cola" aceita data futura. Proposta: testar com a guia do **ICMS de R$ 13,13**, programada para um dia posterior, com a sua autorização expressa, e conferir no app do Inter.

- Se aceitar: segue o plano como está.
- Se não aceitar agendamento: o botão vira **Lançar e pagar hoje**, e a despesa pendente continua aparecendo em Pagamentos Pix para ser enviada no dia. Não vou criar rotina que envia dinheiro sozinha, porque a regra do sistema é que nenhum pagamento sai sem confirmação humana na tela.

## Decisões que assumi (diga se quer diferente)

1. Só **admin** lança e programa (igual ao envio de Pix atual).
2. Categorias: DAS → Impostos › DAS; ICMS → Impostos › SEFAZ; DARF de INSS → Recursos Humanos › INSS; FGTS → Recursos Humanos › FGTS.
3. A despesa nasce com vencimento = data da guia e descrição padronizada, por exemplo "DAS 11/2026", "INSS (DARF) 11/2026", "FGTS 11/2026", "ICMS 10/2026".
4. O PDF da guia não fica guardado; ficam só os dados lidos e o código Pix.
5. Multa e juros: se a guia vier com acréscimos, o valor lançado é o total da guia.

## Fora do escopo

- Pagar por código de barras (exigiria liberar outra permissão na integração do Inter e não serve para ICMS nem FGTS).
- Gerar ou baixar guias nos portais do governo.
- Mudar o Lançar Folha, a conciliação ou as demais despesas.

## Detalhes técnicos

Banco (uma migração aditiva):
- `despesas.pix_copia_cola text`, `despesas.guia_tipo text` (das, darf_inss, fgts, icms), `despesas.guia_numero text`, `despesas.guia_vencimento date`.
- Índice único parcial em `(guia_tipo, guia_numero)` onde `guia_numero` não é nulo, para impedir duplicidade.
- Sem mudança em políticas: a tabela segue com as regras atuais.

Leitura das guias (no navegador, sem IA e sem função nova):
- `src/lib/guiasImpostos.ts`: funções puras `identificarGuia(texto)` e `lerGuia(texto)` por layout (DARF, DAS, GFD, GA-RS), extraindo tipo, referência, vencimento, valor, número do documento e, quando houver, o copia e cola em texto (FGTS). Validação do código Pix (formato EMV e CRC).
- `src/lib/guiaQr.ts`: renderiza a página com `pdfjs-dist` (já no projeto) e lê o QR; biblioteca leve de leitura de QR a adicionar (`jsqr`).
- `casarLancamentoImposto`: escolhe o pendente do mesmo mês e categoria (único candidato; se houver mais de um, pede escolha).

Tela:
- `src/components/financeiro/LancarImpostosDialog.tsx` e botão em `src/pages/financeiro/Despesas.tsx`.
- `src/pages/financeiro/PagamentosPix.tsx`: incluir guias como elegíveis, rótulo no lugar da chave, bloqueio de vencidas e data máxima = vencimento.

Envio:
- `_shared/inter-pagamento.ts`: `enviarPix` aceita destinatário por chave ou por copia e cola.
- `enviar-pagamentos-pix`: elegível também quando há `pix_copia_cola`; recusa data posterior a `guia_vencimento`; mesma trava contra envio duplicado, mesma pausa e mesma regra de não repetir sozinho.
- `verificar-pagamentos-pix-diario`: sem mudança (a baixa já vale para qualquer Pix enviado).

Testes:
- Leitura das quatro guias reais (texto fixado no teste): tipo, valor, vencimento, referência e número.
- Validação do código Pix e recusa de código inválido.
- Atualiza o lançamento recorrente em vez de duplicar; cria quando não existe; segunda subida da mesma guia não duplica (PGlite para o índice).
- Envio: guia sem chave de fornecedor é elegível; vencida ou com data após o vencimento é recusada; resposta do Inter simulada.
- Vitest completo, tsc, ESLint e build.

Regras novas em `src/lib/AGENTS.md` e `supabase/functions/AGENTS.md`; texto da tela na base do Suporte (`docs/suporte/`), respeitando o limite de tamanho.

## Riscos

- **Agendamento de copia e cola no Inter**: não confirmado; tratado no primeiro passo.
- **Código Pix expira no vencimento**: bloqueio de data e aviso de guia vencida.
- **Valor diferente do código**: o Inter recusa se o valor enviado não bater com a guia; por isso o valor vem da própria guia e a edição manual do valor mostra um aviso.
- **Layout da guia muda**: a leitura falha de forma visível e a pessoa preenche à mão, colando o código Pix.
- **Pagamento em dobro**: trava atual por despesa, identificação pelo número do documento e aprovação final sempre no app do Inter.
