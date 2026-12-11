// Código Pix "copia e cola" (BR Code / EMV): leitura e validação puras, usadas no navegador e no servidor.

export type PixCopiaCola = {
  ok: boolean;
  motivo?: string;
  recebedor?: string;
  cidade?: string;
  /** Valor embutido no código, quando houver (cobranças dinâmicas costumam não trazer). */
  valor?: number;
  /** Endereço da cobrança dinâmica (campo 26, subcampo 25). */
  url?: string;
};

/** CRC16-CCITT (0x1021, inicial 0xFFFF), como o Banco Central define para o BR Code. */
export function crc16(texto: string): string {
  let crc = 0xffff;
  for (let i = 0; i < texto.length; i++) {
    crc ^= texto.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function campos(s: string): Map<string, string> | null {
  const m = new Map<string, string>();
  let i = 0;
  while (i < s.length) {
    const id = s.slice(i, i + 2);
    const tam = Number(s.slice(i + 2, i + 4));
    if (!/^\d{2}$/.test(id) || !Number.isInteger(tam) || i + 4 + tam > s.length) return null;
    m.set(id, s.slice(i + 4, i + 4 + tam));
    i += 4 + tam;
  }
  return m;
}

export function limparPixCopiaCola(bruto: string): string {
  return String(bruto ?? "").replace(/[\r\n\t]/g, "").trim();
}

export function lerPixCopiaCola(bruto: string): PixCopiaCola {
  const s = limparPixCopiaCola(bruto);
  if (s.length < 50 || s.length > 600) return { ok: false, motivo: "Código Pix com tamanho inválido." };
  if (!s.startsWith("000201")) return { ok: false, motivo: "Não é um código Pix copia e cola." };
  const fim = s.lastIndexOf("6304");
  if (fim < 0 || fim !== s.length - 8) return { ok: false, motivo: "Código Pix incompleto." };
  if (crc16(s.slice(0, fim + 4)) !== s.slice(fim + 4).toUpperCase()) return { ok: false, motivo: "Código Pix não confere (verificador inválido). Copie de novo." };
  const c = campos(s);
  if (!c) return { ok: false, motivo: "Código Pix malformado." };
  const conta = campos(c.get("26") ?? "");
  if (!conta || (conta.get("00") ?? "").toLowerCase() !== "br.gov.bcb.pix") return { ok: false, motivo: "Código não é do Pix." };
  const v = c.get("54");
  return {
    ok: true,
    recebedor: c.get("59")?.trim(),
    cidade: c.get("60")?.trim(),
    valor: v && /^\d+(\.\d{1,2})?$/.test(v) ? Number(v) : undefined,
    url: conta.get("25"),
  };
}

/** Extrai o primeiro código Pix válido de um texto solto (ex.: texto de um PDF). */
export function acharPixCopiaCola(texto: string): string | null {
  for (const m of String(texto ?? "").matchAll(/000201[^\n]{40,590}?6304[0-9A-Fa-f]{4}/g)) {
    if (lerPixCopiaCola(m[0]).ok) return m[0];
  }
  return null;
}

export type DespesaEnvio = {
  status: string | null;
  forma_pagamento: string | null;
  pix_status: string | null;
  pix_copia_cola: string | null;
  guia_vencimento: string | null;
  chave_fornecedor: string | null;
  valor: number;
};

export type DestinoPix = { tipo: "CHAVE"; chave: string } | { tipo: "PIX_COPIA_E_COLA"; pixCopiaECola: string };

/** Decide se a despesa pode ser enviada ao Inter na data escolhida e para onde. */
export function avaliarEnvioPix(d: DespesaEnvio | null, dataEsc: string, hoje: string): { ok: true; destino: DestinoPix } | { ok: false; motivo: string } {
  if (!d) return { ok: false, motivo: "não encontrada" };
  if (d.pix_status && !["ERRO", "REJEITADO"].includes(d.pix_status)) return { ok: false, motivo: `já em ${d.pix_status}` };
  if (d.status !== "pendente" || String(d.forma_pagamento).toUpperCase() !== "PIX" || !(d.valor > 0)) return { ok: false, motivo: "não elegível" };
  const codigo = d.pix_copia_cola ? limparPixCopiaCola(d.pix_copia_cola) : "";
  if (codigo) {
    const lido = lerPixCopiaCola(codigo);
    if (!lido.ok) return { ok: false, motivo: lido.motivo ?? "código Pix inválido" };
    if (lido.valor !== undefined && Math.abs(lido.valor - d.valor) > 0.005) return { ok: false, motivo: "valor da despesa diferente do valor da guia" };
    if (d.guia_vencimento && hoje > d.guia_vencimento) return { ok: false, motivo: "guia vencida: emita uma nova" };
    if (d.guia_vencimento && dataEsc > d.guia_vencimento) return { ok: false, motivo: "data de pagamento depois do vencimento da guia" };
    return { ok: true, destino: { tipo: "PIX_COPIA_E_COLA", pixCopiaECola: codigo } };
  }
  const chave = d.chave_fornecedor?.trim();
  if (!chave) return { ok: false, motivo: "sem chave Pix" };
  return { ok: true, destino: { tipo: "CHAVE", chave } };
}
