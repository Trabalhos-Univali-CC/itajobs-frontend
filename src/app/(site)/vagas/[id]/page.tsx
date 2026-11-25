"use client";

import { PageLoading } from "@/components/ui/page-loading";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { LuArrowLeft } from "react-icons/lu";
import { PageHero } from "@/components/layout/PageHero";
import { VagaPreview } from "@/features/vagas/components/VagaPreview";
import { VagaActions } from "@/features/vagas/components/VagaActions";
import { FormErrorAlert } from "@/components/form/FormErrorAlert";
import { buttonVariants } from "@/components/ui/button";
import { useUsuario } from "@/features/auth/sessionContext";
import { get } from "@/lib/api";
import type { Vaga } from "@/types/vaga";

export default function VagaPage() {
  const { id } = useParams<{ id: string }>();
  const parametros = useSearchParams();
  const usuario = useUsuario();
  const origemCandidaturas = usuario.tipo === "candidato" && parametros.get("origem") === "candidaturas";
  const [registro, setVaga] = useState<Vaga | null>(null);
  const [falha, setFalha] = useState<string | null>(null);
  useEffect(() => {
    let ativo = true;
    get<Vaga>(`/api/vaga/${id}`).then((dados) => { if (ativo) setVaga(dados); }).catch((error) => { if (ativo) setFalha(error.message); });
    return () => { ativo = false; };
  }, [id]);
  const vaga = registro?.id === Number(id) ? registro : null;

  return (
    <main className="flex-1 bg-background pb-16">
      <PageHero title={vaga?.cargo ?? "Detalhes da vaga"} description={vaga?.nomeEmpresa ?? "Consulte a oportunidade."} />
      <div className="mx-auto flex max-w-4xl flex-col gap-6 px-6">
        <div><Link href={origemCandidaturas ? `/cadastros/candidato/${usuario.id}#minhas-candidaturas` : "/"} className={buttonVariants({ variant: "outline" })}><LuArrowLeft aria-hidden className="size-4" />{origemCandidaturas ? "Voltar às minhas candidaturas" : "Voltar às vagas"}</Link></div>
        <FormErrorAlert message={falha} />
        {!vaga && !falha && <PageLoading label="Carregando vaga..." />}
        {vaga && <VagaPreview vaga={vaga} mostrarLinkEmpresa>
          <VagaActions key={vaga.id} vaga={vaga} />
        </VagaPreview>}
      </div>
    </main>
  );
}
