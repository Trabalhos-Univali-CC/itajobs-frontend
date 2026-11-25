"use client";

import { useEffect } from "react";
import { LuNotebookPen, LuShieldCheck, LuTrash2 } from "react-icons/lu";
import { DangerZone } from "@/components/form/DangerZone";
import { TextareaField } from "@/components/form/TextareaField";
import { Button } from "@/components/ui/button";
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
import { EditorSection } from "@/components/form/EditorSection";
import { curriculoVazio, RascunhoCurriculoContext, useEditorCurriculo } from "../rascunhoCurriculo";

export function ResumeEditor({ candidato, curriculo }: { candidato: Candidato; curriculo: Curriculo | null }) {
  const { setFoto } = useUsuario();
  const { contexto, dados, imagem, erro, enviando, onSubmit, capture, reset, salvo } = useEditorCurriculo(candidato, curriculo);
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
    <ProfileEditorLayout form="curriculo-resumo" pending={enviando} saved={salvo} error={erro} onChangeCapture={capture} onResetCapture={reset} preview={<ResumePreview candidato={candidato} curriculo={dados} resumo={resumo} portfolio={portfolio} imagem={imagem} />}>
      <div key={contexto.rascunho.revisao ?? 0} className="flex min-w-0 flex-col gap-5">
        <PersonalInfoSection candidato={candidato} imagem={imagem} tituloProfissional={dados.tituloProfissional ?? ""} onTituloChange={(tituloProfissional) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, tituloProfissional } }))} portfolio={portfolio} onPortfolioChange={(portfolio) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, portfolio } }))} />
        <EditorSection id="parte-2" titulo="Resumo profissional" descricao="É a primeira coisa que o recrutador lê. Três a cinco frases diretas, sem pronomes em excesso." icon={LuNotebookPen}>
          <form id="curriculo-resumo" onSubmit={onSubmit}>
            <TextareaField id="resumo" label="Sobre você" value={resumo} onChange={(resumo) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, resumo } }))} maxLength={2000} idealLength={200} rows={5} placeholder="Ex.: Profissional de logística com experiência em operações portuárias. Atuo com planejamento de cargas e documentação de exportação." description="Diga sua área, sua experiência, seus pontos fortes e o que busca. Ideal: a partir de 200 caracteres." />
          </form>
        </EditorSection>
        <SkillsSection value={dados?.habilidades ?? []} onChange={(habilidades) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, habilidades } }))} />
        <ExperienceSection value={dados?.experiencias ?? []} onChange={(experiencias) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, experiencias } }))} />
        <ProjectsSection value={dados?.projetos ?? []} onChange={(projetos) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, projetos } }))} />
        <EducationSection formacoes={dados?.formacoes ?? []} cursos={dados?.cursos ?? []} onFormacoesChange={(formacoes) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, formacoes } }))} onCursosChange={(cursos) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, cursos } }))} />
        <LanguagesSection value={dados?.idiomas ?? []} onChange={(idiomas) => alterar((estado) => ({ ...estado, dados: { ...estado.dados, idiomas } }))} />
        <DangerZone id="curriculo-zona-vermelha" titulo="Limpar currículo" descricao="Limpe o resumo, a foto e as informações adicionadas para preencher seu currículo novamente. Seu cadastro continuará ativo.">
            <ConfirmationDialog
              trigger={<Button type="button" variant="destructive" disabled={enviando} className="shrink-0 gap-2"><LuTrash2 aria-hidden className="size-4" />Limpar currículo</Button>}
              title="Limpar currículo?"
              description="Você está prestes a limpar as informações do seu currículo. A limpeza será aplicada ao clicar em Salvar dados."
              confirmLabel="Sim, limpar currículo"
              pendingLabel="Limpando currículo..."
              warning="Resumo, portfólio, foto, competências, experiências, projetos, formações, cursos, idiomas e arquivos serão limpos. Você poderá preencher seu currículo novamente."
              variant="destructive"
              onConfirm={async () => alterar((estado) => ({ ...estado, dados: { ...curriculoVazio(candidato), id: estado.dados.id }, campos: {}, foto: null, revisao: (estado.revisao ?? 0) + 1 }))}
            >
              <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground"><LuShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />Seu cadastro e seu acesso ao ItaJobs continuarão ativos.</p>
            </ConfirmationDialog>
        </DangerZone>
      </div>
    </ProfileEditorLayout>
    </RascunhoCurriculoContext.Provider>
  );
}
