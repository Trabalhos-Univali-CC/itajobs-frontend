"use client";

import { PageLoading } from "@/components/ui/page-loading";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LuBriefcaseBusiness, LuCirclePause, LuPlay, LuTrash2 } from "react-icons/lu";
import { DangerZone } from "@/components/form/DangerZone";
import { EditorSection } from "@/components/form/EditorSection";
import { PageHero } from "@/components/layout/PageHero";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { FormErrorAlert } from "@/components/form/FormErrorAlert";
import { VagaForm } from "@/features/vagas/components/VagaForm";
import { formatarVencimento } from "@/features/vagas/opcoes";
import { useVagaVencida } from "@/features/vagas/useVagaVencida";
import { useUsuario } from "@/features/auth/sessionContext";
import { del, get, patch, put } from "@/lib/api";
import type { Vaga, VagaCreate } from "@/types/vaga";

export default function VagaEmpresaPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const usuario = useUsuario();
  const [registro, setVaga] = useState<Vaga | null>(null);
  const [falha, setFalha] = useState<{ id: string; mensagem: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const operacao = useRef(false);
  useEffect(() => {
    let ativo = true;
    get<Vaga>(`/api/vaga/${id}`)
      .then((dados) => { if (ativo) { setVaga(dados); setFalha(null); } })
      .catch((error) => { if (ativo) setFalha({ id, mensagem: error.message }); });
    return () => { ativo = false; };
  }, [id]);
  const vaga = registro?.id === Number(id) ? registro : null;
  const erro = falha?.id === id ? falha.mensagem : null;
  const propria = vaga && usuario.tipo === "empresa" && vaga.idEmpresa === usuario.id;
  const vencida = useVagaVencida(vaga?.expiraEm);
  const vencimento = formatarVencimento(vaga?.expiraEm);
  const aberta = vaga?.status === "aberta" && !vencida;

  async function executarOperacao<T>(acao: () => Promise<T>): Promise<T> {
    if (operacao.current) throw new Error("Aguarde a operação atual para continuar.");
    operacao.current = true;
    setOcupado(true);
    try {
      return await acao();
    } finally {
      operacao.current = false;
      setOcupado(false);
    }
  }

  function atualizarRegistro(atualizada: Vaga) {
    setVaga((atual) => atual?.id === atualizada.id ? atualizada : atual);
    return atualizada;
  }

  return (
    <main className="flex-1 bg-background pb-16">
      <PageHero title={vaga?.cargo ?? "Detalhes da vaga"} description={vaga?.nomeEmpresa ?? "Consulte e edite os dados da vaga."} />
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:px-6">
        <FormErrorAlert message={vaga && !propria ? "Esta vaga não pertence à sua empresa." : erro} />
        {!vaga && !erro && <PageLoading label="Carregando vaga..." />}
        {vaga && propria && <div className="flex flex-col gap-9">
          <EditorSection id="vaga-situacao" titulo="Situação da vaga" descricao="Gerencie o recebimento de novas candidaturas." icon={LuBriefcaseBusiness}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div role="status" className="flex flex-wrap items-center gap-3">
                <Badge variant={aberta ? "default" : "outline"}>{vencida ? "Vencida" : aberta ? "Aberta" : "Encerrada"}</Badge>
                {vencimento && <p className="text-sm text-muted-foreground">Vencimento em <time dateTime={vaga.expiraEm ?? undefined}>{vencimento}</time></p>}
              </div>
              {!vencida && <ConfirmationDialog
                title={aberta ? "Encerrar vaga?" : "Reabrir vaga?"}
                description={aberta
                  ? "A vaga sairá da busca de oportunidades e deixará de receber novas candidaturas. As candidaturas já enviadas continuarão disponíveis."
                  : "A vaga voltará para a busca de oportunidades e poderá receber novas candidaturas."}
                confirmLabel={aberta ? "Encerrar vaga" : "Reabrir vaga"}
                pendingLabel={aberta ? "Encerrando..." : "Reabrindo..."}
                trigger={<Button type="button" variant="outline" disabled={ocupado} className="gap-2">
                  {aberta ? <LuCirclePause aria-hidden className="size-4" /> : <LuPlay aria-hidden className="size-4" />}
                  {aberta ? "Encerrar vaga" : "Reabrir vaga"}
                </Button>}
                onConfirm={async () => {
                  await executarOperacao(async () => {
                    const status = aberta ? "encerrada" : "aberta";
                    atualizarRegistro(await patch<Vaga>(`/api/vaga/${vaga.id}/status`, { status }));
                  });
                }}
              />}
            </div>
          </EditorSection>
          <VagaForm
            key={vaga.id}
            vaga={vaga}
            bloqueado={ocupado}
            salvarEdicao={(dados: VagaCreate) => executarOperacao(async () => atualizarRegistro(await put<Vaga>(`/api/vaga/${vaga.id}`, dados)))}
          />
          <DangerZone id="vaga-zona-vermelha" titulo="Excluir vaga" descricao={vencimento && !vencida ? `A exclusão ficará disponível após o vencimento em ${vencimento}.` : "Remova esta vaga da plataforma e os registros vinculados a ela."}>
            <ConfirmationDialog variant="destructive" title="Excluir esta vaga?" description={`A vaga “${vaga.cargo}” será removida da plataforma.`} warning="As candidaturas vinculadas a esta vaga também serão removidas." confirmLabel="Sim, excluir vaga" pendingLabel="Excluindo vaga..." trigger={<Button type="button" variant="destructive" disabled={ocupado || Boolean(vencimento && !vencida)} className="shrink-0 gap-2"><LuTrash2 aria-hidden className="size-4" />Excluir vaga</Button>} onConfirm={() => executarOperacao(async () => {
              await del(`/api/vaga/${vaga.id}`);
              router.replace(`/painel/vagas?empresa=${vaga.idEmpresa}`);
            })} />
          </DangerZone>
        </div>}
      </div>
    </main>
  );
}
