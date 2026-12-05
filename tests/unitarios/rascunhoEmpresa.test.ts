import { describe, expect, it } from "vitest";
import { empresaTemAlteracoes, novoRascunhoEmpresa } from "@/features/empresas/rascunhoEmpresa";
import type { Empresa, ImagemEmpresa } from "@/types/usuario";

const empresa = {
  id: 7,
  nome: "Porto Itajaí",
  razaoSocial: "Porto Itajaí LTDA",
  ramoAtuacao: null,
  descricaoCurta: "Logística portuária",
  sobre: null,
  site: null,
  linkedin: null,
} as Empresa;

const logo: ImagemEmpresa = { id: 3, tipo: "logo", ordem: 0, nome: "logo.png", contentType: "image/png", tamanho: 10, enviadoEm: "2026-11-01" };

describe("novoRascunhoEmpresa", () => {
  it("copia os dados salvos e troca campos vazios por texto vazio", () => {
    const rascunho = novoRascunhoEmpresa(empresa, [logo]);
    expect(rascunho).toMatchObject({ versao: 1, idEmpresa: 7, imagens: [logo], galeria: [], removidas: [], ordens: {} });
    expect(rascunho.campos).toEqual({
      razaoSocial: "Porto Itajaí LTDA",
      ramoAtuacao: "",
      descricaoCurta: "Logística portuária",
      sobre: "",
      site: "",
      linkedin: "",
    });
  });
});

describe("empresaTemAlteracoes", () => {
  it("não aponta alteração em um rascunho recém-criado", () => {
    expect(empresaTemAlteracoes(novoRascunhoEmpresa(empresa, [logo]))).toBe(false);
  });

  it("ignora espaços digitados nas pontas", () => {
    const rascunho = novoRascunhoEmpresa(empresa, []);
    rascunho.campos.descricaoCurta = "  Logística portuária  ";
    expect(empresaTemAlteracoes(rascunho)).toBe(false);
  });

  it("aponta alteração quando um texto muda", () => {
    const rascunho = novoRascunhoEmpresa(empresa, []);
    rascunho.campos.site = "https://porto.itajai.test";
    expect(empresaTemAlteracoes(rascunho)).toBe(true);
  });

  it("aponta alteração quando o logo é removido", () => {
    expect(empresaTemAlteracoes({ ...novoRascunhoEmpresa(empresa, [logo]), logo: null })).toBe(true);
  });

  it("aponta alteração quando uma imagem é marcada para remoção", () => {
    expect(empresaTemAlteracoes({ ...novoRascunhoEmpresa(empresa, [logo]), removidas: [3] })).toBe(true);
  });

  it("aponta alteração apenas quando a ordem da imagem realmente muda", () => {
    const rascunho = novoRascunhoEmpresa(empresa, [logo]);
    expect(empresaTemAlteracoes({ ...rascunho, ordens: { 3: "0" } })).toBe(false);
    expect(empresaTemAlteracoes({ ...rascunho, ordens: { 3: "1" } })).toBe(true);
  });
});
