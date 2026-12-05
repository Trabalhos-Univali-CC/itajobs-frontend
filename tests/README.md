# Testes do front-end do ItaJobs

Esta pasta reúne os testes automatizados do front-end. Eles cobrem os tipos de teste da entrega M3 que podem ser executados a partir do front.

| Pasta | Tipo de teste | Ferramenta | Precisa do backend? |
|---|---|---|---|
| `unitarios/` | Unitário + cobertura | Vitest | Não |
| `integracao/` | Integração front ↔ back e serviço ↔ serviço | Playwright (requisições HTTP) | Sim, exceto INT-02, INT-07, INT-08 e INT-09 |
| `e2e/` | Funcional / Sistema (E2E) | Playwright (navegador) | Sim |
| `seguranca/` | Segurança (OWASP) | Playwright | Sim, exceto SEG-01, SEG-06 e SEG-07 |
| `performance/` | Tempo de resposta | Playwright | Sim |
| `acessibilidade/` | Acessibilidade (WCAG) | Playwright + axe-core | Só a ACE-04 |
| `support/` | Funções de apoio usadas pelos testes. Não contém testes. | — | — |
| `relatorios/` | Gerada automaticamente com relatórios, prints e vídeos. Não vai para o Git. | — | — |

O ID de cada teste (CT-U.., INT-.., E2E-.., SEG-.., PERF-.., ACE-..) aparece no nome do teste e nos relatórios. Use esse mesmo ID na planilha de casos de teste e no nome da pasta de evidências do Drive.

---

## 1. Preparação (uma vez só)

```bash
npm install
```

Os testes de navegador usam o **Microsoft Edge** no Windows, que já vem instalado, então não é preciso baixar navegador. No Linux ou Mac, rode uma vez:

```bash
npx playwright install chromium
```

### Backend

Os testes de integração, E2E, segurança e performance usam o backend de verdade. O front encaminha as chamadas para o endereço da variável `API_URL` no arquivo `.env.local`.

> ⚠️ **Os testes criam dados no banco.** Cada execução cria candidatos, empresas, currículos, vagas e candidaturas com e-mails `@itajobs.test`. Rode contra um backend local ou um banco de testes, **nunca contra o banco usado na apresentação ou em produção**. Para o backend local, use `API_URL=http://localhost:5176`, como em `.env.example`.

Não é preciso subir o front manualmente: o Playwright roda `npm run dev` sozinho e reaproveita o servidor se ele já estiver aberto na porta 3000. Para testar outro endereço já publicado:

```bash
# PowerShell
$env:E2E_BASE_URL="https://endereco-do-front"; npm run test:e2e
```

---

## 2. Comandos

| Comando | O que faz |
|---|---|
| `npm test` | Roda os testes unitários |
| `npm run test:cobertura` | Roda os unitários e gera o relatório de cobertura |
| `npm run test:integracao` | Testes de integração |
| `npm run test:e2e` | Os 3 fluxos E2E |
| `npm run test:seguranca` | Testes de segurança |
| `npm run test:performance` | Tempos de resposta |
| `npm run test:acessibilidade` | Verificação de acessibilidade com axe |
| `npm run test:navegador` | Todos os testes do Playwright de uma vez |
| `npm run test:relatorio` | Abre o relatório HTML da última execução do Playwright |

Para rodar só um teste, filtre pelo ID:

```bash
npx playwright test --config tests/playwright.config.ts --grep "E2E-02"
```

Para **ver o navegador** durante o teste, o que é bom para a apresentação ao vivo, acrescente `--headed`. Para abrir o modo interativo, use `--ui`:

```bash
npx playwright test --config tests/playwright.config.ts --project=e2e --headed
```

---

## 3. Onde ficam as evidências

| O quê | Onde |
|---|---|
| Relatório de cobertura (HTML) | `tests/relatorios/cobertura/index.html` |
| Relatório do Playwright (HTML) | `tests/relatorios/playwright/index.html` ou `npm run test:relatorio` |
| Resultado do Playwright em JSON | `tests/relatorios/playwright/resultado.json` |
| Prints, vídeos e traces de cada teste | `tests/relatorios/artefatos/<nome-do-teste>/` |

Todo print e vídeo do Playwright mostra **data e hora no canto inferior direito**, como o professor pede. Os vídeos servem como plano B da apresentação. Para montar o Drive, copie cada pasta de `artefatos/` para a subpasta do tipo de teste correspondente.

---

## 4. O que cada teste faz

### 4.1 Unitários: `unitarios/` (Vitest)

Testam funções do front isoladamente, sem navegador e sem backend. Quando é preciso, as chamadas à API são simuladas com mocks.

A cobertura é medida nos módulos com regras de negócio do front, listados em `vitest.config.mts`. O mínimo de **60%** está configurado como trava: se a cobertura cair abaixo disso, `npm run test:cobertura` falha. Na última execução foram **95 testes aprovados**, com cobertura de **90,6% das instruções, 94% dos desvios, 83% das funções e 94,6% das linhas**.

| Arquivo | O que testa |
|---|---|
| `documentos.test.ts` | Validação e limpeza de **CPF** e **CNPJ**, incluindo o CNPJ alfanumérico. Cobre valores válidos, dígito verificador errado, todos os dígitos iguais e tamanhos no limite (10, 11 e 12 dígitos). |
| `formatacao.test.ts` | Máscara de telefone fixo e celular, separação de requisitos em tópicos e remoção de acentos usada na busca. |
| `redirecionamento.test.ts` | Para onde o usuário vai depois do login. Garante que candidato e empresa só voltam para páginas permitidas e que o login **não redireciona para sites externos** (`//site.com`, `https://site.com`, `/\site.com`, caracteres de controle). |
| `opcoes.test.ts` | Texto do salário (faixa, mínimo, máximo, fixo, zero, a combinar), data de vencimento no fuso de Itajaí e quais situações de candidatura contam como encerradas. |
| `api.test.ts` | Cliente HTTP do front (`src/lib/api.ts`). Cobre JSON e upload de arquivos, falha de rede, API fora do ar (500), mensagens de erro da API, erros de validação e o **redirecionamento para o login quando a sessão expira (401)**, mas não quando a senha está errada. |
| `buscaVagas.test.ts` | Busca de vagas com filtros múltiplos. O front faz uma consulta por combinação de contrato e modalidade, junta os resultados da mais recente para a mais antiga, remove repetidas, pagina corretamente e tenta de novo depois de um erro. |
| `useVagaVencida.test.ts` | Hook que fecha a vaga quando o prazo vence com a página aberta. Usa um relógio simulado para testar o prazo no passado, o instante exato e o prazo que vence alguns segundos depois. |
| `rascunhoEmpresa.test.ts` | Detecção de alterações no perfil da empresa: textos, espaços nas pontas, logo removido, imagens removidas e mudança de ordem. |
| `rascunhoEmpresaPersistencia.test.ts` | Rascunho da empresa salvo no navegador (IndexedDB). Testa guardar e recuperar textos e imagens, apagar depois de salvar, gravações em sequência e rascunho corrompido. |

### 4.2 Integração: `integracao/api.spec.ts`

Fazem requisições HTTP reais ao front, que repassa ao backend e ao banco.

| ID | Camadas | O que verifica |
|---|---|---|
| INT-01 | front ↔ API ↔ banco | `GET /api/vaga` responde 200, no formato paginado, só com vagas abertas e sem cache. |
| INT-02 | front | Login sem e-mail ou senha é recusado pelo próprio front (400), sem chamar o backend. |
| INT-03 | front ↔ API ↔ banco | Senha errada devolve 401 e não cria cookie de sessão. |
| INT-04 | front ↔ API ↔ banco | Login cria o cookie `itajobs.session` (httpOnly, SameSite=Lax), não expõe o token no corpo, `/api/auth/me` reconhece o usuário e o logout encerra a sessão. Também mostra que o e-mail é aceito com espaços e letras maiúsculas. |
| INT-05 | front ↔ API ↔ banco | Empresa publica uma vaga e ela pode ser consultada com os mesmos dados. |
| INT-06 | front ↔ API ↔ banco | Candidato com currículo se candidata, uma segunda candidatura é recusada (409) e a candidatura aparece no histórico. |
| INT-07 | front ↔ ViaCEP | Um CEP de Itajaí é validado no serviço externo ViaCEP. |
| INT-08 | front ↔ ViaCEP | Um CEP de outra cidade (São Paulo) é recusado. |
| INT-09 | front | CEP com formato inválido é recusado sem consultar o ViaCEP (valor-limite: 4 dígitos). |

### 4.3 E2E: `e2e/fluxos.spec.ts`

Simulam uma pessoa usando o sistema no navegador, do começo ao fim. As contas e os dados de apoio são criados pela API antes de cada teste, para que um teste não dependa do outro.

| ID | Fluxo |
|---|---|
| E2E-01 | **Acesso e login.** Um visitante tenta abrir `/curriculo` e é levado ao login. O teste confere as mensagens de e-mail vazio, e-mail inválido e senha errada. Depois do login correto, o candidato volta para `/curriculo`. |
| E2E-02 | **Empresa publica vaga.** A empresa entra, preenche o formulário (cargo, contrato, jornada, salário fixo, descrição), publica a vaga e confere que ela aparece na busca pública da página inicial. |
| E2E-03 | **Candidato se candidata.** O candidato entra, busca a vaga pelo cargo, clica em **Candidatar-se**, vê "Você já se candidatou a esta vaga." e confirma que o status continua na página da vaga. |

### 4.4 Segurança: `seguranca/seguranca.spec.ts`

| ID | OWASP Top 10 | O que verifica |
|---|---|---|
| SEG-01 | A01 Controle de acesso | Sem login, `/curriculo`, `/painel/vagas`, `/painel/vagas/nova` e `/painel/empresa` levam ao login. |
| SEG-02 | A01 Controle de acesso | Um candidato logado não consegue abrir páginas da empresa. |
| SEG-03 | A01 Controle de acesso | Uma empresa logada não consegue abrir o editor de currículo. |
| SEG-04 | A07 Autenticação / sessão | O token não pode ser lido pelo JavaScript da página (`httpOnly`) e o cookie usa `SameSite=Lax`. |
| SEG-05 | A01 Redirecionamento aberto | `/login?next=https://site-malicioso...` não leva para fora do sistema. |
| SEG-06 | A01 CSRF | Um POST com `Origin` de outro site é recusado (403). |
| SEG-07 | A01 Path traversal | Um caminho com `\..\` para sair de `/api` é recusado (400). |
| SEG-08 | A03 SQL Injection | `' OR '1'='1' --` no login não autentica. |
| SEG-09 | A03 SQL Injection | `' OR 1=1 --` e `'; DROP TABLE vaga; --` na busca não quebram a API e não devolvem vagas indevidas. |
| SEG-10 | A03 XSS | Uma vaga salva com `<script>`, `<img onerror>` e `<svg onload>` no cargo, na descrição, nos requisitos e nas palavras-chave aparece como texto e **não executa**. |

Para completar a parte de segurança, rodem também:

- **Dependências:** `npm audit`. Salvem a saída como evidência. Hoje o comando aponta vulnerabilidades em pacotes, que vale registrar no relatório de defeitos com a correção ou a justificativa.
- **Varredura:** o OWASP ZAP (*Automated Scan*) em `http://localhost:3000` gera o relatório HTML que o professor pede.

### 4.5 Performance: `performance/tempo-resposta.spec.ts`

Cada teste faz 30 requisições seguidas, que simulam uso normal por um usuário, e calcula **média, p95, mínimo, máximo e throughput** (requisições por segundo). Os números aparecem numa tabela no terminal e ficam anexados em JSON no relatório do Playwright, prontos para virar gráfico.

| ID | O que mede | Critério |
|---|---|---|
| PERF-01 | Página inicial (`/`) | sem erros e p95 < 2 s |
| PERF-02 | Página de login | sem erros e p95 < 2 s |
| PERF-03 | API de vagas (`/api/vaga`) | sem erros e p95 < 2 s |
| PERF-04 | Consulta de CEP (ViaCEP) | sem erros e p95 < 2 s |
| PERF-05 | Carregamento da página inicial no navegador, 5 vezes: TTFB, primeira pintura, DOM pronto e vagas visíveis | p95 < 4 s |

Os limites podem ser alterados com variáveis de ambiente, por exemplo `$env:PERF_REPETICOES=100` e `$env:PERF_LIMITE_P95_MS=1500`.

> Rode a performance com `npm run build` e `npm start` em vez de `npm run dev`, porque o modo de desenvolvimento compila as páginas na primeira visita e deixa tudo mais lento. Com o front de produção aberto na porta 3000, o Playwright reaproveita esse servidor.

**Lighthouse (manual):** no Edge ou no Chrome, abra a página, pressione F12, vá à aba **Lighthouse**, marque *Performance* e *Accessibility* e clique em *Analyze page load*. Salve o relatório em HTML ou PDF.

**Carga e estresse (50, 100 e 200 usuários):** isso não está nesta pasta de propósito. O gargalo fica na API e no banco, então esse teste deve ser feito pelo grupo do backend com k6 ou JMeter, apontando direto para a API.

### 4.6 Acessibilidade: `acessibilidade/axe.spec.ts`

Rodam o **axe-core**, o mesmo motor de regras do Lighthouse, com as regras WCAG 2.1 A e AA. O teste falha se encontrar violações **sérias ou críticas** e lista todas as violações no terminal e no anexo `axe.json`.

| ID | Página |
|---|---|
| ACE-01 | Login |
| ACE-02 | Cadastro de candidato |
| ACE-03 | Cadastro de empresa |
| ACE-04 | Busca de vagas (página inicial) |

O professor também pede **avaliação com pelo menos 3 usuários**. Isso é manual: peçam que cada pessoa faça os fluxos E2E-02 e E2E-03 e respondam a um formulário curto (facilidade, dúvidas, nota de 1 a 5). Complementem com a extensão **WAVE** no navegador.

---

## 5. Regressão

Depois de corrigir um defeito, rodem de novo `npm run test:cobertura` e `npm run test:navegador`. Para a evidência de "antes e depois", guardem os dois relatórios HTML, o que falhou e o que passou depois da correção.

---

## 6. Problemas comuns

| Sintoma | Causa provável |
|---|---|
| `Cadastro de candidato: HTTP 502` ou `ECONNREFUSED` | O backend não está rodando ou o `API_URL` do `.env.local` está errado. |
| `Cadastro de ...: HTTP 400` | O backend recusou os dados de teste (por exemplo, nova regra de validação). Ajuste `tests/support/contas.ts`. |
| Testes de CEP falham com 502 | Sem internet ou o ViaCEP está fora do ar. |
| `Executable doesn't exist` | Fora do Windows, falta `npx playwright install chromium`. |
| Teste E2E passa sozinho mas falha junto com os outros | O servidor de desenvolvimento ainda estava compilando. Rode de novo ou use `npm run build && npm start`. |
