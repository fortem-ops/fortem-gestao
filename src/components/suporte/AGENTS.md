# Suporte da equipe (chat com o Claude)

- O balão é montado só em `AppLayout` (telas da equipe) e some para quem não passa em `is_staff`; fica em `z-40`, abaixo de diálogos, e desvia da janela do Notificar por `posicaoBalao`. Por quê: nunca aparecer no portal/site nem cobrir botões de salvar.
- O navegador só lê `suporte_conversas`/`suporte_mensagens` (RLS: dono da equipe ou admin); toda gravação passa pela função `suporte-equipe-chat` e por `fn_suporte_registrar_pergunta` (só servidor). Mensagens são imutáveis e conversas não são apagadas. Por quê: ninguém burla o limite diário nem forja respostas.
- O Claude do Suporte não recebe ferramentas nem dados do banco: só o prompt (`prompt.ts`) e a base de conhecimento. `assistant-chat` (aluno) é separado e não deve ser reaproveitado aqui. Por quê: o Suporte explica o uso do sistema, não consulta alunos, contratos ou financeiro.
- Base de conhecimento = `docs/suporte/*.md`, gerada para `supabase/functions/suporte-equipe-chat/base.gerada.ts` com `bunx tsx scripts/gerar-base-suporte.ts`; mudou uma tela ou regra da equipe, atualizar o texto e regerar no mesmo commit (um teste falha se divergir ou se um item do menu não constar). Por quê: resposta errada do Suporte vem de base desatualizada.
- Limites (mensagens por dia, tamanho) vivem em `fluxo.ts` e são espelhados em `src/lib/suporteEquipe.ts`; um teste garante que são iguais. Por quê: a tela só informa, quem barra é o servidor.
- Fase 1 não cria chamados: relato de problema só recebe a resposta padrão do prompt. Por quê: chamados e avisos são das Fases 2 e 3.
