import { expect, test } from "@playwright/test";
import { criarCandidato, criarEmpresa, criarVaga, novaApi } from "../support/contas";
import { senhaPadrao } from "../support/dados";

test.describe("Integração front ↔ back", () => {
  test("INT-01 lista vagas abertas pela API do front, que consulta o backend e o banco", async ({ request }) => {
    const resposta = await request.get("/api/vaga?status=aberta&pagina=1");
    expect(resposta.status()).toBe(200);
    expect(resposta.headers()["cache-control"]).toBe("no-store");
    const pagina = await resposta.json();
    expect(pagina).toEqual(expect.objectContaining({ itens: expect.any(Array), pagina: 1, total: expect.any(Number), totalPaginas: expect.any(Number) }));
    for (const vaga of pagina.itens) expect(vaga.status).toBe("aberta");
  });

  test("INT-02 recusa login sem e-mail e senha antes de chamar o backend", async ({ request }) => {
    const resposta = await request.post("/api/auth/login", { data: {} });
    expect(resposta.status()).toBe(400);
    expect(await resposta.json()).toEqual({ mensagem: "Informe e-mail e senha." });
  });

  test("INT-03 recusa senha errada e não cria sessão", async ({ request }) => {
    const candidato = await criarCandidato();
    const resposta = await request.post("/api/auth/login", { data: { email: candidato.email, senha: "SenhaErrada@1" } });
    expect(resposta.status()).toBe(401);
    expect(resposta.headers()["set-cookie"] ?? "").not.toContain("itajobs.session");
    await candidato.api.dispose();
  });

  test("INT-04 cria sessão no login e encerra no logout", async () => {
    const candidato = await criarCandidato();
    const api = await novaApi();
    const login = await api.post("/api/auth/login", { data: { email: `  ${candidato.email.toUpperCase()} `, senha: senhaPadrao } });
    expect(login.status()).toBe(200);
    const cookie = login.headersArray().find((cabecalho) => cabecalho.name.toLowerCase() === "set-cookie")?.value ?? "";
    expect(cookie).toContain("itajobs.session=");
    expect(cookie.toLowerCase()).toContain("httponly");
    expect(cookie.toLowerCase()).toContain("samesite=lax");
    expect(await login.json()).not.toHaveProperty("token");

    const eu = await api.get("/api/auth/me");
    expect(eu.status()).toBe(200);
    expect(await eu.json()).toMatchObject({ id: candidato.usuario.id, tipo: "candidato" });

    expect((await api.post("/api/auth/logout")).status()).toBe(204);
    expect((await api.get("/api/auth/me")).status()).toBe(401);
    await api.dispose();
    await candidato.api.dispose();
  });

  test("INT-05 empresa publica vaga e ela fica disponível para consulta", async ({ request }) => {
    const empresa = await criarEmpresa();
    const vaga = await criarVaga(empresa, { tipoContrato: "pj", salarioMinimo: 2000, salarioMaximo: 3500 });
    const resposta = await request.get(`/api/vaga/${vaga.id}`);
    expect(resposta.status()).toBe(200);
    expect(await resposta.json()).toMatchObject({ id: vaga.id, cargo: vaga.cargo, idEmpresa: empresa.usuario.id, status: "aberta", tipoContrato: "pj", salarioMinimo: 2000, salarioMaximo: 3500 });
    await empresa.api.dispose();
  });

  test("INT-06 candidato se candidata e a candidatura aparece no histórico", async () => {
    const empresa = await criarEmpresa();
    const vaga = await criarVaga(empresa);
    const candidato = await criarCandidato({ comCurriculo: true });

    const candidatura = await candidato.api.post(`/api/vaga/${vaga.id}/candidaturas`, { data: { idCandidato: candidato.usuario.id } });
    expect(candidatura.ok()).toBeTruthy();
    const repetida = await candidato.api.post(`/api/vaga/${vaga.id}/candidaturas`, { data: { idCandidato: candidato.usuario.id } });
    expect(repetida.status()).toBe(409);

    const historico = await candidato.api.get(`/api/candidato/${candidato.usuario.id}/candidaturas`);
    expect(await historico.json()).toEqual(expect.arrayContaining([expect.objectContaining({ idVaga: vaga.id, idCandidato: candidato.usuario.id })]));
    await empresa.api.dispose();
    await candidato.api.dispose();
  });
});

test.describe("Integração serviço ↔ serviço (ViaCEP)", () => {
  test("INT-07 aceita CEP de Itajaí consultado no ViaCEP", async ({ request }) => {
    const resposta = await request.get("/api/cep/88301001");
    expect(resposta.status()).toBe(200);
    expect(await resposta.json()).toMatchObject({ cep: "88301001", uf: "SC" });
  });

  test("INT-08 recusa CEP de outra cidade", async ({ request }) => {
    const resposta = await request.get("/api/cep/01001000");
    expect(resposta.status()).toBe(400);
    expect((await resposta.json()).mensagem).toContain("apenas Itajaí/SC");
  });

  test("INT-09 recusa CEP com formato inválido sem consultar o ViaCEP", async ({ request }) => {
    const resposta = await request.get("/api/cep/8830");
    expect(resposta.status()).toBe(400);
    expect(await resposta.json()).toEqual({ mensagem: "Informe os 8 dígitos do CEP." });
  });
});
