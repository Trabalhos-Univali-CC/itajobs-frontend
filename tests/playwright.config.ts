import { defineConfig } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: ".",
  outputDir: "relatorios/artefatos",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [
    ["list"],
    ["html", { outputFolder: "relatorios/playwright", open: "never" }],
    ["json", { outputFile: "relatorios/playwright/resultado.json" }],
  ],
  use: {
    baseURL,
    channel: process.platform === "win32" ? "msedge" : undefined,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    screenshot: "on",
    video: "on",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "integracao", testMatch: "integracao/**/*.spec.ts" },
    { name: "e2e", testMatch: "e2e/**/*.spec.ts" },
    { name: "seguranca", testMatch: "seguranca/**/*.spec.ts" },
    { name: "performance", testMatch: "performance/**/*.spec.ts", use: { video: "off" } },
    { name: "acessibilidade", testMatch: "acessibilidade/**/*.spec.ts" },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run dev",
        cwd: "..",
        url: baseURL,
        reuseExistingServer: true,
        timeout: 180_000,
      },
});
