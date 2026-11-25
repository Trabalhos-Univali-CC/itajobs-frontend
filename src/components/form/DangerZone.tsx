import type { ReactNode } from "react";
import { LuTriangleAlert } from "react-icons/lu";

export function DangerZone({ id, titulo, descricao, children }: { id: string; titulo: string; descricao: string; children: ReactNode }) {
  return <section id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-40 overflow-hidden rounded-2xl border border-destructive/25 bg-card">
    <div className="flex items-center gap-2.5 border-b border-destructive/15 bg-destructive/5 px-5 py-3 sm:px-6"><LuTriangleAlert aria-hidden className="size-4 text-destructive" /><h2 id={`${id}-titulo`} className="text-sm font-semibold text-destructive">Zona vermelha</h2></div>
    <div className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
      <div className="min-w-0"><h3 className="text-sm font-semibold">{titulo}</h3><p className="mt-0.5 max-w-md text-xs leading-relaxed text-muted-foreground">{descricao}</p></div>
      {children}
    </div>
  </section>;
}
