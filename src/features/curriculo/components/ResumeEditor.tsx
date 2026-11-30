"use client";

import { useEffect } from "react";
import { LuNotebookPen, LuShieldCheck, LuTrash2 } from "react-icons/lu";
import { DangerZone } from "@/components/form/DangerZone";
import { TextareaField } from "@/components/form/TextareaField";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { ProfileEditorLayout } from "@/components/form/ProfileEditorLayout";
import { useUsuario } from "@/features/auth/sessionContext";
import type { Curriculo } from "@/types/curriculo";
import type { Candidato } from "@/types/usuario";
import { PersonalInfoSection } from "./PersonalInfoSection";
import { SkillsSection } from "./SkillsSection";
import { ExperienceSection } from "./ExperienceSection";
import { EducationSection } from "./EducationSection";
import { ProjectsSection } from "./ProjectsSection";
import { LanguagesSection } from "./LanguagesSection";
import { ResumePreview } from "./ResumePreview";
import { ResumeAccessDialog } from "./ResumeAccessDialog";
import { EditorSection } from "@/components/form/EditorSection";
import { RascunhoCurriculoContext, useEditorCurriculo } from "../rascunhoCurriculo";

const opcoesVisibilidade = [
  { value: "publico", label: "Público" },
  { value: "restrito", label: "Restrito" },
] as const;

export function ResumeEditor({ candidato, curriculo }: { candidato: Candidato; curriculo: Curriculo | null }) {
  const { setFoto } = useUsuario();
  const { contexto, dados, imagem, erro, enviando, onSubmit, capture, reset, salvo, excluido, excluindo, excluir } = useEditorCurriculo(candidato, curriculo);
  const { alterar } = contexto;
  const resumo = dados.resumo ?? "";
  const portfolio = dados.portfolio ?? "";
  useEffect(() => {
    const foto = contexto.rascunho.base?.arquivos.find((arquivo) => arquivo.tipo === "foto");
    const id = contexto.rascunho.base?.id;
    setFoto(foto && id ? `/api/curriculo/${id}/arquivos/foto?v=${encodeURIComponent(foto.enviadoEm)}` : null);
  }, [contexto.rascunho.base, setFoto]);
  return (
    <RascunhoCurriculoContext.Provider value={contexto}>
    <ProfileEditorLayout form="curriculo-resumo" pending={enviando} saveDisabled={excluindo} saved={salvo} error={erro} status={excluido ? "Currículo excluído. Você pode criar um novo." : null} onChangeCapture={capture} onResetCapture={reset} preview={<ResumePreview candidato={candidato} curriculo={dados} resumo={resumo} portfolio={portfolio} imagem={imagem} />}>
      <div key={contexto.rascunho.revisao ?? 0} className="flex min-w-0 flex-col gap-5">
        <PersonalInfoSection candidato={candidato} imagem={imagem} tituloProfissional={dados.tituloProfissional ?? ""} onTituloChange={(tituloProfissional) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, tituloProfissional } }))} portfolio={portfolio} onPortfolioChange={(portfolio) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, portfolio } }))} />
        <EditorSection id="parte-2" titulo="Resumo profissional" descricao="É a primeira coisa que o recrutador lê. Três a cinco frases diretas, sem pronomes em excesso." icon={LuNotebookPen}>
          <form id="curriculo-resumo" onSubmit={onSubmit}>
            <TextareaField id="resumo" label="Sobre você" value={resumo} onChange={(resumo) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, resumo } }))} maxLength={2000} idealLength={200} rows={5} placeholder="Ex.: Profissional de logística com experiência em operações portuárias. Atuo com planejamento de cargas e documentação de exportação." description="Diga sua área, sua experiência, seus pontos fortes e o que busca. Ideal: a partir de 200 caracteres." />
          </form>
        </EditorSection>
        <EditorSection id="privacidade-curriculo" titulo="Privacidade do currículo" descricao="Escolha quem pode acessar seu currículo e seus arquivos." icon={LuShieldCheck}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <Field className="min-w-0 flex-1 basis-64">
              <FieldLabel htmlFor="visibilidade-curriculo">Visibilidade</FieldLabel>
              <Select items={opcoesVisibilidade} value={dados.visibilidade ?? "publico"} disabled={enviando || excluindo} onValueChange={(visibilidade) => {
                if (visibilidade) alterar((estado) => ({ ...estado, dados: { ...estado.dados, visibilidade } }));
              }}>
                <SelectTrigger id="visibilidade-curriculo" className="w-full" aria-describedby="visibilidade-ajuda"><SelectValue /></SelectTrigger>
                <SelectContent>{opcoesVisibilidade.map((opcao) => <SelectItem key={opcao.value} value={opcao.value}>{opcao.label}</SelectItem>)}</SelectContent>
              </Select>
              <FieldDescription id="visibilidade-ajuda">{dados.visibilidade === "restrito" ? "Apenas você pode consultar seu currículo e seus arquivos." : "Você e empresas conectadas ao ItaJobs podem consultar seu currículo e seus arquivos."}</FieldDescription>
            </Field>
            {contexto.rascunho.base && <div className="self-start sm:mt-6"><ResumeAccessDialog idCandidato={candidato.id} /></div>}
          </div>
        </EditorSection>
        <SkillsSection value={dados?.habilidades ?? []} onChange={(habilidades) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, habilidades } }))} />
        <ExperienceSection value={dados?.experiencias ?? []} onChange={(experiencias) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, experiencias } }))} />
        <ProjectsSection value={dados?.projetos ?? []} onChange={(projetos) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, projetos } }))} />
        <EducationSection formacoes={dados?.formacoes ?? []} cursos={dados?.cursos ?? []} onFormacoesChange={(formacoes) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, formacoes } }))} onCursosChange={(cursos) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, cursos } }))} />
        <LanguagesSection value={dados?.idiomas ?? []} onChange={(idiomas) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, idiomas } }))} />
        {contexto.rascunho.base && <DangerZone id="curriculo-zona-vermelha" titulo="Excluir currículo" descricao="Remova o currículo salvo, seus arquivos e o rascunho deste navegador.">
            <ConfirmationDialog
              trigger={<Button type="button" variant="destructive" disabled={enviando || excluindo} className="shrink-0 gap-2"><LuTrash2 aria-hidden className="size-4" />Excluir currículo</Button>}
              title="Excluir currículo?"
              description="Seu currículo será excluído imediatamente, incluindo a foto, os arquivos e as informações adicionadas."
              confirmLabel="Sim, excluir currículo"
              pendingLabel="Excluindo currículo..."
              variant="destructive"
              onConfirm={excluir}
            >
              <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><LuShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />Seu cadastro e suas candidaturas serão mantidos. Você pode criar um novo currículo depois.</p>
            </ConfirmationDialog>
        </DangerZone>}
      </div>
    </ProfileEditorLayout>
    </RascunhoCurriculoContext.Provider>
  );
}
