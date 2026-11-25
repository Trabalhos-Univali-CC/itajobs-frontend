import type { ReactNode } from "react";
import { cn } from "@/utils/utils";

export function EditorPreview({ rotulo, variante = "documento", children }: { rotulo: string; variante?: "documento" | "perfil"; children: ReactNode }) {
  return <article aria-label={rotulo} className={cn("rounded-xl border bg-white leading-relaxed text-neutral-700 [&_h4]:border-b [&_h4]:border-neutral-200 [&_h4]:font-bold [&_h4]:tracking-[0.16em] [&_h4]:text-primary [&_h4]:uppercase", variante === "perfil" ? "border-primary/10 p-5 text-sm shadow-sm [&>section]:mt-6 [&>section:first-child]:mt-0 [&_h4]:mb-3 [&_h4]:pb-2 [&_h4]:text-xs sm:p-7" : "px-6 py-7 text-[11px] shadow-lg shadow-primary/5 [&>section]:mt-4 [&_h4]:mb-1.5 [&_h4]:pb-1 [&_h4]:text-[10px]")}>{children}</article>;
}
