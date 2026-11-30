"use client";

import { useRef, useState } from "react";
import { LuArrowUpRight, LuFileCheck, LuFileText, LuRefreshCw, LuTrash2, LuUndo2, LuUpload } from "react-icons/lu";
import { EditorSection } from "@/components/form/EditorSection";
import { FormErrorAlert } from "@/components/form/FormErrorAlert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { buscarComprovanteEmpresa } from "../empresaApi";
import type { RascunhoEmpresa } from "../rascunhoEmpresa";

const situacoes = { emAnalise: "Em análise", aprovado: "Aprovado", recusado: "Recusado" };
const tipos = ["application/pdf", "image/jpeg", "image/png"];

export function CompanyProofSection({ dados, alterar }: { dados: RascunhoEmpresa; alterar: (acao: (anterior: RascunhoEmpresa) => RascunhoEmpresa) => void }) {
  const arquivoRef = useRef<HTMLInputElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [consultando, setConsultando] = useState(false);
  const { comprovante, comprovanteSalvo, idEmpresa } = dados;
  const nome = comprovante?.name ?? comprovanteSalvo?.nome;
  const rotulo = comprovante ? "Pendente de envio" : comprovante === null ? "Pendente de remoção" : comprovanteSalvo ? situacoes[comprovanteSalvo.status] : null;

  async function consultar() {
    setConsultando(true);
    setErro(null);
    try {
      const atual = await buscarComprovanteEmpresa(idEmpresa);
      alterar((dados) => ({ ...dados, comprovanteSalvo: atual }));
    } catch (error) {
      setErro(error instanceof Error ? error.message : "Não foi possível consultar o comprovante.");
    } finally {
      setConsultando(false);
    }
  }

  return <EditorSection id="comprovante-localizacao" titulo="Comprovante de localização" descricao="Anexe um documento com o endereço da empresa para análise." icon={LuFileCheck} opcional>
    <div className="space-y-3">
      <FormErrorAlert message={erro ?? (comprovanteSalvo === undefined && !consultando ? "Não foi possível consultar o comprovante salvo." : null)} />
      {nome ? <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/10 bg-accent/30 p-3">
        <LuFileText aria-hidden className="size-5 shrink-0 text-primary" />
        <p className="min-w-0 flex-1 text-sm font-medium break-words">{nome}</p>
        {rotulo && <Badge variant={comprovante === undefined && comprovanteSalvo?.status === "aprovado" ? "default" : "outline"}>{rotulo}</Badge>}
      </div> : comprovanteSalvo === null && comprovante === undefined && <p className="text-sm text-muted-foreground">Nenhum comprovante enviado.</p>}
      <input
        ref={arquivoRef}
        type="file"
        hidden
        accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png"
        onChange={(event) => {
          const arquivo = event.target.files?.[0];
          event.target.value = "";
          if (!arquivo) return;
          if (!(tipos.includes(arquivo.type) || (!arquivo.type && /\.(pdf|jpe?g|png)$/i.test(arquivo.name)))) {
            setErro("Selecione um arquivo PDF, JPG ou PNG.");
            return;
          }
          if (!arquivo.size || arquivo.size > 5 * 1024 * 1024) {
            setErro(arquivo.size ? "O comprovante pode ter até 5 MB." : "O arquivo selecionado está vazio.");
            return;
          }
          setErro(null);
          alterar((atual) => ({ ...atual, comprovante: arquivo }));
        }}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => arquivoRef.current?.click()}><LuUpload aria-hidden />{nome ? "Trocar comprovante" : "Selecionar comprovante"}</Button>
        {comprovante === undefined && comprovanteSalvo && <>
          <a href={`/api/empresa/${idEmpresa}/comprovante/arquivo`} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "ghost" })}>Ver arquivo<LuArrowUpRight aria-hidden /></a>
          <ConfirmationDialog
            title="Remover comprovante?"
            description="O comprovante será removido ao salvar os dados da empresa."
            variant="destructive"
            confirmLabel="Remover comprovante"
            trigger={<Button type="button" variant="ghost" size="icon" className="text-destructive" aria-label="Remover comprovante"><LuTrash2 aria-hidden /></Button>}
            onConfirm={async () => alterar((atual) => ({ ...atual, comprovante: null }))}
          />
        </>}
        {comprovante !== undefined && <Button type="button" variant="ghost" onClick={() => { setErro(null); alterar((atual) => ({ ...atual, comprovante: undefined })); }}><LuUndo2 aria-hidden />Desfazer</Button>}
        {comprovante === undefined && (comprovanteSalvo === undefined || comprovanteSalvo?.status === "emAnalise") &&
          <Button type="button" variant="ghost" disabled={consultando} onClick={consultar}><LuRefreshCw aria-hidden />{consultando ? "Consultando..." : "Atualizar situação"}</Button>}
      </div>
      <p className="text-xs text-muted-foreground">PDF, JPG ou PNG · até 5 MB. As alterações são enviadas ao salvar os dados.</p>
    </div>
  </EditorSection>;
}
