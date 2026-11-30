"use client";

import { useRef, useState } from "react";
import { LuCheck, LuCopy, LuLink, LuShare2, LuX } from "react-icons/lu";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/utils/utils";

type VagaShareActionProps = {
  idVaga: number;
  cargo?: string;
};

const mensagens = {
  copiado: "Link copiado.",
  copiaManual: "Copie o endereço selecionado.",
  falhaCompartilhar: "Não foi possível abrir o compartilhamento. Você pode copiar o link.",
};

export function VagaShareAction({ idVaga, cargo }: VagaShareActionProps) {
  const [link, setLink] = useState("");
  const [compartilhamentoNativo, setCompartilhamentoNativo] = useState(false);
  const [feedback, setFeedback] = useState<keyof typeof mensagens | null>(null);
  const linkRef = useRef<HTMLInputElement>(null);
  const copiarRef = useRef<HTMLButtonElement>(null);
  const copiado = feedback === "copiado";
  const CopyIcon = copiado ? LuCheck : LuCopy;

  async function copiarLink() {
    try {
      await navigator.clipboard.writeText(link);
      setFeedback("copiado");
    } catch {
      linkRef.current?.focus();
      linkRef.current?.select();
      setFeedback("copiaManual");
    }
  }

  async function compartilhar() {
    try {
      await navigator.share({ title: cargo ? `${cargo} · ItaJobs` : "Vaga no ItaJobs", url: link });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      setFeedback("falhaCompartilhar");
    }
  }

  return (
    <Dialog onOpenChange={(aberto) => {
      if (!aberto) return;
      setLink(new URL(`/vagas/${idVaga}`, window.location.origin).href);
      setCompartilhamentoNativo(typeof navigator.share === "function");
      setFeedback(null);
    }}>
      <DialogTrigger render={<Button type="button" variant="outline" className="min-h-11 border-white/25 bg-white/10 text-primary-foreground hover:bg-white/20 hover:text-primary-foreground focus-visible:border-secondary focus-visible:ring-secondary/50" />}>
        <LuShare2 aria-hidden className="size-4" />Compartilhar vaga
      </DialogTrigger>
      <DialogContent initialFocus={copiarRef} showCloseButton={false} className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto rounded-2xl border border-primary/15 bg-card p-0 shadow-xl shadow-primary/15 sm:max-w-[26rem]">
        <DialogHeader className="relative flex-row items-center gap-3 border-b-3 border-secondary bg-primary px-4 py-4 pr-14 text-primary-foreground sm:pl-5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-secondary">
            <LuShare2 aria-hidden className="size-4" />
          </span>
          <div className="min-w-0 space-y-1">
            <DialogTitle className="text-lg leading-tight font-semibold text-primary-foreground">Compartilhar vaga</DialogTitle>
            <DialogDescription className="line-clamp-2 text-xs leading-relaxed break-words text-primary-foreground/80">
              {cargo || "Envie o link do anúncio."}
            </DialogDescription>
          </div>
          <DialogClose aria-label="Fechar" render={<Button type="button" variant="ghost" size="icon-sm" className="absolute top-3 right-3 rounded-full text-primary-foreground/75 hover:bg-white/10 hover:text-primary-foreground focus-visible:ring-secondary/50" />}>
            <LuX aria-hidden className="size-4" />
          </DialogClose>
        </DialogHeader>
        <div className="space-y-4 p-4 sm:p-5">
          <div>
            <Input ref={linkRef} label="Link da vaga" icon={<LuLink />} value={link} readOnly onFocus={(event) => event.currentTarget.select()} />
            <p role="status" className={cn("text-xs text-muted-foreground not-empty:mt-2", copiado && "sr-only")}>
              {feedback && mensagens[feedback]}
            </p>
          </div>
          <DialogFooter className={cn("mx-0 mb-0 grid grid-cols-1 gap-2 border-0 bg-transparent p-0", compartilhamentoNativo && "min-[360px]:grid-cols-2")}>
            <Button ref={copiarRef} type="button" onClick={copiarLink}>
              <CopyIcon aria-hidden className="size-4" />{copiado ? "Link copiado" : "Copiar link"}
            </Button>
            {compartilhamentoNativo && <Button type="button" variant="outline" onClick={compartilhar}>
              <LuShare2 aria-hidden className="size-4" />Compartilhar
            </Button>}
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}
