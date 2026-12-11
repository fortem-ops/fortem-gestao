import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileUp, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCategoriasDespesa } from "@/hooks/useDespesas";
import { extrairTextoDocumento } from "@/lib/extrairTextoDocumento";
import { lerQrPixDoPdf } from "@/lib/guiaQr";
import {
  GUIA_CATEGORIA, GUIA_ROTULO, casarLancamentoImposto, dataPagamentoPadrao, descricaoGuia, erroDataPagamento, lerGuia,
  type DespesaCandidata, type DestinoGuia, type GuiaTipo,
} from "@/lib/guiasImpostos";
import { lerPixCopiaCola, limparPixCopiaCola } from "../../../supabase/functions/_shared/pix-copia-cola";

type Linha = {
  chave: string; arquivo: string;
  tipo: GuiaTipo; referencia: string; vencimento: string; valor: string; numero: string;
  pix: string; editarPix: boolean; pagarEm: string;
  /** Escolha manual quando há mais de um lançamento pendente possível: id da despesa ou "novo". */
  escolha: string;
  resultado?: { ok: boolean; texto: string };
};

type RetornoEnvio = { detalhes?: { despesa_id: string; resultado: string; motivo?: string; erro?: string }[] };

const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const dataBR = (d: string) => (d ? d.split("-").reverse().join("/") : "—");
const hojeISO = () => { const n = new Date(); return new Date(n.getTime() - n.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const valorNum = (s: string) => Number(String(s).replace(/\./g, "").replace(",", "."));
const valorTxt = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function LancarImpostosDialog({ onClose }: { onClose: () => void }) {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { data: categorias = [] } = useCategoriasDespesa(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [erros, setErros] = useState<string[]>([]);
  const [lendo, setLendo] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [concluido, setConcluido] = useState(false);
  const hoje = hojeISO();

  const categoriaDe = useMemo(() => {
    const m = new Map<GuiaTipo, { id: string; nome: string }>();
    (Object.keys(GUIA_CATEGORIA) as GuiaTipo[]).forEach((t) => {
      const c = categorias.find((x) => x.nivel === "sub" && GUIA_CATEGORIA[t].test(x.nome.trim()));
      if (c) m.set(t, { id: c.id, nome: c.nome });
    });
    return m;
  }, [categorias]);

  const idsCategorias = useMemo(() => [...categoriaDe.values()].map((c) => c.id).sort(), [categoriaDe]);
  const numeros = useMemo(() => [...new Set(linhas.map((l) => l.numero).filter(Boolean))].sort(), [linhas]);

  const { data: existentes = [] } = useQuery({
    queryKey: ["impostos-existentes", idsCategorias, numeros],
    enabled: idsCategorias.length > 0 && linhas.length > 0,
    queryFn: async () => {
      const cols = "id, descricao, valor, data_competencia, status, categoria_id, pix_status, guia_tipo, guia_numero";
      const [pend, mesmas] = await Promise.all([
        supabase.from("despesas").select(cols).eq("status", "pendente").in("categoria_id", idsCategorias).limit(500),
        numeros.length ? supabase.from("despesas").select(cols).in("guia_numero", numeros) : Promise.resolve({ data: [], error: null }),
      ]);
      if (pend.error) throw pend.error;
      if (mesmas.error) throw mesmas.error;
      const mapa = new Map<string, DespesaCandidata>();
      [...(pend.data ?? []), ...(mesmas.data ?? [])].forEach((d) => mapa.set(d.id, { ...d, valor: Number(d.valor) }));
      return [...mapa.values()];
    },
  });

  const destinoDe = (l: Linha): DestinoGuia | null => {
    const cat = categoriaDe.get(l.tipo);
    if (!cat || !l.vencimento) return null;
    const d = casarLancamentoImposto({ tipo: l.tipo, numero: l.numero, vencimento: l.vencimento }, cat.id, existentes);
    if (d.acao !== "escolher") return d;
    if (l.escolha === "novo") return { acao: "criar" };
    const esc = d.candidatas.find((c) => c.id === l.escolha);
    return esc ? { acao: "atualizar", despesa: esc } : d;
  };

  const problemaDe = (l: Linha): string | null => {
    if (!categoriaDe.get(l.tipo)) return `Categoria de ${GUIA_ROTULO[l.tipo]} não encontrada em Categorias.`;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(l.vencimento)) return "Informe o vencimento.";
    if (!(valorNum(l.valor) > 0)) return "Informe o valor.";
    const d = destinoDe(l);
    if (d?.acao === "ja_lancada") return "Esta guia já foi lançada e enviada ou paga.";
    if (d?.acao === "escolher") return "Escolha qual lançamento atualizar.";
    if (l.pix.trim()) {
      const p = lerPixCopiaCola(l.pix);
      if (!p.ok) return p.motivo ?? "Código Pix inválido.";
      if (p.valor !== undefined && Math.abs(p.valor - valorNum(l.valor)) > 0.005) return `O código Pix é de ${brl(p.valor)}; o valor precisa ser igual.`;
    }
    return null;
  };

  const problemaEnvioDe = (l: Linha): string | null => {
    if (!l.pix.trim()) return "Sem código Pix: cole o \"Pix copia e cola\" da guia.";
    return erroDataPagamento(l.pagarEm, l.vencimento, hoje);
  };

  const alterar = (chave: string, p: Partial<Linha>) => setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, ...p } : l)));

  const aoEscolherArquivos = async (arquivos: FileList | null) => {
    if (!arquivos?.length) return;
    setLendo(true);
    const novas: Linha[] = [], falhas: string[] = [];
    for (const file of Array.from(arquivos)) {
      try {
        if (!file.name.toLowerCase().endsWith(".pdf")) throw new Error("Envie a guia em PDF.");
        const guia = lerGuia(await extrairTextoDocumento(file));
        let pix = guia.pixCopiaCola;
        if (!pix) { try { pix = await lerQrPixDoPdf(file); } catch { pix = null; } }
        novas.push({
          chave: `${guia.tipo}:${guia.numero}`, arquivo: file.name, tipo: guia.tipo, referencia: guia.referencia, vencimento: guia.vencimento,
          valor: valorTxt(guia.valor), numero: guia.numero, pix: pix ?? "", editarPix: !pix,
          pagarEm: dataPagamentoPadrao(guia.vencimento, hoje) ?? "", escolha: "",
        });
      } catch (e) {
        falhas.push(`${file.name}: ${e instanceof Error ? e.message : "não foi possível ler."}`);
      }
    }
    setLinhas((ls) => {
      const chaves = new Set(ls.map((l) => l.chave));
      const unicas: Linha[] = [];
      for (const n of novas) {
        if (chaves.has(n.chave)) falhas.push(`${n.arquivo}: guia repetida nesta lista.`);
        else { chaves.add(n.chave); unicas.push(n); }
      }
      return [...ls, ...unicas];
    });
    setErros(falhas);
    setConcluido(false);
    setLendo(false);
    if (inputRef.current) inputRef.current.value = "";
  };

  const validas = linhas.filter((l) => !problemaDe(l));
  const enviaveis = validas.filter((l) => !problemaEnvioDe(l));
  const totalEnvio = enviaveis.reduce((s, l) => s + valorNum(l.valor), 0);

  const gravar = async (l: Linha): Promise<string> => {
    const cat = categoriaDe.get(l.tipo);
    const destino = destinoDe(l);
    if (!cat || !destino || destino.acao === "ja_lancada" || destino.acao === "escolher") throw new Error("Lançamento não resolvido.");
    const pix = l.pix.trim() ? limparPixCopiaCola(l.pix) : null;
    const dados = {
      descricao: descricaoGuia(l.tipo, l.referencia.trim()), valor: valorNum(l.valor), valor_liquido_previsto: null,
      data_competencia: l.vencimento, forma_pagamento: "PIX", conta_bancaria: "BANCO INTER",
      pix_copia_cola: pix, guia_tipo: l.tipo, guia_numero: l.numero, guia_vencimento: l.vencimento, updated_by: user?.id ?? null,
    };
    if (destino.acao === "atualizar") {
      const { data, error } = await supabase.from("despesas").update(dados).eq("id", destino.despesa.id).eq("status", "pendente").select("id");
      if (error) throw new Error(error.message);
      if (!data?.length) throw new Error("O lançamento mudou enquanto a janela estava aberta. Feche e abra de novo.");
      return destino.despesa.id;
    }
    const { data, error } = await supabase.from("despesas")
      .insert({ ...dados, categoria_id: cat.id, status: "pendente", tipo: "fixa", origem: "manual", created_by: user?.id ?? null })
      .select("id").single();
    if (error) throw new Error(error.code === "23505" ? "Esta guia já foi lançada." : error.message);
    return data.id;
  };

  const executar = async (programar: boolean) => {
    setConfirmar(false);
    setSalvando(true);
    const alvo = programar ? enviaveis : validas;
    const gravadas: { chave: string; id: string; pagarEm: string }[] = [];
    for (const l of alvo) {
      try {
        const id = await gravar(l);
        gravadas.push({ chave: l.chave, id, pagarEm: l.pagarEm });
        alterar(l.chave, { resultado: { ok: true, texto: programar ? "Lançada; enviando ao Inter…" : "Lançada como pendente." } });
      } catch (e) {
        alterar(l.chave, { resultado: { ok: false, texto: e instanceof Error ? e.message : "Falha ao lançar." } });
      }
    }
    if (programar && gravadas.length) {
      const { data, error } = await supabase.functions.invoke("enviar-pagamentos-pix", {
        body: { pagamentos: gravadas.map((g) => ({ despesa_id: g.id, data_pagamento: g.pagarEm })) },
      });
      const detalhes = (data as RetornoEnvio | null)?.detalhes ?? [];
      for (const g of gravadas) {
        const d = detalhes.find((x) => x.despesa_id === g.id);
        const ok = !error && !!d && !["ERRO", "ignorada"].includes(d.resultado);
        alterar(g.chave, {
          resultado: ok
            ? { ok: true, texto: d?.resultado === "CONCLUIDO" ? "Paga." : `Enviada ao Inter para ${dataBR(g.pagarEm)}. Aprove no app Inter Empresas.` }
            : { ok: false, texto: `Lançada como pendente, mas o Inter não aceitou: ${d?.erro ?? d?.motivo ?? (error ? "falha de comunicação" : "sem resposta")}. Tente de novo em Pagamentos Pix.` },
        });
      }
    }
    qc.invalidateQueries({ queryKey: ["despesas"] });
    qc.invalidateQueries({ queryKey: ["pagamentos-pix"] });
    qc.invalidateQueries({ queryKey: ["impostos-existentes"] });
    setSalvando(false);
    setConcluido(true);
    if (gravadas.length) toast.success(`${gravadas.length} guia(s) lançada(s).`);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && !salvando && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Lançar Impostos</DialogTitle>
          <DialogDescription>
            Envie as guias em PDF (DAS, DARF de INSS, FGTS Digital e ICMS). Confira os dados e escolha lançar ou já programar o pagamento no Banco Inter.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <input ref={inputRef} type="file" accept="application/pdf,.pdf" multiple className="hidden" aria-label="Arquivos das guias"
            onChange={(e) => aoEscolherArquivos(e.target.files)} />
          <Button type="button" variant="outline" disabled={lendo || salvando} onClick={() => inputRef.current?.click()}>
            <FileUp className="h-4 w-4 mr-1" />{lendo ? "Lendo guias…" : linhas.length ? "Adicionar mais guias" : "Selecionar guias (PDF)"}
          </Button>

          {erros.map((e) => <p key={e} className="text-sm text-destructive">{e}</p>)}

          {linhas.map((l) => {
            const destino = destinoDe(l);
            const problema = problemaDe(l);
            const problemaEnvio = problema ? null : problemaEnvioDe(l);
            const pix = l.pix.trim() ? lerPixCopiaCola(l.pix) : null;
            const cat = categoriaDe.get(l.tipo);
            const escolhas = cat && l.vencimento ? casarLancamentoImposto({ tipo: l.tipo, numero: l.numero, vencimento: l.vencimento }, cat.id, existentes) : null;
            return (
              <div key={l.chave} className="rounded-md border p-3 space-y-3" data-testid={`guia-${l.tipo}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display font-semibold">{GUIA_ROTULO[l.tipo]}</span>
                  <span className="text-xs text-muted-foreground">Nº {l.numero} · {l.arquivo}</span>
                  {cat && <Badge variant="outline">{cat.nome}</Badge>}
                  {!concluido && (
                    <Button type="button" variant="ghost" size="icon" className="ml-auto h-7 w-7" disabled={salvando} aria-label={`Remover ${GUIA_ROTULO[l.tipo]}`}
                      onClick={() => setLinhas((ls) => ls.filter((x) => x.chave !== l.chave))}><Trash2 className="h-4 w-4" /></Button>
                  )}
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div><Label>Referência</Label><Input value={l.referencia} placeholder="MM/AAAA" disabled={salvando || concluido} onChange={(e) => alterar(l.chave, { referencia: e.target.value })} aria-label={`Referência de ${GUIA_ROTULO[l.tipo]}`} /></div>
                  <div><Label>Vencimento</Label><Input type="date" value={l.vencimento} disabled={salvando || concluido} onChange={(e) => alterar(l.chave, { vencimento: e.target.value })} aria-label={`Vencimento de ${GUIA_ROTULO[l.tipo]}`} /></div>
                  <div><Label>Valor (R$)</Label><Input inputMode="decimal" value={l.valor} disabled={salvando || concluido} onChange={(e) => alterar(l.chave, { valor: e.target.value })} aria-label={`Valor de ${GUIA_ROTULO[l.tipo]}`} /></div>
                  <div><Label>Pagar em</Label><Input type="date" min={hoje} max={l.vencimento || undefined} value={l.pagarEm} disabled={salvando || concluido} onChange={(e) => alterar(l.chave, { pagarEm: e.target.value })} aria-label={`Pagar em de ${GUIA_ROTULO[l.tipo]}`} /></div>
                </div>

                <div className="text-sm">
                  {pix?.ok && !l.editarPix ? (
                    <div>
                      <Badge className="status-active mr-2">Código Pix lido</Badge>
                      Recebedor: <strong>{pix.recebedor ?? "não informado"}</strong>
                      {!concluido && <Button type="button" variant="link" size="sm" className="px-2" onClick={() => alterar(l.chave, { editarPix: true })}>Colar outro código</Button>}
                    </div>
                  ) : (
                    <div>
                      <Label>Pix copia e cola da guia</Label>
                      <Textarea rows={2} className="font-mono text-xs" value={l.pix} disabled={salvando || concluido} placeholder="Cole aqui o código que começa com 000201…"
                        onChange={(e) => alterar(l.chave, { pix: e.target.value })} aria-label={`Pix copia e cola de ${GUIA_ROTULO[l.tipo]}`} />
                      {pix?.ok && <p className="text-xs text-muted-foreground">Recebedor: {pix.recebedor ?? "não informado"}</p>}
                    </div>
                  )}
                </div>

                {escolhas?.acao === "escolher" && (
                  <div>
                    <Label>Há mais de um lançamento pendente deste imposto no mês</Label>
                    <Select value={l.escolha} onValueChange={(v) => alterar(l.chave, { escolha: v })} disabled={salvando || concluido}>
                      <SelectTrigger aria-label="Lançamento a atualizar"><SelectValue placeholder="Escolha o que fazer" /></SelectTrigger>
                      <SelectContent>
                        {escolhas.candidatas.map((c) => <SelectItem key={c.id} value={c.id}>Atualizar “{c.descricao}” de {dataBR(c.data_competencia)} ({brl(c.valor)})</SelectItem>)}
                        <SelectItem value="novo">Criar novo lançamento</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {!l.resultado && destino?.acao === "atualizar" && (
                  <p className="text-sm text-muted-foreground">
                    Atualiza o lançamento existente “{destino.despesa.descricao}” de {dataBR(destino.despesa.data_competencia)} ({brl(destino.despesa.valor)} → {brl(valorNum(l.valor) || 0)}).
                  </p>
                )}
                {!l.resultado && destino?.acao === "criar" && <p className="text-sm text-muted-foreground">Novo lançamento: “{descricaoGuia(l.tipo, l.referencia.trim())}”.</p>}
                {!l.resultado && problema && <p className="text-sm text-destructive">{problema}</p>}
                {!l.resultado && problemaEnvio && <p className="text-sm text-warning">Só pode ser lançada, sem programar: {problemaEnvio}</p>}
                {l.resultado && <p className={`text-sm ${l.resultado.ok ? "text-success" : "text-destructive"}`} role="status">{l.resultado.texto}</p>}
              </div>
            );
          })}
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={onClose} disabled={salvando}>{concluido ? "Fechar" : "Cancelar"}</Button>
          {!concluido && (
            <>
              <Button variant="outline" disabled={salvando || lendo || validas.length === 0} onClick={() => executar(false)}>
                {salvando ? "Salvando…" : `Só lançar${validas.length ? ` (${validas.length})` : ""}`}
              </Button>
              <Button disabled={salvando || lendo || enviaveis.length === 0} onClick={() => setConfirmar(true)}>
                Lançar e programar no Inter{enviaveis.length ? ` (${enviaveis.length} · ${brl(totalEnvio)})` : ""}
              </Button>
            </>
          )}
        </DialogFooter>

        <AlertDialog open={confirmar} onOpenChange={setConfirmar}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Confirmar envio ao Banco Inter</AlertDialogTitle>
              <AlertDialogDescription>
                {enviaveis.length} pagamento(s), total de {brl(totalEnvio)}. Eles ficam aguardando sua aprovação no app Inter Empresas; nada é pago antes disso.
              </AlertDialogDescription>
              <ul className="list-disc pl-5 text-sm">
                {enviaveis.map((l) => (
                  <li key={l.chave}>
                    <strong>{descricaoGuia(l.tipo, l.referencia.trim())}</strong> — {brl(valorNum(l.valor))} em {dataBR(l.pagarEm)} para {lerPixCopiaCola(l.pix).recebedor ?? "recebedor não informado"}
                  </li>
                ))}
              </ul>
              {validas.length > enviaveis.length && <p className="text-sm text-muted-foreground">{validas.length - enviaveis.length} guia(s) sem condição de envio ficam de fora; use “Só lançar” para elas.</p>}
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction onClick={(e) => { e.preventDefault(); void executar(true); }}>Confirmar e enviar</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
}
