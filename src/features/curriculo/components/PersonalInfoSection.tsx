import Link from "next/link";
import { LuBriefcaseBusiness, LuIdCard, LuLink, LuMail, LuMapPin, LuPhone, LuSettings, LuUserRound } from "react-icons/lu";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Candidato } from "@/types/usuario";
import { formatarTelefone } from "@/utils/utils";
import { EditorSection } from "@/components/form/EditorSection";
import { PhotoField } from "./PhotoField";

export function PersonalInfoSection({ candidato, imagem, tituloProfissional, onTituloChange, portfolio, onPortfolioChange }: { candidato: Candidato; imagem: string | null; tituloProfissional: string; onTituloChange: (value: string) => void; portfolio: string; onPortfolioChange: (value: string) => void }) {
  return (
    <EditorSection id="parte-1" titulo="Dados pessoais" descricao="O cabeçalho do currículo. Nome, bairro e telefone vêm do seu cadastro." icon={LuIdCard}>
      <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
        <PhotoField imagem={imagem} />
        <div className="grid w-full min-w-0 flex-1 gap-4 sm:grid-cols-2">
        <Input id="nome-candidato" label="Nome" icon={<LuUserRound />} value={`${candidato.nome} ${candidato.sobrenome}`} readOnly fieldClassName="sm:col-span-2" />
        <Input id="bairro-candidato" label="Endereço" icon={<LuMapPin />} value={[candidato.endereco.bairro, candidato.endereco.cidade].filter(Boolean).join(", ")} readOnly />
        <Input id="telefone-candidato" label="Telefone" icon={<LuPhone />} value={formatarTelefone(candidato.contato.telefone)} readOnly />
        <Input id="email-candidato" label="E-mail" icon={<LuMail />} value={candidato.contato.email} readOnly fieldClassName="sm:col-span-2" />
        <Input id="tituloProfissional" label="Título profissional" icon={<LuBriefcaseBusiness />} value={tituloProfissional} onChange={(event) => onTituloChange(event.target.value)} form="curriculo-resumo" maxLength={100} placeholder="Ex.: Desenvolvedor de software" fieldClassName="sm:col-span-2" />
        <Input id="portfolio" label="Portfólio (opcional)" icon={<LuLink />} type="url" form="curriculo-resumo" value={portfolio} onChange={(event) => onPortfolioChange(event.target.value)} maxLength={255} pattern="https?://.+" placeholder="https://github.com/seu-perfil" description="LinkedIn, GitHub, Behance ou seu site. Confirme as alterações em Salvar dados." fieldClassName="sm:col-span-2" />
        </div>
      </div>
      <Link href={`/cadastros/candidato/${candidato.id}`} className={buttonVariants({ variant: "outline", size: "sm", className: "mt-5" })}><LuSettings aria-hidden />Dados da conta</Link>
    </EditorSection>
  );
}
