import { ApiError, get } from "@/lib/api";
import type { ComprovanteEmpresa, ImagemEmpresa } from "@/types/usuario";

export function urlImagemEmpresa(idEmpresa: number | undefined, tipo: "logo" | "banner" | "galeria", versao?: string | number, idImagem?: number) {
  if (!idEmpresa || tipo === "galeria" && !idImagem) return null;
  return `/api/empresa/${idEmpresa}/imagens/${tipo}${tipo === "galeria" ? `/${idImagem}` : ""}${versao ? `?v=${encodeURIComponent(versao)}` : ""}`;
}

export async function buscarImagensEmpresa(idEmpresa: number): Promise<ImagemEmpresa[]> {
  const imagens = await get<ImagemEmpresa[]>(`/api/empresa/${idEmpresa}/imagens`);
  if (!Array.isArray(imagens) || imagens.some((item) => !item || !Number.isInteger(item.id) || item.id < 1 || !["logo", "banner", "galeria"].includes(item.tipo))) {
    throw new Error("Não foi possível interpretar as imagens da empresa.");
  }
  return imagens;
}

export async function buscarComprovanteEmpresa(idEmpresa: number) {
  try {
    return await get<ComprovanteEmpresa>(`/api/empresa/${idEmpresa}/comprovante`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}
