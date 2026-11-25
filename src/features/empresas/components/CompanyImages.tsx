"use client";

import { useMemo } from "react";
import { LuImage, LuImages, LuTrash2, LuUndo2 } from "react-icons/lu";
import { EditorSection } from "@/components/form/EditorSection";
import { ImagePicker } from "@/components/form/ImagePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { urlImagemEmpresa } from "../empresaApi";
import type { RascunhoEmpresa } from "../rascunhoEmpresa";
import { CompanyImage } from "./CompanyImage";

export function CompanyImages({ dados, alterar, disabled }: { dados: RascunhoEmpresa; alterar: (acao: (atual: RascunhoEmpresa) => RascunhoEmpresa) => void; disabled: boolean }) {
  const banner = useMemo(() => dados.banner ? [dados.banner] : [], [dados.banner]);
  const arquivosGaleria = useMemo(() => dados.galeria.map((foto) => foto.arquivo), [dados.galeria]);
  const imagemBanner = dados.imagens.find((item) => item.tipo === "banner");
  const galeria = dados.imagens.filter((item) => item.tipo === "galeria" && !dados.removidas.includes(item.id)).sort((a, b) => a.ordem - b.ordem || a.id - b.id);
  const removidas = dados.imagens.filter((item) => item.tipo === "galeria" && dados.removidas.includes(item.id));
  return <>
    <EditorSection id="banner-empresa" titulo="Imagem de capa" descricao="Escolha o banner que aparece no perfil da empresa." icon={LuImage} opcional>
      <ImagePicker tipo="banner" src={dados.banner === undefined && imagemBanner ? urlImagemEmpresa(dados.idEmpresa, "banner", imagemBanner.enviadoEm) : null} selecionados={banner} disabled={disabled}
        onSelect={([arquivo]) => alterar((atual) => ({ ...atual, banner: arquivo }))}
        onRemove={() => alterar((atual) => ({ ...atual, banner: null }))}
        onUndo={dados.banner !== undefined ? () => alterar((atual) => ({ ...atual, banner: undefined })) : undefined}
      />
    </EditorSection>
    <EditorSection id="fotos-empresa" titulo="Fotos da empresa" descricao="Mostre o ambiente de trabalho e organize as fotos da galeria." icon={LuImages} opcional>
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">{galeria.map((imagem) => <div key={imagem.id} className="space-y-3 rounded-xl border bg-muted/30 p-3">
          <CompanyImage idEmpresa={dados.idEmpresa} tipo="galeria" idImagem={imagem.id} versao={imagem.enviadoEm} alt={imagem.nome} className="aspect-video w-full rounded-lg" />
          <div className="flex items-end gap-2">
            <Input id={`ordem-${imagem.id}`} label="Ordem" type="number" min={0} max={1000} step={1} required value={dados.ordens[imagem.id] ?? String(imagem.ordem)} onChange={(event) => { const ordem = event.target.value; alterar((atual) => ({ ...atual, ordens: { ...atual.ordens, [imagem.id]: ordem } })); }} disabled={disabled} fieldClassName="min-w-0 flex-1" />
            <Button type="button" variant="ghost" size="icon" aria-label={`Remover ${imagem.nome}`} disabled={disabled} onClick={() => alterar((atual) => ({ ...atual, removidas: [...atual.removidas, imagem.id] }))}><LuTrash2 aria-hidden /></Button>
          </div>
        </div>)}</div>
        {!!removidas.length && <div className="space-y-2 rounded-xl bg-muted/40 p-3">
          <p className="text-xs text-muted-foreground">Fotos marcadas para remoção ao salvar:</p>
          {removidas.map((imagem) => <div key={imagem.id} className="flex min-w-0 items-center justify-between gap-2"><span className="truncate text-xs text-muted-foreground">{imagem.nome}</span><Button type="button" variant="ghost" size="sm" disabled={disabled || galeria.length + dados.galeria.length >= 10} onClick={() => alterar((atual) => ({ ...atual, removidas: atual.removidas.filter((id) => id !== imagem.id) }))}><LuUndo2 aria-hidden />Desfazer</Button></div>)}
        </div>}
        <ImagePicker tipo="galeria" selecionados={arquivosGaleria} fotosNaGaleria={galeria.length} disabled={disabled}
          onSelect={(arquivos) => alterar((atual) => ({ ...atual, galeria: arquivos.map((arquivo) => atual.galeria.find((foto) => foto.arquivo === arquivo) ?? { id: crypto.randomUUID(), arquivo }) }))}
          onUndo={dados.galeria.length ? () => alterar((atual) => ({ ...atual, galeria: [] })) : undefined}
        />
      </div>
    </EditorSection>
  </>;
}
