"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LuCircleCheck, LuCircleMinus, LuLoaderCircle, LuRefreshCw } from "react-icons/lu";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormErrorAlert } from "@/components/form/FormErrorAlert";
import { SubmitButton } from "@/components/form/SubmitButton";
import { useUsuario } from "@/features/auth/sessionContext";
import { candidaturaEncerrada, situacoesCandidatura } from "@/features/candidaturas/opcoes";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { ApiError, get, post } from "@/lib/api";
import type { Candidato } from "@/types/usuario";
import type { Candidatura, Vaga } from "@/types/vaga";
import { cn } from "@/utils/utils";
import { useVagaVencida } from "../useVagaVencida";

type EstadoCandidatura =
  | { estado: "inscrita"; candidatura: Candidatura }
  | { estado: "disponivel" | "encerrada" | "semCurriculo" }
  | { estado: "erro"; mensagem: string };

type ConsultaCandidatura = EstadoCandidatura & { idCandidato: number; idVaga: number };

async function buscarCandidatura(idCandidato: number, idVaga: number) {
  const candidaturas = await get<Candidatura[]>(`/api/candidato/${idCandidato}/candidaturas`);
  return candidaturas.find((item) => item.idVaga === idVaga && item.idCandidato === idCandidato);
}

export function VagaActions({ vaga }: { vaga: Vaga }) {
  const usuario = useUsuario();
  const [consulta, setConsulta] = useState<ConsultaCandidatura | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const envioEmCurso = useRef(false);
  const vencida = useVagaVencida(vaga.expiraEm);
  const encerrada = vaga.status === "encerrada" || vencida;
  const consultaAtual = consulta?.idCandidato === usuario.id && consulta.idVaga === vaga.id ? consulta : null;
  const { erro, enviando, onSubmit } = useFormSubmit(async () => {
    if (usuario.tipo !== "candidato" || consultaAtual?.estado !== "disponivel" || encerrada || envioEmCurso.current) return;
    const idCandidato = usuario.id;
    const idVaga = vaga.id;
    envioEmCurso.current = true;

    try {
      const candidatura = await post<Candidatura>(`/api/vaga/${idVaga}/candidaturas`, { idCandidato });
      setConsulta({ idCandidato, idVaga, estado: "inscrita", candidatura });
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 409) throw error;
      const candidatura = await buscarCandidatura(idCandidato, idVaga);
      if (!candidatura) throw error;
      setConsulta({ idCandidato, idVaga, estado: "inscrita", candidatura });
    } finally {
      envioEmCurso.current = false;
    }
  });

  useEffect(() => {
    if (usuario.tipo !== "candidato") return;
    const idCandidato = usuario.id;
    const idVaga = vaga.id;
    let ativo = true;
    function registrar(resultado: EstadoCandidatura) {
      if (ativo) setConsulta({ idCandidato, idVaga, ...resultado });
    }

    async function verificar() {
      const candidatura = await buscarCandidatura(idCandidato, idVaga);
      if (!ativo) return;
      if (candidatura) {
        registrar({ estado: "inscrita", candidatura });
        return;
      }
      if (encerrada) {
        registrar({ estado: "encerrada" });
        return;
      }
      const { idCurriculo } = await get<Pick<Candidato, "idCurriculo">>(`/api/candidato/${idCandidato}`);
      registrar({ estado: idCurriculo ? "disponivel" : "semCurriculo" });
    }

    verificar().catch((error) => registrar({
      estado: "erro",
      mensagem: error instanceof Error ? error.message : "Não foi possível verificar sua candidatura.",
    }));
    return () => { ativo = false; };
  }, [usuario.id, usuario.tipo, vaga.id, encerrada, tentativa]);

  if (usuario.tipo !== "candidato") return null;

  let conteudo: ReactNode;
  if (!consultaAtual) {
    conteudo = <p role="status" className="m-0 flex items-center gap-2 text-sm text-muted-foreground"><LuLoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />Verificando candidatura...</p>;
  } else if (consultaAtual.estado === "erro") {
    conteudo = <Button type="button" variant="outline" className="self-start" onClick={() => { setConsulta(null); setTentativa((atual) => atual + 1); }}><LuRefreshCw aria-hidden className="size-4" />Tentar novamente</Button>;
  } else if (consultaAtual.estado === "inscrita") {
    const { candidatura } = consultaAtual;
    const terminou = candidaturaEncerrada(candidatura.status);
    const Icone = terminou ? LuCircleMinus : LuCircleCheck;
    conteudo = (
      <div role="status" className="flex flex-col gap-2 text-sm text-primary sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3 sm:flex-1">
          <Icone aria-hidden className="mt-0.5 size-5 shrink-0" />
          <div className="flex min-w-0 flex-col gap-1.5">
            <p className="m-0 font-semibold">{terminou ? `Candidatura ${candidatura.status}.` : "Você já se candidatou a esta vaga."}</p>
            <p className="m-0 text-xs leading-relaxed text-muted-foreground">
              {terminou ? "Você pode consultar esta candidatura no seu histórico." : <>Enviada em <time dateTime={candidatura.dataCandidatura}>{new Date(candidatura.dataCandidatura).toLocaleDateString("pt-BR")}</time> · {situacoesCandidatura[candidatura.status]?.label ?? candidatura.status}</>}
            </p>
          </div>
        </div>
        <Link className="inline-flex min-h-11 shrink-0 items-center self-start font-semibold underline underline-offset-4 sm:self-center" href={`/cadastros/candidato/${usuario.id}#minhas-candidaturas`}>Acompanhar candidaturas</Link>
      </div>
    );
  } else if (encerrada || consultaAtual.estado === "encerrada") {
    conteudo = <p className="m-0 text-sm text-muted-foreground">Esta vaga está fechada para novas candidaturas.</p>;
  } else if (consultaAtual.estado === "semCurriculo") {
    conteudo = (
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="m-0 text-sm text-muted-foreground">Cadastre seu currículo para se candidatar a esta vaga.</p>
        <Link href="/curriculo" className={cn(buttonVariants({ variant: "outline" }), "w-full sm:w-auto")}>Criar currículo</Link>
      </div>
    );
  } else {
    conteudo = (
      <form onSubmit={onSubmit} className="m-0 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="m-0 min-w-0 flex-1 text-sm leading-relaxed text-muted-foreground">Você se candidatará como {usuario.nome}.</p>
        <SubmitButton pending={enviando} pendingLabel="Enviando..." className="m-0 w-full shrink-0 sm:w-auto">Candidatar-se</SubmitButton>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-3 border-t border-primary/10 px-5 py-3 sm:px-6">
      <FormErrorAlert message={consultaAtual?.estado === "erro" ? consultaAtual.mensagem : erro} />
      {conteudo}
    </div>
  );
}
