import { describe, expect, it } from "vitest";
import { cnpjValido, cpfValido, normalizarCnpj, normalizarCpf } from "@/utils/utils";

describe("CPF", () => {
  it("remove pontuação do CPF", () => {
    expect(normalizarCpf("529.982.247-25")).toBe("52998224725");
  });

  it("aceita um CPF com dígitos verificadores corretos", () => {
    expect(cpfValido("52998224725")).toBe(true);
  });

  it("recusa um CPF com dígito verificador errado", () => {
    expect(cpfValido("52998224726")).toBe(false);
  });

  it("recusa CPF com todos os dígitos iguais", () => {
    expect(cpfValido("11111111111")).toBe(false);
  });

  it.each(["5299822472", "529982247250", "", "529.982.247-25"])("recusa CPF fora do formato de 11 dígitos: %s", (cpf) => {
    expect(cpfValido(cpf)).toBe(false);
  });
});

describe("CNPJ", () => {
  it("remove pontuação e converte letras para maiúsculas", () => {
    expect(normalizarCnpj("12.abc.345/01de-35")).toBe("12ABC34501DE35");
  });

  it("aceita um CNPJ numérico válido", () => {
    expect(cnpjValido("11222333000181")).toBe(true);
  });

  it("aceita o CNPJ alfanumérico do novo padrão da Receita", () => {
    expect(cnpjValido("12ABC34501DE35")).toBe(true);
  });

  it("recusa um CNPJ com dígito verificador errado", () => {
    expect(cnpjValido("11222333000182")).toBe(false);
  });

  it("recusa CNPJ com todos os caracteres iguais", () => {
    expect(cnpjValido("00000000000000")).toBe(false);
  });

  it.each(["1122233300018", "112223330001811", "11222333000A81"])("recusa CNPJ fora do formato: %s", (cnpj) => {
    expect(cnpjValido(cnpj)).toBe(false);
  });
});
