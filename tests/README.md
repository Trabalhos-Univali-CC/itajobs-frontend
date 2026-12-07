# Testes do front-end do ItaJobs

Esta pasta tem os testes obrigatórios da entrega M3 que podem ser executados a partir do front.

| Pasta | Tipo de teste | Ferramenta | Precisa do backend? |
|---|---|---|---|
| `unitarios/` | Unitário + cobertura | Vitest | Não |
| `integracao/` | Integração front ↔ back e serviço ↔ serviço | Playwright | Sim, exceto INT-02, INT-07, INT-08 e INT-09 |
| `e2e/` | Funcional / Sistema (E2E) | Playwright | Sim |
| `seguranca/` | Segurança | Playwright | Sim, exceto SEG-01 |
| `performance/` | Tempo de resposta | Playwright | Sim, exceto PERF-02 e PERF-04 |
| `support/` | Funções de apoio. Não contém testes. | — | — |
| `relatorios/` | Gerada automaticamente. Não vai para o Git. | — | — |

O ID de cada teste (INT-01, E2E-02, SEG-05...) aparece no nome do teste. Use esse mesmo ID na planilha de casos de teste e nas pastas de evidência do Drive.

---

## 1. Preparação (uma vez só)

```bash
npm install
```

No Windows os testes usam o Edge, que já vem instalado. No Linux ou Mac, rode antes `npx playwright install chromium`.

**Backend:** integração, E2E, segurança e performance usam o backend de verdade, no endereço da variável `API_URL` do `.env.local`.

> ⚠️ **Os testes criam dados no banco** (candidatos, empresas, vagas e candidaturas com e-mails `@itajobs.test`). Use um backend local ou um banco de testes, **nunca o banco da apresentação ou de produção**. Para o backend local, use `API_URL=http://localhost:5176`.

Não é preciso subir o front manualmente: o Playwright roda `npm run dev` sozinho.

**Limite de login:** o backend aceita só cerca de 5 logins por minuto do mesmo computador e depois responde `429 Muitas tentativas`. Quando isso acontece, os testes esperam o tempo pedido e tentam de novo. Por isso a execução completa leva alguns minutos e pode parecer parada durante essa espera.

**Todo o site exige login**, inclusive a página inicial e os detalhes da vaga. Os testes que abrem essas páginas entram com uma conta de teste antes.

---

## 2. Comandos

| Comando | O que faz |
|---|---|
| **`npm run test:relatorio`** | **Roda tudo e gera o PDF com o resumo.** É o principal comando da entrega. |
| `npm test` | Só os testes unitários |
| `npm run test:cobertura` | Unitários com a tabela de cobertura no terminal |
| `npm run test:integracao` | Só integração |
| `npm run test:e2e` | Só os 3 fluxos E2E |
| `npm run test:seguranca` | Só segurança |
| `npm run test:performance` | Só performance |

Para gerar o PDF de apenas um tipo, ou de apenas um teste, passe o filtro depois de `--`. Os unitários sempre entram no relatório.

```bash
npm run test:relatorio -- --project=e2e
npm run test:relatorio -- --grep "SEG-07"
```

Para montar o PDF de novo com os dados da última execução, sem rodar os testes:

```bash
npm run test:relatorio -- --so-relatorio
```

Para **ver o navegador** durante o teste (bom para a apresentação ao vivo):

```bash
npx playwright test --config tests/playwright.config.ts --project=e2e --headed
```

---

## 3. O que é gerado

| Arquivo | Para que serve |
|---|---|
| `tests/relatorios/relatorio-testes.pdf` | **O relatório**, no mesmo formato do relatório do back-end: capa com os números principais e a data de cada tipo de teste, resumo com conclusão, cada teste listado com tempo e resultado, cobertura por arquivo com a linha de 60%, gráficos de performance (média, p95, tempo de cada requisição e carregamento da página), análise com ressalvas e a lista de falhas com o motivo. Tipos que não rodaram aparecem como "não executado nesta rodada". |
| `tests/relatorios/evidencias/` | Um print por teste e o vídeo dos fluxos E2E. Todos mostram **data e hora no canto inferior direito**. Os vídeos servem de plano B da apresentação. |
| `tests/relatorios/dados/` | Dados brutos que o script usa para montar o PDF. Não precisam ser abertos. |

---

## 4. O que cada teste faz

### 4.1 Unitários: `unitarios/`

Testam funções do front isoladamente, sem navegador e sem backend. São 95 testes e a cobertura está em **94,6% das linhas** (90,6% das instruções). O mínimo de 60% está configurado como trava: se a cobertura cair abaixo disso, o comando falha. A cobertura mede só os arquivos com regras de negócio do front, listados em `vitest.config.mts`. Telas e componentes visuais ficam com os testes E2E.

| Arquivo | O que testa |
|---|---|
| `documentos.test.ts` | Validação de CPF e CNPJ: válidos, dígito errado, todos iguais e tamanhos no limite. |
| `formatacao.test.ts` | Máscara de telefone, separação de requisitos em tópicos e remoção de acentos da busca. |
| `redirecionamento.test.ts` | Para onde o usuário vai depois do login, e se o login bloqueia o envio para sites externos. |
| `opcoes.test.ts` | Texto do salário, data de vencimento da vaga e situações de candidatura. |
| `api.test.ts` | Cliente HTTP do front: erros da API, falha de rede, backend fora do ar e sessão expirada. |
| `buscaVagas.test.ts` | Busca com vários filtros: junta resultados, ordena, remove repetidas e pagina. |
| `useVagaVencida.test.ts` | Fecha a vaga quando o prazo vence com a página aberta. |
| `rascunhoEmpresa.test.ts` | Detecta alterações no perfil da empresa antes de salvar. |
| `rascunhoEmpresaPersistencia.test.ts` | Guarda e recupera o rascunho da empresa no navegador. |

### 4.2 Integração: `integracao/api.spec.ts`

| ID | O que verifica |
|---|---|
| INT-01 | A lista de vagas vem do backend no formato paginado, só com vagas abertas. |
| INT-02 | Login sem e-mail ou senha é recusado pelo próprio front, sem chamar o backend. |
| INT-03 | Senha errada devolve 401 e não cria sessão. |
| INT-04 | O login cria a sessão, `/api/auth/me` reconhece o usuário e o logout encerra a sessão. |
| INT-05 | A empresa publica uma vaga e ela pode ser consultada. |
| INT-06 | O candidato se candidata, uma segunda candidatura é recusada e ela aparece no histórico. |
| INT-07 | Um CEP de Itajaí é validado no serviço externo ViaCEP (serviço ↔ serviço). |
| INT-08 | Um CEP de outra cidade é recusado. |
| INT-09 | CEP com formato inválido é recusado (valor-limite). |

### 4.3 E2E: `e2e/fluxos.spec.ts`

| ID | Fluxo completo |
|---|---|
| E2E-01 | O visitante tenta abrir o currículo e vai para o login. O teste confere os erros de e-mail vazio, e-mail inválido e senha errada. Depois do login correto, o candidato volta ao currículo. |
| E2E-02 | A empresa entra, preenche e publica uma vaga, e confere que ela aparece na busca de vagas. |
| E2E-03 | O candidato entra, busca a vaga, clica em **Candidatar-se** e vê a confirmação. |

### 4.4 Segurança: `seguranca/seguranca.spec.ts`

O PDF da entrega exige SQL Injection, XSS, autenticação/sessão e controle de acesso.

| ID | Exigência | O que verifica |
|---|---|---|
| SEG-01 | Controle de acesso | Sem login, as páginas do currículo e do painel levam ao login. |
| SEG-02 | Controle de acesso | Um candidato não abre páginas da empresa. |
| SEG-03 | Controle de acesso | Uma empresa não abre o editor de currículo. |
| SEG-04 | Autenticação / sessão | O token não pode ser lido pelo JavaScript da página (cookie `httpOnly` e `SameSite=Lax`). |
| SEG-05 | SQL Injection | `' OR '1'='1' --` no login não autentica. |
| SEG-06 | SQL Injection | Comandos SQL na busca de vagas não quebram a API. |
| SEG-07 | XSS | Uma vaga com `<script>` e `<img onerror>` aparece como texto e não executa. |

Para completar: salvem a saída do `npm audit` e rodem o **OWASP ZAP** em `http://localhost:3000`, que gera o relatório de varredura pedido no PDF.

### 4.5 Performance: `performance/tempo-resposta.spec.ts`

Cada teste faz 30 requisições seguidas, que simulam uso normal, e calcula **média, p95 e throughput**. Os números aparecem no PDF.

| ID | O que mede |
|---|---|
| PERF-01 | Página inicial, com um candidato logado |
| PERF-02 | Página de login |
| PERF-03 | API de vagas |
| PERF-04 | Consulta de CEP |
| PERF-05 | Carregamento da página inicial no navegador, com um candidato logado (média de 5 acessos) |

Para números realistas, rodem com `npm run build` e `npm start` antes, em vez do modo de desenvolvimento.

---

## 5. O que o PDF da entrega pede e fica fora desta pasta

- **Carga/estresse** (50, 100 e 200 usuários): é feito pelo backend, com k6 ou JMeter.
- **Usabilidade**: avaliação com 3 usuários, com formulário de feedback, Lighthouse (F12 → Lighthouse) e WAVE.
- **Regressão**: depois de corrigir um defeito, rodem `npm run test:relatorio` de novo e guardem o PDF de antes e o de depois.

---

## 6. Problemas comuns

| Sintoma | Causa provável |
|---|---|
| `HTTP 502` ou `ECONNREFUSED` | O backend não está rodando ou o `API_URL` está errado. |
| `HTTP 429 Muitas tentativas` | O limite de login do backend continuou ativo mesmo depois de 3 esperas. Aguarde um minuto e rode de novo. |
| Teste vai parar em `/login?next=...` | A página exige login e o teste não entrou com uma conta antes. |
| `Cadastro de ...: HTTP 400` | O backend recusou os dados de teste. Ajuste `tests/support/contas.ts`. |
| Testes de CEP falham | Sem internet ou o ViaCEP está fora do ar. |
| `Executable doesn't exist` | Fora do Windows, falta `npx playwright install chromium`. |
