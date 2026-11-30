import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { Button } from "@/components/ui/button";

type VagasPaginationProps = {
  pagina: number;
  totalPaginas: number;
  carregando: boolean;
  onChange: (pagina: number) => void;
};

function paginasVisiveis(pagina: number, total: number) {
  if (total <= 7) return Array.from({ length: total }, (_, indice) => indice + 1);
  if (pagina <= 4) return [1, 2, 3, 4, 5, "fim", total];
  if (pagina >= total - 3) return [1, "inicio", total - 4, total - 3, total - 2, total - 1, total];
  return [1, "inicio", pagina - 1, pagina, pagina + 1, "fim", total];
}

export function VagasPagination({ pagina, totalPaginas, carregando, onChange }: VagasPaginationProps) {
  function navegar(destino: number) {
    if (!carregando && destino !== pagina && destino >= 1 && destino <= totalPaginas) {
      onChange(destino);
    }
  }

  return (
    <nav aria-label="Paginação das vagas" aria-busy={carregando} className="-mx-2 flex justify-center border-t border-primary/10 pt-5 sm:mx-0">
      <div className="inline-flex items-center gap-0.5 rounded-xl border border-primary/15 bg-card p-1 shadow-sm sm:gap-1 sm:p-1.5">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-11 w-8 px-0 text-primary hover:bg-accent hover:text-primary aria-disabled:opacity-50 sm:w-auto sm:px-3"
          aria-label="Página anterior"
          disabled={pagina === 1}
          aria-disabled={carregando || pagina === 1}
          onClick={() => navegar(pagina - 1)}
        >
          <LuChevronLeft aria-hidden />
          <span className="hidden sm:inline">Anterior</span>
        </Button>
        <span aria-hidden className="mx-0.5 h-5 w-px bg-primary/10 sm:mx-1" />
        {paginasVisiveis(pagina, totalPaginas).map((item) => typeof item === "number" ? (
          <Button
            key={item}
            type="button"
            variant={item === pagina ? "default" : "ghost"}
            size="sm"
            className={item === pagina
              ? "h-11 min-w-7 px-1 tabular-nums shadow-sm sm:min-w-11 sm:px-2"
              : "h-11 min-w-7 px-1 text-primary tabular-nums hover:bg-accent hover:text-primary aria-disabled:opacity-50 sm:min-w-11 sm:px-2"}
            aria-label={item === pagina ? `Página ${item} de ${totalPaginas}` : `Ir para a página ${item}`}
            aria-current={item === pagina ? "page" : undefined}
            aria-disabled={carregando || undefined}
            onClick={() => navegar(item)}
          >
            {item}
          </Button>
        ) : (
          <span key={item} aria-hidden className="w-4 text-center text-sm text-muted-foreground sm:w-6">…</span>
        ))}
        <span aria-hidden className="mx-0.5 h-5 w-px bg-primary/10 sm:mx-1" />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-11 w-8 px-0 text-primary hover:bg-accent hover:text-primary aria-disabled:opacity-50 sm:w-auto sm:px-3"
          aria-label="Próxima página"
          disabled={pagina === totalPaginas}
          aria-disabled={carregando || pagina === totalPaginas}
          onClick={() => navegar(pagina + 1)}
        >
          <span className="hidden sm:inline">Próxima</span>
          <LuChevronRight aria-hidden />
        </Button>
      </div>
    </nav>
  );
}
