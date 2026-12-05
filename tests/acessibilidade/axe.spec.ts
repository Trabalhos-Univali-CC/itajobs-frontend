import AxeBuilder from "@axe-core/playwright";
import { expect, idDataHora, test } from "../support/test";

for (const [id, rota, pronto] of [
  ["ACE-01", "/login", "Entrar na sua conta"],
  ["ACE-02", "/cadastro/candidato", "E-mail"],
  ["ACE-03", "/cadastro/empresa", "E-mail"],
  ["ACE-04", "/", "Vagas em Itajaí"],
] as const) {
  test(`${id} ${rota} não tem falhas graves de acessibilidade (WCAG A/AA)`, async ({ page }, testInfo) => {
    await page.goto(rota);
    await page.getByText(pronto).first().waitFor();
    await page.waitForLoadState("networkidle");
    const resultado = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .exclude(`#${idDataHora}`)
      .analyze();
    await testInfo.attach("axe.json", { body: JSON.stringify(resultado.violations, null, 2), contentType: "application/json" });
    const resumo = resultado.violations.map((violacao) => ({ regra: violacao.id, impacto: violacao.impact, elementos: violacao.nodes.length, descricao: violacao.help }));
    if (resumo.length) console.table(resumo);
    expect(resumo.filter((violacao) => violacao.impacto === "critical" || violacao.impacto === "serious")).toEqual([]);
  });
}
