import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const raiz = fileURLToPath(new URL("..", import.meta.url));

export default defineConfig({
  root: raiz,
  resolve: {
    alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) },
  },
  test: {
    environment: "jsdom",
    include: ["tests/unitarios/**/*.test.ts"],
    restoreMocks: true,
    unstubGlobals: true,
    reporters: ["default", "json"],
    outputFile: { json: "tests/relatorios/dados/unitarios.json" },
    coverage: {
      provider: "v8",
      reportsDirectory: "tests/relatorios/dados/cobertura",
      reporter: ["text", "json-summary"],
      include: [
        "src/utils/utils.ts",
        "src/lib/api.ts",
        "src/lib/redirecionamento.ts",
        "src/features/vagas/buscaVagas.ts",
        "src/features/vagas/opcoes.ts",
        "src/features/vagas/useVagaVencida.ts",
        "src/features/candidaturas/opcoes.ts",
        "src/features/empresas/rascunhoEmpresa.ts",
      ],
      thresholds: { lines: 60, statements: 60, functions: 60, branches: 60 },
    },
  },
});
