# Avaliacoes

## Relatórios (Técnico › Relatórios)

### Para que serve
Permite selecionar cadastro, consultar histórico e produzir relatório.

### Quem acessa
Equipe autenticada. Edição e exclusão são verificadas nos componentes internos; não se presume autorização para alterar qualquer registro.

### Como fazer
1. Acesse Técnico › Relatórios.
2. Em “Cadastro”, use “Buscar por nome (alunos e clientes avulsos)…”.
3. Selecione o cadastro e consulte “Histórico de …”.
4. Clique em “+ Novo Relatório”.
5. Em “Novo Relatório — …”, selecione “Tipo” e “Categoria” conforme opções ativas.
6. Preencha o formulário correspondente.
7. Nos formulários dinâmicos, acompanhe o rascunho e finalize quando concluído.
8. Para consultar registro anterior, clique no histórico.
9. No visualizador, use “Exportar PDF” ou “Fechar”. Edição, anexos e exclusão dependem de tipo e permissão.

### Regras e validações
- Tipo e categoria dependem das configurações ativas.
- O formulário muda conforme tipo/protocolo.
- Formulário dinâmico exige ao menos um campo para finalizar.
- Finalização não impede todas as edições posteriores: a mensagem informa que continuam permitidas.
- Edições devem preservar autoria original.
- Relatórios abertos pela prescrição devem manter vínculo com o treino.
- Conclusão do lembrete ocorre após finalização do relatório daquele treino.
- Composição corporal exige resultados válidos a partir dos dados para salvar/exportar.

### Erros comuns
- “Preencha ao menos um campo antes de finalizar.”
- “Preencha todos os dados antes de salvar”.
- “Preencha todos os dados antes de exportar”.

### Perguntas frequentes
1. Cliente avulso recebe relatório? Sim.
2. Relatórios e Avaliações são o mesmo item? Não. São entradas diferentes do grupo Técnico.
3. Finalizar impede qualquer edição? Não. O formulário dinâmico informa que edições continuam permitidas.

## Avaliações (Técnico › Avaliações)

### Para que serve
Central biomecânica do aluno, com lançamento de medidas e resultados consolidados.

### Quem acessa
Equipe com acesso ao item. Edição ocorre nos componentes de lançamento; os componentes de resultados identificados são apresentados em consulta nos respectivos contextos.

### Como fazer
1. Acesse Técnico › Avaliações.
2. Em “Selecione um aluno…”, escolha o cadastro.
3. Em “Lançamento”, abra “Mobilidade / Flexibilidade”, “Força / Kinology”, “Composição Corporal” ou “Pliometria”.
4. Para mobilidade, informe amplitudes nas métricas pertinentes e salve.
5. Para força, importe o laudo de dinamometria em PDF.
6. Se houver várias datas, revise “Datas encontradas no laudo” e confirme o histórico a gravar.
7. Para composição, preencha o protocolo Pollock 7 Dobras.
8. Para pliometria, informe medidas disponíveis: salto vertical, salto horizontal, RSI, tempo de contato, potência, stiffness e assimetria.
9. Abra “Resultados” e selecione a data de referência.
10. Navegue entre “Assimetrias”, “Composição”, “Pliometria”, “Evolução”, “Comparativo” e “Recomendações”.
11. No comparativo, escolha “Automático (última vs. anterior)”, “Duas datas específicas” ou “Intervalo (gráfico)”.

### Regras e validações
- É necessário selecionar aluno.
- As quatro categorias possuem requisitos e históricos próprios.
- Mobilidade exige ao menos uma métrica.
- Mobilidade pode ser mesclada a registro compatível, preservando outros conteúdos.
- Ao excluir apenas mobilidade de registro compartilhado, o fluxo pode preservar força.
- Composição exige idade e todas as sete dobras para obter resultados necessários à gravação.
- Pliometria exige ao menos um valor.
- Força importada pode ser registrada ou mesclada; a mensagem informa o resultado.
- A data de resultados busca alinhar o momento consultado nos componentes.

### Erros comuns
- “Preencha ao menos uma métrica antes de salvar”.
- “Preencha idade e todas as 7 dobras antes de salvar”.
- “Preencha ao menos um valor.”

### Perguntas frequentes
1. Onde lanço dados novos? Em “Lançamento”, na categoria correspondente.
2. Preciso preencher tudo de uma vez? Não. As categorias têm requisitos próprios.
3. Como registro força pelo fluxo identificado? Importe laudo PDF em “Força / Kinology”.

## Config. Mapa Corporal (Técnico › Config. Mapa Corporal)

### Para que serve
Edita contornos musculares e articulares usados no mapa corporal.

### Quem acessa
Equipe com acesso ao item. O menu oculta para perfis exclusivamente de nutrição/fisioterapia. Não foi identificada na própria página restrição adicional de edição por coordenação/administração.

### Como fazer
1. Acesse Técnico › Config. Mapa Corporal.
2. Escolha “Vista anterior” ou “Vista posterior”.
3. Selecione forma em “Músculos” ou “Articulações”.
4. Ajuste os pontos no desenho.
5. Use “Ocultar pontos” ou “Mostrar pontos” para conferir.
6. Clique em “Salvar contorno”.
7. Com par correspondente, use “Mostrar lado oposto”, “Ocultar lado oposto”, “Trocar para o lado oposto” ou “Copiar e espelhar p/ o oposto”.
8. Para criar, clique em “Músculo” ou “Articulação”.
9. Preencha “Chave (shape_key)” e “Rótulo”, depois confirme.
10. Para remover ponto, selecione-o e use “Remover ponto selecionado”.
11. Para remover forma, use “Excluir forma”.

### Regras e validações
- Criação exige chave e rótulo.
- Remover ponto fica bloqueado sem seleção ou com apenas três pontos restantes.
- Copiar/espelhar exige pelo menos três pontos e par correspondente.
- A interface informa que a chave deve terminar em “-direito” ou “-esquerdo” para reconhecer o par.
- Sem par, ações do lado oposto ficam desabilitadas.
- Salvar e copiar/espelhar são diferentes.
- Trocar a vista limpa a seleção; salve antes de mudar contexto.

### Erros comuns
- “Preencha a chave e o rótulo.”
- “Erro ao salvar contorno.”
- “Erro ao espelhar contorno.”

### Perguntas frequentes
1. Esta tela registra avaliação do aluno? Não. Configura os contornos.
2. Por que espelhar está desabilitado? Pode faltar par, haver menos de três pontos ou uma operação estar em andamento.
3. Posso deixar só dois pontos? A remoção é bloqueada quando restam três.
