# Roadmap

- [x] Portal: botão Adicionar ao Google Agenda e orientações atualizadas, sem alterar integração ou tokens; X-WR-CALNAME já presente; aguarda Publish.

- [x] Portal: chamada Semestral para agregadoras, opções autenticadas e interesse com origem portal_home; isolamento, prazo e aviso à equipe conferidos; 191 arquivos/1629 testes passaram; aguarda Publish.

- [x] Portal: aba Benefícios com links antigos preservados; calendário no topo, integração na conta e novo link nas Configurações; fluxo autenticado e segurança conferidos; aguarda Publish.

- [x] Portal: aviso temporário no saldo de créditos de treino (home e agenda) até 03/01/2027, data de corte numa constante única; só texto/visual, sem tocar em cálculo de créditos; 8 testes novos.
- [x] Portal Etapa 1: reorganização "cada coisa num lugar só" (Comunidade com Clube FORTEM, Parceiros FORTEM, Evolução com Frequência/Avaliações/Conquistas, Perfil/Menu enxutos e redirecionamentos); Etapa 2 (resgate de pontos em parceiros) pendente de regra; aguarda Publish.
- [x] Push do portal Fase 4: incentivo, adiamento 7 dias, orientações iPhone/bloqueio, contexto 1x/sessão e adesão administrativa; aguarda Publish.

- [x] Push do portal Fase 2: quatro avisos, aceite de todos os contratos e aviso na tela inicial; 174 arquivos/1.532 testes, quatro ensaios SQL revertidos; rotina publicada, aviso visual aguarda Publish.
- [x] Push do portal Fase 1: textos, regras, deduplicação por referência e fuso de Brasília; 171 arquivos/1.523 testes, cinco ensaios SQL revertidos e três funções publicadas.
- [ ] Inativos, autoria, relatório junto à troca e avisos: aplicados e ensaios SQL revertidos passaram; falta conferência visual completa, bloqueada pela ativação de 2FA da conta temporária; não publicado.

- [x] /10anos: retirar a data do topo e do título; preservar texto, áudio e botões, sem liberar e-mails, excluir teste ou publicar
- [x] /10anos: retrospectiva, chamada principal das promoções e galeria pública (155 arquivos / 1437 testes; lint limpo; navegador celular/computador conferido)
- [ ] Promoções Fase 4: excluir somente interesses de teste — lista e aprovação separada do dono
- [ ] Promoções Fase 4: liberar códigos por e-mail — aprovação separada do dono
- [ ] Promoções Fase 4: publicar — revisão da /10anos e aprovação separada do dono

- [x] 2FA Fase 1 (cadastro, desafio, reserva, coluna 2FA, list-mfa/reset-mfa)
- [x] Registrar no plano: interruptor da Fase 2 só service_role
- [ ] 2FA Fase 2 (servidor) — aguardando pedido do dono

- [x] A: remover ponto pelo WhatsApp (manter agenda de amanhã)
- [x] B (Igor não excluído: tem vínculos): exclusão segura, Igor, papéis/desvínculo, papel aluno automático, Usuários só equipe

- [x] Atalhos Aluno/Equipe: prévia do ícone (aguarda aprovação), depois manifests (id aluno "/portal", equipe "/?app=equipe"), troca por rota, testes

- [x] Push da equipe Fase 1 (infra, pendentes 06:10, aba admin, aviso iPhone, proteção do push do aluno)
- [ ] Push da equipe: revisão dos textos — aguardando o dono
- [ ] Push da equipe Fases 2–4 — aguardando aprovação dos textos
- [x] Portal: retorno do login social (Google/Apple + PWA), logs/aviso 1x/dia em fn_portal_link_aluno, ja_vinculado_outra_conta, consulta de integridade e ensaios com fixtures
- [x] Push do portal Fase 3: fila de espera (treinos e serviços), aviso de vaga liberada no push e na central do portal, contagem somente leitura na agenda da equipe (precisa Publish para o frontend).
- [x] Desempenho home: Etapa 1 (JS / code-splitting); aguarda Publish
- [ ] Desempenho home: Etapas 2-5 — aguardando liberação do dono
- [ ] Desempenho site: 4-3 srcset automático, 4-3b fontes sem bloqueio, 4-5 gtag adiado
- [x] Desempenho site: 4-3, 4-3b e 4-5 concluídos; aguarda Publish

- [x] Registro de acessos app/navegador do aluno, ficha e Dashboard com exportação; implementado, aguarda Publish.

- [x] Registro app/navegador do aluno, ficha e Dashboard com abas, busca, ordenação e CSV; 212 arquivos/1686 testes passaram; aguarda Publish.
- [x] Sessão da equipe no PWA iOS: resiliência a falha de rede/safety de 4s no AuthContext (sem mexer em 2FA/banco); aguarda Publish e validação em iPhone real.
- [x] Retorno Apple/Google na raiz: sinais OAuth/sessão recente, aluno standalone, vínculo antes do destino e log aguardado; aguarda Publish e validação social real em produção.
- [x] Portal do aluno (bugs 1, 2 e 3): filtro de professores só com equipe + responsáveis atuais, contas sem papel separadas em "Contas sem vínculo" com ação link-aluno, gatilho de vínculo automático em auth.users e Daiane vinculada; aguarda Publish.
- [x] Conciliação bancária e Pix programado: credencial gerenciada do agendador restaurada (jobs 49–51), casamento por nome+valor em `conciliar-extrato-diario`, pausa e erro claro `PIXP97` em `enviar-pagamentos-pix`; aguarda recuperação do atraso sob aprovação.
- [x] Agenda de serviços: ao editar horário fixo, perguntar se a alteração é avulsa (só naquele dia, via linha avulsa + exceção) ou recorrente; aguarda Publish.
- [ ] Calendário da Equipe — Fase 1 (visão somente leitura + filtros, Recovery sem dono). Fases 2 (eventos/reuniões), 3 (push) e 4 (ICS) pendentes.
- [x] Calendário da Equipe — Fase 1 entregue (/calendario-equipe, função fn_calendario_equipe); aguarda Publish. Fases 2–4 seguem pendentes.
- [ ] Calendário da Equipe — Fase 2: eventos internos (tipos, eventos, recorrência, notas, combinados→tarefa, conflitos) — em execução (04/12/2026)
- [x] Calendário da Equipe — Fase 2 entregue (eventos, tipos, recorrência, notas, combinados→tarefa, conflitos); aguarda Publish. Fases 3 (push/07:30) e 4 (ICS) pendentes.
- [x] Calendário da Equipe — Fase 3 entregue (push de eventos e lembrete das 07:30 seg–sex); aguarda Publish. Fase 4 (ICS) pendente.
- [ ] Calendário da Equipe Fase 4: link ICS pessoal só leitura (hash, revogação, 404/429, admin revoga) — em execução
- [x] Calendário da Equipe — Fase 4 entregue (link pessoal para Google/iPhone, só leitura, revogável); aguarda Publish.
- [x] Link de calendário do portal do aluno — etapa 1 entregue (hash, só ativo/avulso, 60/h, renovar/desconectar, revogação pelo admin); aguarda Publish.
- [x] Link de calendário do portal do aluno — etapa 2: remover coluna token em texto, gatilhos antigos e políticas diretas (aguarda conferência e aprovação do dono).
- [x] Corrida — promoção do Semestral (7º mês de cortesia) construída e desligada; liga em Inscrições da Corrida após o dono definir validade e vagas. Aguarda Publish.
- [x] Corrida — promoção do 7º mês: respostas do dono aplicadas (sem data e sem vagas, só Prospect/Sem Plano, banner neutro quando desligada, FAQ de cancelamento com semestral e anual, Max fora da /corrida). Aguarda Publish.
- [ ] Corrida — 7º mês na venda de balcão do Semestral (Prospect/Sem Plano): etapa seguinte; mexe no fluxo de venda/contrato/ciclos comum a todos os planos e precisa de plano próprio. Não alterar a Loja.
- [x] Corrida — servidor recalcula o total do pedido em `corrida-criar-pedido` e recusa divergência (implantado em 07/12/2026).
- [ ] Corrida — `fn_calcular_rescisao` usa base de 12 meses também para contratos semestrais; o dono definiu multa de 15% sobre os 6 meses pagos (07/12/2026): ajustar o cálculo em tarefa própria.
- [ ] Corrida — itens da campanha vencidos em 20/08/2026 (kits e avaliação funcional) e que vencem em 31/12/2026 (MIPOA e provas avulsas) não aparecem/deixarão de aparecer na /corrida; dono decidir se renova as datas.
- [x] Corrida — NB 42k retirada da /corrida (08/12/2026): linhas da NB desligadas no banco, servidor recusa NB em pedido novo, histórico preservado no painel. Aguarda Publish.
- [x] Calendário da Equipe — “Equipe toda” para professores e “Só os meus” somente por participação implementados; detalhes privados e ICS preservados; não publicado.
- [ ] Calendário da Equipe — conferir os dois filtros na tela real com professor: conta temporária bloqueada na ativação do 2FA, antes de abrir o calendário.
- [x] Portal › Home — card "Avaliação Funcional" com agendamento por crédito, compra com reserva de 2 h (Pix ou cartão 1x/2x), preços em `sistema_config` (`avaliacao_funcional_precos`) editáveis em Configurações › Portal e e-mail sem contrato (09/12/2026); aguarda cadastro dos horários livres pelos professores e Publish.
- [ ] Avaliação Funcional no portal — bloqueio de sobreposição parcial de horários (60 min) e cancelamento automático da venda pendente quando a reserva de 2 h vence (deixados para depois pelo dono em 09/12/2026).
- [x] Suporte da equipe — Fase 1 (09/12/2026): balão "Suporte" nas telas da equipe, conversas salvas (encerrar/reabrir), admin lê as de todos, limite de 40 mensagens/dia, base de conhecimento em `docs/suporte`. Aguarda Publish.
- [ ] Suporte da equipe — conferir o balão e a janela na tela real (computador e celular, tema claro e escuro, com diálogo e janela do Notificar abertos): o login da equipe exige 2FA.
- [ ] Suporte da equipe — aprofundar a base de conhecimento com passo a passo das telas (a primeira versão cobre onde fica cada tela, quem acessa e as regras já registradas).
- [ ] Suporte da equipe — Fase 2 (detecção de bug, chamados e painel) e Fase 3 (avisos de correção e contadores): aguardam pedido do dono.
- [ ] Assistente do aluno (`assistant-chat`) não valida quem chama e aceita qualquer `aluno_id`: corrigir em tarefa própria (achado em 09/12/2026, fora do escopo do Suporte).
- [x] Suporte da equipe — base aprofundada em 18 áreas, com passos, validações, erros e perguntas frequentes de todos os itens do menu; substitui a pendência de aprofundamento acima. Sem alterar telas ou banco; aguarda conferências finais e implantação da base.
- [x] Suporte — aprofundamento conferido e base implantada (10/12/2026): 18 arquivos, 60 entradas do menu (59 títulos distintos, Relatórios em duas áreas), 98 seções, 179.315 caracteres; cinco perguntas reais respondidas com cache. Vitest 252 arquivos/2.005 testes aprovados; ESLint, tipos e build sem erros. Sem publicar o app; conferência da conversa pela tela da equipe continua separada e pendente de 2FA.
- [x] Agenda de Treinos — Etapa A (10/12/2026): nome da atividade, forma de participação (créditos, livre, venda avulsa), atividade recorrente ou avulsa e exclusão de horário ("Cancelar", "Somente neste dia", "Este e os próximos") com devolução de crédito e aviso aos alunos. Migração 0351. Aguarda Publish.
- [ ] Agenda de Treinos — Etapa B: compra da atividade com venda avulsa pelo portal (Pix ou cartão até 2x, reserva de 2 h) e cobrança pela equipe com link de pagamento; até lá o horário de venda avulsa aparece só na grade da equipe e não aceita marcações. Excluir horário com aluno que pagou: estorno manual pela equipe.
- [ ] Agenda de Treinos — conferir na tela real (equipe com 2FA e portal do aluno) a criação de atividade livre/avulsa e a exclusão de horário.
- [x] Link de calendário do portal do aluno — etapa 2 aplicada (10/12/2026, migração 0352): texto dos links apagado, só hash (obrigatório), gatilhos/funções antigas e políticas removidos, tabela sem acesso direto para aluno e visitante.
- [ ] Link de calendário do portal do aluno — remoção física da coluna `token` (já vazia e aposentada): bloqueada pela permissão "Execute backward incompatible database migrations" = Never allow; quando o dono liberar, aplicar migração de uma linha (`DROP COLUMN token`) e ajustar o teste.
- [ ] 2FA — "Meus aparelhos 2FA": exclusão de um dos dois aparelhos entregue (10/12/2026); falta o teste real por alguém com dois aparelhos (ex.: Jonas) e conferir se outras sessões abertas da pessoa continuam logadas. Aguarda Publish.
- [x] Financeiro › Despesas — botão "Lançar Impostos" (DAS, DARF de INSS, FGTS, ICMS): lê as guias em PDF, atualiza/cria a despesa e programa o Pix no Inter pelo código da guia (11/12/2026, migração 0353).
- [ ] Lançar Impostos — primeiro envio real ao Inter (teste autorizado: ICMS R$ 13,13 para 14/12) precisa ser feito pelo admin na tela Pagamentos Pix; confirmar se o Inter aceita agendar Pix copia e cola. Se recusar data futura, trocar o botão para "Lançar e pagar hoje".

