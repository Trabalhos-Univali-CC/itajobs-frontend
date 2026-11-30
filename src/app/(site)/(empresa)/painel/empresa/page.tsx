"use client";

import { useEffect, useState } from "react";
import { FormErrorAlert } from "@/components/form/FormErrorAlert";
import { PageHero } from "@/components/layout/PageHero";
import { PageLoading } from "@/components/ui/page-loading";
import { useUsuario } from "@/features/auth/sessionContext";
import { CompanyProfileEditor } from "@/features/empresas/components/CompanyProfileEditor";
import { buscarComprovanteEmpresa, buscarImagensEmpresa } from "@/features/empresas/empresaApi";
import { lerRascunhoEmpresa, novoRascunhoEmpresa, type RascunhoEmpresa } from "@/features/empresas/rascunhoEmpresa";
import { get } from "@/lib/api";
import type { Empresa } from "@/types/usuario";

export default function MinhaEmpresaPage() {
  const usuario = useUsuario();
  const [registro, setRegistro] = useState<{ dados: RascunhoEmpresa; aviso: string | null } | null>(null);
  const [falha, setFalha] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    void Promise.allSettled([
      lerRascunhoEmpresa(usuario.id),
      get<Empresa>(`/api/empresa/${usuario.id}`),
      buscarImagensEmpresa(usuario.id),
      buscarComprovanteEmpresa(usuario.id),
    ]).then(([cache, empresa, imagens, comprovante]) => {
      if (!ativo) return;
      const rascunho = cache.status === "fulfilled" ? cache.value : null;
      const avisos: string[] = [];
      if (cache.status === "rejected") avisos.push("Não foi possível recuperar o rascunho neste navegador.");
      if (empresa.status === "rejected" || imagens.status === "rejected") {
        if (!rascunho) { setFalha("Não foi possível carregar o perfil da empresa. Tente atualizar a página."); return; }
        avisos.push("Exibindo seu rascunho. Não foi possível atualizar todos os dados da empresa agora.");
      }
      const dados = rascunho
        ? { ...rascunho, imagens: imagens.status === "fulfilled" ? imagens.value : rascunho.imagens }
        : novoRascunhoEmpresa((empresa as PromiseFulfilledResult<Empresa>).value, (imagens as PromiseFulfilledResult<RascunhoEmpresa["imagens"]>).value);
      setRegistro({ dados: { ...dados, comprovanteSalvo: comprovante.status === "fulfilled" ? comprovante.value : undefined }, aviso: avisos.join(" ") || null });
      setFalha(null);
    });
    return () => { ativo = false; };
  }, [usuario.id]);

  const carregado = registro?.dados.idEmpresa === usuario.id ? registro : null;
  return (
    <main className="flex-1 bg-background pb-16">
      <PageHero title="Minha empresa" description="Apresente sua empresa para quem busca uma oportunidade." className="max-w-6xl" />
      <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6">
        <FormErrorAlert message={falha} />
        {!carregado && !falha && <PageLoading label="Carregando sua empresa e seu rascunho..." />}
      </div>
      {carregado && <CompanyProfileEditor key={usuario.id} inicial={carregado.dados} aviso={carregado.aviso} />}
    </main>
  );
}
