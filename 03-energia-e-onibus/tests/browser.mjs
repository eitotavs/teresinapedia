import puppeteer from "puppeteer-core";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import next from "next";
import { createServer } from "node:http";

const app = next({ dev: false, hostname: "127.0.0.1" });
await app.prepare();
const server = createServer(app.getRequestHandler());
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));

const port = server.address().port;
const base = `http://127.0.0.1:${port}`;
const output = "pipelines/.cache/qa";
await mkdir(output, { recursive: true });

let browser;
try {
  browser = await puppeteer.launch({
    executablePath:
      process.env.CHROME_PATH ??
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true,
  });
  // 1. Verificar endpoints estáticos/metadata (manifest JSON e OpenGraph PNG)
  const manRes = await fetch(`${base}/infra/data/manifest.json`);
  assert.equal(manRes.status, 200);
  const manJson = await manRes.json();
  assert.equal(manJson.especial, "03");

  const ogRes = await fetch(`${base}/infra/opengraph-image`);
  assert.equal(ogRes.status, 200);
  const ogBuf = Buffer.from(await ogRes.arrayBuffer());
  assert.equal(ogBuf.readUInt32BE(16), 1200);
  assert.equal(ogBuf.readUInt32BE(20), 630);

  const page = await browser.newPage();
  const errors = [];
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(`console.error: ${m.text()}`);
  });
  page.on("response", (res) => {
    if (res.status() >= 400) errors.push(`http ${res.status()}: ${res.url()}`);
  });

  const checkNoOverflow = async (label) => {
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    assert(
      scrollWidth <= innerWidth,
      `Overflow horizontal em ${label}: scrollWidth=${scrollWidth} > innerWidth=${innerWidth}`,
    );
  };

  const visit = async (path, width, height = 960) => {
    await page.setViewport({ width, height });
    const res = await page.goto(base + path, { waitUntil: "networkidle0" });
    assert(res && res.status() < 400, `HTTP ${res?.status()} em ${path}`);
    await checkNoOverflow(`${path} @ ${width}px`);
  };

  const shot = (name) =>
    page.screenshot({ path: `${output}/${name}.png` });

  const click = (selector) => page.locator(selector).setTimeout(5000).click();

  const interceptDownloads = async () => {
    await page.evaluate(() => {
      window.__saved = undefined;
      window.__savedName = undefined;
      HTMLAnchorElement.prototype.click = function () {
        window.__saved = this.href;
        window.__savedName = this.download;
      };
    });
  };

  // 2. Página 3.1 — Mapa dos Apagões (/infra) em 1440px (Dark padrão)
  await visit("/infra", 1440);
  assert(
    await page.evaluate(() =>
      document.documentElement.classList.contains("dark"),
    ),
    "Tema padrão deve ser dark",
  );
  await shot("apagoes-1440-dark");

  // PNG 2x export do painel principal
  await interceptDownloads();
  await click('[data-export-png="teresina-apagoes-conjuntos-2025"]');
  await page.waitForFunction(
    () => window.__saved?.startsWith("data:image/png"),
    { timeout: 12000 },
  );
  const pngBytes = Buffer.from(
    await page.evaluate(() => window.__saved.split(",")[1]),
    "base64",
  );
  const sheetW = await page.$eval(".sheet", (el) => el.clientWidth);
  const pngW = pngBytes.readUInt32BE(16);
  assert(
    Math.abs(pngW - 2 * sheetW) <= 6,
    `PNG 2x esperado ~${2 * sheetW}px, obtido ${pngW}px`,
  );
  await writeFile(`${output}/export-apagoes-dark.png`, pngBytes);

  // CSV export com UTF-8 BOM + ';'
  await interceptDownloads();
  await click('[data-export-csv="teresina-apagoes-conjuntos-2025"]');
  await page.waitForFunction(() => window.__saved?.startsWith("blob:"));
  const csvCheck = await page.evaluate(async () => {
    const buf = new Uint8Array(await (await fetch(window.__saved)).arrayBuffer());
    const text = new TextDecoder("utf-8").decode(buf);
    return {
      bom: Array.from(buf.slice(0, 3)).join(","),
      firstLine: text.split("\r\n")[0],
    };
  });
  assert.equal(csvCheck.bom, "239,187,191", "CSV precisa de UTF-8 BOM");
  assert(csvCheck.firstLine.includes(";"), "CSV precisa usar delimitador ';'");

  // Modal "Como essa métrica é feita?"
  await click('[data-metric-trigger="dec_fec"]');
  await page.waitForSelector("dialog.app-modal[open]");
  const modalText = await page.$eval("dialog.app-modal[open]", (el) => el.innerText);
  assert(modalText.includes("ANEEL"));
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog.app-modal", { hidden: true });

  // Abrir ficha de conjunto (?ficha=15677) e verificar reload + Guia REN 1000/2021
  await click('[data-conjunto-row="15677"]');
  await page.waitForSelector("dialog.app-drawer[open]");
  assert(page.url().includes("ficha=15677"));
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector("dialog.app-drawer[open]");
  const drawerText = await page.$eval("dialog.app-drawer[open]", (el) => el.innerText);
  assert(drawerText.includes("Poty"));
  assert(drawerText.includes("REN 1000/2021"));
  await shot("apagoes-ficha-drawer");
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog.app-drawer", { hidden: true });

  // Trocar para Light mode e conferir fundo quente + gradiente mesh da Rede (#F4EFE6)
  await click(".mode");
  const lightCheck = await page.evaluate(() => ({
    hasDark: document.documentElement.classList.contains("dark"),
    bodyBg: getComputedStyle(document.body).backgroundColor,
    bodyBgImg: getComputedStyle(document.body).backgroundImage,
  }));
  assert.equal(lightCheck.hasDark, false);
  assert.equal(lightCheck.bodyBg, "rgb(244, 239, 230)");
  assert(
    lightCheck.bodyBgImg.includes("radial-gradient"),
    `Esperado gradiente mesh Cobalto + Solar no body, obtido ${lightCheck.bodyBgImg}`,
  );
  await shot("apagoes-1440-light");

  // 3. Testar stress mode (?stress=1) em /infra a 1440px e 320px
  await visit("/infra?stress=1", 1440);
  assert(
    await page.evaluate(() =>
      document.body.innerText.includes("Modo stress de UI ativo"),
    ),
  );
  await visit("/infra?stress=1", 320);

  // Voltar para Dark mode antes de testar /infra/onibus
  const beforeDark = await page.evaluate(() => ({
    dark: document.documentElement.classList.contains("dark"),
    ls: localStorage.getItem("teresinapedia-theme"),
    btnRect: document.querySelector(".mode")?.getBoundingClientRect().toJSON(),
  }));
  await click(".mode");
  const afterDark = await page.evaluate(() => ({
    dark: document.documentElement.classList.contains("dark"),
    ls: localStorage.getItem("teresinapedia-theme"),
  }));
  assert(
    afterDark.dark,
    `Esperado voltar a dark mode; before=${JSON.stringify(beforeDark)} after=${JSON.stringify(afterDark)}`,
  );

  // 4. Página 3.2 — Ônibus & Calor (/infra/onibus) em 1440px
  await visit("/infra/onibus", 1440);
  await shot("onibus-1440-dark");

  // Verificar 123 polígonos no mapa SVG e aviso transparente do Inthegra
  const svgPaths = await page.$$eval("svg path[role='button']", (els) => els.length);
  assert.equal(svgPaths, 123, `Esperado 123 polígonos de bairros, obtido ${svgPaths}`);
  assert(
    await page.evaluate(() =>
      document.body.innerText.includes("Sem API aberta de GPS em tempo real do Inthegra"),
    ),
  );

  // Abrir ficha do bairro Redenção (ou primeiro bairro) e validar persistência via ?ficha=
  await click('[data-bairro-row]');
  await page.waitForSelector("dialog.app-drawer[open]");
  assert(page.url().includes("ficha="));
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector("dialog.app-drawer[open]");
  await shot("onibus-ficha-drawer");
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog.app-drawer", { hidden: true });

  // Stress mode em /infra/onibus a 390px e 320px
  await visit("/infra/onibus?stress=1", 390);
  await shot("onibus-390-stress");
  await visit("/infra/onibus?stress=1", 320);

  // Checagem final de responsividade nas 3 larguras em ambas as rotas
  for (const route of ["/infra", "/infra/onibus"]) {
    for (const width of [1440, 390, 320]) {
      await visit(route, width);
    }
  }

  assert.deepEqual(errors, [], `Erros no console/página: ${errors.join(" | ")}`);
  console.log("QA Browser Chrome OK (1440px/390px/320px, Light/Dark, PNG 2x, CSV BOM, Drawers, Modal, Stress)");
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  if (browser) await browser.close();
  server.close();
  await app.close();
}
