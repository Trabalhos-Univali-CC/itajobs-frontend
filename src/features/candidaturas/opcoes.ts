export const situacoesCandidatura: Record<string, { label: string; className: string }> = {
  recebida: { label: "Recebida", className: "border-primary/10 bg-accent/70 text-primary" },
  emAnalise: { label: "Em análise", className: "border-amber-200/70 bg-amber-50 text-amber-800" },
  aprovada: { label: "Aprovada", className: "border-emerald-200/70 bg-emerald-50 text-emerald-800" },
  recusada: { label: "Recusada", className: "border-border bg-muted/70 text-muted-foreground" },
  retirada: { label: "Retirada", className: "border-border bg-muted/70 text-muted-foreground" },
  cancelada: { label: "Cancelada", className: "border-destructive/15 bg-destructive/5 text-destructive" },
};

export function candidaturaEncerrada(status: string) {
  return status === "retirada" || status === "cancelada";
}
