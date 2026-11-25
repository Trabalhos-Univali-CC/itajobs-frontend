"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { LuCircleCheck, LuLoaderCircle, LuRefreshCw } from "react-icons/lu";
import { Button } from "@/components/ui/button";
import { FormErrorAlert } from "@/components/form/FormErrorAlert";
import { SubmitButton } from "@/components/form/SubmitButton";
import { useUsuario } from "@/features/auth/sessionContext";
import { situacoesCandidatura } from "@/features/candidaturas/opcoes";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { get, post } from "@/lib/api";
import type { Candidatura, Vaga } from "@/types/vaga";

type ConsultaCandidatura = {
  idCandidato: number;
  idVaga: number;
  candidatura: Candidatura | null;
  erro: string | null;
};

export function VagaActions({ vaga }: { vaga: Vaga }) {
  const usuario = useUsuario();
  const [consulta, setConsulta] = useState<ConsultaCandidatura | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const consultaAtual = consulta?.idCandidato === usuario.id && consulta.idVaga === vaga.id ? consulta : null;
  const candidatura = consultaAtual?.candidatura;
  const { erro, enviando, onSubmit } = useFormSubmit(async () => {
    if (usuario.tipo !== "candidato" || !consultaAtual || consultaAtual.erro || candidatura || vaga.status !== "aberta") return;
    const enviada = await post<Candidatura>(`/api/vaga/${vaga.id}/candidaturas`, { idCandidato: usuario.id });
    setConsulta({ idCandidato: usuario.id, idVaga: vaga.id, candidatura: enviada, erro: null });
  });

  useEffect(() => {
    if (usuario.tipo !== "candidato") return;
    let ativo = true;
    get<Candidatura[]>(`/api/candidato/${usuario.id}/candidaturas`)
      .then((dados) => {
        if (ativo) setConsulta({ idCandidato: usuario.id, idVaga: vaga.id, candidatura: dados.find((item) => item.idVaga === vaga.id && item.idCandidato === usuario.id) ?? null, erro: null });
      })
      .catch((error) => {
        if (ativo) setConsulta({ idCandidato: usuario.id, idVaga: vaga.id, candidatura: null, erro: error instanceof Error ? error.message : "Não foi possível verificar sua candidatura." });
      });
    return () => { ativo = false; };
  }, [usuario.id, usuario.tipo, vaga.id, tentativa]);

  if (usuario.tipo !== "candidato") return null;

  return (
    <div className="flex flex-col gap-3 border-t border-primary/10 px-5 py-3 sm:px-6">
      <FormErrorAlert message={consultaAtual?.erro ?? erro} />
      {!consultaAtual ? <p role="status" className="m-0 flex items-center gap-2 text-sm text-muted-foreground"><LuLoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />Verificando candidatura...</p> : consultaAtual.erro ? <Button type="button" variant="outline" className="self-start" onClick={() => { setConsulta(null); setTentativa((atual) => atual + 1); }}><LuRefreshCw aria-hidden className="size-4" />Tentar novamente</Button> : candidatura ? <div role="status" className="flex flex-col gap-2 text-sm text-primary sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div className="flex min-w-0 items-start gap-3 sm:flex-1">
          <LuCircleCheck aria-hidden className="mt-0.5 size-5 shrink-0" />
          <div className="flex min-w-0 flex-col gap-1.5">
            <p className="m-0 font-semibold">Você já se candidatou a esta vaga.</p>
            <p className="m-0 text-xs leading-relaxed text-muted-foreground">Enviada em <time dateTime={candidatura.dataCandidatura}>{new Date(candidatura.dataCandidatura).toLocaleDateString("pt-BR")}</time> · {situacoesCandidatura[candidatura.status]?.label ?? candidatura.status}</p>
          </div>
        </div>
        <Link className="inline-flex min-h-11 shrink-0 items-center self-start font-semibold underline underline-offset-4 sm:self-center" href={`/cadastros/candidato/${usuario.id}#minhas-candidaturas`}>Acompanhar candidaturas</Link>
      </div> : vaga.status === "encerrada" ? <p className="m-0 text-sm text-muted-foreground">Esta vaga está fechada para novas candidaturas.</p> : <form onSubmit={onSubmit} className="m-0 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="m-0 min-w-0 flex-1 text-sm leading-relaxed text-muted-foreground">Você se candidatará como {usuario.nome}. É necessário ter um currículo cadastrado.</p>
        <SubmitButton pending={enviando} pendingLabel="Enviando..." className="m-0 w-full shrink-0 sm:w-auto">Candidatar-se</SubmitButton>
      </form>}
    </div>
  );
}
