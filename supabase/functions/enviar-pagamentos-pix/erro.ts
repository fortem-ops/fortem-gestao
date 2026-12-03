export function formatarErroPixInter(data: unknown, raw: string, status: number): string {
  const textoBruto =
    typeof data === "object" && data !== null
      ? JSON.stringify(data)
      : String(raw ?? "");
  if (textoBruto.includes("PIXP97")) {
    return "Inter recusou (PIXP97): possível limite diário de Pix ou excesso de envios seguidos; verifique no app Inter Empresas e reenvie.";
  }
  if (data && typeof data === "object") {
    const d = data as {
      title?: string;
      detail?: string;
      violacoes?: Array<{ razao?: string; propriedade?: string }>;
    };
    const v = d.violacoes?.map((x) => x.razao ?? x.propriedade).join("; ");
    return `HTTP ${status}: ${[d.title, d.detail, v].filter(Boolean).join(" — ") || raw.substring(0, 300)}`;
  }
  return `HTTP ${status}: ${String(raw).substring(0, 300)}`;
}