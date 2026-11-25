"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LuArrowLeft, LuCircleAlert, LuHouse } from "react-icons/lu";

import { ItajobsLogo } from "@/components/brand/ItajobsLogo";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { cn } from "@/utils/utils";

export default function NotFound() {
  const router = useRouter();

  return (
    <main className="relative isolate flex min-h-svh flex-1 items-center justify-center overflow-hidden bg-primary px-4 py-8 sm:px-6 sm:py-10">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 opacity-10 [background-image:radial-gradient(var(--primary-foreground)_1px,transparent_1px)] [background-size:32px_32px]" />
        <div className="absolute top-1/2 left-1/2 size-140 -translate-1/2 rounded-full border border-white/8 sm:size-180" />
        <div className="absolute top-1/2 left-1/2 size-180 -translate-1/2 rounded-full border border-white/5 sm:size-220" />
        <span className="absolute top-[18%] left-[16%] size-2 rounded-full bg-secondary/60 motion-safe:animate-[pulse_5s_ease-in-out_infinite]" />
        <span className="absolute top-[28%] right-[14%] size-1.5 rounded-full bg-white/40 motion-safe:animate-[pulse_7s_ease-in-out_infinite]" />
        <span className="absolute right-[20%] bottom-[17%] size-2 rounded-full bg-secondary/45 motion-safe:animate-[pulse_6s_ease-in-out_infinite]" />
        <span className="absolute bottom-[30%] left-[10%] size-1 rounded-full bg-white/50" />
      </div>

      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Link href="/" aria-label="ItaJobs, página inicial" className="flex items-center gap-3 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-white/40">
            <ItajobsLogo priority className="w-12 drop-shadow-lg" />
            <ItajobsLogo variant="wordmark" className="text-2xl text-white" />
          </Link>
        </div>

        <Card role="region" aria-labelledby="titulo-erro" className="gap-0 rounded-3xl border-6 border-white/15 bg-clip-padding py-0 shadow-2xl shadow-black/20 ring-0">
          <CardHeader className="flex items-center justify-between gap-3 border-b border-primary/10 px-5 py-4 sm:px-7">
            <p className="flex items-center gap-2 text-sm font-semibold text-primary"><LuCircleAlert aria-hidden className="size-4.5" />Erro 404</p>
            <div aria-hidden className="flex gap-1.5">
              <span className="size-2 rounded-full bg-primary/20" />
              <span className="size-2 rounded-full bg-secondary" />
              <span className="size-2 rounded-full bg-primary" />
            </div>
          </CardHeader>

          <CardContent className="px-5 pt-6 pb-5 text-center sm:px-7 sm:pt-7">
            <div aria-hidden className="relative mx-auto mb-6 flex size-32 items-center justify-center select-none sm:size-36">
              <div className="absolute inset-0 rounded-full border-3 border-dashed border-primary/70 motion-safe:animate-[spin_32s_linear_infinite]" />
              <div className="absolute inset-3 rounded-full border-3 border-dashed border-secondary motion-safe:animate-[spin_24s_linear_infinite_reverse]" />
              <div className="absolute inset-6 rounded-full border border-primary/20 bg-accent/65" />
              <span className="relative text-5xl leading-none font-bold tracking-tight text-primary">404</span>
            </div>

            <h1 id="titulo-erro" className="text-2xl leading-tight font-bold tracking-tight text-primary">Página não encontrada</h1>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">O endereço que você tentou acessar não foi encontrado. Confira o link ou escolha um dos caminhos abaixo para continuar no ItaJobs.</p>
          </CardContent>

          <CardFooter className="grid grid-cols-1 gap-3 border-primary/10 bg-muted/35 px-5 py-5 min-[380px]:grid-cols-2 sm:px-7">
            <Link href="/" className={cn(buttonVariants(), "w-full gap-2 px-3")}>
              <LuHouse aria-hidden className="size-4" />
              Ir para o início
            </Link>
            <Button
              type="button"
              variant="outline"
              className="w-full gap-2 px-3"
              onClick={() => { if (window.history.length > 1) router.back(); else router.replace("/"); }}
            >
              <LuArrowLeft aria-hidden className="size-4" />
              Voltar
            </Button>
          </CardFooter>
        </Card>

        <p className="mt-5 text-center text-xs leading-relaxed text-white/60">Conectando talentos e oportunidades em Itajaí.</p>
      </div>
    </main>
  );
}
