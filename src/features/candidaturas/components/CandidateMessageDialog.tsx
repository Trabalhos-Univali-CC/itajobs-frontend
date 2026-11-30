"use client";

import { useId, useRef, useState } from "react";
import { LuCircleCheck, LuSend } from "react-icons/lu";
import { FormErrorAlert } from "@/components/form/FormErrorAlert";
import { SubmitButton } from "@/components/form/SubmitButton";
import { TextareaField } from "@/components/form/TextareaField";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { ApiError, post } from "@/lib/api";

type Envio = { assunto: string; mensagem: string; chaveIdempotencia: string };

export function CandidateMessageDialog({ idCandidato, nome }: { idCandidato: number; nome: string }) {
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const [assunto, setAssunto] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [enviada, setEnviada] = useState(false);
  const envioAtual = useRef<Envio | null>(null);
  const enviandoAgora = useRef(false);
  const { erro, enviando, onSubmit, limparErro } = useFormSubmit(async (form) => {
    if (enviandoAgora.current || enviada) return;
    const titulo = String(form.get(`${id}-assunto`) ?? "").trim();
    const corpo = String(form.get(`${id}-mensagem`) ?? "").trim();
    if (titulo.length < 3 || titulo.length > 150 || corpo.length < 10 || corpo.length > 5000) {
      throw new Error("Informe um assunto de 3 a 150 caracteres e uma mensagem de 10 a 5.000 caracteres.");
    }
    if (envioAtual.current?.assunto !== titulo || envioAtual.current.mensagem !== corpo) {
      const chaveIdempotencia = Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");
      envioAtual.current = { assunto: titulo, mensagem: corpo, chaveIdempotencia };
    }

    enviandoAgora.current = true;
    try {
      const resposta = await post<{ status: "pendente" | "enviada" | "falhou" }>(`/api/candidato/${idCandidato}/mensagens`, envioAtual.current);
      if (resposta?.status !== "enviada") throw new Error("O envio ainda não foi confirmado. Tente novamente.");
      envioAtual.current = null;
      setEnviada(true);
      setAssunto("");
      setMensagem("");
    } catch (error) {
      if (error instanceof ApiError && error.status >= 500) throw new Error("Não foi possível confirmar o envio. Tente novamente.");
      throw error;
    } finally {
      enviandoAgora.current = false;
    }
  });

  return <Dialog open={aberto} disablePointerDismissal={enviando} onOpenChange={(abertura, detalhes) => {
    if (!abertura && enviandoAgora.current) { detalhes.cancel(); return; }
    if (abertura) { setEnviada(false); limparErro(); }
    setAberto(abertura);
  }}>
    <DialogTrigger render={<Button type="button" className="w-full" />}><LuSend aria-hidden />Enviar mensagem</DialogTrigger>
    <DialogContent className="max-h-[85dvh] overflow-y-auto p-5 sm:max-w-lg sm:p-6" showCloseButton={!enviando}>
      <DialogHeader className="pr-8">
        <DialogTitle>Enviar mensagem</DialogTitle>
        <DialogDescription>A mensagem será enviada ao e-mail de {nome}.</DialogDescription>
      </DialogHeader>
      {enviada ? <div className="space-y-4">
        <p role="status" className="flex items-center gap-2 rounded-lg bg-accent p-3 font-semibold text-primary"><LuCircleCheck aria-hidden className="size-5 shrink-0" />Mensagem enviada.</p>
        <div className="flex justify-end"><DialogClose render={<Button type="button" variant="outline" />}>Concluir</DialogClose></div>
      </div> : <form onSubmit={onSubmit} className="space-y-4">
        <FormErrorAlert message={erro} />
        <Input id={`${id}-assunto`} name={`${id}-assunto`} label="Assunto" value={assunto} onChange={(event) => setAssunto(event.target.value)} minLength={3} maxLength={150} required disabled={enviando} />
        <TextareaField id={`${id}-mensagem`} label="Mensagem" value={mensagem} onChange={setMensagem} minLength={10} maxLength={5000} rows={5} required disabled={enviando} />
        <div className="flex flex-wrap justify-end gap-2 border-t border-primary/10 pt-4">
          <DialogClose render={<Button type="button" variant="outline" disabled={enviando} />}>Cancelar</DialogClose>
          <SubmitButton pending={enviando} pendingLabel="Enviando..." icon={LuSend}>Enviar</SubmitButton>
        </div>
      </form>}
    </DialogContent>
  </Dialog>;
}
