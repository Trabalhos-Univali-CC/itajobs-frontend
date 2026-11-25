"use client";

import { useEffect, useState } from "react";

export function useImagePreviews(arquivos: File[]) {
  const [previas, setPrevias] = useState<{ arquivo: File; src: string }[]>([]);
  useEffect(() => {
    const novas = arquivos.map((arquivo) => ({ arquivo, src: URL.createObjectURL(arquivo) }));
    // Blob URLs must be created after commit and released when the files change.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrevias(novas);
    return () => { novas.forEach((item) => URL.revokeObjectURL(item.src)); };
  }, [arquivos]);
  return previas.filter((item) => arquivos.includes(item.arquivo));
}
