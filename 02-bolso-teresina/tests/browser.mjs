import puppeteer from "puppeteer-core";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import next from "next";
import { createServer } from "node:http";
const app = next({ dev: false, hostname: "127.0.0.1" });
await app.prepare();
const server = createServer(app.getRequestHandler());
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = "http://127.0.0.1:" + server.address().port;
const output = "pipelines/.cache/qa";
await mkdir(output, { recursive: true });
const browser = await puppeteer.launch({
  executablePath:
    process.env.CHROME_PATH ??
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});
try {
  const page = await browser.newPage();
  const errors = [];
  page.setDefaultTimeout(6500);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const visit = async (path, width) => {
    await page.setViewport({ width, height: 960 });
    await page.goto(base + path, { waitUntil: "networkidle0" });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  };
  const shot = (name) =>
    page.screenshot({ path: output + "/" + name + ".png" });
  const click = (selector) => page.locator(selector).setTimeout(4500).click();
  async function png(name) {
    await page.evaluate(() => {
      window.saved = undefined;
      HTMLAnchorElement.prototype.click = function () {
        window.saved = this.href;
      };
    });
    await click(".tools div button");
    await page.waitForFunction(
      () => window.saved?.startsWith("data:image/png"),
      { timeout: 9000 },
    );
    const bytes = Buffer.from(
      await page.evaluate(() => window.saved.split(",")[1]),
      "base64",
    );
    const width = await page.$eval(".sheet", (e) => e.clientWidth);
    assert(Math.abs(bytes.readUInt32BE(16) - 2 * width) < 4);
    await writeFile(output + "/" + name + ".png", bytes);
  }
  await visit("/", 1366);
  await shot("radar");
  await png("grafico");
  await click(".tools div button:last-child");
  const csv = await page.evaluate(async () =>
    new Uint8Array(await (await fetch(window.saved)).arrayBuffer())
      .slice(0, 4)
      .join(","),
  );
  assert.equal(csv, "239,187,191,105");
  await click(".more");
  assert.equal(await page.$$eval(".station", (list) => list.length), 24);
  await click(".tools button");
  await page.waitForSelector("dialog[open]");
  await click("dialog button");
  await click(".station");
  await page.waitForSelector("dialog[open]");
  assert(page.url().includes("ficha="));
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector("dialog[open]");
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog", { hidden: true });
  await page.select("label:nth-child(2) select", "Centro");
  await page.waitForFunction(() => location.search.includes("bairro=Centro"));
  await click(".plot button");
  await page.waitForFunction(() => location.search.includes("semana="));
  await page.goBack();
  await page.waitForFunction(() => !location.search.includes("semana="));
  await page.select("label:nth-child(3) select", "Ale");
  await page.waitForFunction(() =>
    document.body.innerText.includes("Nenhum posto"),
  );
  await click(".active button");
  await page.waitForSelector(".station");
  await click(".mode");
  await visit("/", 390);
  assert(
    await page.evaluate(
      () => !document.documentElement.classList.contains("dark"),
    ),
  );
  await shot("celular");
  await png("grafico-claro");
  await visit("/voos", 390);
  assert.equal(await page.$$eval(".monthbar", (list) => list.length), 12);
  assert(await page.evaluate(() => document.body.innerText.includes("4254")));
  await page.select(".flight-controls label:nth-of-type(2) select", "Azul");
  await page.waitForFunction(() =>
    document.querySelector(".active").textContent.includes("Azul"),
  );
  await shot("voos");
  await png("partidas");
  await click(".directions button:last-child");
  await page.waitForFunction(
    () =>
      location.search.includes("chegada") &&
      document.body.innerText.includes("4235"),
  );
  await click(".monthbar:last-of-type");
  await page.waitForFunction(
    () =>
      location.search.includes("2026-10") &&
      document.body.innerText.includes("387 chegadas"),
  );
  await page.select(
    ".flight-controls label:nth-of-type(3) select",
    "Guarulhos · SBGR",
  );
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForFunction(() =>
    document.querySelector(".active").textContent.includes("Guarulhos"),
  );
  await png("chegadas");
  await click(".tools div button:last-child");
  const arrivals = await page.evaluate(async () =>
    (await fetch(window.saved)).text(),
  );
  assert(
    arrivals.includes("Chegada") &&
      arrivals.includes("SBGR") &&
      !arrivals.includes("Partida"),
  );
  await visit("/voos?sentido=chegada", 1366);
  await shot("chegadas-desktop");
  await visit("/solar", 1366);
  await shot("solar-desktop");
  await visit("/solar", 390);
  await shot("solar");
  await page.locator("input").fill("600");
  await page.waitForFunction(
    () =>
      location.search.includes("600") &&
      document.body.innerText.includes("7.200"),
  );
  await png("projecao");
  await click("button.bill-line");
  await page.waitForSelector("dialog[open]");
  assert(
    await page.evaluate(() =>
      document.querySelector("dialog").innerText.includes("Fio B (60%)"),
    ),
  );
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog", { hidden: true });
  await click(".settings summary");
  await page.locator('input[name="saldo"]').fill("900");
  await page.locator('input[name="validade"]').fill("1");
  await page.select(".scenario select", "Trifásica");
  await page.select(
    ".scenario .inputs:nth-of-type(3) label:last-child select",
    "GD I · direito adquirido",
  );
  await click("button.bill-line + button");
  await page.waitForFunction(() => location.search.includes("2027-01"));
  await page.reload({ waitUntil: "networkidle0" });
  await page.waitForSelector("dialog[open]");
  assert(
    await page.evaluate(() =>
      document.querySelector("dialog").innerText.includes("Fio B (0%)"),
    ),
  );
  await shot("creditos");
  await page.keyboard.press("Escape");
  await page.waitForSelector("dialog", { hidden: true });
  await click(".active button");
  await click(".settings + .settings summary");
  await page.locator('input[name="2027-01"]').fill("450");
  await page.waitForFunction(() => location.search.includes("450"));
  await page.locator('input[name="kwp"]').fill("6");
  await click(".results .more");
  await page.waitForFunction(() => !location.search.includes("kwp=6"));
  await page.locator("input").fill("0");
  await page.waitForSelector('[role="alert"]');
  for (const path of ["/", "/solar", "/voos"]) await visit(path, 320);
  assert.deepEqual(errors, []);
  console.log("Chrome OK");
} finally {
  await browser.close();
  server.close();
  await app.close();
}
