"use client";

import { useEffect, useState, type ReactNode } from "react";
import { SessionContext } from "@/features/auth/sessionContext";
import { buscarCurriculo } from "@/features/curriculo/curriculoApi";
import { buscarImagensEmpresa, urlImagemEmpresa } from "@/features/empresas/empresaApi";
import type { UsuarioLogado } from "@/types/usuario";

export function SessionProvider({ usuario, children }: { usuario: UsuarioLogado; children: ReactNode }) {
  const [foto, setFoto] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    const consulta = usuario.tipo === "empresa"
      ? buscarImagensEmpresa(usuario.id).then((imagens) => {
        const logo = imagens.find((imagem) => imagem.tipo === "logo");
        return logo ? urlImagemEmpresa(usuario.id, "logo", logo.enviadoEm) : null;
      })
      : buscarCurriculo(usuario.id).then((curriculo) => {
        const arquivo = curriculo?.arquivos.find((item) => item.tipo === "foto");
        return arquivo && curriculo ? `/api/curriculo/${curriculo.id}/arquivos/foto?v=${encodeURIComponent(arquivo.enviadoEm)}` : null;
      });
    consulta
      .then((imagem) => { if (ativo) setFoto(imagem); })
      .catch(() => { if (ativo) setFoto(null); });
    return () => { ativo = false; };
  }, [usuario.id, usuario.tipo]);

  return <SessionContext value={{ ...usuario, foto, setFoto }}>{children}</SessionContext>;
}
