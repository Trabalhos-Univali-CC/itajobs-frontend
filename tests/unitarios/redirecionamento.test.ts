import { describe, expect, it } from "vitest";
import { destinoAposLogin, urlLogin } from "@/lib/redirecionamento";

describe("urlLogin", () => {
  it("retorna /login sem destino", () => {
    expect(urlLogin()).toBe("/login");
    expect(urlLogin(null)).toBe("/login");
  });

  it("guarda o destino codificado no parâmetro next", () => {
    expect(urlLogin("/vagas/10?origem=busca")).toBe("/login?next=%2Fvagas%2F10%3Forigem%3Dbusca");
  });
});

describe("destinoAposLogin", () => {
  it("leva o candidato para a busca de vagas quando não há destino", () => {
    expect(destinoAposLogin("candidato")).toBe("/");
  });

  it("leva a empresa para o painel quando não há destino", () => {
    expect(destinoAposLogin("empresa")).toBe("/painel/vagas");
  });

  it("mantém caminho, busca e âncora de uma página permitida", () => {
    expect(destinoAposLogin("candidato", "/vagas/7?origem=candidaturas#topo")).toBe("/vagas/7?origem=candidaturas#topo");
  });

  it("permite ao candidato voltar para o currículo", () => {
    expect(destinoAposLogin("candidato", "/curriculo")).toBe("/curriculo");
  });

  it("permite à empresa voltar para o painel", () => {
    expect(destinoAposLogin("empresa", "/painel/candidatos/3")).toBe("/painel/candidatos/3");
  });

  it("não deixa o candidato abrir páginas da empresa", () => {
    expect(destinoAposLogin("candidato", "/painel/vagas")).toBe("/");
  });

  it("não deixa a empresa abrir o currículo do candidato", () => {
    expect(destinoAposLogin("empresa", "/curriculo")).toBe("/painel/vagas");
  });

  it.each([
    "https://site-malicioso.com",
    "//site-malicioso.com",
    "/\\site-malicioso.com",
    "/vagas\u0000",
    "vagas",
    "/login",
    "/curriculos",
  ])("bloqueia redirecionamento aberto ou rota desconhecida: %s", (proximo) => {
    expect(destinoAposLogin("candidato", proximo)).toBe("/");
  });
});
