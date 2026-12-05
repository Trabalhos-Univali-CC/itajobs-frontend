import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Pagina, Vaga } from "@/types/vaga";

const { getFalso } = vi.hoisted(() => ({ getFalso: vi.fn() }));
vi.mock("@/lib/api", () => ({ get: getFalso }));

import { criarBuscaVagas } from "@/features/vagas/buscaVagas";

function vaga(id: number, dataPublicacao: string): Vaga {
  return { id, dataPublicacao } as Vaga;
}

function pagina(itens: Vaga[], total = itens.length, totalPaginas = 1): Pagina<Vaga> {
  return { itens, pagina: 1, tamanhoPagina: 20, total, totalPaginas };
}

function consultaDa(chamada: number) {
  return new URLSearchParams(String(getFalso.mock.calls[chamada][0]).split("?")[1]);
}

beforeEach(() => {
  getFalso.mockReset();
});

describe("criarBuscaVagas", () => {
  it("faz uma única consulta só com vagas abertas quando não há filtros múltiplos", async () => {
    getFalso.mockResolvedValue(pagina([vaga(1, "2026-11-01")]));
    const buscar = criarBuscaVagas(new URLSearchParams({ cargo: "Analista" }));
    await buscar(2);
    expect(getFalso).toHaveBeenCalledTimes(1);
    expect(Object.fromEntries(consultaDa(0))).toEqual({ cargo: "Analista", status: "aberta", pagina: "2" });
  });

  it("trata todos os tipos de contrato marcados como se nenhum estivesse marcado", async () => {
    getFalso.mockResolvedValue(pagina([]));
    const filtros = new URLSearchParams();
    for (const tipo of ["clt", "pj", "estagio", "temporario", "aprendiz", "diaria"]) filtros.append("tipoContrato", tipo);
    await criarBuscaVagas(filtros)(1);
    expect(getFalso).toHaveBeenCalledTimes(1);
    expect(consultaDa(0).has("tipoContrato")).toBe(false);
  });

  it("consulta cada combinação de contrato e modalidade e junta pela data mais recente", async () => {
    getFalso.mockImplementation(async (url: string) => {
      const consulta = new URLSearchParams(url.split("?")[1]);
      const chave = `${consulta.get("tipoContrato")}-${consulta.get("modalidade")}`;
      const respostas: Record<string, Vaga[]> = {
        "clt-remoto": [vaga(4, "2026-11-04"), vaga(1, "2026-11-01")],
        "clt-hibrido": [vaga(3, "2026-11-03")],
        "pj-remoto": [vaga(5, "2026-11-03")],
        "pj-hibrido": [],
      };
      return pagina(respostas[chave]);
    });
    const filtros = new URLSearchParams([["tipoContrato", "clt"], ["tipoContrato", "pj"], ["modalidade", "remoto"], ["modalidade", "hibrido"]]);
    const resultado = await criarBuscaVagas(filtros)(1);
    expect(getFalso).toHaveBeenCalledTimes(4);
    expect(consultaDa(0).get("tamanhoPagina")).toBe("20");
    expect(resultado.itens.map((item) => item.id)).toEqual([4, 5, 3, 1]);
    expect(resultado).toMatchObject({ total: 4, totalPaginas: 1, pagina: 1 });
  });

  it("ignora vagas repetidas entre as consultas", async () => {
    getFalso.mockResolvedValueOnce(pagina([vaga(2, "2026-11-02")])).mockResolvedValueOnce(pagina([vaga(2, "2026-11-02"), vaga(1, "2026-11-01")]));
    const filtros = new URLSearchParams([["modalidade", "remoto"], ["modalidade", "presencial"]]);
    const resultado = await criarBuscaVagas(filtros)(1);
    expect(resultado.itens.map((item) => item.id)).toEqual([2, 1]);
  });

  it("carrega a próxima página de um grupo para montar a segunda página do resultado", async () => {
    const remotas = Array.from({ length: 25 }, (_, indice) => vaga(100 + indice, `2026-10-${String(30 - indice).padStart(2, "0")}`));
    getFalso.mockImplementation(async (url: string) => {
      const consulta = new URLSearchParams(url.split("?")[1]);
      if (consulta.get("modalidade") === "presencial") return pagina([], 0, 0);
      const numero = Number(consulta.get("pagina"));
      return { ...pagina(remotas.slice((numero - 1) * 20, numero * 20), 25, 2), pagina: numero };
    });
    const filtros = new URLSearchParams([["modalidade", "remoto"], ["modalidade", "presencial"]]);
    const resultado = await criarBuscaVagas(filtros)(2);
    expect(resultado.itens.map((item) => item.id)).toEqual([120, 121, 122, 123, 124]);
    expect(resultado).toMatchObject({ pagina: 2, total: 25, totalPaginas: 2 });
  });

  it("tenta de novo depois de uma falha em vez de guardar o erro", async () => {
    getFalso.mockRejectedValueOnce(new Error("API fora do ar")).mockResolvedValue(pagina([vaga(1, "2026-11-01")]));
    const buscar = criarBuscaVagas(new URLSearchParams([["modalidade", "remoto"], ["modalidade", "hibrido"]]));
    await expect(buscar(1)).rejects.toThrow("API fora do ar");
    await expect(buscar(1)).resolves.toMatchObject({ total: 2 });
  });
});
