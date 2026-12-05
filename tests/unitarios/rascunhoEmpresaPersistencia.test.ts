import "fake-indexeddb/auto";
import { Blob as BlobNode, File as FileNode } from "node:buffer";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { gravarRascunhoEmpresa, lerRascunhoEmpresa, novoRascunhoEmpresa } from "@/features/empresas/rascunhoEmpresa";
import type { Empresa } from "@/types/usuario";

beforeEach(() => {
  vi.stubGlobal("Blob", BlobNode);
  vi.stubGlobal("File", FileNode);
});

function empresa(id: number) {
  return { id, nome: "Empresa", razaoSocial: null, ramoAtuacao: null, descricaoCurta: null, sobre: null, site: null, linkedin: null } as Empresa;
}

describe("persistência do rascunho da empresa", () => {
  it("retorna null quando não há rascunho guardado", async () => {
    await expect(lerRascunhoEmpresa(900)).resolves.toBeNull();
  });

  it("guarda e recupera textos e arquivos do rascunho", async () => {
    const logo = new File(["logo"], "logo.png", { type: "image/png", lastModified: 1_700_000_000_000 });
    const foto = new File(["foto"], "foto.jpg", { type: "image/jpeg", lastModified: 1_700_000_000_001 });
    const rascunho = { ...novoRascunhoEmpresa(empresa(901), []), logo, banner: null, galeria: [{ id: "nova-1", arquivo: foto }] };
    rascunho.campos.sobre = "Texto ainda não salvo";

    await gravarRascunhoEmpresa(901, rascunho);
    const recuperado = await lerRascunhoEmpresa(901);

    expect(recuperado?.campos.sobre).toBe("Texto ainda não salvo");
    expect(recuperado?.banner).toBeNull();
    expect(recuperado?.logo).toMatchObject({ name: "logo.png", type: "image/png", lastModified: 1_700_000_000_000 });
    expect(recuperado?.galeria[0]).toMatchObject({ id: "nova-1", arquivo: { name: "foto.jpg", type: "image/jpeg" } });
  });

  it("apaga o rascunho depois do salvamento", async () => {
    await gravarRascunhoEmpresa(902, novoRascunhoEmpresa(empresa(902), []));
    await gravarRascunhoEmpresa(902, null);
    await expect(lerRascunhoEmpresa(902)).resolves.toBeNull();
  });

  it("mantém a ordem das gravações feitas em sequência", async () => {
    const primeiro = novoRascunhoEmpresa(empresa(903), []);
    const segundo = novoRascunhoEmpresa(empresa(903), []);
    primeiro.campos.site = "primeiro";
    segundo.campos.site = "segundo";
    void gravarRascunhoEmpresa(903, primeiro);
    void gravarRascunhoEmpresa(903, segundo);
    await expect(lerRascunhoEmpresa(903)).resolves.toMatchObject({ campos: { site: "segundo" } });
  });

  it("recusa um rascunho corrompido", async () => {
    const corrompido = { ...novoRascunhoEmpresa(empresa(904), []), campos: { razaoSocial: 10 } } as never;
    await gravarRascunhoEmpresa(904, corrompido);
    await expect(lerRascunhoEmpresa(904)).rejects.toThrow("Não foi possível recuperar o rascunho da empresa.");
  });
});
