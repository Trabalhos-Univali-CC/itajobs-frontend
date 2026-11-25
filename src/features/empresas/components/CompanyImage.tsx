"use client";

import Image from "next/image";
import { useState } from "react";
import { LuBuilding2, LuImage } from "react-icons/lu";
import { cn } from "@/utils/utils";
import { urlImagemEmpresa } from "../empresaApi";

export function CompanyImage({ idEmpresa, tipo = "logo", idImagem, versao, alt, className }: { idEmpresa?: number; tipo?: "logo" | "banner" | "galeria"; idImagem?: number; versao?: string | number; alt: string; className?: string }) {
  const [falha, setFalha] = useState<string | null>(null);
  const src = urlImagemEmpresa(idEmpresa, tipo, versao, idImagem);
  return <div className={cn("relative flex shrink-0 items-center justify-center overflow-hidden bg-accent text-primary/40", className)}>
    {src && falha !== src ? <Image src={src} alt={alt} fill sizes="(max-width: 640px) 100vw, 640px" unoptimized className={tipo === "logo" ? "object-contain" : "object-cover"} onError={() => setFalha(src)} /> : tipo === "logo" ? <LuBuilding2 aria-label={alt} role="img" className="size-10" /> : <LuImage aria-label={alt} role="img" className="size-10" />}
  </div>;
}
