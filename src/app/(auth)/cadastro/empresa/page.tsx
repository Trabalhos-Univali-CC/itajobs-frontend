import { LuBuilding2, LuFileText, LuMail, LuPhone } from "react-icons/lu";

import { Input } from "@/components/ui/input";

import { AddressFields } from "@/features/auth/components/AddressFields";

export default function CadastroEmpresaPage() {
  return (
    <>
      <Input id="nome" label="Razão social" icon={<LuBuilding2 />} autoComplete="organization" placeholder="Ex.: Porto Pesca Ltda." required minLength={2} maxLength={100} fieldClassName="sm:col-span-2" />
      <Input id="cnpj" label="CNPJ" icon={<LuFileText />} placeholder="00.000.000/0000-00" required maxLength={18} />
      <Input id="telefone" label="Telefone" icon={<LuPhone />} type="tel" autoComplete="tel" placeholder="(47) 0000-0000" required maxLength={16} />
      <Input id="email" label="E-mail corporativo" icon={<LuMail />} type="email" autoComplete="email" placeholder="rh@suaempresa.com.br" required maxLength={100} fieldClassName="sm:col-span-2" />
      <AddressFields bairroLabel="Bairro da empresa" bairroDescription="Só empresas com endereço em Itajaí." />
    </>
  );
}
