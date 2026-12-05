import { describe, expect, it } from "vitest";
import { formatarTelefone, normalizarTexto, separarTopicos } from "@/utils/utils";

describe("formatarTelefone", () => {
  it("formata celular com 11 dígitos", () => {
    expect(formatarTelefone("47999990000")).toBe("(47) 99999-0000");
  });

  it("formata telefone fixo com 10 dígitos", () => {
    expect(formatarTelefone("4733330000")).toBe("(47) 3333-0000");
  });

  it("ignora a pontuação já digitada", () => {
    expect(formatarTelefone("(47) 9 9999-0000")).toBe("(47) 99999-0000");
  });

  it.each(["479999", "479999900001", ""])("mantém o valor original quando a quantidade de dígitos é inválida: %s", (telefone) => {
    expect(formatarTelefone(telefone)).toBe(telefone);
  });
});

describe("separarTopicos", () => {
  it("separa uma linha por tópico e remove marcadores", () => {
    expect(separarTopicos("- Excel\n* Inglês\n  - CNH B")).toEqual(["Excel", "Inglês", "CNH B"]);
  });

  it("descarta linhas vazias", () => {
    expect(separarTopicos("Excel\n\n   \nInglês")).toEqual(["Excel", "Inglês"]);
  });

  it("retorna lista vazia para texto vazio", () => {
    expect(separarTopicos("")).toEqual([]);
  });
});

describe("normalizarTexto", () => {
  it("remove acentos, espaços nas pontas e deixa em minúsculas", () => {
    expect(normalizarTexto("  Itajaí ÉDUCAÇÃO ")).toBe("itajai educacao");
  });
});
