"use client";

import { CardSkeleton } from "@/components/ui/card-skeleton";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LuArrowLeft, LuArrowUpRight, LuBriefcaseBusiness, LuBuilding2, LuCheck, LuChevronLeft, LuChevronRight, LuGlobe, LuMail, LuMapPin, LuMessageSquare, LuPhone, LuSend, LuShieldCheck, LuStar } from "react-icons/lu";
import { FormErrorAlert } from "@/components/form/FormErrorAlert";
import { SubmitButton } from "@/components/form/SubmitButton";
import { Button, buttonVariants } from "@/components/ui/button";
import { StarRating } from "@/components/ui/star-rating";
import { Textarea } from "@/components/ui/textarea";
import { useUsuario } from "@/features/auth/sessionContext";
import { useFormSubmit } from "@/hooks/useFormSubmit";
import { del, get, put } from "@/lib/api";
import type { AvaliacaoEmpresa, Empresa, ImagemEmpresa } from "@/types/usuario";
import { cn, formatarTelefone } from "@/utils/utils";
import { CompanyImage } from "./CompanyImage";
import { CompanyReview } from "./CompanyReview";
import { buscarImagensEmpresa } from "../empresaApi";

const descricoesNota = ["Escolha de 1 a 5 estrelas", "Muito ruim", "Ruim", "Regular", "Boa", "Excelente"];

export function CompanyProfile({ empresa }: { empresa: Empresa }) {
  const usuario = useUsuario();
  const [dados, setDados] = useState(empresa);
  const [avaliacoes, setAvaliacoes] = useState<AvaliacaoEmpresa[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [falha, setFalha] = useState<string | null>(null);
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState("");
  const [mensagem, setMensagem] = useState<string | null>(null);
  const [removendo, setRemovendo] = useState(false);
  const [avisoResumo, setAvisoResumo] = useState<string | null>(null);
  const [imagens, setImagens] = useState<ImagemEmpresa[]>([]);
  const [erroImagens, setErroImagens] = useState<string | null>(null);
  const [carregandoImagens, setCarregandoImagens] = useState(true);
  const [fotoAtual, setFotoAtual] = useState(0);
  const galeria = imagens.filter((item) => item.tipo === "galeria").sort((a, b) => a.ordem - b.ordem || a.id - b.id);
  const foto = galeria[Math.min(fotoAtual, Math.max(0, galeria.length - 1))];
  const minhaAvaliacao = usuario.tipo === "candidato" ? avaliacoes.find((item) => item.idCandidato === usuario.id) : undefined;

  async function atualizarResumo(itens: AvaliacaoEmpresa[]) {
    setAvisoResumo(null);
    setDados((atual) => ({ ...atual, totalAvaliacoes: itens.length, nota: itens.length ? Math.round(itens.reduce((soma, item) => soma + item.nota, 0) / itens.length * 100) / 100 : null }));
    try { setDados(await get<Empresa>(`/api/empresa/${empresa.id}`)); }
    catch { setAvisoResumo("Sua alteração foi salva, mas não foi possível atualizar a nota da empresa. Atualize a página para conferir."); }
  }

  const { erro, enviando, onSubmit, limparErro } = useFormSubmit(async () => {
    if (usuario.tipo !== "candidato") throw new Error("Entre com uma conta de candidato para avaliar.");
    if (carregando || falha || minhaAvaliacao || removendo) return;
    if (nota < 1 || nota > 5) throw new Error("Escolha uma nota de 1 a 5 estrelas.");
    setMensagem(null);
    const avaliacao = await put<AvaliacaoEmpresa>(`/api/empresa/${empresa.id}/avaliacoes/${usuario.id}`, { nota, comentario: comentario.trim() || null });
    const atualizadas = [avaliacao, ...avaliacoes.filter((item) => item.idCandidato !== usuario.id)];
    setAvaliacoes(atualizadas);
    setNota(avaliacao.nota);
    setComentario(avaliacao.comentario ?? "");
    setMensagem("Sua avaliação foi publicada.");
    setFalha(null);
    await atualizarResumo(atualizadas);
  });

  async function excluirAvaliacao() {
    if (usuario.tipo !== "candidato" || !minhaAvaliacao) throw new Error("Você só pode excluir sua própria avaliação.");
    if (removendo || enviando) return;
    setRemovendo(true);
    try {
      await del(`/api/empresa/${empresa.id}/avaliacoes/${usuario.id}`);
      const restantes = avaliacoes.filter((item) => item.idCandidato !== usuario.id);
      setAvaliacoes(restantes);
      setNota(0);
      setComentario("");
      limparErro();
      setMensagem("Sua avaliação foi excluída.");
      await atualizarResumo(restantes);
    } finally { setRemovendo(false); }
  }

  useEffect(() => {
    let ativo = true;
    buscarImagensEmpresa(empresa.id)
      .then((itens) => { if (ativo) setImagens(itens); })
      .catch((error) => { if (ativo) setErroImagens(error.message); })
      .finally(() => { if (ativo) setCarregandoImagens(false); });
    return () => { ativo = false; };
  }, [empresa.id]);

  useEffect(() => {
    let ativo = true;
    get<AvaliacaoEmpresa[]>(`/api/empresa/${empresa.id}/avaliacoes`)
      .then((itens) => {
        if (!ativo) return;
        setAvaliacoes(itens);
        const propria = usuario.tipo === "candidato" ? itens.find((item) => item.idCandidato === usuario.id) : undefined;
        setNota(propria?.nota ?? 0);
        setComentario(propria?.comentario ?? "");
      })
      .catch((error) => { if (ativo) setFalha(error.message); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [empresa.id, usuario.id, usuario.tipo]);

  const endereco = [
    { label: "CEP", valor: dados.endereco.cep.replace(/^(\d{5})(\d{3})$/, "$1-$2") },
    { label: "Bairro", valor: dados.endereco.bairro },
    { label: "Rua", valor: dados.endereco.rua },
    { label: "Número", valor: dados.endereco.numero },
    { label: "Complemento", valor: dados.endereco.complemento },
    { label: "Cidade", valor: dados.endereco.cidade },
  ];
  const contatos = [
    { label: "Telefone", valor: formatarTelefone(dados.contato.telefone), href: `tel:${dados.contato.telefone.replace(/\D/g, "")}`, icon: LuPhone },
    { label: "E-mail", valor: dados.contato.email, href: `mailto:${dados.contato.email}`, icon: LuMail },
    ...([{ label: "Site", valor: dados.site }, { label: "LinkedIn", valor: dados.linkedin }].filter((item) => item.valor && /^https?:\/\//i.test(item.valor)).map((item) => ({ label: item.label, valor: item.valor!, href: item.valor!, icon: LuGlobe }))),
  ];

  return (
    <main className="flex-1 bg-muted/25 pb-16">
      <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-7">
        <Link href={usuario.tipo === "empresa" && usuario.id === dados.id ? "/painel/empresa" : "/cadastros"} className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-medium text-muted-foreground transition-colors hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25"><LuArrowLeft aria-hidden className="size-4" />{usuario.tipo === "empresa" ? usuario.id === dados.id ? "Minha empresa" : "Candidatos" : "Avaliações de empresas"}</Link>

        <section aria-labelledby="empresa-nome" className="overflow-hidden rounded-3xl border border-primary/10 bg-card shadow-sm">
          <CompanyImage idEmpresa={dados.id} tipo="banner" alt={`Banner de ${dados.nome}`} className="aspect-[4/1] w-full border-b-4 border-secondary" />
          <div className="relative flex flex-col gap-5 px-5 pb-6 sm:flex-row sm:items-start sm:px-7">
            <CompanyImage idEmpresa={dados.id} alt={`Logo de ${dados.nome}`} className="relative -mt-12 size-28 shrink-0 rounded-3xl border-4 border-card shadow-md ring-1 ring-primary/10" />
            <div className="min-w-0 flex-1 sm:pt-5">
              <p className="mb-2 text-[11px] font-semibold tracking-[0.18em] text-primary/60 uppercase">Conheça a empresa</p>
              <h1 id="empresa-nome" className="text-3xl leading-tight font-bold tracking-tight break-words text-primary sm:text-4xl lg:text-5xl">{dados.nome}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                <p className="flex min-w-0 items-center gap-1.5"><LuMapPin aria-hidden className="size-4 shrink-0 text-primary/60" /><span className="break-words">{[dados.endereco.bairro, dados.endereco.cidade].filter(Boolean).join(", ")}</span></p>
                {dados.localizacaoComprovada && <p className="inline-flex items-center gap-1.5 rounded-md bg-accent px-2 py-1 text-xs font-medium text-primary"><LuShieldCheck aria-hidden className="size-4" />Localização comprovada</p>}
                <span aria-hidden className="hidden size-1 rounded-full bg-border sm:inline" />
                {dados.nota !== null ? <p className="flex items-center gap-1.5"><LuStar aria-hidden className="size-4 fill-secondary text-yellow-500" /><span className="font-semibold text-foreground">{dados.nota.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}</span><span>/ 5</span></p> : <p className="flex items-center gap-1.5"><LuStar aria-hidden className="size-4" />Ainda sem avaliações</p>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 sm:justify-end sm:pt-6 lg:flex-col">
              {usuario.tipo === "empresa" && usuario.id === dados.id && <Link href="/painel/empresa" className={cn(buttonVariants({ size: "sm" }), "gap-2")}><LuBuilding2 aria-hidden className="size-4" />Editar página</Link>}
              {usuario.tipo === "candidato" && !carregando && !falha && !minhaAvaliacao && <Link href="#avaliar-empresa" className={cn(buttonVariants({ size: "sm" }), "gap-2")}><LuStar aria-hidden className="size-4" />Avaliar empresa</Link>}
              <Link href={`/?empresa=${dados.id}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "gap-2")}><LuBriefcaseBusiness aria-hidden className="size-4" />Ver vagas<LuArrowUpRight aria-hidden className="size-3.5" /></Link>
            </div>
          </div>
        </section>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="min-w-0 space-y-6">
            <section aria-labelledby="empresa-sobre" className="rounded-2xl border bg-card p-5 shadow-sm sm:p-7">
              <p className="text-[11px] font-semibold tracking-[0.18em] text-primary/60 uppercase">{dados.ramoAtuacao || "Por dentro da empresa"}</p>
              <h2 id="empresa-sobre" className="mt-1 text-xl font-semibold">Sobre a empresa</h2>
              {dados.descricaoCurta && <p className="mt-3 font-medium leading-relaxed break-words">{dados.descricaoCurta}</p>}
              <p className="mt-3 text-sm leading-relaxed break-words whitespace-pre-wrap text-muted-foreground">{dados.sobre || "A empresa ainda não adicionou sua apresentação."}</p>
            </section>

            <section aria-labelledby="empresa-fotos" className="rounded-2xl border bg-card p-5 shadow-sm sm:p-7">
              <div className="flex items-center justify-between gap-3"><h2 id="empresa-fotos" className="text-xl font-semibold">Fotos do local</h2><div className="flex shrink-0 gap-1"><Button type="button" variant="outline" size="icon-sm" disabled={!foto || fotoAtual === 0} aria-label="Foto anterior" onClick={() => setFotoAtual((index) => Math.max(0, index - 1))}><LuChevronLeft aria-hidden /></Button><Button type="button" variant="outline" size="icon-sm" disabled={!foto || fotoAtual >= galeria.length - 1} aria-label="Próxima foto" onClick={() => setFotoAtual((index) => Math.min(galeria.length - 1, index + 1))}><LuChevronRight aria-hidden /></Button></div></div>
              <FormErrorAlert message={erroImagens} />
              <div role="region" aria-label="Fotos da empresa" aria-roledescription="carrossel" className="mt-5">
                {foto ? <><CompanyImage idEmpresa={dados.id} tipo="galeria" idImagem={foto.id} versao={foto.enviadoEm} alt={foto.nome || `Foto ${fotoAtual + 1} de ${dados.nome}`} className="aspect-video w-full rounded-xl" /><p aria-live="polite" className="mt-2 text-center text-xs text-muted-foreground">{fotoAtual + 1} de {galeria.length}</p></> : <p className="rounded-xl bg-muted/30 px-5 py-12 text-center text-sm text-muted-foreground">{carregandoImagens ? "Carregando fotos..." : erroImagens ? "Não foi possível carregar a galeria." : "A empresa ainda não adicionou fotos."}</p>}
              </div>
            </section>

            <section aria-labelledby="empresa-avaliacoes" className="rounded-2xl border bg-card p-5 shadow-sm sm:p-7">
              <p className="text-[11px] font-semibold tracking-[0.18em] text-primary/60 uppercase">Experiências compartilhadas</p>
              <h2 id="empresa-avaliacoes" className="mt-1 text-xl font-semibold">Avaliações</h2>
              <div className="mt-5"><FormErrorAlert message={falha} /></div>
              {mensagem && <p role="status" className="mb-4 flex items-center gap-2 text-sm text-primary"><LuCheck aria-hidden className="size-4 shrink-0" />{mensagem}</p>}
              {carregando ? <CardSkeleton variant="review" count={2} label="Carregando avaliações..." /> : !falha && avaliacoes.length === 0 ? <div className="rounded-xl bg-muted/35 px-5 py-7 text-center"><LuMessageSquare aria-hidden className="mx-auto size-7 text-primary/35" /><p className="mt-3 text-sm font-medium">Essa conversa pode começar com você</p><p className="mt-0.5 text-sm text-muted-foreground">A empresa ainda não recebeu avaliações.</p></div> : <div className="space-y-4">{avaliacoes.map((avaliacao) => <CompanyReview key={avaliacao.idCandidato} avaliacao={avaliacao} propria={usuario.tipo === "candidato" && avaliacao.idCandidato === usuario.id} removendo={removendo || enviando} onExcluir={excluirAvaliacao} />)}</div>}
            </section>
          </div>

          <aside className="min-w-0 space-y-6">
            <section aria-labelledby="empresa-informacoes" className="overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-md shadow-primary/5">
              <div className="flex items-center gap-2.5 border-b-2 border-secondary bg-primary px-4 py-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-secondary"><LuBuilding2 aria-hidden className="size-4" /></span>
                <h2 id="empresa-informacoes" className="min-w-0 text-base leading-snug font-semibold text-white">Informações da empresa</h2>
              </div>
              <dl className="p-4">
                <div><dt className="text-[11px] font-medium text-muted-foreground">Razão social</dt><dd className="mt-1 text-sm leading-5 font-semibold break-words text-primary">{dados.razaoSocial || dados.nome}</dd></div>
                <div className="mt-3">
                  <dt className="text-[11px] font-medium text-muted-foreground">CNPJ</dt>
                  <dd className="mt-0.5 text-[13px] leading-5 font-medium break-all text-foreground">{dados.cnpj.replace(/^([0-9A-Z]{2})([0-9A-Z]{3})([0-9A-Z]{3})([0-9A-Z]{4})(\d{2})$/i, "$1.$2.$3/$4-$5")}</dd>
                </div>
              </dl>
              <div className="border-t border-primary/10 bg-muted/20 p-4">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-primary"><LuMapPin aria-hidden className="size-4" />Endereço</h3>
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3">{endereco.map((item) => <div key={item.label} className="min-w-0">
                  <dt className="text-[11px] font-medium text-muted-foreground">{item.label}</dt>
                  <dd className="mt-0.5 text-[13px] leading-5 font-medium break-words">{item.valor || "Não informado"}</dd>
                </div>)}</dl>
              </div>
              <div className="border-t border-primary/10 p-4">
                <h3 className="text-sm font-semibold text-primary">Fale com a empresa</h3>
                <div className="mt-2 space-y-2">{contatos.map(({ label, valor, href, icon: Icon }) => <a key={label} href={href} className="group flex min-h-12 items-center gap-2 rounded-lg border border-primary/10 px-2.5 py-2 transition-colors hover:border-primary/25 hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/25">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-accent text-primary/70 transition-colors group-hover:text-primary"><Icon aria-hidden className="size-3.5" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-[11px] font-medium text-muted-foreground">{label}</span><span className="block text-[13px] leading-5 font-medium break-all text-foreground">{valor}</span></span>
                  <LuArrowUpRight aria-hidden className="size-4 shrink-0 text-primary/40 transition-colors group-hover:text-primary" />
                </a>)}</div>
              </div>
            </section>

            <section id="avaliar-empresa" aria-labelledby="empresa-nota" className="scroll-mt-40 overflow-hidden rounded-2xl border border-primary/15 bg-card shadow-sm">
              <div className="border-b border-primary/10 bg-accent/40 p-5 sm:p-6"><h2 id="empresa-nota" className="text-lg font-semibold text-primary">Nota da empresa</h2><div className="mt-4 flex items-center gap-4"><p className="text-4xl leading-none font-bold tracking-tight text-primary">{dados.nota === null ? "—" : dados.nota.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}<span className="ml-1 text-base font-normal text-muted-foreground">/ 5</span></p><div className="space-y-1.5"><StarRating value={dados.nota ?? 0} label="Média da empresa" /><p className="text-xs text-muted-foreground">{dados.totalAvaliacoes ? `${dados.totalAvaliacoes} ${dados.totalAvaliacoes === 1 ? "avaliação" : "avaliações"}` : "Ainda sem avaliações"}</p></div></div></div>
              {avisoResumo && <div className="p-4"><FormErrorAlert message={avisoResumo} /></div>}
              {usuario.tipo === "candidato" && !carregando && !falha && !minhaAvaliacao && <form onSubmit={onSubmit} className="p-5 sm:p-6">
                <fieldset disabled={enviando || removendo} className="space-y-5">
                  <div><p className="text-sm font-semibold">Como foi sua experiência?</p><p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">Para avaliar, você precisa ter se candidatado a uma vaga desta empresa.</p><StarRating value={nota} onValueChange={(valor) => { setNota(valor); setMensagem(null); limparErro(); }} label="Sua nota" disabled={enviando || removendo} required className="mt-3" /><p aria-live="polite" className="mt-1 text-xs font-medium text-primary/75">{nota ? `${nota} ${nota === 1 ? "estrela" : "estrelas"} · ${descricoesNota[nota]}` : descricoesNota[0]}</p></div>
                  <div><div className="mb-2 flex items-center justify-between gap-2"><label htmlFor="empresa-comentario" className="text-sm font-medium">Comentário <span className="font-normal text-muted-foreground">(opcional)</span></label><span className="text-[11px] text-muted-foreground tabular-nums">{comentario.length}/500</span></div><Textarea id="empresa-comentario" name="comentario" value={comentario} onChange={(event) => { setComentario(event.target.value); setMensagem(null); limparErro(); }} rows={4} maxLength={500} placeholder="Conte o que você achou do ambiente, da equipe ou da sua experiência com a empresa." className="min-h-28 resize-y text-sm leading-relaxed" /></div>
                  <FormErrorAlert message={erro} />
                  <SubmitButton pending={enviando} pendingLabel="Enviando..." icon={LuSend} className="w-full">Enviar avaliação</SubmitButton>
                </fieldset>
              </form>}
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}
