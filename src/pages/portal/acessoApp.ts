export type ModoAcesso = "app" | "navegador";
export function detectarAcessoApp(ua: string, standalone: boolean, iosStandalone?: boolean) {
  return {
    p_modo: (standalone || iosStandalone === true ? "app" : "navegador") as ModoAcesso,
    p_plataforma: /iPhone|iPad|iPod/i.test(ua) ? "iPhone" : /Android/i.test(ua) ? "Android" : "desktop",
  };
}