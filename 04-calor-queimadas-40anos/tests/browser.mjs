import puppeteer from "puppeteer-core";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import next from "next";
import { createServer } from "node:http";

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
].filter(Boolean);

const executablePath = CHROME_CANDIDATES.find((p) => existsSync(p));
assert.ok(executablePath, "Nenhum navegador Chrome/Edge encontrado para QA.");

const app = next({ dev: false, hostname: "127.0.0.1" });
await app.prepare();
const server = createServer(app.getRequestHandler());
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const outDir = "pipelines/.cache/qa";
await mkdir(outDir, { recursive: true });

const browser = await puppeteer.launch({
  executablePath,
  headless: true,
  args: ["--no-sandbox", "--disable-setuid-sandbox"],
});

try {
  const page = await browser.newPage();
  const errors = [];
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console: ${m.text()}`);
  });

  async function visit(path, width) {
    await page.setViewport({ width, height: 960 });
    const resp = await page.goto(base + path, { waitUntil: "networkidle0" });
    assert.ok(
      resp?.status() === 200 || resp?.status() === 304,
      `HTTP status inesperado (${resp?.status()}) em ${path}`,
    );
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    assert.ok(
      overflow <= 1,
      `Overflow horizontal de ${overflow}px em ${path} @ ${width}px`,
    );
  }

  async function hookDownload() {
    await page.evaluate(() => {
      window.__savedHref = undefined;
      window.__savedName = undefined;
      HTMLAnchorElement.prototype.click = function () {
        window.__savedHref = this.href;
        window.__savedName = this.download;
      };
    });
  }

  async function testPngExport(buttonSelector, sheetSelector, outName) {
    await hookDownload();
    await page.locator(buttonSelector).click();
    await page.waitForFunction(
      () => window.__savedHref?.startsWith("data:image/png"),
      { timeout: 12000 },
    );
    const bytes = Buffer.from(
      await page.evaluate(() => window.__savedHref.split(",")[1]),
      "base64",
    );
    const expectedWidth = await page.$eval(sheetSelector, (el) => el.clientWidth);
    const actualWidth = bytes.readUInt32BE(16);
    assert.ok(
      Math.abs(actualWidth - 2 * expectedWidth) < 8,
      `PNG 2x esperado ~${2 * expectedWidth}px, obtido ${actualWidth}px (${outName})`,
    );
    await writeFile(`${outDir}/${outName}.png`, bytes);
  }

  // 0. Manifest JSON acessível via basePath
  const manifestResp = await fetch(`${base}/ambiente/data/manifest.json`);
  assert.equal(manifestResp.status, 200);
  const manifestJson = await manifestResp.json();
  assert.equal(manifestJson.especial, "04");

  // 1. Página 4.1 — Ilhas de Calor (Desktop Dark)
  await visit("/ambiente", 1440);
  await page.screenshot({ path: `${outDir}/ilhas-1440-dark.png` });

  // Exportação PNG 2× do painel principal
  await testPngExport(
    '[data-testid="panel-mapa-calor-png"]',
    '[data-testid="panel-mapa-calor"] .sheet',
    "panel-ilhas-dark",
  );

  // Exportação PNG 2× do Card Wrapped Ambiental
  await testPngExport(
    '[data-testid="wrapped-png-btn"]',
    '[data-testid="wrapped-card"]',
    "wrapped-ambiental-dark",
  );

  // Exportação CSV com BOM UTF-8 (EF BB BF)
  await hookDownload();
  await page.locator('[data-testid="panel-mapa-calor-csv"]').click();
  await page.waitForFunction(() => window.__savedHref?.startsWith("blob:"));
  const csvBytes = await page.evaluate(async () => {
    const buf = await (await fetch(window.__savedHref)).arrayBuffer();
    return Array.from(new Uint8Array(buf).slice(0, 3));
  });
  assert.deepEqual(csvBytes, [239, 187, 191], "CSV sem BOM UTF-8");

  // Abrir ficha do bairro, confirmar URL ?ficha=, recarregar e fechar com Escape
  await page.locator('[data-testid="bairro-row"]').click();
  await page.waitForSelector("dialog[open]");
  assert.ok(page.url().includes("ficha="), "URL não atualizou ?ficha=");
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector("dialog[open]");
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog", { hidden: true });

  // Alternar tema para Light e testar gradiente mesh + mobile 390px
  await page.locator('[data-testid="theme-toggle"]').click();
  const lightCheck = await page.evaluate(() => ({
    isLight: !document.documentElement.classList.contains("dark"),
    bodyBg: getComputedStyle(document.body).backgroundColor,
    bodyBgImg: getComputedStyle(document.body).backgroundImage,
  }));
  assert.ok(lightCheck.isLight, "Toggle para tema claro falhou");
  assert.equal(lightCheck.bodyBg, "rgb(244, 239, 230)");
  assert.ok(
    lightCheck.bodyBgImg.includes("radial-gradient"),
    `Esperado gradiente mesh Cobalto + Solar no body, obtido ${lightCheck.bodyBgImg}`,
  );
  await visit("/ambiente", 390);
  await page.screenshot({ path: `${outDir}/ilhas-390-light.png` });

  // 2. Página 4.2 — Radar de Queimadas & Vento
  await visit("/ambiente/queimadas", 1440);
  await page.screenshot({ path: `${outDir}/queimadas-1440-light.png` });
  await page.locator('[data-testid="zona-smoke-Sul"]').click();
  await page.waitForSelector("dialog[open]");
  assert.ok(page.url().includes("ficha=zona"));
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog", { hidden: true });

  await testPngExport(
    '[data-testid="panel-mapa-queimadas-png"]',
    '[data-testid="panel-mapa-queimadas"] .sheet',
    "panel-queimadas-light",
  );
  const fireDotsInView = await page.evaluate(() => {
    const circles = Array.from(
      document.querySelectorAll('[data-testid="panel-mapa-queimadas"] svg circle[cx]'),
    );
    return circles.filter((c) => {
      const cx = Number(c.getAttribute("cx"));
      const cy = Number(c.getAttribute("cy"));
      return cx > 20 && cx < 600 && cy > 20 && cy < 440;
    }).length;
  });
  assert.ok(fireDotsInView > 100, `Esperado >100 focos visíveis no mapa, obtido ${fireDotsInView}`);
  await visit("/ambiente/queimadas", 390);

  // 3. Página 4.3 — Teresina em 40 Anos (Slider temporal GSAP)
  await visit("/ambiente/40-anos", 1440);
  await page.screenshot({ path: `${outDir}/40anos-1440-light.png` });
  await page.evaluate(() => {
    const slider = document.querySelector('[data-testid="year-slider"]');
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    ).set;
    setter.call(slider, "1995");
    slider.dispatchEvent(new Event("input", { bubbles: true }));
    slider.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await page.waitForFunction(
    () =>
      document.querySelector('[data-testid="active-year-heading"]')?.textContent?.trim() ===
      "1995",
  );
  assert.ok(page.url().includes("ano=1995"), "Slider não sincronizou ?ano=1995");
  await testPngExport(
    '[data-testid="panel-timeline-40anos-png"]',
    '[data-testid="panel-timeline-40anos"] .sheet',
    "panel-40anos-light",
  );
  await visit("/ambiente/40-anos", 390);

  // 4. Modo stress (?stress=1) e validação extrema a 320px nas 3 páginas
  for (const route of [
    "/ambiente",
    "/ambiente/queimadas",
    "/ambiente/40-anos",
  ]) {
    await visit(`${route}?stress=1`, 320);
    await page.waitForSelector('[data-testid="stress-banner"]');
  }

  assert.deepEqual(errors, [], `Erros no console/página: ${errors.join(" | ")}`);
  console.log("QA Browser OK (1440px, 390px, 320px, Light/Dark, PNG 2x, Wrapped, CSV BOM, Ficha, Slider 40 Anos, Stress)");
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  await browser.close();
  server.close();
  await app.close();
}
