import { expect, request, type APIRequestContext, type Page } from "@playwright/test";
import type { Candidato, Empresa, UsuarioLogado } from "../../src/types/usuario";
import type { Vaga, VagaCreate } from "../../src/types/vaga";
import { enderecoItajai, gerarCnpj, gerarCpf, senhaPadrao, sufixoUnico } from "./dados";

export type Sessao = { api: APIRequestContext; usuario: UsuarioLogado; email: string; senha: string };

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

async function json<T>(resposta: Awaited<ReturnType<APIRequestContext["post"]>>, descricao: string): Promise<T> {
  expect(resposta.ok(), `${descricao}: HTTP ${resposta.status()} ${await resposta.text()}`).toBeTruthy();
  return (await resposta.json()) as T;
}

export async function novaApi() {
  return request.newContext({ baseURL });
}

export async function entrarPelaApi(email: string, senha = senhaPadrao): Promise<Sessao> {
  const api = await novaApi();
  const { usuario } = await json<{ usuario: UsuarioLogado }>(await api.post("/api/auth/login", { data: { email, senha } }), "Login");
  return { api, usuario, email, senha };
}

export async function criarCandidato(opcoes: { comCurriculo?: boolean } = {}) {
  const api = await novaApi();
  const email = `candidato.${sufixoUnico()}@itajobs.test`;
  await json<Candidato>(await api.post("/api/candidato", {
    data: {
      nome: "Candidato",
      sobrenome: "Teste",
      cpf: gerarCpf(),
      endereco: enderecoItajai,
      contato: { email, telefone: "47999990000" },
      senha: senhaPadrao,
    },
  }), "Cadastro de candidato");
  await api.dispose();
  const sessao = await entrarPelaApi(email);
  if (opcoes.comCurriculo) await json(await sessao.api.post("/api/curriculo", { data: { idCandidato: sessao.usuario.id } }), "Criação do currículo");
  return sessao;
}

export async function criarEmpresa() {
  const api = await novaApi();
  const email = `empresa.${sufixoUnico()}@itajobs.test`;
  await json<Empresa>(await api.post("/api/empresa", {
    data: {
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
    },
  }), "Cadastro de empresa");
  await api.dispose();
  return entrarPelaApi(email);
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

export async function entrarPelaInterface(page: Page, email: string, senha = senhaPadrao) {
  await page.locator("#email").fill(email);
  await page.locator("#senha").fill(senha);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}
