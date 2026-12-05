import { test as base } from "@playwright/test";

export { expect } from "@playwright/test";

export const idDataHora = "evidencia-data-hora";

function mostrarDataHora(id: string) {
  const desenhar = () => {
    if (!document.body) return;
    let etiqueta = document.getElementById(id);
    if (!etiqueta) {
      etiqueta = document.createElement("div");
      etiqueta.id = id;
      etiqueta.setAttribute("aria-hidden", "true");
      etiqueta.style.cssText = "position:fixed;right:8px;bottom:8px;z-index:2147483647;pointer-events:none;padding:4px 8px;border-radius:6px;background:#000;color:#fff;font:600 12px/1.4 monospace;";
      document.body.appendChild(etiqueta);
    }
    etiqueta.textContent = new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
  };
  document.addEventListener("DOMContentLoaded", desenhar);
  setInterval(desenhar, 1000);
}

export const test = base.extend({
  page: async ({ page }, usar) => {
    await page.addInitScript(mostrarDataHora, idDataHora);
    await usar(page);
  },
});
