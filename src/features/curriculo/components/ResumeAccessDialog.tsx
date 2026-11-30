"use client";

import { useEffect, useState } from "react";
import { LuHistory, LuRefreshCw } from "react-icons/lu";
import { FormErrorAlert } from "@/components/form/FormErrorAlert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { get } from "@/lib/api";
import type { CurriculoAcesso } from "@/types/curriculo";

const tiposAcesso = { consulta: "Consulta ao currículo", foto: "Visualização da foto", pdf: "Acesso ao PDF" };

function AccessList({ idCandidato }: { idCandidato: number }) {
  const [acessos, setAcessos] = useState<CurriculoAcesso[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    let ativo = true;
    get<CurriculoAcesso[]>(`/api/candidato/${idCandidato}/curriculo/acessos`)
      .then((itens) => { if (ativo) setAcessos(itens); })
      .catch((error: Error) => { if (ativo) setErro(error.message); });
    return () => { ativo = false; };
  }, [idCandidato, tentativa]);

  if (erro) return <div className="space-y-3">
    <FormErrorAlert message={erro} />
    <Button type="button" variant="outline" onClick={() => { setErro(null); setTentativa((valor) => valor + 1); }}><LuRefreshCw aria-hidden />Tentar novamente</Button>
  </div>;
  if (!acessos) return <p role="status" className="text-sm text-muted-foreground">Carregando acessos...</p>;
  if (acessos.length === 0) return <p className="rounded-lg bg-muted/60 p-4 text-sm text-muted-foreground">Nenhuma empresa acessou seu currículo ainda.</p>;
  return <ul className="max-h-[45dvh] divide-y divide-border overflow-y-auto rounded-lg border">
    {acessos.map((acesso, index) => (
      <li key={`${acesso.idEmpresa}-${acesso.tipo}-${acesso.acessadoEm}-${index}`} className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 p-3">
        <div className="min-w-0">
          <p className="font-semibold break-words text-primary">{acesso.nomeEmpresa}</p>
          <p className="text-xs text-muted-foreground">{tiposAcesso[acesso.tipo]}</p>
        </div>
        <time className="text-xs text-muted-foreground" dateTime={acesso.acessadoEm}>{new Date(acesso.acessadoEm).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</time>
      </li>
    ))}
  </ul>;
}

export function ResumeAccessDialog({ idCandidato }: { idCandidato: number }) {
  const [aberto, setAberto] = useState(false);

  return <Dialog open={aberto} onOpenChange={setAberto}>
    <DialogTrigger render={<Button type="button" variant="outline" />}><LuHistory aria-hidden />Ver acessos</DialogTrigger>
    <DialogContent className="p-5 sm:max-w-lg sm:p-6">
      <DialogHeader className="pr-10">
        <DialogTitle>Acessos ao currículo</DialogTitle>
        <DialogDescription>Veja quais empresas consultaram seu currículo, sua foto ou seu PDF.</DialogDescription>
      </DialogHeader>
      {aberto && <AccessList idCandidato={idCandidato} />}
    </DialogContent>
  </Dialog>;
}
