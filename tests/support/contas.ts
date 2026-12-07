import { expect, request, test, type APIRequestContext, type APIResponse, type Page } from "@playwright/test";
import type { UsuarioLogado } from "../../src/types/usuario";
import type { Vaga, VagaCreate } from "../../src/types/vaga";
import { enderecoItajai, gerarCnpj, gerarCpf, senhaPadrao, sufixoUnico } from "./dados";

export type Sessao = { api: APIRequestContext; usuario: UsuarioLogado; email: string; senha: string };

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const tentativasLogin = 3;

async function json<T>(resposta: APIResponse, descricao: string): Promise<T> {
  expect(resposta.ok(), `${descricao}: HTTP ${resposta.status()} ${await resposta.text()}`).toBeTruthy();
  return (await resposta.json()) as T;
}

async function aguardarLimiteDeLogin(retryAfter?: string) {
  const espera = (Number(retryAfter) || 60) * 1000;
  const info = test.info();
  if (info.timeout) info.setTimeout(info.timeout + espera);
  await new Promise((resolver) => setTimeout(resolver, espera));
}

export async function postarLogin(api: APIRequestContext, dados: object) {
  for (let tentativa = 1; ; tentativa++) {
    const resposta = await api.post("/api/auth/login", { data: dados });
    if (resposta.status() !== 429 || tentativa === tentativasLogin) return resposta;
    await aguardarLimiteDeLogin(resposta.headers()["retry-after"]);
  }
}

export async function novaApi() {
  return request.newContext({ baseURL });
}

export async function entrarPelaApi(email: string, senha = senhaPadrao): Promise<Sessao> {
  const api = await novaApi();
  const { usuario } = await json<{ usuario: UsuarioLogado }>(await postarLogin(api, { email, senha }), "Login");
  return { api, usuario, email, senha };
}

async function cadastrar(rota: string, dados: object, descricao: string) {
  const api = await novaApi();
  await json(await api.post(rota, { data: dados }), descricao);
  await api.dispose();
}

export async function cadastrarCandidato() {
  const email = `candidato.${sufixoUnico()}@itajobs.test`;
  await cadastrar("/api/candidato", {
    nome: "Candidato",
    sobrenome: "Teste",
    cpf: gerarCpf(),
    endereco: enderecoItajai,
    contato: { email, telefone: "47999990000" },
    senha: senhaPadrao,
  }, "Cadastro de candidato");
  return email;
}

export async function cadastrarEmpresa() {
  const email = `empresa.${sufixoUnico()}@itajobs.test`;
  await cadastrar("/api/empresa", {
    nome: "Empresa Teste",
    cnpj: gerarCnpj(),
    endereco: enderecoItajai,
    contato: { email, telefone: "4733330000" },
    senha: senhaPadrao,
    razaoSocial: null,
    ramoAtuacao: null,
    descricaoCurta: null,
    sobre: null,
    site: null,
    linkedin: null,
  }, "Cadastro de empresa");
  return email;
}

export async function criarCandidato(opcoes: { comCurriculo?: boolean } = {}) {
  const sessao = await entrarPelaApi(await cadastrarCandidato());
  if (opcoes.comCurriculo) await json(await sessao.api.post("/api/curriculo", { data: { idCandidato: sessao.usuario.id } }), "Criação do currículo");
  return sessao;
}

export async function criarEmpresa() {
  return entrarPelaApi(await cadastrarEmpresa());
}

export async function criarVaga(empresa: Sessao, dados: Partial<VagaCreate> = {}) {
  return json<Vaga>(await empresa.api.post("/api/vaga", {
    data: {
      idEmpresa: empresa.usuario.id,
      cargo: `Vaga QA ${sufixoUnico()}`,
      descricao: "Vaga criada automaticamente pelos testes.",
      salario: null,
      salarioMinimo: null,
      salarioMaximo: null,
      modalidade: null,
      palavrasChave: [],
      tipoContrato: "clt",
      jornada: "integral",
      bairro: null,
      requisitos: null,
      prazoDias: 30,
      ...dados,
    } satisfies VagaCreate,
  }), "Criação da vaga");
}

export async function usarSessaoNoNavegador(page: Page, sessao: Sessao) {
  await page.context().addCookies((await sessao.api.storageState()).cookies);
}

export async function entrarPelaInterface(page: Page, email: string, senha = senhaPadrao) {
  await page.locator("#email").fill(email);
  await page.locator("#senha").fill(senha);
  for (let tentativa = 1; ; tentativa++) {
    const [resposta] = await Promise.all([
      page.waitForResponse((item) => item.url().endsWith("/api/auth/login") && item.request().method() === "POST"),
      page.getByRole("button", { name: "Entrar", exact: true }).click(),
    ]);
    if (resposta.status() !== 429 || tentativa === tentativasLogin) return;
    await aguardarLimiteDeLogin(resposta.headers()["retry-after"]);
  }
}
