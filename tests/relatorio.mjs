import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const pasta = (caminho) => fileURLToPath(new URL(`relatorios/${caminho}`, import.meta.url));
const destinoPdf = pasta("relatorio-testes.pdf");

const tipos = {
  unitarios: "Unitários",
  integracao: "Integração",
  e2e: "E2E",
  seguranca: "Segurança",
  performance: "Performance",
};

function executar(cli, argumentos) {
  const caminho = fileURLToPath(new URL(`../node_modules/${cli}`, import.meta.url));
  return spawnSync(process.execPath, [caminho, ...argumentos], { cwd: raiz, stdio: "inherit" }).status ?? 1;
}

function lerJson(caminho) {
  return existsSync(caminho) ? JSON.parse(readFileSync(caminho, "utf8")) : null;
}

function escapar(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function resumirErro(mensagem) {
  const linha = String(mensagem ?? "").replace(/\x1b\[[0-9;]*m/g, "").split("\n").map((l) => l.trim()).find(Boolean) ?? "";
  return linha.length > 220 ? `${linha.slice(0, 220)}…` : linha;
}

const media = (valores) => (valores.length ? valores.reduce((soma, valor) => soma + valor, 0) / valores.length : 0);
const numero = (valor, casas = 1) => valor.toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });

function coletarUnitarios() {
  const dados = lerJson(pasta("dados/unitarios.json"));
  if (!dados) return null;
  const testes = dados.testResults.flatMap((arquivo) => arquivo.assertionResults.map((teste) => ({
    titulo: teste.fullName,
    passou: teste.status === "passed",
    falhou: teste.status === "failed",
    duracao: teste.duration ?? 0,
    erro: resumirErro(teste.failureMessages?.[0]),
  })));
  const cobertura = lerJson(pasta("dados/cobertura/coverage-summary.json"))?.total;
  return { testes, cobertura };
}

function coletarNavegador() {
  const dados = lerJson(pasta("dados/navegador.json"));
  if (!dados) return null;
  const testes = [];
  const percorrer = (suite) => {
    for (const spec of suite.specs ?? []) {
      for (const teste of spec.tests) {
        const resultado = teste.results.at(-1) ?? {};
        testes.push({
          tipo: teste.projectName,
          titulo: [suite.title, spec.title].filter((t) => t && !t.endsWith(".ts")).join(" › "),
          passou: teste.status === "expected" || teste.status === "flaky",
          falhou: teste.status === "unexpected",
          duracao: resultado.duration ?? 0,
          erro: resumirErro(resultado.error?.message ?? resultado.errors?.[0]?.message),
          anexos: Object.fromEntries((resultado.attachments ?? []).filter((a) => a.body && a.contentType === "application/json").map((a) => [a.name, JSON.parse(Buffer.from(a.body, "base64").toString("utf8"))])),
        });
      }
    }
    for (const filha of suite.suites ?? []) percorrer(filha);
  };
  for (const suite of dados.suites) percorrer(suite);
  return testes;
}

function tabela(cabecalho, linhas) {
  if (!linhas.length) return "<p class=\"vazio\">Não executado.</p>";
  return `<table><thead><tr>${cabecalho.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${linhas.map((l) => `<tr>${l.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}

function montarHtml(unitarios, navegador) {
  const todos = [
    ...(unitarios?.testes ?? []).map((t) => ({ ...t, tipo: "unitarios" })),
    ...(navegador ?? []),
  ];
  const porTipo = Object.entries(tipos).map(([tipo, nome]) => {
    const grupo = todos.filter((t) => t.tipo === tipo);
    const duracao = media(grupo.map((t) => t.duracao));
    return [nome, grupo.length, grupo.filter((t) => t.passou).length, grupo.filter((t) => t.falhou).length, grupo.length - grupo.filter((t) => t.passou || t.falhou).length, duracao < 1000 ? `${numero(duracao)} ms` : `${numero(duracao / 1000)} s`];
  }).filter((linha) => linha[1] > 0);

  const total = todos.length;
  const passaram = todos.filter((t) => t.passou).length;
  const falharam = todos.filter((t) => t.falhou).length;
  const cobertura = unitarios?.cobertura;
  const metricas = cobertura ? [["Instruções", cobertura.statements.pct], ["Desvios (if/else)", cobertura.branches.pct], ["Funções", cobertura.functions.pct], ["Linhas", cobertura.lines.pct]] : [];
  const mediaCobertura = media(metricas.map(([, pct]) => pct));

  const performance = (navegador ?? []).filter((t) => t.tipo === "performance");
  const rotas = performance.flatMap((t) => Object.entries(t.anexos).filter(([nome]) => nome.startsWith("tempos-")).map(([, r]) => [escapar(r.rota), `${numero(r.mediaMs)} ms`, `${numero(r.p95Ms)} ms`, `${numero(r.throughputRps)} req/s`, r.erros]));
  const carregamento = performance.flatMap((t) => t.anexos["carregamento-home.json"] ?? []);
  const linhasCarregamento = carregamento.length ? [["Primeiro byte (TTFB)", "ttfbMs"], ["Primeira pintura", "primeiraPinturaMs"], ["Página pronta (DOM)", "domProntoMs"], ["Vagas visíveis", "vagasVisiveisMs"]].map(([nome, campo]) => [nome, `${numero(media(carregamento.map((m) => m[campo])), 0)} ms`]) : [];

  const falhas = todos.filter((t) => t.falhou).map((t) => [tipos[t.tipo], escapar(t.titulo), escapar(t.erro)]);
  const agora = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "medium" });

  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><style>
    body { font: 12px/1.45 "Segoe UI", Roboto, Arial, sans-serif; color: #1a1a2e; margin: 0; }
    h1 { font-size: 22px; margin: 0; color: #2d1a6e; }
    h2 { font-size: 15px; margin: 22px 0 8px; color: #2d1a6e; border-bottom: 2px solid #e8e4f5; padding-bottom: 4px; }
    .sub { color: #666; margin: 2px 0 16px; }
    .cartoes { display: flex; gap: 10px; }
    .cartao { flex: 1; border: 1px solid #e3e3ee; border-radius: 8px; padding: 10px 12px; }
    .cartao b { display: block; font-size: 24px; }
    .ok b { color: #157347; } .erro b { color: #b02a37; }
    table { width: 100%; border-collapse: collapse; }
    th, td { text-align: left; padding: 5px 8px; border-bottom: 1px solid #eee; vertical-align: top; }
    th { background: #f4f2fb; font-weight: 600; }
    .barra { background: #eee; border-radius: 4px; height: 8px; width: 160px; display: inline-block; vertical-align: middle; margin-right: 8px; }
    .barra span { display: block; height: 100%; border-radius: 4px; background: #2d1a6e; }
    .vazio { color: #888; font-style: italic; }
    .nota { color: #666; font-size: 11px; margin-top: 6px; }
  </style></head><body>
    <h1>Relatório de testes · ItaJobs (front-end)</h1>
    <p class="sub">Gerado em ${agora}</p>

    <div class="cartoes">
      <div class="cartao"><span>Testes executados</span><b>${total}</b></div>
      <div class="cartao ok"><span>Passaram</span><b>${passaram}</b></div>
      <div class="cartao erro"><span>Falharam</span><b>${falharam}</b></div>
      <div class="cartao"><span>Cobertura média</span><b>${cobertura ? `${numero(mediaCobertura)}%` : "—"}</b></div>
    </div>

    <h2>Resultado por tipo de teste</h2>
    ${tabela(["Tipo", "Testes", "Passaram", "Falharam", "Não executados", "Tempo médio por teste"], porTipo)}

    <h2>Cobertura dos testes unitários</h2>
    ${tabela(["Métrica", "Cobertura"], metricas.map(([nome, pct]) => [nome, `<span class="barra"><span style="width:${pct}%"></span></span>${numero(pct)}%`]))}
    <p class="nota">Mínimo exigido: 60% nas regras de negócio do front.</p>

    <h2>Performance · tempo de resposta (uso normal)</h2>
    ${tabela(["Rota", "Média", "p95", "Throughput", "Erros"], rotas)}
    ${linhasCarregamento.length ? `<h2>Performance · carregamento da página inicial (média de ${carregamento.length} acessos)</h2>${tabela(["Etapa", "Média"], linhasCarregamento)}` : ""}

    <h2>Falhas</h2>
    ${falhas.length ? tabela(["Tipo", "Teste", "Motivo"], falhas) : "<p>Nenhum teste falhou.</p>"}
  </body></html>`;
}

const argumentos = process.argv.slice(2);
rmSync(pasta("dados"), { recursive: true, force: true });

const statusUnitarios = executar("vitest/vitest.mjs", ["run", "--coverage", "--config", "tests/vitest.config.mts"]);
const statusNavegador = executar("@playwright/test/cli.js", ["test", "--config", "tests/playwright.config.ts", ...argumentos]);

const navegador = await chromium.launch({ channel: process.platform === "win32" ? "msedge" : undefined });
const pagina = await navegador.newPage();
await pagina.setContent(montarHtml(coletarUnitarios(), coletarNavegador()), { waitUntil: "load" });
await pagina.pdf({ path: destinoPdf, format: "A4", printBackground: true, margin: { top: "16mm", bottom: "16mm", left: "14mm", right: "14mm" } });
await navegador.close();

console.log(`\nPDF gerado em ${destinoPdf}`);
process.exit(statusUnitarios || statusNavegador ? 1 : 0);
