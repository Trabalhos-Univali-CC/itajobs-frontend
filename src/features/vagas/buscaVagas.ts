import { get } from "@/lib/api";
import type { Pagina, Vaga } from "@/types/vaga";
import { contratos } from "./opcoes";

const tamanhoPagina = 20;

function separarConsultas(filtros: URLSearchParams) {
  const base = new URLSearchParams(filtros);
  const tipos = [...new Set(base.getAll("tipoContrato"))];
  const modalidades = [...new Set(base.getAll("modalidade"))];
  base.delete("tipoContrato");
  base.delete("modalidade");
  base.set("status", "aberta");

  const tiposConsulta = tipos.length && !contratos.every((contrato) => tipos.includes(contrato.value)) ? tipos : [null];
  const modalidadesConsulta = modalidades.length ? modalidades : [null];
  return tiposConsulta.flatMap((tipo) => modalidadesConsulta.map((modalidade) => {
    const consulta = new URLSearchParams(base);
    if (tipo) consulta.set("tipoContrato", tipo);
    if (modalidade) consulta.set("modalidade", modalidade);
    return consulta;
  }));
}

function listarVagas(filtros: URLSearchParams, pagina: number, tamanho?: number) {
  const consulta = new URLSearchParams(filtros);
  consulta.set("pagina", String(pagina));
  if (tamanho) consulta.set("tamanhoPagina", String(tamanho));
  return get<Pagina<Vaga>>(`/api/vaga?${consulta}`);
}

function ehMaisRecente(vaga: Vaga, outra: Vaga) {
  if (vaga.dataPublicacao === outra.dataPublicacao) return vaga.id > outra.id;
  return vaga.dataPublicacao > outra.dataPublicacao;
}

export function criarBuscaVagas(filtros: URLSearchParams) {
  const consultas = separarConsultas(filtros);
  if (consultas.length === 1) return (pagina: number) => listarVagas(consultas[0], pagina);

  const grupos = consultas.map((consulta) => {
    const cache = new Map<number, Promise<Pagina<Vaga>>>();
    return (pagina: number) => {
      let resposta = cache.get(pagina);
      if (!resposta) {
        resposta = listarVagas(consulta, pagina, tamanhoPagina).catch((error) => {
          cache.delete(pagina);
          throw error;
        });
        cache.set(pagina, resposta);
      }
      return resposta;
    };
  });

  return async (pagina: number): Promise<Pagina<Vaga>> => {
    const primeiras = await Promise.all(grupos.map((buscar) => buscar(1)));
    const total = primeiras.reduce((soma, resposta) => soma + resposta.total, 0);
    const inicio = (pagina - 1) * tamanhoPagina;
    const fim = Math.min(inicio + tamanhoPagina, total);
    const itens: Vaga[] = [];
    const cursores = primeiras.map((resposta, indice) => ({
      buscar: grupos[indice],
      resposta,
      pagina: 1,
      posicao: 0,
    }));

    // Cada combinação é disjunta e já vem ordenada da API. Mescle os resultados
    // antes de paginar e carregue outro lote só quando o grupo atual se esgotar.
    const vistos = new Set<number>();
    while (vistos.size < fim) {
      let melhor: (typeof cursores)[number] | undefined;
      let maisRecente: Vaga | undefined;
      for (const cursor of cursores) {
        while (cursor.posicao >= cursor.resposta.itens.length && cursor.pagina < cursor.resposta.totalPaginas) {
          cursor.pagina++;
          cursor.resposta = await cursor.buscar(cursor.pagina);
          cursor.posicao = 0;
        }
        const vaga = cursor.resposta.itens[cursor.posicao];
        if (vaga && (!maisRecente || ehMaisRecente(vaga, maisRecente))) {
          melhor = cursor;
          maisRecente = vaga;
        }
      }
      if (!melhor || !maisRecente) break;
      melhor.posicao++;
      if (vistos.has(maisRecente.id)) continue;
      if (vistos.size >= inicio) itens.push(maisRecente);
      vistos.add(maisRecente.id);
    }

    return { itens, pagina, tamanhoPagina, total, totalPaginas: Math.ceil(total / tamanhoPagina) };
  };
}
