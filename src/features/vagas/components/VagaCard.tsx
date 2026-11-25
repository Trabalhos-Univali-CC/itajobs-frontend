import { LuBanknote, LuBriefcaseBusiness, LuBuilding2, LuChevronRight, LuClock3, LuMapPin } from "react-icons/lu";
import { Card } from "@/components/ui/card";
import type { Vaga } from "@/types/vaga";
import { cn } from "@/utils/utils";
import { contratos, jornadas, remuneracao } from "../opcoes";

type VagaCardProps = {
  vaga: Vaga;
  selecionada: boolean;
  onSelecionar: () => void;
};

function resumirDescricao(descricao: string) {
  const caracteres = Array.from(descricao.replace(/\s+/g, " ").trim());
  return caracteres.length > 180 ? `${caracteres.slice(0, 179).join("").trimEnd()}…` : caracteres.join("");
}

export function VagaCard({ vaga, selecionada, onSelecionar }: VagaCardProps) {
  return (
    <Card className={cn("group/vaga gap-0 overflow-hidden rounded-2xl border-2 p-0 ring-0 transition-[border-color,box-shadow]", selecionada ? "border-primary shadow-md shadow-primary/10" : "border-primary/10 shadow-sm hover:border-primary/35 hover:shadow-md")}>
      <button type="button" aria-pressed={selecionada} aria-controls="detalhes-vaga" aria-label={`Visualizar vaga de ${vaga.cargo} na empresa ${vaga.nomeEmpresa}`} onClick={onSelecionar} className="flex w-full min-w-0 cursor-pointer flex-col items-stretch gap-4 p-5 text-left outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-primary/35">
        <span className="flex items-start justify-between gap-3">
          <span className="min-w-0 space-y-2">
            <span className="flex items-start gap-1.5 text-xs font-medium text-muted-foreground"><LuBuilding2 aria-hidden className="mt-0.5 size-3.5 shrink-0 text-primary/60" /><span className="min-w-0 break-words">{vaga.nomeEmpresa}</span></span>
            <span className="block text-xl leading-snug font-bold tracking-tight break-words text-primary">{vaga.cargo}</span>
          </span>
          <span aria-hidden className={cn("flex size-8 shrink-0 items-center justify-center rounded-full transition-colors", selecionada ? "bg-primary text-secondary" : "bg-accent/70 text-primary/50 group-hover/vaga:bg-accent group-hover/vaga:text-primary")}><LuChevronRight className="size-4" /></span>
        </span>
        <span className="flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground"><LuMapPin aria-hidden className="mt-0.5 size-3.5 shrink-0" /><span className="min-w-0 break-words">{vaga.bairro ? `${vaga.bairro}, Itajaí · SC` : "Itajaí · SC"}</span></span>
        <span className="space-y-3">
          <span className="flex items-start gap-2 text-lg leading-tight font-bold text-primary"><LuBanknote aria-hidden className="mt-0.5 size-5 shrink-0" /><span className="min-w-0 break-words">{remuneracao(vaga)}</span></span>
          <span className="flex flex-wrap gap-2 text-xs font-medium text-primary/80">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-accent/70 px-2.5 py-1.5"><LuBriefcaseBusiness aria-hidden className="size-3.5" />{contratos.find(({ value }) => value === vaga.tipoContrato)?.label ?? vaga.tipoContrato}</span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-accent/70 px-2.5 py-1.5"><LuClock3 aria-hidden className="size-3.5" />{jornadas.find(({ value }) => value === vaga.jornada)?.label ?? vaga.jornada}</span>
          </span>
        </span>
        <span className="line-clamp-3 min-h-15 text-sm leading-5 break-words text-muted-foreground">{resumirDescricao(vaga.descricao)}</span>
        <span className="flex flex-wrap items-center justify-between gap-2 border-t border-primary/8 pt-3 text-[11px] text-muted-foreground">
          <span>Publicada em <time dateTime={vaga.dataPublicacao}>{new Date(vaga.dataPublicacao).toLocaleDateString("pt-BR")}</time></span>
          {vaga.status === "encerrada" && <span className="rounded-full bg-muted px-2 py-0.5 font-medium">Vaga fechada</span>}
        </span>
      </button>
    </Card>
  );
}
