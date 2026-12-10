# Excluir um aparelho em "Meus aparelhos 2FA"

## O que muda para a equipe

Na janela "Meus aparelhos 2FA" (menu lateral), cada aparelho ganha um botão **Excluir**, disponível quando a pessoa tem dois aparelhos cadastrados.

- Cada aparelho passa a mostrar "Desde dd/mm/aaaa" e também "Último uso dd/mm/aaaa", para ficar claro qual é o que não se usa mais.
- Ao tocar em **Excluir**, abre uma confirmação: "Excluir este aparelho? Ele deixa de gerar códigos válidos para entrar."
- Para confirmar, a pessoa digita o código de 6 dígitos **do aparelho que vai ficar**. Isso garante que ela não fique trancada fora do sistema por excluir o aparelho errado.
- Depois de excluir, a lista mostra um aparelho só e volta a oferecer "Adicionar aparelho reserva".
- Com um único aparelho, o botão Excluir não aparece e a mensagem continua: se perder o aparelho, peça a um admin para redefinir.
- Cada exclusão fica registrada na auditoria (quem excluiu e quando).

Não muda: o login com 2FA, o cadastro do primeiro aparelho, a redefinição pelo admin na tela de Usuários, o portal do aluno.

## Situação hoje (conferida)

- A janela só lista os aparelhos e permite adicionar um reserva; não há exclusão. O único caminho é o admin redefinir, o que apaga todos os aparelhos da pessoa.
- Duas pessoas da equipe têm dois aparelhos: Jonas Santos Hubner (principal de 23/11, usado pela última vez em 03/12; reserva de 26/11, usado hoje) e Julia Assis Brasil.
- A regra do projeto diz que redefinir o 2FA é só pelo admin e nunca em si mesmo. Excluir um de dois aparelhos não é redefinição: a pessoa continua com 2FA ativo. Por isso a exclusão do último aparelho segue proibida.

## Regras

1. Só a própria pessoa exclui os próprios aparelhos, e só estando com a sessão verificada em duas etapas.
2. Nunca é possível excluir o último aparelho por este caminho.
3. Exige o código válido do aparelho que permanece.
4. Registro em auditoria a cada exclusão.

## Detalhes técnicos

- `supabase/functions/admin-users/index.ts`: nova ação `remove-own-mfa` (`factor_id`, `codigo`), tratada antes da trava "admin only". Passos: sessão `aal2` nas claims do chamador; chamador é da equipe; lista os fatores do chamador; o fator pertence a ele e está verificado; sobra pelo menos um outro verificado; valida o código contra o fator que fica (desafio + verificação com o token do próprio chamador); apaga o fator; grava `audit_log` com operação `MFA_APARELHO_REMOVIDO`. Sem migração de banco.
- `supabase/functions/admin-users/mfa-regras.ts`: função pura `validarRemocaoPropria` (sessão aal2, equipe, fator do chamador, não é o último) devolvendo a mensagem de erro ou nulo.
- `src/lib/mfa.ts`: `carregarMfaEstado` passa a devolver `last_challenged_at`; nova `removerMeuAparelho(factorId, codigo)` chamando a função.
- `src/components/auth/MfaAparelhos.tsx`: botão Excluir por aparelho, diálogo de confirmação com campo de código (reaproveitando `codigoValido` e `MSG_CODIGO_ERRADO`), atualização da lista ao concluir.
- `AGENTS.md` (raiz, linha do Staff 2FA): acrescentar a regra da exclusão própria (nunca o último, exige código do que fica, auditoria).
- `docs/suporte/`: ajustar o trecho de "Meus aparelhos 2FA" e regenerar a base. O limite de tamanho da base está quase no teto (restam poucos caracteres), então o texto será trocado, não acrescentado.

## Testes

- `validarRemocaoPropria`: recusa sem aal2, recusa quem não é equipe, recusa fator de outra pessoa, recusa o último aparelho, aceita com dois.
- Tela: com dois aparelhos aparece Excluir; com um não aparece; confirmar sem código de 6 dígitos fica bloqueado; sucesso recarrega a lista.
- Ao final: `bunx vitest run`, `tsc`, ESLint nos arquivos alterados e build.

## Riscos e verificação

- Trancar a pessoa fora: coberto pela exigência do código do aparelho que fica e pela proibição do último.
- A exclusão pode encerrar outras sessões abertas da mesma pessoa em outros dispositivos; vou conferir o comportamento real e informar.
- A conferência na tela real depende de uma conta da equipe com 2FA; minha conta de teste não tem esse acesso. Verifico a função no servidor com chamadas diretas (recusas) e peço que o Jonas faça o teste real de exclusão.
- O app não será publicado; aviso quando estiver pronto.
