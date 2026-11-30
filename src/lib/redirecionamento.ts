import type { TipoUsuario } from "@/types/usuario";

export const cabecalhoDestino = "x-itajobs-destino";

export function urlLogin(destino?: string | null) {
  return destino ? `/login?${new URLSearchParams({ next: destino })}` : "/login";
}

export function destinoAposLogin(tipo: TipoUsuario, proximo?: string | null) {
  const padrao = tipo === "empresa" ? "/painel/vagas" : "/";
  if (!proximo?.startsWith("/") || proximo.startsWith("//") || /[\\\u0000-\u001f\u007f]/.test(proximo)) return padrao;

  try {
    const destino = new URL(proximo, "https://itajobs.local");
    if (destino.origin !== "https://itajobs.local") return padrao;
    const caminho = destino.pathname;
    const compartilhado = caminho === "/" || /^\/(vagas|cadastros)(\/|$)/.test(caminho);
    const permitido = compartilhado || (tipo === "empresa" ? /^\/painel(\/|$)/.test(caminho) : /^\/curriculo(\/|$)/.test(caminho));
    return permitido ? `${caminho}${destino.search}${destino.hash}` : padrao;
  } catch {
    return padrao;
  }
}
