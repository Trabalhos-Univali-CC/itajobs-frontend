import { describe, expect, it } from "vitest";
import { candidaturaEncerrada } from "@/features/candidaturas/opcoes";
import { formatarVencimento, remuneracao } from "@/features/vagas/opcoes";

const espacosNormais = (texto: string | null) => texto?.replace(/\s/g, " ") ?? null;

describe("remuneracao", () => {
  it("mostra a faixa quando há mínimo e máximo", () => {
    expect(espacosNormais(remuneracao({ salarioMinimo: 1500, salarioMaximo: 2500 }))).toBe("R$ 1.500,00 a R$ 2.500,00");
  });

  it("mostra apenas o mínimo", () => {
    expect(espacosNormais(remuneracao({ salarioMinimo: 1500 }))).toBe("A partir de R$ 1.500,00");
  });

  it("mostra apenas o máximo", () => {
    expect(espacosNormais(remuneracao({ salarioMaximo: 3000 }))).toBe("Até R$ 3.000,00");
  });

  it("mostra o salário fixo", () => {
    expect(espacosNormais(remuneracao({ salario: 2000.5 }))).toBe("R$ 2.000,50");
  });

  it("aceita zero como valor informado", () => {
    expect(espacosNormais(remuneracao({ salario: 0 }))).toBe("R$ 0,00");
  });

  it("mostra salário a combinar sem valores", () => {
    expect(remuneracao({})).toBe("Salário a combinar");
    expect(remuneracao({ salario: null, salarioMinimo: null, salarioMaximo: null })).toBe("Salário a combinar");
  });
});

describe("formatarVencimento", () => {
  it("formata a data no fuso de Itajaí", () => {
    expect(espacosNormais(formatarVencimento("2026-12-31T23:30:00Z"))).toBe("31/12/2026, 20:30");
  });

  it.each([null, undefined, "", "data inválida"])("retorna null para data ausente ou inválida: %s", (valor) => {
    expect(formatarVencimento(valor)).toBeNull();
  });
});

describe("candidaturaEncerrada", () => {
  it.each(["retirada", "cancelada"])("considera %s como encerrada", (status) => {
    expect(candidaturaEncerrada(status)).toBe(true);
  });

  it.each(["recebida", "emAnalise", "aprovada", "recusada"])("considera %s como ativa", (status) => {
    expect(candidaturaEncerrada(status)).toBe(false);
  });
});
