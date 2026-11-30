import type { ReactNode } from "react";
import Link from "next/link";
import { LuArrowUpRight, LuBanknote, LuBriefcaseBusiness, LuBuilding2, LuCalendarDays, LuCheck, LuClock3, LuMapPin } from "react-icons/lu";
import { Card } from "@/components/ui/card";
import type { Vaga } from "@/types/vaga";
import { separarTopicos } from "@/utils/utils";
import { contratos, formatarVencimento, jornadas, modalidades, remuneracao } from "../opcoes";
import { CompanyImage } from "@/features/empresas/components/CompanyImage";
import { VagaShareAction } from "./VagaShareAction";

type VagaPreviewProps = {
  vaga: Partial<Vaga>;
  children?: ReactNode;
  mostrarLinkEmpresa?: boolean;
};

export function VagaPreview({ vaga, children, mostrarLinkEmpresa = false }: VagaPreviewProps) {
  const requisitos = separarTopicos(vaga.requisitos ?? "");
  const vencimento = formatarVencimento(vaga.expiraEm);

  return (
    <Card className="gap-0 overflow-hidden rounded-2xl border border-primary/15 p-0 shadow-md shadow-primary/5 ring-0">
      <div className="space-y-5 border-b-4 border-secondary bg-primary p-5 text-primary-foreground sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <p className="flex min-w-0 items-start gap-2 text-xs font-medium text-primary-foreground/80"><LuBuilding2 aria-hidden className="mt-0.5 size-4 shrink-0 text-secondary" /><span className="min-w-0 break-words">{vaga.nomeEmpresa}</span></p>
              {mostrarLinkEmpresa && (vaga.idEmpresa ?? 0) > 0 && <Link href={`/cadastros/empresa/${vaga.idEmpresa}?visualizar=1`} className="inline-flex shrink-0 items-center gap-1 rounded-sm text-xs font-semibold text-secondary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-primary">Ver empresa<LuArrowUpRight aria-hidden className="size-3.5" /></Link>}
            </div>
            <h2 className="text-2xl leading-tight font-bold break-words sm:text-3xl">{vaga.cargo?.trim() || "Nome do cargo"}</h2>
            <p className="flex items-start gap-2 text-sm text-primary-foreground/80"><LuMapPin aria-hidden className="mt-0.5 size-4 shrink-0" /><span className="min-w-0 break-words">{vaga.bairro ? `${vaga.bairro}, Itajaí · SC` : "Itajaí · SC"}</span></p>
          </div>
          <CompanyImage idEmpresa={vaga.idEmpresa} alt={`Logo de ${vaga.nomeEmpresa ?? "sua empresa"}`} className="size-16 rounded-xl border border-white/20 bg-card sm:size-20" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-medium"><LuBriefcaseBusiness aria-hidden className="size-3.5 text-secondary" />{contratos.find(({ value }) => value === vaga.tipoContrato)?.label ?? "Contrato a definir"}</span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-medium"><LuClock3 aria-hidden className="size-3.5 text-secondary" />{jornadas.find(({ value }) => value === vaga.jornada)?.label ?? "Jornada a definir"}</span>
            {vaga.modalidade && <span className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1.5 text-xs font-medium">{modalidades.find((item) => item.value === vaga.modalidade)?.label ?? vaga.modalidade}</span>}
          </div>
          {vaga.id != null && <VagaShareAction key={vaga.id} idVaga={vaga.id} cargo={vaga.cargo} />}
        </div>
        {vencimento && <p className="flex items-center gap-2 text-xs text-primary-foreground/80"><LuCalendarDays aria-hidden className="size-4 shrink-0 text-secondary" />Prazo da vaga até <time dateTime={vaga.expiraEm ?? undefined}>{vencimento}</time></p>}
      </div>
      <div className="space-y-6 p-5 sm:p-6">
        <div className="flex items-center gap-3 rounded-xl border border-primary/10 bg-accent/60 p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-secondary"><LuBanknote aria-hidden className="size-5" /></span>
          <div className="min-w-0"><p className="text-xs text-muted-foreground">Remuneração</p><p className="mt-1 text-xl leading-tight font-bold break-words text-primary">{vaga.salario === undefined && vaga.salarioMinimo == null ? "Defina o salário" : remuneracao(vaga)}</p></div>
        </div>
        <section className="space-y-2"><h3 className="font-semibold text-foreground">Sobre a vaga</h3><p className="text-sm leading-relaxed break-words whitespace-pre-wrap text-muted-foreground">{vaga.descricao?.trim() || "Preencha a descrição para visualizar aqui."}</p></section>
        {!!vaga.palavrasChave?.length && <div className="flex flex-wrap gap-2">{vaga.palavrasChave.map((palavra) => <span key={palavra} className="rounded-md bg-accent px-2.5 py-1 text-xs text-primary">{palavra}</span>)}</div>}
        <section className="space-y-2.5"><h3 className="font-semibold text-foreground">Requisitos</h3>{requisitos.length > 0 ? <ul className="space-y-2">{requisitos.map((requisito, index) => <li key={`${index}-${requisito}`} className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground"><LuCheck aria-hidden className="mt-1 size-3.5 shrink-0 text-primary/70" /><span className="min-w-0 break-words">{requisito}</span></li>)}</ul> : <p className="text-sm text-muted-foreground">Nenhum requisito informado.</p>}</section>
      </div>
      {children}
    </Card>
  );
}
