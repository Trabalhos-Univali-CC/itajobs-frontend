import { criarCandidato, criarEmpresa, criarVaga, entrarPelaInterface } from "../support/contas";
import { sufixoUnico } from "../support/dados";
import { expect, test } from "../support/test";

test("E2E-01 visitante tenta abrir o currículo, faz login e volta para a página pedida", async ({ page }) => {
  const candidato = await criarCandidato();

  await page.goto("/curriculo");
  await expect(page).toHaveURL(/\/login\?next=%2Fcurriculo$/);

  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("img", { name: "Erro: Informe seu e-mail." })).toBeVisible();

  await page.locator("#email").fill("email-invalido");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("img", { name: "Erro: Digite um e-mail válido, como nome@email.com." })).toBeVisible();

  await entrarPelaInterface(page, candidato.email, "SenhaErrada@1");
  await expect(page.getByRole("img", { name: /^Erro:/ })).toBeVisible();
  await expect(page).toHaveURL(/\/login/);

  await entrarPelaInterface(page, candidato.email);
  await expect(page).toHaveURL(/\/curriculo$/);
  await candidato.api.dispose();
});

test("E2E-02 empresa publica uma vaga e ela aparece na busca pública", async ({ page }) => {
  const empresa = await criarEmpresa();
  const cargo = `Analista QA ${sufixoUnico()}`;

  await page.goto("/login");
  await entrarPelaInterface(page, empresa.email);
  await expect(page).toHaveURL(/\/painel\/vagas$/);

  await page.goto("/painel/vagas/nova");
  await page.locator("#cargo").fill(cargo);
  await page.locator("#tipoContrato").click();
  await page.getByRole("option", { name: "CLT", exact: true }).click();
  await page.locator("#jornada").click();
  await page.getByRole("option", { name: "Integral", exact: true }).click();
  await page.getByRole("button", { name: "Salário fixo" }).click();
  await page.locator("#salario").fill("2500");
  await page.locator("#descricao").fill("Executar testes manuais e automatizados no sistema ItaJobs.");
  await page.getByRole("button", { name: "Publicar vaga" }).click();
  await expect(page).toHaveURL(/\/painel\/vagas\/\d+$/);

  await page.goto("/");
  await page.locator("#cargo").fill(cargo);
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "1 vaga encontrada" })).toBeVisible();
  await expect(page.getByRole("complementary", { name: `Detalhes da vaga: ${cargo}` })).toBeVisible();
  await empresa.api.dispose();
});

test("E2E-03 candidato encontra uma vaga e se candidata", async ({ page }) => {
  const empresa = await criarEmpresa();
  const vaga = await criarVaga(empresa, { cargo: `Auxiliar QA ${sufixoUnico()}` });
  const candidato = await criarCandidato({ comCurriculo: true });

  await page.goto("/login");
  await entrarPelaInterface(page, candidato.email);
  await expect(page).toHaveURL("/");

  await page.locator("#cargo").fill(vaga.cargo);
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "1 vaga encontrada" })).toBeVisible();

  const detalhes = page.getByRole("complementary", { name: `Detalhes da vaga: ${vaga.cargo}` });
  await detalhes.getByRole("button", { name: "Candidatar-se" }).click();
  await expect(detalhes.getByText("Você já se candidatou a esta vaga.")).toBeVisible();

  await page.goto(`/vagas/${vaga.id}`);
  await expect(page.getByText("Você já se candidatou a esta vaga.")).toBeVisible();
  await empresa.api.dispose();
  await candidato.api.dispose();
});
