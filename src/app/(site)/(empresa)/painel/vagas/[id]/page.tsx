"use client";

import { PageLoading } from "@/components/ui/page-loading";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LuTrash2 } from "react-icons/lu";
import { DangerZone } from "@/components/form/DangerZone";
import { PageHero } from "@/components/layout/PageHero";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { FormErrorAlert } from "@/components/form/FormErrorAlert";
import { VagaForm } from "@/features/vagas/components/VagaForm";
import { get, del } from "@/lib/api";
import type { Vaga } from "@/types/vaga";

export default function VagaEmpresaPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [registro, setVaga] = useState<Vaga | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  useEffect(() => {
    let ativo = true;
    get<Vaga>(`/api/vaga/${id}`)
      .then((dados) => { if (ativo) { setVaga(dados); setErro(null); } })
      .catch((error) => { if (ativo) setErro(error.message); });
    return () => { ativo = false; };
  }, [id]);
  const vaga = registro?.id === Number(id) ? registro : null;

  return (
    <main className="flex-1 bg-background pb-16">
      <PageHero title={vaga?.cargo ?? "Detalhes da vaga"} description={vaga?.nomeEmpresa ?? "Consulte e edite os dados da vaga."} />
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:px-6">
        <FormErrorAlert message={erro} />
        {!vaga && !erro && <PageLoading label="Carregando vaga..." />}
        {vaga && <div className="flex flex-col gap-9">
          <VagaForm vaga={vaga} onSave={setVaga} />
          <DangerZone id="vaga-zona-vermelha" titulo="Excluir vaga" descricao="Remova esta vaga da plataforma e os registros vinculados a ela.">
            <ConfirmationDialog variant="destructive" title="Excluir esta vaga?" description={`A vaga “${vaga.cargo}” será removida da plataforma.`} warning="As candidaturas vinculadas a esta vaga também serão removidas." confirmLabel="Sim, excluir vaga" pendingLabel="Excluindo vaga..." trigger={<Button type="button" variant="destructive" disabled={excluindo} className="shrink-0 gap-2"><LuTrash2 aria-hidden className="size-4" />Excluir vaga</Button>} onConfirm={async () => {
              setExcluindo(true);
              try { await del(`/api/vaga/${id}`); router.replace(`/painel/vagas?empresa=${vaga.idEmpresa}`); }
              finally { setExcluindo(false); }
            }} />
          </DangerZone>
        </div>}
      </div>
    </main>
  );
}
