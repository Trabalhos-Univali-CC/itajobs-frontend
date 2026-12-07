import { expect, test, type APIRequestContext, type TestInfo } from "@playwright/test";
import { criarCandidato, usarSessaoNoNavegador } from "../support/contas";

const repeticoes = Number(process.env.PERF_REPETICOES ?? 30);
const limiteP95 = Number(process.env.PERF_LIMITE_P95_MS ?? 2000);

type Resumo = { rota: string; requisicoes: number; erros: number; mediaMs: number; p95Ms: number; minMs: number; maxMs: number; throughputRps: number };

function percentil(valores: number[], p: number) {
  const ordenados = [...valores].sort((a, b) => a - b);
  return ordenados[Math.min(ordenados.length - 1, Math.ceil((p / 100) * ordenados.length) - 1)];
}

async function medir(request: APIRequestContext, rota: string, testInfo: TestInfo): Promise<Resumo> {
  await request.get(rota);
  const tempos: number[] = [];
  let erros = 0;
  const inicio = performance.now();
  for (let i = 0; i < repeticoes; i++) {
    const comeco = performance.now();
    const resposta = await request.get(rota);
    tempos.push(performance.now() - comeco);
    if (!resposta.ok()) erros++;
  }
  const totalSegundos = (performance.now() - inicio) / 1000;
  const arredondar = (valor: number) => Math.round(valor * 10) / 10;
  const resumo = {
    rota,
    requisicoes: repeticoes,
    erros,
    mediaMs: arredondar(tempos.reduce((soma, tempo) => soma + tempo, 0) / tempos.length),
    p95Ms: arredondar(percentil(tempos, 95)),
    minMs: arredondar(Math.min(...tempos)),
    maxMs: arredondar(Math.max(...tempos)),
    throughputRps: arredondar(repeticoes / totalSegundos),
  };
  await testInfo.attach(`tempos-${rota.replace(/\W+/g, "-")}.json`, { body: JSON.stringify({ ...resumo, temposMs: tempos.map(arredondar) }, null, 2), contentType: "application/json" });
  console.table([resumo]);
  return resumo;
}

test("PERF-01 tempo de resposta de / em uso normal", async ({}, testInfo) => {
  const candidato = await criarCandidato();
  const resumo = await medir(candidato.api, "/", testInfo);
  await candidato.api.dispose();
  expect(resumo.erros).toBe(0);
  expect(resumo.p95Ms).toBeLessThan(limiteP95);
});

for (const [id, rota] of [
  ["PERF-02", "/login"],
  ["PERF-03", "/api/vaga?status=aberta&pagina=1"],
  ["PERF-04", "/api/cep/88301001"],
] as const) {
  test(`${id} tempo de resposta de ${rota} em uso normal`, async ({ request }, testInfo) => {
    const resumo = await medir(request, rota, testInfo);
    expect(resumo.erros).toBe(0);
    expect(resumo.p95Ms).toBeLessThan(limiteP95);
  });
}

test("PERF-05 carregamento da página inicial no navegador", async ({ page }, testInfo) => {
  const candidato = await criarCandidato();
  await usarSessaoNoNavegador(page, candidato);
  const medicoes = [];
  for (let i = 0; i < 5; i++) {
    await page.goto("/", { waitUntil: "load" });
    await page.getByRole("heading", { name: /vagas? encontradas?$/ }).or(page.getByText("Nenhuma vaga encontrada.")).first().waitFor();
    medicoes.push(await page.evaluate(() => {
      const navegacao = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
      const pintura = performance.getEntriesByName("first-contentful-paint")[0];
      return {
        ttfbMs: Math.round(navegacao.responseStart),
        primeiraPinturaMs: Math.round(pintura?.startTime ?? 0),
        domProntoMs: Math.round(navegacao.domContentLoadedEventEnd),
        carregadoMs: Math.round(navegacao.loadEventEnd),
        vagasVisiveisMs: Math.round(performance.now()),
      };
    }));
  }
  await candidato.api.dispose();
  console.table(medicoes);
  await testInfo.attach("carregamento-home.json", { body: JSON.stringify(medicoes, null, 2), contentType: "application/json" });
  expect(percentil(medicoes.map((medicao) => medicao.vagasVisiveisMs), 95)).toBeLessThan(limiteP95 * 2);
});
