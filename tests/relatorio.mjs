import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { basename, relative } from "node:path";
import { type as sistema } from "node:os";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const raiz = fileURLToPath(new URL("..", import.meta.url));
const pasta = (caminho) => fileURLToPath(new URL(`relatorios/${caminho}`, import.meta.url));
const destinoPdf = pasta("relatorio-testes.pdf");
const limiteP95 = Number(process.env.PERF_LIMITE_P95_MS ?? 2000);
const fuso = "America/Sao_Paulo";

const cor = {
  escuro: "#0b2b1c",
  texto: "#15231b",
  suave: "#5b6b62",
  linha: "#e1e9e4",
  fundo: "#f3f8f5",
  serie: "#16a34a",
  forte: "#166534",
  clara: "#22c55e",
  erro: "#b42318",
};

const tipos = {
  unitarios: { nome: "Unitários", ferramenta: "Vitest + jsdom + V8 (cobertura)" },
  integracao: { nome: "Integração", ferramenta: "Playwright contra a API do front e o back" },
  e2e: { nome: "E2E", ferramenta: "Playwright no navegador" },
  seguranca: { nome: "Segurança", ferramenta: "Playwright (navegador e HTTP)" },
  performance: { nome: "Performance", ferramenta: "Playwright, requisições em sequência" },
};

const arquivosUnitarios = {
  "documentos.test.ts": "Validação de CPF e CNPJ: válidos, dígito errado, todos iguais e tamanhos no limite.",
  "formatacao.test.ts": "Máscara de telefone, separação de requisitos em tópicos e remoção de acentos da busca.",
  "redirecionamento.test.ts": "Para onde o usuário vai depois do login e se o login bloqueia o envio para sites externos.",
  "opcoes.test.ts": "Texto do salário, data de vencimento da vaga e situações de candidatura.",
  "api.test.ts": "Cliente HTTP do front: erros da API, falha de rede, backend fora do ar e sessão expirada.",
  "buscaVagas.test.ts": "Busca com vários filtros: junta resultados, ordena, remove repetidas e pagina.",
  "useVagaVencida.test.ts": "Fecha a vaga quando o prazo vence com a página aberta.",
  "rascunhoEmpresa.test.ts": "Detecta alterações no perfil da empresa antes de salvar.",
  "rascunhoEmpresaPersistencia.test.ts": "Guarda e recupera o rascunho da empresa no navegador.",
};

// ---------- execução ----------

function executar(cli, argumentos) {
  const caminho = fileURLToPath(new URL(`../node_modules/${cli}`, import.meta.url));
  return spawnSync(process.execPath, [caminho, ...argumentos], { cwd: raiz, stdio: "inherit" }).status ?? 1;
}

// ---------- coleta ----------

function lerJson(caminho) {
  return existsSync(caminho) ? JSON.parse(readFileSync(caminho, "utf8")) : null;
}

function resumirErro(mensagem) {
  const linha = String(mensagem ?? "").replace(/\x1b\[[0-9;]*m/g, "").split("\n").map((l) => l.trim()).find(Boolean) ?? "";
  return linha.length > 220 ? `${linha.slice(0, 220)}…` : linha;
}

function coletarUnitarios() {
  const dados = lerJson(pasta("dados/unitarios.json"));
  if (!dados) return null;
  const arquivos = dados.testResults
    .map((arquivo) => ({
      arquivo: basename(arquivo.name),
      testes: arquivo.assertionResults.map((teste) => ({
        tipo: "unitarios",
        grupo: teste.ancestorTitles.join(" › "),
        titulo: teste.title.replace(/:\s*$/, ': ""'),
        situacao: teste.status === "passed" ? "passou" : teste.status === "failed" ? "falhou" : "pulou",
        duracao: teste.duration ?? 0,
        erro: resumirErro(teste.failureMessages?.[0]),
      })),
    }))
    .sort((a, b) => a.arquivo.localeCompare(b.arquivo));

  const resumo = lerJson(pasta("dados/cobertura/coverage-summary.json"));
  const cobertura = resumo && {
    total: resumo.total,
    arquivos: Object.entries(resumo)
      .filter(([nome]) => nome !== "total")
      .map(([nome, valores]) => ({ nome: relative(fileURLToPath(new URL("../src", import.meta.url)), nome).replaceAll("\\", "/"), ...valores }))
      .sort((a, b) => b.lines.pct - a.lines.pct),
  };
  return { inicio: dados.startTime, arquivos, cobertura };
}

function coletarNavegador() {
  const dados = lerJson(pasta("dados/navegador.json"));
  if (!dados) return [];
  const testes = [];
  const percorrer = (suite, grupos) => {
    for (const spec of suite.specs ?? []) {
      for (const teste of spec.tests) {
        const resultado = teste.results.at(-1) ?? {};
        const anexos = resultado.attachments ?? [];
        const [, id = "", cenario = spec.title] = spec.title.match(/^([A-Z]+-\d+)\s+(.+)$/) ?? [];
        testes.push({
          tipo: teste.projectName,
          grupo: grupos.join(" › "),
          id,
          titulo: cenario.charAt(0).toUpperCase() + cenario.slice(1),
          situacao: teste.status === "expected" || teste.status === "flaky" ? "passou" : teste.status === "unexpected" ? "falhou" : "pulou",
          duracao: resultado.duration ?? 0,
          inicio: resultado.startTime ? Date.parse(resultado.startTime) : null,
          erro: resumirErro(resultado.error?.message ?? resultado.errors?.[0]?.message),
          prints: anexos.filter((a) => a.contentType?.startsWith("image/")).length,
          video: anexos.some((a) => a.contentType?.startsWith("video/")),
          anexos: Object.fromEntries(anexos.filter((a) => a.body && a.contentType === "application/json").map((a) => [a.name, JSON.parse(Buffer.from(a.body, "base64").toString("utf8"))])),
        });
      }
    }
    for (const filha of suite.suites ?? []) percorrer(filha, [...grupos, filha.title]);
  };
  for (const arquivo of dados.suites) percorrer(arquivo, []);
  return testes;
}

// ---------- formatação ----------

const escapar = (texto) => String(texto ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const media = (valores) => (valores.length ? valores.reduce((soma, valor) => soma + valor, 0) / valores.length : 0);
const numero = (valor, casas = 1) => Number(valor).toLocaleString("pt-BR", { minimumFractionDigits: casas, maximumFractionDigits: casas });
const ms = (valor) => (valor < 1 ? "< 1 ms" : valor < 1000 ? `${numero(valor, 0)} ms` : `${numero(valor / 1000)} s`);
const pct = (valor) => `${numero(valor)}%`;
const dataHora = (instante) => (instante ? new Date(instante).toLocaleString("pt-BR", { timeZone: fuso, dateStyle: "short", timeStyle: "medium" }).replace(",", "") : null);
const contar = (testes) => ({ total: testes.length, passou: testes.filter((t) => t.situacao === "passou").length, falhou: testes.filter((t) => t.situacao === "falhou").length });
const selo = (situacao) => ({ passou: '<span class="selo ok">Passou</span>', falhou: '<span class="selo erro">Falhou</span>', pulou: '<span class="selo pulou">Não executado</span>' })[situacao];

function tabela(cabecalho, linhas, classe = "") {
  return `<table class="${classe}"><thead><tr>${cabecalho.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${linhas.join("")}</tbody></table>`;
}

function linhaTeste(celulas, teste) {
  const erro = teste.situacao === "falhou" && teste.erro ? `<tr class="motivo"><td colspan="${celulas.length + 2}">Motivo: ${escapar(teste.erro)}</td></tr>` : "";
  return `<tr>${celulas.map((c) => `<td>${c}</td>`).join("")}<td class="num">${ms(teste.duracao)}</td><td>${selo(teste.situacao)}</td></tr>${erro}`;
}

function subtitulo(titulo, testes, extra = "") {
  const { total, passou } = contar(testes);
  return `<h3><span>${escapar(titulo)}</span><small>${passou} de ${total} passaram${extra}</small></h3>`;
}

// ---------- gráficos (SVG estático; o PDF não tem hover, então cada barra leva o valor) ----------

function escalaEixo(maximo) {
  if (maximo <= 0) return [0, 1];
  const bruto = maximo / 5;
  const ordem = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].find((p) => p * ordem >= bruto) * ordem;
  return Array.from({ length: Math.ceil(maximo / passo) + 1 }, (_, i) => i * passo);
}

function barra(x, y, largura, altura, preenchimento) {
  if (largura <= 0) return "";
  const r = Math.min(4, largura, altura / 2);
  return `<path d="M${x} ${y}H${x + largura - r}A${r} ${r} 0 0 1 ${x + largura} ${y + r}V${y + altura - r}A${r} ${r} 0 0 1 ${x + largura - r} ${y + altura}H${x}Z" fill="${preenchimento}"/>`;
}

const texto = (x, y, conteudo, atributos = "") => `<text x="${x}" y="${y}" ${atributos}>${escapar(conteudo)}</text>`;

function graficoBarras(itens, { marcas, referencia, larguraRotulo = 200, reservaValor = 70, formatarEixo = (v) => numero(v, 0) } = {}) {
  const largura = 680;
  const alturaLinha = 26;
  const espessura = 16;
  const topo = referencia ? 24 : 8;
  const x0 = larguraRotulo + 10;
  const x1 = largura - reservaValor;
  const eixo = marcas ?? escalaEixo(Math.max(...itens.map((i) => i.valor)));
  const x = (v) => x0 + (v / eixo.at(-1)) * (x1 - x0);
  const fundoPlot = topo + itens.length * alturaLinha;
  const altura = fundoPlot + 22;

  const grade = eixo.map((t) => `<line x1="${x(t)}" x2="${x(t)}" y1="${topo}" y2="${fundoPlot}" stroke="${cor.linha}"/>${texto(x(t), fundoPlot + 15, formatarEixo(t), 'text-anchor="middle" class="eixo"')}`).join("");
  const linhas = itens.map((item, i) => {
    const y = topo + i * alturaLinha + (alturaLinha - espessura) / 2;
    return `${texto(x0 - 10, y + espessura / 2 + 4, item.rotulo, `text-anchor="end" class="${item.destaque ? "rotulo forte" : "rotulo"}"`)}${barra(x0, y, x(item.valor) - x0, espessura, item.cor ?? cor.serie)}${texto(x(item.valor) + 6, y + espessura / 2 + 4, item.texto, 'class="valor"')}`;
  }).join("");
  const linhaReferencia = referencia
    ? `<line x1="${x(referencia.valor)}" x2="${x(referencia.valor)}" y1="${topo - 6}" y2="${fundoPlot}" stroke="${cor.texto}" stroke-width="1.25"/>${texto(x(referencia.valor) + 4, topo - 10, referencia.rotulo, 'class="eixo"')}`
    : "";
  return `<svg viewBox="0 0 ${largura} ${altura}" width="100%" role="img">${grade}<line x1="${x0}" x2="${x0}" y1="${topo}" y2="${fundoPlot}" stroke="#b9c6be"/>${linhas}${linhaReferencia}</svg>`;
}

function graficoDuplo(itens, legendas, { larguraRotulo = 200 } = {}) {
  const largura = 680;
  const espessura = 11;
  const alturaLinha = espessura * 2 + 2 + 14;
  const topo = 28;
  const x0 = larguraRotulo + 10;
  const x1 = largura - 70;
  const eixo = escalaEixo(Math.max(...itens.flatMap((i) => [i.a, i.b])));
  const x = (v) => x0 + (v / eixo.at(-1)) * (x1 - x0);
  const fundoPlot = topo + itens.length * alturaLinha;
  const cores = [cor.clara, cor.forte];

  const legenda = legendas.map((nome, i) => `<rect x="${largura - 170 + i * 85}" y="4" width="10" height="10" rx="2" fill="${cores[i]}"/>${texto(largura - 155 + i * 85, 13, nome, 'class="eixo"')}`).join("");
  const grade = eixo.map((t) => `<line x1="${x(t)}" x2="${x(t)}" y1="${topo}" y2="${fundoPlot}" stroke="${cor.linha}"/>${texto(x(t), fundoPlot + 15, numero(t, 0), 'text-anchor="middle" class="eixo"')}`).join("");
  const linhas = itens.map((item, i) => {
    const y = topo + i * alturaLinha + 7;
    return `${texto(x0 - 10, y + espessura + 5, item.rotulo, 'text-anchor="end" class="rotulo"')}${[item.a, item.b].map((v, j) => `${barra(x0, y + j * (espessura + 2), x(v) - x0, espessura, cores[j])}${texto(x(v) + 6, y + j * (espessura + 2) + espessura - 1, ms(v), 'class="valor"')}`).join("")}`;
  }).join("");
  return `<svg viewBox="0 0 ${largura} ${fundoPlot + 22}" width="100%" role="img">${legenda}${grade}<line x1="${x0}" x2="${x0}" y1="${topo}" y2="${fundoPlot}" stroke="#b9c6be"/>${linhas}</svg>`;
}

function graficoSequencia(titulo, valores) {
  const largura = 330;
  const altura = 166;
  const esquerda = 38;
  const direita = largura - 12;
  const topo = 42;
  const base = altura - 24;
  const eixo = escalaEixo(Math.max(...valores));
  const x = (i) => esquerda + (valores.length > 1 ? (i / (valores.length - 1)) * (direita - esquerda) : 0);
  const y = (v) => base - (v / eixo.at(-1)) * (base - topo);
  const pontos = valores.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const mediaValores = media(valores);
  const indiceMaximo = valores.indexOf(Math.max(...valores));
  const grade = eixo.filter((_, i) => i % Math.ceil(eixo.length / 4) === 0 || i === eixo.length - 1).map((t) => `<line x1="${esquerda}" x2="${direita}" y1="${y(t)}" y2="${y(t)}" stroke="${cor.linha}"/>${texto(esquerda - 6, y(t) + 3, numero(t, 0), 'text-anchor="end" class="eixo"')}`).join("");
  return `<svg viewBox="0 0 ${largura} ${altura}" width="100%" role="img">
    ${texto(0, 12, titulo, 'class="rotulo forte"')}
    ${texto(0, 27, `média ${ms(mediaValores)} (linha escura) · máx. ${ms(valores[indiceMaximo])} (ponto)`, 'class="eixo"')}
    ${grade}
    <polygon points="${x(0)},${base} ${pontos} ${x(valores.length - 1)},${base}" fill="${cor.serie}" opacity="0.1"/>
    <polyline points="${pontos}" fill="none" stroke="${cor.serie}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    <line x1="${esquerda}" x2="${direita}" y1="${y(mediaValores)}" y2="${y(mediaValores)}" stroke="${cor.texto}" stroke-width="1"/>
    <circle cx="${x(indiceMaximo)}" cy="${y(valores[indiceMaximo])}" r="4" fill="${cor.serie}" stroke="#fff" stroke-width="2"/>
    <line x1="${esquerda}" x2="${direita}" y1="${base}" y2="${base}" stroke="#b9c6be"/>
    ${texto(esquerda, base + 15, "1ª", 'text-anchor="middle" class="eixo"')}
    ${texto(direita, base + 15, `${valores.length}ª requisição`, 'text-anchor="end" class="eixo"')}
  </svg>`;
}

// ---------- seções ----------

function secao(numeroSecao, titulo, conteudo) {
  return `<section class="secao"><h2><span class="numero">${numeroSecao}</span>${titulo}</h2>${conteudo}</section>`;
}

const naoExecutado = (comando) => `<p class="aviso">Não executado nesta rodada. Rode <code>${comando}</code> com o backend no ar para incluir esta parte.</p>`;

function montarHtml(unitarios, navegador) {
  const testesUnitarios = unitarios?.arquivos.flatMap((a) => a.testes) ?? [];
  const porTipo = { unitarios: testesUnitarios };
  for (const tipo of Object.keys(tipos).slice(1)) porTipo[tipo] = navegador.filter((t) => t.tipo === tipo);
  const todos = Object.values(porTipo).flat();
  const geral = contar(todos);
  const cobertura = unitarios?.cobertura;
  const coberturaLinhas = cobertura?.total.lines.pct;

  const rotas = porTipo.performance.flatMap((t) => Object.entries(t.anexos).filter(([nome]) => nome.startsWith("tempos-")).map(([, r]) => ({ ...r, id: t.id })));
  const carregamento = porTipo.performance.flatMap((t) => t.anexos["carregamento-home.json"] ?? []);
  const piorRota = rotas.reduce((pior, r) => (!pior || r.p95Ms > pior.p95Ms ? r : pior), null);
  const requisicoes = rotas.reduce((soma, r) => soma + r.requisicoes, 0);
  const errosPerf = rotas.reduce((soma, r) => soma + r.erros, 0);
  const inicioTipo = (tipo) => (tipo === "unitarios" ? unitarios?.inicio : Math.min(...porTipo[tipo].map((t) => t.inicio ?? Infinity)));
  const ausentes = Object.entries(tipos).filter(([tipo]) => !porTipo[tipo].length).map(([, t]) => t.nome);
  const agora = dataHora(Date.now());
  const ambiente = `${sistema() === "Windows_NT" ? "Windows" : sistema()} · Node ${process.version}`;

  // capa
  const kpis = [
    [`${geral.passou}/${geral.total}`, "testes passaram"],
    [coberturaLinhas != null ? pct(coberturaLinhas) : "—", "cobertura das regras de negócio (linhas)"],
    [piorRota ? ms(piorRota.p95Ms) : "—", piorRota ? `pior p95 entre ${rotas.length} rotas medidas` : "performance não executada"],
    [requisicoes ? pct((errosPerf / requisicoes) * 100).replace(",0%", "%") : "—", "de erros nas medições de performance"],
  ];
  const capa = `<section class="capa">
    <div class="capa-topo">
      <p class="sobre">ENGENHARIA DE SOFTWARE II · FRONT-END</p>
      <h1>ItaJobs</h1>
      <p class="titulo">Resultado dos testes<br>do front-end</p>
      <p class="pilha">Next.js 16 e React 19 · Vitest e Playwright · ${escapar(ambiente)}</p>
      <div class="kpis">${kpis.map(([valor, rotulo]) => `<div><b>${valor}</b><span>${rotulo}</span></div>`).join("")}</div>
    </div>
    <div class="capa-datas">${Object.entries(tipos).map(([tipo, { nome }]) => `<p><span>${nome.toUpperCase()}</span>${dataHora(Number.isFinite(inicioTipo(tipo)) ? inicioTipo(tipo) : null) ?? "não executado nesta rodada"}</p>`).join("")}
      <p><span>RELATÓRIO</span>gerado em ${agora}</p>
    </div>
  </section>`;

  // resumo
  const destaques = {
    unitarios: coberturaLinhas != null ? `Cobertura de ${pct(coberturaLinhas)} das linhas nas regras de negócio` : "",
    integracao: "Front ↔ back e serviço ↔ serviço (ViaCEP)",
    e2e: `${porTipo.e2e.length} fluxos completos, com prints e vídeo`,
    seguranca: "Controle de acesso, sessão, SQL injection e XSS",
    performance: piorRota ? `Pior p95: ${ms(piorRota.p95Ms)} em ${escapar(piorRota.rota)}` : "",
  };
  const cartoes = Object.entries(tipos).map(([tipo, { nome }]) => {
    const c = contar(porTipo[tipo]);
    return `<div class="cartao${c.falhou ? " ruim" : ""}"><b>${c.total ? `${c.passou}/${c.total}` : "—"}</b><span>${nome}</span></div>`;
  }).join("");
  const linhasResumo = Object.entries(tipos).map(([tipo, { nome, ferramenta }]) => {
    const c = contar(porTipo[tipo]);
    return `<tr><td><b>${nome}</b></td><td>${ferramenta}</td><td class="num">${c.total || "—"}</td><td class="num">${c.total ? c.passou : "—"}</td><td class="num">${c.total ? c.falhou : "—"}</td><td>${c.total ? destaques[tipo] : "Não executado nesta rodada"}</td></tr>`;
  });
  const executados = Object.entries(tipos).filter(([tipo]) => porTipo[tipo].length);
  const conclusao = [
    `${geral.passou} de ${geral.total} testes passaram${geral.falhou ? `; ${geral.falhou} falharam (ver a lista na Análise)` : ""}.`,
    coberturaLinhas != null ? `A cobertura das regras de negócio do front é de <b>${pct(coberturaLinhas)}</b> das linhas, ${coberturaLinhas >= 60 ? "acima" : "abaixo"} do mínimo de 60%.` : "",
    piorRota ? `Nas medições de performance, o pior p95 foi de ${ms(piorRota.p95Ms)} (${escapar(piorRota.rota)}), ${piorRota.p95Ms <= limiteP95 ? "dentro" : "acima"} do limite de ${ms(limiteP95)} do teste e do RNF02 (até 5 s).` : "",
    ausentes.length ? `Não executados nesta rodada: ${ausentes.join(", ")}.` : "",
  ].filter(Boolean).join(" ");
  const resumo = secao("", "Resumo", `
    <div class="cartoes">${cartoes}</div>
    ${tabela(["Tipo de teste", "Ferramenta", "Casos", "Passaram", "Falharam", "Destaque"], linhasResumo)}
    ${executados.length ? `<p class="legenda-grafico">Testes por suíte</p>${graficoBarras(executados.map(([tipo, { nome }]) => { const c = contar(porTipo[tipo]); return { rotulo: nome, valor: c.total, texto: `${c.passou} de ${c.total} passaram` }; }).sort((a, b) => b.valor - a.valor), { larguraRotulo: 120, reservaValor: 120 })}` : ""}
    <div class="caixa destaque"><b>Conclusão:</b> ${conclusao}</div>
    <div class="caixa"><b>Como reproduzir</b> (na pasta <code>itajobs-frontend</code>, com o backend no ar): <code>npm install</code> e <code>npm run test:relatorio</code>. Para montar o PDF de novo sem rodar os testes: <code>npm run test:relatorio -- --so-relatorio</code>.</div>`).replace('<section class="secao"><h2><span class="numero"></span>', '<section class="secao"><h2>');

  // 01 unitários
  const graficoCobertura = cobertura
    ? graficoBarras([
        { rotulo: "Total (regras de negócio)", valor: cobertura.total.lines.pct, texto: pct(cobertura.total.lines.pct), cor: cor.forte, destaque: true },
        ...cobertura.arquivos.map((a) => ({ rotulo: a.nome, valor: a.lines.pct, texto: pct(a.lines.pct) })),
      ], { marcas: [0, 20, 40, 60, 80, 100], referencia: { valor: 60, rotulo: "mínimo: 60%" }, larguraRotulo: 230 })
    : "";
  const metricas = cobertura ? [["Linhas", "lines"], ["Instruções", "statements"], ["Desvios (if/else)", "branches"], ["Funções", "functions"]].map(([nome, campo]) => `<tr><td>${nome}</td><td class="num">${cobertura.total[campo].covered} de ${cobertura.total[campo].total}</td><td class="num"><b>${pct(cobertura.total[campo].pct)}</b></td></tr>`) : [];
  const menorCobertura = cobertura?.arquivos.at(-1);
  const tabelasUnitarios = (unitarios?.arquivos ?? []).map(({ arquivo, testes }) => `
    <div class="bloco">${subtitulo(arquivo, testes)}
    ${arquivosUnitarios[arquivo] ? `<p class="descricao">${arquivosUnitarios[arquivo]}</p>` : ""}
    ${tabela(["Teste", "Tempo", "Resultado"], testes.map((t) => linhaTeste([`${t.grupo ? `<b>${escapar(t.grupo)}</b> › ` : ""}${escapar(t.titulo)}`], t)), "testes")}</div>`).join("");
  const secaoUnitarios = secao("01", "Testes unitários", unitarios ? `
    <p>Testam as funções com regras de negócio do front isoladamente, sem navegador e sem backend: validação de documentos, cliente HTTP, redirecionamento após o login, busca de vagas e rascunho do perfil da empresa. O <code>fetch</code>, o relógio e o armazenamento do navegador são simulados, então a suíte roda em segundos. Execução: ${dataHora(unitarios.inicio)}.</p>
    ${cobertura ? `<h3><span>Cobertura das regras de negócio</span><small>arquivos listados em tests/vitest.config.mts</small></h3>
    <p class="legenda-grafico">Cobertura de linhas por arquivo; a barra escura é o total</p>${graficoCobertura}
    ${tabela(["Métrica", "Cobertos", "Cobertura"], metricas, "estreita")}
    <div class="caixa">O mínimo de 60% em cada métrica é uma trava: abaixo disso o comando falha. ${menorCobertura ? `O arquivo com menor cobertura é <code>${escapar(menorCobertura.nome)}</code> (${pct(menorCobertura.lines.pct)} das linhas). ` : ""}Telas e componentes visuais ficam fora da conta: são exercitados pelos testes E2E e de segurança no navegador.</div>` : ""}
    ${tabelasUnitarios}` : naoExecutado("npm run test:cobertura"));

  // 02 integração
  const porGrupo = (testes) => Object.entries(Object.groupBy(testes, (t) => t.grupo || "Outros"));
  const secaoIntegracao = secao("02", "Testes de integração", porTipo.integracao.length ? `
    <p>O Playwright chama as rotas de API do próprio front (Next.js), que conversam com o backend e o banco de verdade. Também cobre a integração serviço ↔ serviço com o ViaCEP. Execução: ${dataHora(inicioTipo("integracao"))}.</p>
    ${porGrupo(porTipo.integracao).map(([grupo, testes]) => `<div class="bloco">${subtitulo(grupo, testes)}${tabela(["ID", "Cenário", "Tempo", "Resultado"], testes.map((t) => linhaTeste([`<b>${t.id}</b>`, escapar(t.titulo)], t)), "testes com-id")}</div>`).join("")}` : naoExecutado("npm run test:integracao"));

  // 03 e2e
  const secaoE2e = secao("03", "Testes de ponta a ponta (E2E)", porTipo.e2e.length ? `
    <p>Fluxos completos no navegador, como uma pessoa usaria o site: login com os erros de formulário, publicação de vaga pela empresa e candidatura. Cada teste grava um print e um vídeo, com data e hora no canto da tela, em <code>tests/relatorios/evidencias/</code>. Execução: ${dataHora(inicioTipo("e2e"))}.</p>
    <div class="bloco">${subtitulo("Fluxos", porTipo.e2e)}${tabela(["ID", "Fluxo", "Evidências", "Tempo", "Resultado"], porTipo.e2e.map((t) => linhaTeste([`<b>${t.id}</b>`, escapar(t.titulo), [t.prints ? `${t.prints} print${t.prints > 1 ? "s" : ""}` : "", t.video ? "vídeo" : ""].filter(Boolean).join(" + ") || "—"], t)), "testes com-id")}</div>` : naoExecutado("npm run test:e2e"));

  // 04 segurança
  const secaoSeguranca = secao("04", "Testes de segurança", porTipo.seguranca.length ? `
    <p>Cobrem as exigências da entrega: controle de acesso entre visitante, candidato e empresa, proteção do token da sessão, SQL injection no login e na busca, e XSS salvo em uma vaga. Execução: ${dataHora(inicioTipo("seguranca"))}.</p>
    <div class="bloco">${subtitulo("Cenários", porTipo.seguranca)}${tabela(["ID", "Exigência", "Cenário", "Tempo", "Resultado"], porTipo.seguranca.map((t) => linhaTeste([`<b>${t.id}</b>`, escapar(t.grupo), escapar(t.titulo)], t)), "testes com-id")}</div>
    <div class="caixa">Fora deste relatório: a saída do <code>npm audit</code> e a varredura do OWASP ZAP em <code>http://localhost:3000</code>.</div>` : naoExecutado("npm run test:seguranca"));

  // 05 performance
  const rotulosCarregamento = [["Primeiro byte (TTFB)", "ttfbMs"], ["Primeira pintura", "primeiraPinturaMs"], ["Página pronta (DOM)", "domProntoMs"], ["Vagas visíveis", "vagasVisiveisMs"]];
  const etapas = carregamento.length ? rotulosCarregamento.map(([rotulo, campo]) => ({ rotulo, valor: media(carregamento.map((m) => m[campo] ?? 0)) })) : [];
  const repeticoes = rotas[0]?.requisicoes;
  const secaoPerformance = secao("05", "Teste de desempenho", porTipo.performance.length ? `
    <p>Cada rota recebe ${repeticoes ?? "várias"} requisições seguidas, uma depois da outra, como no uso normal de uma pessoa. O teste calcula média, p95 e vazão e falha se o p95 passar de ${ms(limiteP95)}. Carga com muitos usuários ao mesmo tempo é feita no relatório do back-end. Execução: ${dataHora(inicioTipo("performance"))}.</p>
    ${rotas.length ? `<div class="cartoes">
      <div class="cartao"><b>${rotas.length}</b><span>rotas medidas</span></div>
      <div class="cartao"><b>${requisicoes}</b><span>requisições</span></div>
      <div class="cartao"><b>${ms(piorRota.p95Ms)}</b><span>pior p95</span></div>
      <div class="cartao${errosPerf ? " ruim" : ""}"><b>${errosPerf}</b><span>erros</span></div>
    </div>
    ${tabela(["ID", "Rota", "Média", "p95", "Mín.", "Máx.", "Vazão", "Erros"], rotas.map((r) => `<tr><td><b>${r.id}</b></td><td><code>${escapar(r.rota)}</code></td><td class="num">${ms(r.mediaMs)}</td><td class="num"><b>${ms(r.p95Ms)}</b></td><td class="num">${ms(r.minMs)}</td><td class="num">${ms(r.maxMs)}</td><td class="num">${numero(r.throughputRps)} req/s</td><td class="num">${r.erros}</td></tr>`))}
    <p class="legenda-grafico">Tempo médio e p95 por rota (ms)</p>
    ${graficoDuplo(rotas.map((r) => ({ rotulo: r.rota, a: r.mediaMs, b: r.p95Ms })), ["Média", "p95"], { larguraRotulo: 150 })}
    ${rotas.some((r) => r.temposMs?.length) ? `<p class="legenda-grafico">Tempo de cada requisição, na ordem em que foi feita (ms)</p><div class="multiplos">${rotas.filter((r) => r.temposMs?.length).map((r) => `<div>${graficoSequencia(r.rota, r.temposMs)}</div>`).join("")}</div>` : ""}` : ""}
    ${etapas.length ? `<h3><span>Carregamento da página inicial no navegador</span><small>média de ${carregamento.length} acessos</small></h3>${graficoBarras(etapas.map((e) => ({ rotulo: e.rotulo, valor: e.valor, texto: ms(e.valor) })), { larguraRotulo: 150 })}` : ""}
    ${porTipo.performance.some((t) => t.situacao !== "passou") ? `<div class="bloco">${subtitulo("Situação dos testes", porTipo.performance)}${tabela(["ID", "Cenário", "Tempo", "Resultado"], porTipo.performance.map((t) => linhaTeste([`<b>${t.id}</b>`, escapar(t.titulo)], t)), "testes com-id")}</div>` : ""}` : naoExecutado("npm run test:performance"));

  // análise
  const falhas = todos.filter((t) => t.situacao === "falhou");
  const itensAnalise = [
    `<b>Resultado:</b> ${geral.passou} de ${geral.total} testes passaram${geral.falhou ? ` e ${geral.falhou} falharam; os motivos estão na tabela abaixo` : ", nenhum falhou"}.`,
    coberturaLinhas != null ? `<b>Cobertura:</b> ${pct(coberturaLinhas)} das linhas e ${pct(cobertura.total.branches.pct)} dos desvios (if/else) nas regras de negócio do front, ${coberturaLinhas >= 60 ? "acima" : "abaixo"} do mínimo de 60%.${menorCobertura ? ` O ponto mais fraco é <code>${escapar(menorCobertura.nome)}</code>, com ${pct(menorCobertura.lines.pct)}.` : ""}` : "",
    piorRota ? `<b>RNF02 (resposta em até 5 s): ${piorRota.p95Ms <= 5000 ? "atendido" : "não atendido"}.</b> A rota mais lenta foi <code>${escapar(piorRota.rota)}</code>, com p95 de ${ms(piorRota.p95Ms)}${errosPerf ? ` e ${errosPerf} erro(s)` : " e nenhum erro"}.` : "",
    etapas.length ? `<b>Carregamento:</b> a página inicial mostra as vagas em ${ms(etapas.at(-1).valor)} em média, com o primeiro byte em ${ms(etapas[0].valor)}.` : "",
    `<b>Ressalvas:</b> a performance mede requisições em sequência, não usuários simultâneos (isso está no relatório do back-end). Front, back e banco rodaram na mesma máquina, e com <code>npm run dev</code> os tempos são maiores que com <code>npm run build</code> e <code>npm start</code>. Os testes de CEP dependem da internet e do ViaCEP. Os testes criam contas e vagas com e-mails <code>@itajobs.test</code>.`,
    ausentes.length ? `<b>Não executados nesta rodada:</b> ${ausentes.join(", ")}. Esses tipos precisam do backend no ar.` : "",
  ].filter(Boolean);
  const analise = `<section class="secao"><h2>Análise</h2><ul class="analise">${itensAnalise.map((i) => `<li>${i}</li>`).join("")}</ul>
    ${falhas.length ? `<h3><span>Falhas</span><small>${falhas.length} teste(s)</small></h3>${tabela(["Tipo", "Teste", "Motivo"], falhas.map((t) => `<tr><td>${tipos[t.tipo]?.nome ?? t.tipo}</td><td>${t.id ? `<b>${t.id}</b> ` : ""}${escapar(t.titulo)}</td><td>${escapar(t.erro)}</td></tr>`))}` : ""}</section>`;

  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><style>
    @page { size: A4; margin: 18mm 14mm 16mm; }
    @page :first { margin: 0; }
    * { box-sizing: border-box; }
    body { font: 11.5px/1.5 "Segoe UI", "Noto Sans", "Helvetica Neue", Arial, sans-serif; color: ${cor.texto}; margin: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    code { font: 10.5px "Cascadia Mono", Consolas, "DejaVu Sans Mono", monospace; color: ${cor.forte}; }
    b { font-weight: 600; }

    .capa { height: 297mm; display: flex; flex-direction: column; break-after: page; }
    .capa-topo { flex: 1; padding: 30mm 22mm 0; color: #fff; background: radial-gradient(circle at 85% 12%, #1f7a4a 0, transparent 45%), linear-gradient(160deg, #0d3a25 0%, ${cor.escuro} 60%, #082016 100%); display: flex; flex-direction: column; }
    .sobre { letter-spacing: .14em; font-size: 10px; color: #a7dcbc; margin: 0; }
    .capa h1 { font-size: 74px; line-height: 1; margin: 46mm 0 6mm; font-weight: 800; letter-spacing: -.02em; }
    .titulo { font-size: 32px; line-height: 1.2; font-weight: 300; margin: 0 0 7mm; }
    .pilha { color: #b9e4ca; margin: 0; font-size: 12px; }
    .kpis { margin-top: 26mm; border-top: 1px solid rgba(255,255,255,.35); padding-top: 5mm; display: grid; grid-template-columns: repeat(4, 1fr); gap: 6mm; }
    .kpis b { display: block; font-size: 26px; font-weight: 600; }
    .kpis span { color: #b9e4ca; font-size: 10px; line-height: 1.3; display: block; }
    .capa-datas { padding: 9mm 22mm 12mm; }
    .capa-datas p { margin: 0 0 2.4mm; font-size: 11.5px; }
    .capa-datas span { display: inline-block; width: 40mm; color: ${cor.suave}; font-size: 9.5px; letter-spacing: .08em; }

    .secao { break-before: page; }
    h2 { font-size: 24px; margin: 0 0 14px; padding-bottom: 8px; border-bottom: 2px solid ${cor.escuro}; color: ${cor.escuro}; display: flex; align-items: center; gap: 12px; }
    .numero { background: ${cor.serie}; color: #fff; font-size: 13px; border-radius: 4px; padding: 3px 7px; }
    h3 { font-size: 15px; margin: 22px 0 8px; padding-left: 10px; border-left: 4px solid ${cor.serie}; color: ${cor.escuro}; break-after: avoid; display: flex; align-items: baseline; gap: 10px; }
    h3 small { font-size: 11px; font-weight: 400; color: ${cor.suave}; }
    p { margin: 0 0 10px; text-align: justify; }
    .descricao { color: ${cor.suave}; margin: -4px 0 6px; text-align: left; }
    .bloco h3 + .descricao, .bloco h3 + table { break-before: avoid; }

    .cartoes { display: flex; gap: 10px; margin: 6px 0 16px; }
    .cartao { flex: 1; background: ${cor.fundo}; border-top: 3px solid ${cor.serie}; border-radius: 6px; padding: 10px 12px; }
    .cartao b { display: block; font-size: 22px; color: ${cor.escuro}; }
    .cartao span { color: ${cor.suave}; font-size: 10.5px; }
    .cartao.ruim { border-top-color: ${cor.erro}; }
    .cartao.ruim b { color: ${cor.erro}; }

    table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
    table.estreita { width: 60%; margin-top: 4px; }
    th { background: ${cor.escuro}; color: #fff; font-weight: 600; font-size: 10.5px; text-align: left; padding: 7px 9px; }
    td { padding: 5px 9px; border-bottom: 1px solid ${cor.linha}; vertical-align: top; }
    tr { break-inside: avoid; }
    tbody tr:nth-child(even) td { background: #fafcfb; }
    .num { white-space: nowrap; }
    table.testes th:nth-last-child(2), table.testes td:nth-last-child(2) { width: 62px; }
    table.testes th:last-child, table.testes td:last-child { width: 96px; }
    table.com-id td:first-child { width: 62px; white-space: nowrap; }
    .motivo td { color: ${cor.erro}; background: #fdf3f2 !important; font-size: 10.5px; }
    .selo { display: inline-block; padding: 1px 8px; border-radius: 4px; font-size: 10px; font-weight: 600; }
    .selo.ok { background: #dcf5e5; color: #0f6a33; }
    .selo.erro { background: #fde2df; color: ${cor.erro}; }
    .selo.pulou { background: #eceeed; color: ${cor.suave}; }

    .legenda-grafico { font-weight: 600; font-size: 11px; margin: 14px 0 4px; color: ${cor.escuro}; }
    svg { display: block; overflow: visible; margin-bottom: 8px; }
    svg text { font-family: inherit; }
    .rotulo { font-size: 11px; fill: ${cor.texto}; }
    .eixo { font-size: 9.5px; fill: ${cor.suave}; }
    .valor { font-size: 10.5px; fill: ${cor.texto}; }
    .forte { font-weight: 600; fill: ${cor.escuro}; }
    .multiplos { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 20px; break-inside: avoid; }

    .caixa { background: #f5f7f6; border-left: 4px solid #9aaba1; border-radius: 4px; padding: 10px 14px; margin: 12px 0; break-inside: avoid; }
    .caixa.destaque { background: ${cor.fundo}; border-left-color: ${cor.serie}; }
    .aviso { background: #f5f7f6; border-radius: 4px; padding: 14px; color: ${cor.suave}; }
    .analise { padding-left: 18px; }
    .analise li { margin-bottom: 8px; }
  </style></head><body>${capa}${resumo}${secaoUnitarios}${secaoIntegracao}${secaoE2e}${secaoSeguranca}${secaoPerformance}${analise}</body></html>`;
}

// ---------- principal ----------

const argumentos = process.argv.slice(2);
const soRelatorio = argumentos.includes("--so-relatorio");
let status = 0;

if (!soRelatorio) {
  rmSync(pasta("dados"), { recursive: true, force: true });
  const statusUnitarios = executar("vitest/vitest.mjs", ["run", "--coverage", "--config", "tests/vitest.config.mts"]);
  const statusNavegador = executar("@playwright/test/cli.js", ["test", "--config", "tests/playwright.config.ts", ...argumentos]);
  status = statusUnitarios || statusNavegador ? 1 : 0;
}

const rodape = `<div style="width:100%;font:8px 'Segoe UI','Noto Sans',Arial,sans-serif;color:#7d8c83;padding:0 14mm;display:flex;justify-content:space-between"><span>ItaJobs · Resultado dos testes do front-end</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;
const navegador = await chromium.launch({ channel: process.platform === "win32" ? "msedge" : undefined });
const pagina = await navegador.newPage();
await pagina.setContent(montarHtml(coletarUnitarios(), coletarNavegador()), { waitUntil: "load" });
await pagina.pdf({ path: destinoPdf, format: "A4", printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true, headerTemplate: "<span></span>", footerTemplate: rodape });
await navegador.close();

console.log(`\nPDF gerado em ${destinoPdf}`);
process.exit(status);
