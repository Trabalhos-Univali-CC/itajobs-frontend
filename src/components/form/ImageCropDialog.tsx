"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Slider } from "@base-ui/react/slider";
import { LuCheck, LuCrop, LuLoaderCircle, LuRotateCcw, LuX, LuZoomIn } from "react-icons/lu";
import { FormErrorAlert } from "@/components/form/FormErrorAlert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { calcularEnquadramento, recortarImagem, type AjusteImagem } from "@/utils/recortarImagem";
import { cn } from "@/utils/utils";

type ImageCropDialogProps = {
  arquivo: File;
  tipo: "logo" | "banner" | "foto";
  ajusteInicial?: AjusteImagem;
  onCancel: () => void;
  onConfirm: (arquivo: File, ajuste: AjusteImagem) => void | Promise<void>;
};

const inicial: AjusteImagem = { zoom: 1, x: 0, y: 0 };

export function ImageCropDialog({ arquivo, tipo, ajusteInicial, onCancel, onConfirm }: ImageCropDialogProps) {
  const [fonte, setFonte] = useState<{ src: string; imagem: HTMLImageElement } | null>(null);
  const [ajuste, setAjuste] = useState(ajusteInicial ?? inicial);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const confirmando = useRef(false);
  const arraste = useRef<{ id: number; x: number; y: number; ajuste: AjusteImagem; largura: number; altura: number } | null>(null);
  const proporcao = tipo === "banner" ? 4 : 1;
  const geometria = fonte && calcularEnquadramento(fonte.imagem.naturalWidth, fonte.imagem.naturalHeight, proporcao, ajuste, tipo === "logo");
  const nome = tipo === "logo" ? "logo" : tipo === "banner" ? "banner" : "foto";
  const limite = (valor: number) => Math.max(-1, Math.min(1, valor));

  useEffect(() => {
    const src = URL.createObjectURL(arquivo);
    const imagem = new window.Image();
    imagem.onload = () => { setFonte({ src, imagem }); };
    imagem.onerror = () => { setErro("Não foi possível abrir essa imagem. Escolha outro arquivo."); };
    imagem.src = src;
    return () => { imagem.onload = null; imagem.onerror = null; URL.revokeObjectURL(src); };
  }, [arquivo]);

  function terminarArraste(event: PointerEvent<HTMLDivElement>) {
    if (arraste.current?.id !== event.pointerId) return;
    arraste.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  return <Dialog open disablePointerDismissal={salvando} onOpenChange={(aberto, detalhes) => { if (confirmando.current) detalhes.cancel(); else if (!aberto) onCancel(); }}>
    <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto rounded-2xl border border-primary/15 p-0 shadow-xl sm:max-w-md">
      <DialogHeader className="relative gap-2 px-4 pt-4 pb-3">
        <div className="flex items-center gap-2 pr-8"><LuCrop aria-hidden className="size-4.5 text-primary" /><DialogTitle className="text-lg font-semibold">Ajustar {nome}</DialogTitle></div>
        <DialogDescription className="text-xs leading-relaxed">Arraste para posicionar ou use as setas. Ajuste o zoom abaixo.</DialogDescription>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Cancelar ajuste" disabled={salvando} onClick={onCancel} className="absolute top-3 right-3 text-muted-foreground"><LuX aria-hidden /></Button>
      </DialogHeader>
      <div className="space-y-3 px-4 pb-3">
        <div className="flex justify-center rounded-xl bg-muted/50 p-2">
          <div role="group" tabIndex={fonte && !salvando ? 0 : -1} aria-label={`Prévia do enquadramento da ${nome === "banner" ? "imagem de capa" : nome}. Use as setas para mover a imagem.`}
            className={cn("relative w-full touch-none overflow-hidden rounded-lg border border-primary/15 bg-white outline-none select-none focus-visible:ring-4 focus-visible:ring-primary/20", tipo === "banner" ? "aspect-[4/1]" : "aspect-square max-w-56", fonte && !salvando && "cursor-grab active:cursor-grabbing")}
            onPointerDown={(event) => {
              if (!fonte || salvando || !event.isPrimary || event.button !== 0) return;
              event.preventDefault(); event.currentTarget.focus();
              const caixa = event.currentTarget.getBoundingClientRect();
              arraste.current = { id: event.pointerId, x: event.clientX, y: event.clientY, ajuste, largura: caixa.width, altura: caixa.height };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              const inicio = arraste.current;
              if (!inicio || inicio.id !== event.pointerId || !geometria || salvando) return;
              setAjuste({ ...inicio.ajuste, x: geometria.alcanceX ? limite(inicio.ajuste.x + (event.clientX - inicio.x) / inicio.largura * geometria.quadroLargura / geometria.alcanceX) : 0, y: geometria.alcanceY ? limite(inicio.ajuste.y + (event.clientY - inicio.y) / inicio.altura * geometria.quadroAltura / geometria.alcanceY) : 0 });
            }} onPointerUp={terminarArraste} onPointerCancel={terminarArraste} onLostPointerCapture={() => { arraste.current = null; }}
            onKeyDown={(event) => {
              if (!fonte || salvando || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key)) return;
              event.preventDefault(); const passo = event.shiftKey ? 0.1 : 0.02;
              setAjuste((atual) => ({ ...atual, x: geometria?.alcanceX ? limite(atual.x + (event.key === "ArrowLeft" ? -passo : event.key === "ArrowRight" ? passo : 0)) : atual.x, y: geometria?.alcanceY ? limite(atual.y + (event.key === "ArrowUp" ? -passo : event.key === "ArrowDown" ? passo : 0)) : atual.y }));
            }}>
            {fonte && geometria ? <>
              <Image src={fonte.src} alt="Imagem em ajuste" width={fonte.imagem.naturalWidth} height={fonte.imagem.naturalHeight} unoptimized draggable={false} className="pointer-events-none absolute max-w-none" style={{ width: `${geometria.largura / geometria.quadroLargura * 100}%`, height: `${geometria.altura / geometria.quadroAltura * 100}%`, left: `${geometria.esquerda / geometria.quadroLargura * 100}%`, top: `${geometria.topo / geometria.quadroAltura * 100}%` }} />
              {tipo === "foto" && <svg aria-hidden className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 100 100"><path d="M0 0H100V100H0Z M50 0A50 50 0 1 0 50 100A50 50 0 1 0 50 0Z" fill="black" fillOpacity="0.5" fillRule="evenodd" /><circle cx="50" cy="50" r="49.5" fill="none" stroke="white" strokeOpacity="0.8" strokeWidth="0.5" /></svg>}
            </> : <span role="status" className="absolute inset-0 flex items-center justify-center gap-2 text-xs text-muted-foreground">{erro ? "Imagem indisponível" : <><LuLoaderCircle aria-hidden className="size-5 animate-spin" />Carregando imagem...</>}</span>}
          </div>
        </div>
        <Slider.Root min={tipo === "logo" ? 0.5 : 1} max={4} step={0.01} value={ajuste.zoom} onValueChange={(valor) => setAjuste((atual) => ({ ...atual, zoom: valor as number }))} disabled={!fonte || salvando}>
          <div className="flex items-center justify-between gap-3 text-xs"><Slider.Label className="flex items-center gap-1.5 font-medium"><LuZoomIn aria-hidden className="size-3.5" />Zoom<span className="ml-1 font-normal text-muted-foreground tabular-nums">{Math.round(ajuste.zoom * 100)}%</span></Slider.Label><Button type="button" variant="ghost" size="sm" disabled={!fonte || salvando} onClick={() => setAjuste(inicial)}><LuRotateCcw aria-hidden />Centralizar</Button></div>
          <Slider.Control className="relative flex h-11 w-full touch-none items-center select-none"><Slider.Track className="relative h-1.5 w-full rounded-full bg-primary/10"><Slider.Indicator className="rounded-full bg-primary" /><Slider.Thumb aria-label="Zoom" getAriaValueText={(_, valor) => `${Math.round(valor * 100)}%`} className="size-5 rounded-full border-2 border-primary bg-card shadow-sm outline-none focus-within:ring-4 focus-within:ring-primary/15" /></Slider.Track></Slider.Control>
        </Slider.Root>
        <FormErrorAlert message={erro} />
      </div>
      <DialogFooter className="mx-0 mb-0 grid grid-cols-2 gap-2 rounded-b-2xl border-primary/10 px-4 py-3">
        <Button type="button" variant="outline" disabled={salvando} onClick={onCancel}>Cancelar</Button>
        <Button type="button" disabled={!fonte || salvando} aria-busy={salvando} onClick={async () => {
          if (!fonte || confirmando.current) return;
          confirmando.current = true; setSalvando(true); setErro(null);
          try { const recortada = await recortarImagem(fonte.imagem, arquivo, proporcao, ajuste, tipo === "logo"); await onConfirm(recortada, ajuste); onCancel(); }
          catch (error) { setErro(error instanceof Error ? error.message : "Não foi possível ajustar a imagem."); }
          finally { confirmando.current = false; setSalvando(false); }
        }}>{salvando ? <LuLoaderCircle aria-hidden className="animate-spin" /> : <LuCheck aria-hidden />}{salvando ? "Preparando..." : "Usar imagem"}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>;
}
