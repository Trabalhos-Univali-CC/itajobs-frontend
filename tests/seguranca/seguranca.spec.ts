import { criarCandidato, criarEmpresa, criarVaga, entrarPelaInterface } from "../support/contas";
import { expect, test } from "../support/test";

test.describe("Controle de acesso", () => {
  for (const rota of ["/curriculo", "/painel/vagas", "/painel/vagas/nova", "/painel/empresa"]) {
    test(`SEG-01 visitante sem login é mandado para o login ao abrir ${rota}`, async ({ page }) => {
      await page.goto(rota);
      await expect(page).toHaveURL(`/login?next=${encodeURIComponent(rota)}`);
    });
  }

  test("SEG-02 candidato não abre páginas da empresa", async ({ page }) => {
    const candidato = await criarCandidato();
    await page.goto("/login");
    await entrarPelaInterface(page, candidato.email);
    await expect(page).toHaveURL("/");
    await page.goto("/painel/vagas/nova");
    await expect(page).toHaveURL("/");
    await candidato.api.dispose();
  });

  test("SEG-03 empresa não abre o editor de currículo", async ({ page }) => {
    const empresa = await criarEmpresa();
    await page.goto("/login");
    await entrarPelaInterface(page, empresa.email);
    await expect(page).toHaveURL(/\/painel\/vagas$/);
    await page.goto("/curriculo");
    await expect(page).toHaveURL(/\/painel\/vagas$/);
    await empresa.api.dispose();
  });
});

test.describe("Autenticação e sessão", () => {
  test("SEG-04 o token da sessão não fica acessível ao JavaScript da página", async ({ page }) => {
    const candidato = await criarCandidato();
    await page.goto("/login");
    await entrarPelaInterface(page, candidato.email);
    await expect(page).toHaveURL("/");
    expect(await page.evaluate(() => document.cookie)).not.toContain("itajobs.session");
    const cookie = (await page.context().cookies()).find((item) => item.name === "itajobs.session");
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax" });
    await candidato.api.dispose();
  });

  test("SEG-05 o login não redireciona para um site externo", async ({ page }) => {
    const candidato = await criarCandidato();
    await page.goto(`/login?next=${encodeURIComponent("https://site-malicioso.example")}`);
    await entrarPelaInterface(page, candidato.email);
    await expect(page).toHaveURL("/");
    await candidato.api.dispose();
  });

  test("SEG-06 a API recusa alteração vinda de outro site (CSRF)", async ({ request }) => {
    const resposta = await request.post("/api/vaga", { headers: { Origin: "https://site-malicioso.example" }, data: {} });
    expect(resposta.status()).toBe(403);
    expect(await resposta.json()).toEqual({ mensagem: "Origem da requisição não permitida." });
  });

  test("SEG-07 a API recusa caminhos que tentam sair de /api", async ({ request }) => {
    const resposta = await request.get("/api/vaga%5C..%5Cadmin");
    expect(resposta.status()).toBe(400);
  });
});

test.describe("Injeção", () => {
  test("SEG-08 SQL Injection no login não autentica", async ({ request }) => {
    for (const [email, senha] of [["' OR '1'='1' --", "qualquer"], ["admin@itajobs.test' --", "' OR '1'='1"]]) {
      const resposta = await request.post("/api/auth/login", { data: { email, senha } });
      expect([400, 401]).toContain(resposta.status());
      expect(resposta.headers()["set-cookie"] ?? "").not.toContain("itajobs.session");
    }
  });

  test("SEG-09 SQL Injection na busca de vagas não quebra a API", async ({ request }) => {
    for (const cargo of ["' OR 1=1 --", "'; DROP TABLE vaga; --"]) {
      const resposta = await request.get(`/api/vaga?status=aberta&cargo=${encodeURIComponent(cargo)}`);
      expect(resposta.status()).toBe(200);
      expect((await resposta.json()).total).toBe(0);
    }
  });

  test("SEG-10 XSS salvo em uma vaga aparece como texto e não executa", async ({ page }) => {
    const empresa = await criarEmpresa();
    const ataque = "<img src=x onerror=\"window.__xss=1\">";
    const vaga = await criarVaga(empresa, {
      cargo: ataque,
      descricao: "<script>window.__xss=1</script>Descrição",
      requisitos: "<svg onload=\"window.__xss=1\"></svg>",
      palavrasChave: ["<b onmouseover=\"window.__xss=1\">x</b>"],
    });
    await page.goto(`/vagas/${vaga.id}`);
    await expect(page.getByRole("heading", { name: ataque }).first()).toBeVisible();
    await expect(page.getByText("<script>window.__xss=1</script>Descrição")).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
    expect(await page.locator("img[src='x'], main script, svg[onload]").count()).toBe(0);
    await empresa.api.dispose();
  });
});
