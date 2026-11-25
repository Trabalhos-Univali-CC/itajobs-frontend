"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LuArrowRight, LuArrowUpRight, LuBriefcaseBusiness, LuChevronLeft, LuChevronRight, LuCirclePlus, LuFileText, LuMapPin, LuPencil, LuRefreshCw, LuSearch, LuUsersRound } from "react-icons/lu";
import { PageHero } from "@/components/layout/PageHero";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { FormErrorAlert } from "@/components/form/FormErrorAlert";
import { Input } from "@/components/ui/input";
import { SubmitButton } from "@/components/form/SubmitButton";
import { useUsuario } from "@/features/auth/sessionContext";
import { situacoesCandidatura } from "@/features/candidaturas/opcoes";
import { contratos, jornadas, remuneracao } from "@/features/vagas/opcoes";
import { get } from "@/lib/api";
import type { Candidatura, Vaga, Pagina } from "@/types/vaga";
import { cn } from "@/utils/utils";

type ConsultaVagas = { pagina: number; cargo: string; status: "" | Vaga["status"] };
type RetornoVagas = { idEmpresa: number; consulta: ConsultaVagas; dados: Pagina<Vaga> | null; erro: string | null };
type RetornoInteressados = { idEmpresa: number; idVaga: number; versao: number; dados: Candidatura[] | null; erro: string | null };

const tamanhoPagina = 8;
const opcoesSituacao = [{ value: "", label: "Todas as vagas" }, { value: "aberta", label: "Abertas" }, { value: "encerrada", label: "Fechadas" }] as const;

export default function VagasEmpresaPage() {
  const usuario = useUsuario();
  const interessadosRef = useRef<HTMLElement>(null);
  const [busca, setBusca] = useState("");
  const [situacao, setSituacao] = useState<ConsultaVagas["status"]>("");
  const [consulta, setConsulta] = useState<ConsultaVagas>({ pagina: 1, cargo: "", status: "" });
  const [retornoVagas, setRetornoVagas] = useState<RetornoVagas | null>(null);
  const [selecao, setSelecao] = useState<Vaga | null>(null);
  const [retornoInteressados, setRetornoInteressados] = useState<RetornoInteressados | null>(null);
  const [versaoInteressados, setVersaoInteressados] = useState(0);
  const [paginaInteressados, setPaginaInteressados] = useState(1);
  const vagasAtuais = retornoVagas?.idEmpresa === usuario.id && retornoVagas.consulta === consulta ? retornoVagas : null;
  const resultado = vagasAtuais?.dados ?? null;
  const vagas = resultado?.itens ?? [];
  const carregando = !vagasAtuais;
  const falha = vagasAtuais?.erro ?? null;
  const vagaSelecionada = selecao?.idEmpresa === usuario.id ? selecao : null;
  const idVagaSelecionada = vagaSelecionada?.id ?? null;
  const interessadosAtuais = retornoInteressados?.idEmpresa === usuario.id && retornoInteressados.idVaga === idVagaSelecionada && retornoInteressados.versao === versaoInteressados ? retornoInteressados : null;
  const candidaturas = interessadosAtuais?.dados ?? [];
  const carregandoInteressados = idVagaSelecionada !== null && !interessadosAtuais;
  const falhaInteressados = interessadosAtuais?.erro ?? null;
  const totalPaginasInteressados = Math.max(1, Math.ceil(candidaturas.length / tamanhoPagina));
  const paginaAtualInteressados = Math.min(paginaInteressados, totalPaginasInteressados);
  const interessadosVisiveis = candidaturas.slice((paginaAtualInteressados - 1) * tamanhoPagina, paginaAtualInteressados * tamanhoPagina);

  useEffect(() => {
    let ativo = true;
    const parametros = new URLSearchParams({ idEmpresa: String(usuario.id), pagina: String(consulta.pagina), tamanhoPagina: String(tamanhoPagina) });
    if (consulta.cargo) parametros.set("cargo", consulta.cargo);
    if (consulta.status) parametros.set("status", consulta.status);
    get<Pagina<Vaga>>(`/api/vaga?${parametros}`)
      .then((dados) => {
        if (!ativo) return;
        setRetornoVagas({ idEmpresa: usuario.id, consulta, dados, erro: null });
        setSelecao((atual) => dados.itens.find((vaga) => vaga.id === atual?.id) ?? dados.itens[0] ?? null);
        setPaginaInteressados(1);
      })
      .catch((error) => { if (ativo) { setRetornoVagas({ idEmpresa: usuario.id, consulta, dados: null, erro: error.message }); setSelecao(null); } });
    return () => { ativo = false; };
  }, [usuario.id, consulta]);

  useEffect(() => {
    if (idVagaSelecionada === null) return;
    let ativo = true;
    get<Candidatura[]>(`/api/vaga/${idVagaSelecionada}/candidaturas`)
      .then((dados) => { if (ativo) setRetornoInteressados({ idEmpresa: usuario.id, idVaga: idVagaSelecionada, versao: versaoInteressados, dados, erro: null }); })
      .catch((error) => { if (ativo) setRetornoInteressados({ idEmpresa: usuario.id, idVaga: idVagaSelecionada, versao: versaoInteressados, dados: null, erro: error.message }); });
    return () => { ativo = false; };
  }, [usuario.id, idVagaSelecionada, versaoInteressados]);

  return (
    <main className="flex-1 bg-background pb-16">
      <PageHero title="Painel de vagas" description="Acompanhe suas vagas abertas e fechadas e conheça os candidatos interessados." className="max-w-6xl" />
      <div className="mx-auto min-w-0 max-w-6xl space-y-6 px-4 sm:px-6">
        <section aria-labelledby="titulo-vagas-empresa" className="min-w-0 overflow-hidden rounded-2xl border border-primary/10 bg-card shadow-sm">
          <div className="flex flex-col items-start justify-between gap-4 border-b border-primary/10 p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="flex min-w-0 items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary"><LuBriefcaseBusiness aria-hidden className="size-5" /></span><div className="min-w-0 space-y-0.5"><h2 id="titulo-vagas-empresa" className="text-lg font-semibold">Vagas da empresa</h2><p className="text-sm text-muted-foreground">Todas as oportunidades de {usuario.nome}, incluindo as finalizadas.</p></div></div>
            <Link href="/painel/vagas/nova" className={cn(buttonVariants(), "w-full shrink-0 gap-2 sm:w-auto")}><LuCirclePlus aria-hidden className="size-4" />Publicar vaga</Link>
          </div>

          <form role="search" aria-label="Pesquisar vagas da empresa" onSubmit={(event) => { event.preventDefault(); setSelecao(null); setPaginaInteressados(1); setConsulta({ pagina: 1, cargo: busca.trim(), status: situacao }); }} className="grid items-end gap-4 border-b border-primary/10 p-5 sm:grid-cols-[minmax(0,1fr)_14rem] sm:p-6 lg:grid-cols-[minmax(0,1fr)_14rem_auto]">
            <Input id="busca-vagas-painel" label="Vaga" type="search" icon={<LuSearch />} placeholder="Pesquisar por cargo" maxLength={45} value={busca} onChange={(event) => setBusca(event.target.value)} fieldClassName="min-w-0" />
            <Field className="min-w-0"><FieldLabel htmlFor="situacao-vagas-painel">Situação</FieldLabel><Select items={opcoesSituacao} value={situacao} onValueChange={(valor) => setSituacao(valor ?? "")}><SelectTrigger id="situacao-vagas-painel" className="w-full"><SelectValue /></SelectTrigger><SelectContent>{opcoesSituacao.map((opcao) => <SelectItem key={opcao.value} value={opcao.value}>{opcao.label}</SelectItem>)}</SelectContent></Select></Field>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:col-span-2 lg:col-span-1"><SubmitButton pending={carregando} pendingLabel="Buscando..." icon={LuSearch}>Buscar</SubmitButton><Button type="button" variant="outline" size="icon" aria-label="Atualizar vagas" title="Atualizar vagas" disabled={carregando} onClick={() => setConsulta({ ...consulta })}><LuRefreshCw aria-hidden className="size-4" /></Button></div>
          </form>

          {falha && <div className="px-5 pt-5 sm:px-6"><FormErrorAlert message={falha} /></div>}
          {carregando && <p role="status" className="sr-only">Carregando vagas...</p>}
          <div role="region" aria-label="Tabela de vagas" tabIndex={0} className="overflow-x-auto outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/25">
            <table aria-label="Vagas da empresa" aria-busy={carregando} className="w-full min-w-224 text-left text-sm">
              <caption className="sr-only">Vagas abertas e fechadas. Selecione Interessados para consultar as candidaturas na segunda tabela.</caption>
              <thead className="border-b border-primary/10 bg-accent/40 text-xs font-medium text-muted-foreground"><tr><th scope="col" className="px-5 py-3.5 font-medium sm:pl-6">Vaga</th><th scope="col" className="px-4 py-3.5 font-medium">Contrato e jornada</th><th scope="col" className="px-4 py-3.5 font-medium">Bairro</th><th scope="col" className="px-4 py-3.5 font-medium">Publicação</th><th scope="col" className="px-4 py-3.5 font-medium">Situação</th><th scope="col" className="px-5 py-3.5 text-right font-medium sm:pr-6">Ações</th></tr></thead>
              <tbody>
                {carregando ? <tr><td colSpan={6} className="p-5 sm:p-6"><div aria-hidden className="space-y-3">{[0, 1, 2].map((linha) => <Skeleton key={linha} className="h-14 w-full rounded-lg" />)}</div></td></tr> : falha ? <tr><td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">Não foi possível carregar as vagas. Tente atualizar a lista.</td></tr> : vagas.length === 0 ? <tr><td colSpan={6} className="px-5 py-10 text-center"><LuBriefcaseBusiness aria-hidden className="mx-auto mb-3 size-7 text-primary/35" /><p className="font-medium">{consulta.cargo || consulta.status ? "Nenhuma vaga com esses filtros." : "Sua empresa ainda não publicou vagas."}</p><p className="mt-1 text-xs text-muted-foreground">{consulta.cargo || consulta.status ? "Pesquise por outro cargo ou altere a situação." : "Publique uma oportunidade para começar a receber candidaturas."}</p></td></tr> : vagas.map((vaga) => <tr key={vaga.id} className={cn("border-b border-primary/7 transition-colors last:border-b-0 hover:bg-accent/25", vagaSelecionada?.id === vaga.id && "bg-accent/40")}>
                  <td className="px-5 py-4 sm:pl-6"><div className="flex min-w-52 max-w-72 items-start gap-3"><span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-primary/10 bg-card text-primary/65"><LuBriefcaseBusiness aria-hidden className="size-4" /></span><div className="min-w-0"><Link href={`/painel/vagas/${vaga.id}`} className="font-semibold break-words text-primary underline-offset-4 hover:underline">{vaga.cargo}</Link><p className="mt-1 text-xs text-muted-foreground">{remuneracao(vaga)}</p></div></div></td>
                  <td className="px-4 py-4 whitespace-nowrap"><p className="font-medium">{contratos.find(({ value }) => value === vaga.tipoContrato)?.label ?? vaga.tipoContrato}</p><p className="mt-1 text-xs text-muted-foreground">{jornadas.find(({ value }) => value === vaga.jornada)?.label ?? vaga.jornada}</p></td>
                  <td className="px-4 py-4"><span className="flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground"><LuMapPin aria-hidden className="mt-0.5 size-3.5 shrink-0" />{vaga.bairro || "Não informado"}</span></td>
                  <td className="px-4 py-4 whitespace-nowrap text-xs text-muted-foreground"><time dateTime={vaga.dataPublicacao}>{new Date(vaga.dataPublicacao).toLocaleDateString("pt-BR")}</time></td>
                  <td className="px-4 py-4"><span className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap", vaga.status === "aberta" ? "border-emerald-200/70 bg-emerald-50 text-emerald-800" : "border-border bg-muted/70 text-muted-foreground")}><span aria-hidden className={cn("size-1.5 rounded-full", vaga.status === "aberta" ? "bg-emerald-500" : "bg-muted-foreground/50")} />{vaga.status === "aberta" ? "Aberta" : "Fechada"}</span></td>
                  <td className="px-5 py-4 sm:pr-6"><div className="flex items-center justify-end gap-2"><Button type="button" variant={vagaSelecionada?.id === vaga.id ? "default" : "outline"} aria-pressed={vagaSelecionada?.id === vaga.id} aria-controls="interessados-vaga" aria-label={`Ver interessados em ${vaga.cargo}`} className="gap-1.5 px-3" onClick={() => { setSelecao(vaga); setPaginaInteressados(1); interessadosRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }}><LuUsersRound aria-hidden className="size-4" />Interessados</Button><Link href={`/painel/vagas/${vaga.id}`} aria-label={`Editar vaga ${vaga.cargo}`} title="Editar vaga" className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "text-primary/60 hover:bg-accent hover:text-primary")}><LuPencil aria-hidden className="size-4" /></Link></div></td>
                </tr>)}
              </tbody>
            </table>
          </div>
          {!carregando && !falha && resultado && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary/10 px-5 py-4 sm:px-6"><p className="text-xs text-muted-foreground">{resultado.total} {resultado.total === 1 ? "vaga encontrada" : "vagas encontradas"}</p>{resultado.totalPaginas > 1 && <div className="flex items-center gap-2"><Button type="button" variant="outline" size="icon-sm" aria-label="Página anterior de vagas" disabled={consulta.pagina <= 1} onClick={() => { setSelecao(null); setConsulta({ ...consulta, pagina: consulta.pagina - 1 }); }}><LuChevronLeft aria-hidden className="size-4" /></Button><span className="px-1 text-xs text-muted-foreground">Página {resultado.pagina} de {resultado.totalPaginas}</span><Button type="button" variant="outline" size="icon-sm" aria-label="Próxima página de vagas" disabled={consulta.pagina >= resultado.totalPaginas} onClick={() => { setSelecao(null); setConsulta({ ...consulta, pagina: consulta.pagina + 1 }); }}><LuChevronRight aria-hidden className="size-4" /></Button></div>}</div>}
        </section>

        <section id="interessados-vaga" ref={interessadosRef} aria-labelledby="titulo-interessados" className="min-w-0 scroll-mt-44 overflow-hidden rounded-2xl border border-primary/10 bg-card shadow-sm lg:scroll-mt-24">
          <div className="flex items-start justify-between gap-3 border-b border-primary/10 p-5 sm:p-6"><div className="flex min-w-0 items-start gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary"><LuUsersRound aria-hidden className="size-5" /></span><div className="min-w-0 space-y-0.5"><h2 id="titulo-interessados" className="text-lg font-semibold">Candidatos interessados</h2><p className="text-sm break-words text-muted-foreground">{vagaSelecionada ? <>Candidaturas para <span className="font-medium text-primary">{vagaSelecionada.cargo}</span>{vagaSelecionada.status === "encerrada" && " · Vaga fechada"}</> : "Escolha uma vaga na tabela acima para consultar os interessados."}</p></div></div><Button type="button" variant="ghost" size="icon" aria-label="Atualizar interessados" title="Atualizar interessados" disabled={!vagaSelecionada || carregandoInteressados} onClick={() => setVersaoInteressados((versao) => versao + 1)} className="shrink-0 text-primary/60"><LuRefreshCw aria-hidden className={cn("size-4", carregandoInteressados && "animate-spin motion-reduce:animate-none")} /></Button></div>
          {falhaInteressados && <div className="px-5 pt-5 sm:px-6"><FormErrorAlert message={falhaInteressados} /></div>}
          {carregandoInteressados && <p role="status" className="sr-only">Carregando candidatos interessados...</p>}
          <div role="region" aria-label="Tabela de candidatos interessados" tabIndex={0} className="overflow-x-auto outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/25">
            <table aria-label="Candidatos interessados" aria-busy={carregandoInteressados} className="w-full min-w-160 text-left text-sm">
              <caption className="sr-only">Candidatos inscritos na vaga selecionada, data da candidatura, situação e acesso ao currículo.</caption>
              <thead className="border-b border-primary/10 bg-accent/40 text-xs text-muted-foreground"><tr><th scope="col" className="px-5 py-3.5 font-medium sm:pl-6">Candidato</th><th scope="col" className="px-4 py-3.5 font-medium">Candidatura</th><th scope="col" className="px-4 py-3.5 font-medium">Situação</th><th scope="col" className="px-5 py-3.5 text-right font-medium sm:pr-6">Currículo</th></tr></thead>
              <tbody>
                {carregandoInteressados ? <tr><td colSpan={4} className="p-5 sm:p-6"><div aria-hidden className="space-y-3">{[0, 1, 2].map((linha) => <Skeleton key={linha} className="h-14 w-full rounded-lg" />)}</div></td></tr> : falhaInteressados ? <tr><td colSpan={4} className="px-5 py-10 text-center text-muted-foreground">Não foi possível carregar os interessados. Tente atualizar esta tabela.</td></tr> : !vagaSelecionada ? <tr><td colSpan={4} className="px-5 py-10 text-center"><LuUsersRound aria-hidden className="mx-auto mb-3 size-7 text-primary/35" /><p className="font-medium">Selecione uma vaga para começar.</p><p className="mt-1 text-xs text-muted-foreground">Clique em Interessados na primeira tabela.</p></td></tr> : candidaturas.length === 0 ? <tr><td colSpan={4} className="px-5 py-10 text-center"><LuUsersRound aria-hidden className="mx-auto mb-3 size-7 text-primary/35" /><p className="font-medium">Esta vaga ainda não recebeu candidaturas.</p><p className="mt-1 text-xs text-muted-foreground">Os candidatos aparecerão aqui após demonstrarem interesse.</p></td></tr> : interessadosVisiveis.map((item) => <tr key={`${item.idVaga}-${item.idCandidato}`} className="border-b border-primary/7 transition-colors last:border-b-0 hover:bg-accent/25">
                  <td className="px-5 py-4 sm:pl-6"><div className="flex min-w-48 max-w-80 items-center gap-3"><span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-primary/75">{item.nomeCandidato.trim().charAt(0).toLocaleUpperCase("pt-BR")}</span><Link href={`/painel/candidatos/${item.idCandidato}`} className="font-semibold break-words text-primary underline-offset-4 hover:underline">{item.nomeCandidato}</Link></div></td>
                  <td className="px-4 py-4 text-xs whitespace-nowrap text-muted-foreground"><time dateTime={item.dataCandidatura}>{new Date(item.dataCandidatura).toLocaleDateString("pt-BR")}</time></td>
                  <td className="px-4 py-4"><span className={cn("inline-flex rounded-full border px-2.5 py-1 text-xs font-medium whitespace-nowrap", situacoesCandidatura[item.status]?.className ?? "border-border bg-muted/70 text-muted-foreground")}>{situacoesCandidatura[item.status]?.label ?? item.status}</span>{item.dataStatus && <p className="mt-1 text-[11px] whitespace-nowrap text-muted-foreground">Atualizada em {new Date(item.dataStatus).toLocaleDateString("pt-BR")}</p>}</td>
                  <td className="px-5 py-4 text-right sm:pr-6"><Link href={`/painel/candidatos/${item.idCandidato}`} className={cn(buttonVariants({ variant: "outline" }), "gap-2 px-3")}><LuFileText aria-hidden className="size-4" />Ver currículo<LuArrowUpRight aria-hidden className="size-3.5" /></Link></td>
                </tr>)}
              </tbody>
            </table>
          </div>
          {vagaSelecionada && !carregandoInteressados && !falhaInteressados && <div className="flex flex-wrap items-center justify-between gap-3 border-t border-primary/10 px-5 py-4 sm:px-6"><p className="text-xs text-muted-foreground">{candidaturas.length} {candidaturas.length === 1 ? "candidatura recebida" : "candidaturas recebidas"}</p>{totalPaginasInteressados > 1 && <div className="flex items-center gap-2"><Button type="button" variant="outline" size="icon-sm" aria-label="Página anterior de interessados" disabled={paginaAtualInteressados <= 1} onClick={() => setPaginaInteressados(paginaAtualInteressados - 1)}><LuChevronLeft aria-hidden className="size-4" /></Button><span className="px-1 text-xs text-muted-foreground">Página {paginaAtualInteressados} de {totalPaginasInteressados}</span><Button type="button" variant="outline" size="icon-sm" aria-label="Próxima página de interessados" disabled={paginaAtualInteressados >= totalPaginasInteressados} onClick={() => setPaginaInteressados(paginaAtualInteressados + 1)}><LuChevronRight aria-hidden className="size-4" /></Button></div>}{vagaSelecionada.status === "aberta" && candidaturas.length === 0 && <Link href={`/vagas/${vagaSelecionada.id}`} className="inline-flex items-center gap-1.5 text-xs font-medium text-primary underline-offset-4 hover:underline">Ver anúncio<LuArrowRight aria-hidden className="size-3.5" /></Link>}</div>}
        </section>
      </div>
    </main>
  );
}
