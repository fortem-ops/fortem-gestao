import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Send } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LIMITE_DIARIO, MAX_CARACTERES, mensagemErro, type MensagemSuporte, type StatusConversa } from "@/lib/suporteEquipe";
import { useAcaoSuporte, useMensagensSuporte, useUsoHojeSuporte } from "./useSuporteChat";

interface Props {
  conversaId: string | null;
  status: StatusConversa;
  somenteLeitura: boolean;
  autorNome?: string | null;
  onConversa: (id: string, status: StatusConversa) => void;
}

export function SuporteConversa({ conversaId, status, somenteLeitura, autorNome, onConversa }: Props) {
  const { data: mensagens = [], isLoading } = useMensagensSuporte(conversaId);
  const { data: usadas = 0 } = useUsoHojeSuporte(!somenteLeitura);
  const acao = useAcaoSuporte();
  const [texto, setTexto] = useState("");
  const [pendente, setPendente] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [podeRepetir, setPodeRepetir] = useState(false);
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => { fim.current?.scrollIntoView?.({ block: "end" }); }, [mensagens.length, pendente, acao.isPending]);
  useEffect(() => { setErro(null); setPodeRepetir(false); setPendente(null); }, [conversaId]);

  const encerrada = status === "encerrada";
  const semLimite = usadas >= LIMITE_DIARIO;
  const limpo = texto.trim();
  const bloqueado = acao.isPending || encerrada || semLimite || limpo.length === 0 || texto.length > MAX_CARACTERES;

  // Pergunta salva sem resposta (o Suporte falhou antes): oferece refazer só a resposta.
  const ultimaSemResposta = !acao.isPending && mensagens.length > 0 && mensagens[mensagens.length - 1].autor === "usuario";

  async function tratar(pedido: Parameters<typeof acao.mutateAsync>[0]) {
    setErro(null);
    setPodeRepetir(false);
    const r = await acao.mutateAsync(pedido);
    setPendente(null);
    if (r.conversa_id && r.conversa_id !== conversaId) onConversa(r.conversa_id, "aberta");
    if (r.erro) {
      setErro(mensagemErro(r.erro));
      setPodeRepetir(r.erro === "claude_indisponivel");
      if (r.erro === "conversa_encerrada" && conversaId) onConversa(conversaId, "encerrada");
    }
  }

  function enviar() {
    if (bloqueado) return;
    setPendente(limpo);
    setTexto("");
    void tratar(conversaId ? { acao: "enviar", mensagem: limpo, conversa_id: conversaId } : { acao: "enviar", mensagem: limpo });
  }

  function aoTeclar(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      enviar();
    }
  }

  const lista: Array<Pick<MensagemSuporte, "id" | "autor" | "conteudo">> = pendente
    ? [...mensagens, { id: "pendente", autor: "usuario", conteudo: pendente }]
    : mensagens;

  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2" aria-live="polite">
        {somenteLeitura && (
          <p className="text-xs text-muted-foreground text-center">
            Conversa de {autorNome ?? "outra pessoa"} — somente leitura.
          </p>
        )}
        {isLoading && <p className="text-sm text-muted-foreground">Carregando…</p>}
        {!conversaId && !pendente && (
          <div className="rounded-lg bg-muted/60 p-3 text-sm text-muted-foreground">
            Olá! Sou o Suporte do Fortem Gestão. Pergunte como usar o sistema: onde fica cada tela, passo a passo e regras.
            Eu não consulto nem altero dados.
          </div>
        )}
        {lista.map((m) => (
          <div key={m.id} className={`flex ${m.autor === "usuario" ? "justify-end" : "justify-start"}`}>
            <div
              data-autor={m.autor}
              className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap break-words ${
                m.autor === "usuario" ? "bg-primary text-primary-foreground rounded-br-sm" : "bg-muted text-foreground rounded-bl-sm"
              }`}
            >
              {m.conteudo}
            </div>
          </div>
        ))}
        {acao.isPending && <p className="text-xs text-muted-foreground">Suporte está digitando…</p>}
        {erro && <p role="alert" className="text-xs text-destructive">{erro}</p>}
        {(podeRepetir || (ultimaSemResposta && !somenteLeitura && !encerrada)) && conversaId && (
          <Button size="sm" variant="outline" disabled={acao.isPending} onClick={() => void tratar({ acao: "repetir", conversa_id: conversaId })}>
            Tentar de novo
          </Button>
        )}
        <div ref={fim} />
      </div>

      {!somenteLeitura && (
        <div className="border-t border-border p-2 space-y-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
          {encerrada ? (
            <div className="flex items-center justify-between gap-2 px-1 py-1">
              <span className="text-sm text-muted-foreground">Conversa encerrada.</span>
              <Button
                size="sm"
                disabled={acao.isPending || !conversaId}
                onClick={async () => {
                  if (!conversaId) return;
                  const r = await acao.mutateAsync({ acao: "reabrir", conversa_id: conversaId });
                  if (r.erro) setErro(mensagemErro(r.erro)); else onConversa(conversaId, "aberta");
                }}
              >
                Reabrir
              </Button>
            </div>
          ) : (
            <>
              <p className="px-1 text-[11px] text-muted-foreground">Não informe dados de alunos aqui.</p>
              <div className="flex items-end gap-2">
                <Textarea
                  aria-label="Mensagem para o Suporte"
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  onKeyDown={aoTeclar}
                  placeholder={semLimite ? "Limite de hoje atingido" : "Escreva sua dúvida…"}
                  disabled={semLimite}
                  rows={2}
                  className="min-h-[44px] max-h-32 resize-none text-sm"
                />
                <Button size="icon" aria-label="Enviar" disabled={bloqueado} onClick={enviar}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex justify-between px-1 text-[11px] text-muted-foreground">
                <span>Mensagens hoje: {Math.min(usadas, LIMITE_DIARIO)} de {LIMITE_DIARIO}</span>
                <span className={texto.length > MAX_CARACTERES ? "text-destructive" : undefined}>
                  {texto.length.toLocaleString("pt-BR")}/{MAX_CARACTERES.toLocaleString("pt-BR")}
                </span>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
