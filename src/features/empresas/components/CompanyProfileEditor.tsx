"use client";

import Link from "next/link";
import { useEffect, useMemo } from "react";
import { LuBriefcaseBusiness, LuBuilding2, LuGlobe, LuLink, LuMail, LuMapPin, LuNotebookPen, LuSettings } from "react-icons/lu";
import { EditorSection } from "@/components/form/EditorSection";
import { ImagePicker } from "@/components/form/ImagePicker";
import { ProfileEditorLayout } from "@/components/form/ProfileEditorLayout";
import { TextareaField } from "@/components/form/TextareaField";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUsuario } from "@/features/auth/sessionContext";
import { urlImagemEmpresa } from "../empresaApi";
import type { CamposEmpresa, RascunhoEmpresa } from "../rascunhoEmpresa";
import { useEditorEmpresa } from "../useEditorEmpresa";
import { CompanyImages } from "./CompanyImages";
import { CompanyProofSection } from "./CompanyProofSection";

export function CompanyProfileEditor({ inicial, aviso }: { inicial: RascunhoEmpresa; aviso: string | null }) {
  const { setFoto } = useUsuario();
  const { dados, alterar, guardando, salvo, erro, erroCache, enviando, onSubmit } = useEditorEmpresa(inicial, aviso);
  const { empresa, campos } = dados;
  const logo = useMemo(() => dados.logo ? [dados.logo] : [], [dados.logo]);
  const imagemLogo = dados.imagens.find((imagem) => imagem.tipo === "logo");
  const logoSalva = imagemLogo ? urlImagemEmpresa(empresa.id, "logo", imagemLogo.enviadoEm) : null;
  useEffect(() => { setFoto(logoSalva); }, [logoSalva, setFoto]);
  const campo = (nome: keyof CamposEmpresa, valor: string) => alterar((atual) => ({ ...atual, campos: { ...atual.campos, [nome]: valor } }));
  return <ProfileEditorLayout form="apresentacao-empresa" pending={enviando} saved={salvo} error={erro ?? erroCache} status={guardando ? "Guardando rascunho..." : undefined}>
    <form id="apresentacao-empresa" onSubmit={onSubmit} className="min-w-0">
      <fieldset disabled={enviando} className="min-w-0 space-y-5">
        <EditorSection id="dados-empresa" titulo="Dados da empresa" descricao="A identificação da empresa. Os dados de contato vêm do seu cadastro." icon={LuBuilding2}>
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            <ImagePicker tipo="logo" src={dados.logo === undefined && imagemLogo ? urlImagemEmpresa(empresa.id, "logo", imagemLogo.enviadoEm) : null} selecionados={logo} disabled={enviando}
              onSelect={([arquivo]) => alterar((atual) => ({ ...atual, logo: arquivo }))}
              onRemove={() => alterar((atual) => ({ ...atual, logo: null }))}
              onUndo={dados.logo !== undefined ? () => alterar((atual) => ({ ...atual, logo: undefined })) : undefined}
            />
            <div className="grid w-full min-w-0 flex-1 gap-4 sm:grid-cols-2">
              <Input id="nome-empresa" label="Nome da empresa" icon={<LuBuilding2 />} value={empresa.nome} readOnly fieldClassName="sm:col-span-2" />
              <Input id="razaoSocial" name="razaoSocial" label="Razão social" maxLength={200} value={campos.razaoSocial} onChange={(event) => campo("razaoSocial", event.target.value)} fieldClassName="sm:col-span-2" />
              <Input id="ramoAtuacao" name="ramoAtuacao" label="Ramo de atuação" icon={<LuBriefcaseBusiness />} maxLength={100} value={campos.ramoAtuacao} onChange={(event) => campo("ramoAtuacao", event.target.value)} placeholder="Área em que a empresa atua" fieldClassName="sm:col-span-2" />
              <Input id="email-empresa" label="E-mail" icon={<LuMail />} value={empresa.contato.email} readOnly fieldClassName="sm:col-span-2" />
              <Input id="endereco-empresa" label="Endereço" icon={<LuMapPin />} value={[empresa.endereco.bairro, empresa.endereco.cidade].filter(Boolean).join(", ")} readOnly fieldClassName="sm:col-span-2" />
            </div>
          </div>
          <Link href={`/cadastros/empresa/${empresa.id}`} className={buttonVariants({ variant: "outline", size: "sm", className: "mt-5" })}><LuSettings aria-hidden />Dados da conta</Link>
        </EditorSection>
        <EditorSection id="sobre-empresa" titulo="Apresentação da empresa" descricao="Conte o que a empresa faz, sua história e o que valoriza." icon={LuNotebookPen}>
          <div className="space-y-5">
            <TextareaField id="descricaoCurta" label="Descrição curta" rows={3} maxLength={500} value={campos.descricaoCurta} onChange={(valor) => campo("descricaoCurta", valor)} description="Uma apresentação breve para os cards da empresa." />
            <TextareaField id="sobre" label="Sobre a empresa" rows={7} maxLength={5000} value={campos.sobre} onChange={(valor) => campo("sobre", valor)} description="Este texto aparece no perfil público da empresa." />
          </div>
        </EditorSection>
        <EditorSection id="links-empresa" titulo="Links da empresa" descricao="Adicione os canais oficiais para os candidatos conhecerem a empresa." icon={LuGlobe} opcional>
          <div className="grid gap-4">
            <Input id="site" name="site" label="Site da empresa" icon={<LuGlobe />} type="url" pattern="https?://.+" maxLength={255} placeholder="https://" value={campos.site} onChange={(event) => campo("site", event.target.value)} />
            <Input id="linkedin" name="linkedin" label="LinkedIn da empresa" icon={<LuLink />} type="url" pattern="https?://.+" maxLength={255} placeholder="https://www.linkedin.com/company/" value={campos.linkedin} onChange={(event) => campo("linkedin", event.target.value)} />
          </div>
        </EditorSection>
        <CompanyProofSection dados={dados} alterar={alterar} />
        <CompanyImages dados={dados} alterar={alterar} disabled={enviando} />
      </fieldset>
    </form>
  </ProfileEditorLayout>;
}
