/** Lê o QR Code Pix de uma guia em PDF, desenhando a página no navegador. */
import { lerPixCopiaCola } from "../../supabase/functions/_shared/pix-copia-cola";

type Leitor = (data: Uint8ClampedArray, largura: number, altura: number) => { data: string } | null;

/** Procura o QR na imagem inteira e, se não achar, em recortes sobrepostos (QR pequeno em página grande). */
export function acharQrPix(ctx: CanvasRenderingContext2D, largura: number, altura: number, ler: Leitor): string | null {
  const tentar = (x: number, y: number, w: number, h: number) => {
    const img = ctx.getImageData(x, y, w, h);
    const r = ler(img.data, w, h);
    return r && lerPixCopiaCola(r.data).ok ? r.data.trim() : null;
  };
  const inteiro = tentar(0, 0, largura, altura);
  if (inteiro) return inteiro;
  for (const n of [2, 3, 4]) {
    const w = Math.ceil((largura / n) * 1.5), h = Math.ceil((altura / n) * 1.5);
    const passoX = n === 1 ? 0 : (largura - w) / (n - 1), passoY = n === 1 ? 0 : (altura - h) / (n - 1);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const achou = tentar(Math.max(0, Math.round(i * passoX)), Math.max(0, Math.round(j * passoY)), Math.min(w, largura), Math.min(h, altura));
      if (achou) return achou;
    }
  }
  return null;
}

export async function lerQrPixDoPdf(file: File): Promise<string | null> {
  const pdfjs = await import("pdfjs-dist");
  const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
  const jsQR = (await import("jsqr")).default;
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  for (let p = 1; p <= Math.min(doc.numPages, 2); p++) {
    const page = await doc.getPage(p);
    for (const escala of [2, 3]) {
      const viewport = page.getViewport({ scale: escala });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return null;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      const achou = acharQrPix(ctx, canvas.width, canvas.height, jsQR);
      if (achou) return achou;
    }
  }
  return null;
}
