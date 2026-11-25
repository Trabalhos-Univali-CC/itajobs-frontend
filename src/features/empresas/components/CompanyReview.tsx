import { LuTrash2 } from "react-icons/lu";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { StarRating } from "@/components/ui/star-rating";
import type { AvaliacaoEmpresa } from "@/types/usuario";

type CompanyReviewProps = {
  avaliacao: AvaliacaoEmpresa;
  propria: boolean;
  removendo: boolean;
  onExcluir: () => Promise<void>;
};

export function CompanyReview({ avaliacao, propria, removendo, onExcluir }: CompanyReviewProps) {
  return (
    <article aria-label={`Avaliação de ${avaliacao.nomeCandidato}`} className="rounded-xl border border-primary/10 bg-card p-4">
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-secondary">{avaliacao.nomeCandidato.trim().charAt(0).toLocaleUpperCase("pt-BR")}</span>
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold break-words text-primary">{avaliacao.nomeCandidato}</h3>{propria && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-primary">Você</span>}</div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <StarRating value={avaliacao.nota} label={`Nota de ${avaliacao.nomeCandidato}`} />
            <time dateTime={avaliacao.data} className="text-[11px] text-muted-foreground">{new Date(avaliacao.data).toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" })}</time>
          </div>
        </div>
        {propria && <ConfirmationDialog variant="destructive" title="Excluir sua avaliação?" description="Sua nota e seu comentário serão removidos das avaliações desta empresa." confirmLabel="Sim, excluir avaliação" pendingLabel="Excluindo..." trigger={<Button type="button" variant="ghost" size="icon-sm" disabled={removendo} className="shrink-0 text-muted-foreground/70 hover:bg-destructive/5 hover:text-destructive" aria-label="Excluir minha avaliação" title="Excluir minha avaliação"><LuTrash2 aria-hidden className="size-4" /></Button>} onConfirm={onExcluir} />}
      </div>
      {avaliacao.comentario && <p className="mt-3 text-sm leading-relaxed break-words whitespace-pre-wrap text-muted-foreground">{avaliacao.comentario}</p>}
    </article>
  );
}
