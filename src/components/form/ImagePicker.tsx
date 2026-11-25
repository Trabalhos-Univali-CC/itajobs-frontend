"use client";

import Image from "next/image";
import { useId, useRef, useState, type DragEvent } from "react";
import { LuBuilding2, LuCamera, LuCrop, LuEllipsis, LuImagePlus, LuImages, LuTrash2, LuUndo2, LuUpload, LuUserRound } from "react-icons/lu";
import { FormErrorAlert } from "@/components/form/FormErrorAlert";
import { ImageCropDialog } from "@/components/form/ImageCropDialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useImagePreviews } from "@/hooks/useImagePreviews";
import type { AjusteImagem } from "@/utils/recortarImagem";
import { cn } from "@/utils/utils";

type ImagePickerProps = {
  tipo: "foto" | "logo" | "banner" | "galeria";
  src?: string | null;
  selecionados: File[];
  onSelect: (arquivos: File[]) => void | Promise<void>;
  onRemove?: () => void;
  onUndo?: () => void;
  disabled?: boolean;
  fotosNaGaleria?: number;
};

export function ImagePicker({ tipo, src, selecionados, onSelect, onRemove, onUndo, disabled, fotosNaGaleria = 0 }: ImagePickerProps) {
  const input = useRef<HTMLInputElement>(null);
  const ajudaId = useId();
  const [arrastando, setArrastando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const previas = useImagePreviews(selecionados);
  const [ajustando, setAjustando] = useState<File | null>(null);
  const [edicao, setEdicao] = useState<{ original: File; resultado: File; ajuste: AjusteImagem } | null>(null);
  const [preparando, setPreparando] = useState(false);
  const [falhaImagem, setFalhaImagem] = useState<string | null>(null);
  const retrato = tipo === "foto" || tipo === "logo";
  const galeria = tipo === "galeria";
  const titulo = tipo === "foto" ? "Foto do perfil" : tipo === "logo" ? "Logo da empresa" : galeria ? "Fotos da empresa" : "Banner da empresa";
  const limite = retrato ? 2 : 5;
  const maximo = galeria ? Math.max(0, 10 - fotosNaGaleria) : 1;
  const indisponivel = disabled || preparando || maximo === 0;
  const previa = previas.find((item) => item.arquivo === selecionados[0]);
  const imagem = previa?.src ?? src;
  const temImagem = !!imagem;
  const podeAjustar = !galeria && (selecionados.length > 0 || !!edicao && temImagem);
  const temOpcoes = podeAjustar || temImagem && !!onRemove || !!onUndo;

  async function selecionar(arquivos: File[]) {
    if (indisponivel || !arquivos.length) return;
    if (arquivos.length > maximo) { setErro(galeria ? `Você pode adicionar mais ${maximo} foto(s). A galeria aceita até 10 fotos.` : "Escolha apenas uma imagem por vez."); return; }
    if (arquivos.some((arquivo) => !["image/jpeg", "image/png", "image/webp"].includes(arquivo.type) || !arquivo.size || arquivo.size > limite * 1024 * 1024)) { setErro(`Escolha imagens JPG, PNG ou WebP de até ${limite} MB cada.`); return; }
    setErro(null);
    if (!galeria) { setAjustando(arquivos[0]); return; }
    setPreparando(true);
    try { await onSelect(arquivos); }
    catch (error) { setErro(error instanceof Error ? error.message : "Não foi possível selecionar as imagens."); }
    finally { setPreparando(false); }
  }

  const arrastar = {
    onDragOver: (event: DragEvent<HTMLButtonElement>) => { event.preventDefault(); if (!indisponivel) { event.dataTransfer.dropEffect = "copy"; setArrastando(true); } },
    onDragLeave: () => setArrastando(false),
    onDrop: (event: DragEvent<HTMLButtonElement>) => { event.preventDefault(); setArrastando(false); void selecionar(Array.from(event.dataTransfer.files)); },
  };

  return <div className={cn("min-w-0 space-y-3", retrato && "flex shrink-0 flex-col items-center text-center sm:w-36")}>
    <p className="text-sm font-medium">{titulo}{galeria && <span className="ml-2 text-xs font-normal text-muted-foreground">{fotosNaGaleria + selecionados.length}/10</span>}</p>
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple={galeria} hidden disabled={indisponivel} onChange={(event) => { void selecionar(Array.from(event.target.files ?? [])); event.target.value = ""; }} />
    <button type="button" {...arrastar} disabled={indisponivel} aria-label={`${temImagem ? "Trocar" : "Selecionar"} ${titulo.toLocaleLowerCase("pt-BR")}`} aria-describedby={ajudaId} onClick={() => input.current?.click()}
      className={cn("group/upload relative flex items-center justify-center overflow-hidden bg-muted outline-none transition-[background-color,box-shadow] disabled:cursor-not-allowed disabled:opacity-55", retrato ? "size-32 ring-2 ring-secondary ring-offset-2 ring-offset-card focus-visible:ring-primary" : "w-full rounded-xl border border-dashed border-primary/25 bg-accent/25 hover:bg-accent/60 focus-visible:ring-4 focus-visible:ring-primary/15", tipo === "foto" ? "rounded-full" : retrato && "rounded-2xl", !retrato && (temImagem && !galeria ? "aspect-[4/1]" : "min-h-40"), arrastando && "bg-accent ring-4 ring-primary/20")}>
      {temImagem && falhaImagem !== imagem ? <Image src={imagem!} alt={titulo} fill unoptimized sizes={retrato ? "128px" : "(max-width: 768px) 100vw, 720px"} className={tipo === "logo" ? "object-contain" : "object-cover"} onError={() => setFalhaImagem(imagem!)} /> : retrato ? tipo === "foto" ? <LuUserRound aria-hidden className="size-14 text-muted-foreground/70" /> : <LuBuilding2 aria-hidden className="size-14 text-muted-foreground/70" /> : <span className="pointer-events-none flex flex-col items-center gap-3 px-5 py-6"><span className="flex size-11 items-center justify-center rounded-xl bg-card text-primary">{galeria ? <LuImages aria-hidden className="size-5" /> : <LuImagePlus aria-hidden className="size-5" />}</span><span className="text-sm font-medium text-primary">{arrastando ? "Solte as imagens aqui" : maximo === 0 ? "Sua galeria está completa" : galeria ? "Clique ou arraste suas fotos" : "Clique ou arraste seu banner"}</span></span>}
      {(retrato || temImagem) && <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-primary/65 text-white opacity-0 transition-opacity group-hover/upload:opacity-100 group-focus-visible/upload:opacity-100"><LuCamera aria-hidden className="size-7" /></span>}
    </button>
    <div className={cn("flex items-center gap-1 empty:hidden", retrato && "justify-center")}>
      {retrato && <Button type="button" variant="outline" size="sm" disabled={indisponivel} onClick={() => input.current?.click()}><LuUpload aria-hidden />{preparando ? "Preparando..." : temImagem ? "Trocar" : "Selecionar"}</Button>}
      {temOpcoes && <DropdownMenu>
        <DropdownMenuTrigger disabled={disabled || preparando} render={<Button type="button" variant="ghost" size={retrato ? "icon-sm" : "sm"} aria-label={`Opções de ${titulo.toLocaleLowerCase("pt-BR")}`} title="Mais opções" />}><LuEllipsis aria-hidden />{!retrato && "Opções"}</DropdownMenuTrigger>
        <DropdownMenuContent align={retrato ? "center" : "start"} className="w-44">
          {podeAjustar && <DropdownMenuItem disabled={indisponivel} className="min-h-10 cursor-pointer" onClick={() => setAjustando(edicao && (!selecionados.length || edicao.resultado === selecionados[0]) ? edicao.original : selecionados[0])}><LuCrop aria-hidden />Ajustar</DropdownMenuItem>}
          {onUndo && <DropdownMenuItem disabled={disabled || preparando} className="min-h-10 cursor-pointer" onClick={() => { onUndo(); setEdicao(null); setErro(null); }}><LuUndo2 aria-hidden />Desfazer alteração</DropdownMenuItem>}
          {temImagem && onRemove && <DropdownMenuItem variant="destructive" disabled={disabled || preparando} className="min-h-10 cursor-pointer" onClick={() => { onRemove(); setEdicao(null); setErro(null); }}><LuTrash2 aria-hidden />Remover</DropdownMenuItem>}
        </DropdownMenuContent>
      </DropdownMenu>}
    </div>
    <p id={ajudaId} className={cn("text-xs text-muted-foreground", retrato && "text-[11px] leading-relaxed")}>{retrato ? <>JPG, PNG ou WebP<br />Até {limite} MB</> : <>JPG, PNG ou WebP · até {limite} MB{galeria ? " por foto" : ""}</>}</p>
    {galeria && !!selecionados.length && <div aria-live="polite" className="grid gap-2 sm:grid-cols-2">{selecionados.map((arquivo, index) => <div key={`${arquivo.name}-${index}`} className="flex min-w-0 items-center gap-2.5 rounded-xl border border-primary/10 bg-muted/30 p-3"><span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-card">{previas.find((item) => item.arquivo === arquivo) && <Image src={previas.find((item) => item.arquivo === arquivo)!.src} alt="" fill unoptimized sizes="40px" className="object-cover" />}</span><span className="min-w-0 truncate text-xs text-muted-foreground" title={arquivo.name}>{arquivo.name}</span></div>)}</div>}
    <FormErrorAlert message={erro} />
    {ajustando && !galeria && <ImageCropDialog arquivo={ajustando} tipo={tipo} ajusteInicial={edicao?.original === ajustando ? edicao.ajuste : undefined} onCancel={() => setAjustando(null)} onConfirm={async (arquivo, ajuste) => {
      setPreparando(true);
      try { await onSelect([arquivo]); setEdicao({ original: ajustando, resultado: arquivo, ajuste }); }
      finally { setPreparando(false); }
    }} />}
  </div>;
}
