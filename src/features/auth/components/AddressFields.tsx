"use client";

import { useEffect, useRef, useState } from "react";
import { LuHash, LuHouse, LuLoaderCircle, LuMapPin, LuRefreshCw, LuSignpost } from "react-icons/lu";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FormErrorAlert } from "@/components/form/FormErrorAlert";
import { Field, FieldDescription, FieldLabel, FieldSeparator } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { bairros } from "@/features/auth/bairros";
import { ApiError } from "@/lib/api";
import type { Endereco, EnderecoCep } from "@/types/usuario";

type AddressFieldsProps = {
  bairroLabel: string;
  bairroDescription: string;
  endereco?: Endereco;
};

type ConsultaCep = { cep: string } & (
  | { estado: "consultando" | "validado" }
  | { estado: "invalido" | "indisponivel"; mensagem: string }
);

const consultandoCep = "Aguarde a validação do CEP.";
const consultaIndisponivel = "Não foi possível validar o CEP agora. Tente novamente para confirmar a região.";

export function AddressFields({ bairroLabel, bairroDescription, endereco }: AddressFieldsProps) {
  const [cep, setCep] = useState(endereco?.cep ?? "");
  const [cepEditado, setCepEditado] = useState(false);
  const [rua, setRua] = useState(endereco?.rua ?? "");
  const [bairro, setBairro] = useState(endereco?.bairro ?? "");
  const [cidade, setCidade] = useState(endereco?.cidade ?? "Itajaí");
  const [consulta, setConsulta] = useState<ConsultaCep | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const cepRef = useRef<HTMLInputElement>(null);
  const edicoesRef = useRef({ rua: false, bairro: false });
  const cepLimpo = cep.replace(/\D/g, "");
  const status = consulta?.cep === cepLimpo ? consulta : null;
  const erro = status?.estado === "invalido" || status?.estado === "indisponivel" ? status.mensagem : null;
  const opcoesBairro = bairro && !bairros.includes(bairro) ? [bairro, ...bairros] : bairros;
  const items = [{ label: "Selecione o bairro", value: null }, ...opcoesBairro.map((value) => ({ label: value, value }))];

  useEffect(() => {
    if (!cepEditado || cepLimpo.length !== 8) return;
    let ativo = true;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const resposta = await fetch(`/api/cep/${cepLimpo}`, { cache: "no-store", signal: controller.signal });
        const dados: EnderecoCep & { mensagem?: string } = await resposta.json();
        if (!resposta.ok) throw new ApiError(resposta.status, dados.mensagem ?? "Não foi possível consultar o CEP.");
        if (!ativo) return;
        if (!edicoesRef.current.rua) setRua(dados.rua);
        if (!edicoesRef.current.bairro) setBairro(dados.bairro ?? "");
        setCidade(dados.cidade);
        cepRef.current?.setCustomValidity("");
        setConsulta({ cep: cepLimpo, estado: "validado" });
      } catch (error) {
        if (!ativo) return;
        const invalido = error instanceof ApiError && (error.status === 400 || error.status === 404);
        const mensagem = invalido ? error.message : consultaIndisponivel;
        cepRef.current?.setCustomValidity(mensagem);
        setConsulta({ cep: cepLimpo, estado: invalido ? "invalido" : "indisponivel", mensagem });
      }
    }, 300);
    return () => { ativo = false; clearTimeout(timer); controller.abort(); };
  }, [cepLimpo, cepEditado, tentativa]);

  function repetirConsulta() {
    cepRef.current?.setCustomValidity(consultandoCep);
    setConsulta({ cep: cepLimpo, estado: "consultando" });
    setTentativa((atual) => atual + 1);
  }

  return (
    <>
      <input type="hidden" name="cidade" value={cidade} />
      <FieldSeparator className="my-1 sm:col-span-2 *:data-[slot=field-separator-content]:bg-card">Endereço em Itajaí</FieldSeparator>
      <div className="space-y-2 sm:col-span-2">
        <div className="grid items-start gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <Input ref={cepRef} id="cep" value={cep} onChange={(event) => {
            const numeros = event.target.value.replace(/\D/g, "").slice(0, 8);
            if (numeros !== cepLimpo || !cepEditado) {
              event.currentTarget.setCustomValidity(numeros.length === 8 ? consultandoCep : "");
              setConsulta(numeros.length === 8 ? { cep: numeros, estado: "consultando" } : null);
              if (numeros !== cepLimpo) edicoesRef.current = { rua: false, bairro: false };
            }
            setCep(numeros.length > 5 ? `${numeros.slice(0, 5)}-${numeros.slice(5)}` : numeros);
            setCepEditado(true);
          }} label="CEP" icon={<LuMapPin />} autoComplete="postal-code" inputMode="numeric" placeholder="88301-001" required maxLength={9} pattern="[0-9]{5}-?[0-9]{3}" aria-invalid={status?.estado === "invalido" || undefined} aria-describedby={erro ? "cep-erro" : "cep-ajuda"} addonEnd={status?.estado === "consultando" ? <LuLoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" /> : null} />
          <Field>
            <FieldLabel htmlFor="bairro">{bairroLabel}</FieldLabel>
            <Select items={items} name="bairro" value={bairro || null} onValueChange={(value) => { edicoesRef.current.bairro = true; setBairro(value ?? ""); }}>
              <SelectTrigger id="bairro" className="w-full">
                <LuMapPin />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {opcoesBairro.map((bairro) => (
                  <SelectItem key={bairro} value={bairro}>
                    {bairro}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
        <FieldDescription id="cep-ajuda" role={status?.estado === "consultando" ? "status" : undefined} className="text-xs">{status?.estado === "consultando" ? "Validando CEP..." : "Ao completar o CEP, a rua e o bairro são preenchidos automaticamente."} {bairroDescription}</FieldDescription>
        {erro && <div id="cep-erro"><FormErrorAlert message={erro} /></div>}
        {status?.estado === "indisponivel" && (
          <Button type="button" variant="outline" size="sm" className="gap-2" onClick={repetirConsulta}>
            <LuRefreshCw aria-hidden className="size-4" />Consultar CEP novamente
          </Button>
        )}
      </div>
      <div className="grid items-start gap-5 sm:col-span-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Input id="rua" value={rua} onChange={(event) => { edicoesRef.current.rua = true; setRua(event.target.value); }} label="Rua" icon={<LuSignpost />} autoComplete="address-line1" placeholder="Preenchida pelo CEP ou informe a rua" maxLength={100} />
        <Input id="numero" defaultValue={endereco?.numero} label="Número" icon={<LuHash />} placeholder="Ex.: 250" required maxLength={6} />
      </div>
      <Input id="complemento" defaultValue={endereco?.complemento ?? ""} label="Complemento (opcional)" icon={<LuHouse />} autoComplete="address-line2" placeholder="Ex.: Apartamento 201, bloco B" maxLength={100} fieldClassName="sm:col-span-2" />
    </>
  );
}
