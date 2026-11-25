"use client";

import { ImagePicker } from "@/components/form/ImagePicker";
import { useRascunhoCurriculo } from "../rascunhoCurriculo";

const semArquivos: File[] = [];

export function PhotoField({ imagem }: { imagem: string | null }) {
  const { rascunho, alterar } = useRascunhoCurriculo();
  return <ImagePicker tipo="foto" src={imagem} selecionados={semArquivos}
    onRemove={() => alterar((estado) => ({ ...estado, foto: null }))}
    onUndo={rascunho.foto !== undefined ? () => alterar((estado) => ({ ...estado, foto: undefined })) : undefined}
    onSelect={async ([arquivo]) => {
      const dados = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error("Não foi possível ler a foto."));
        reader.readAsDataURL(arquivo);
      });
      alterar((estado) => ({ ...estado, foto: { dados, nome: arquivo.name, contentType: arquivo.type } }));
    }}
  />;
}
