// Fotografa as telas de um sistema em funcionamento, conforme <projeto>/captura.json.
//   node motor/capturar.mjs <projeto> --login   abre uma janela para a própria pessoa entrar no sistema
//   node motor/capturar.mjs <projeto>           salva as telas e a posição dos alvos em <projeto>/telas
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

if (!process.argv[2]) {
  console.error("uso: node motor/capturar.mjs <pasta-do-projeto> [--login]");
  process.exit(1);
}
const project = resolve(process.argv[2]);
const spec = JSON.parse(readFileSync(join(project, "captura.json"), "utf8"));
// "base" é o endereço do sistema, ou uma pasta de páginas HTML dentro do projeto.
const base = /^(https?|file):/.test(spec.base) ? spec.base : pathToFileURL(resolve(project, spec.base) + sep).href;
const address = (path) => new URL(path, base).href;
const SESSION = join(project, "sessao.local.json");
const SCALE = 2;

if (process.argv.includes("--login")) {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({ viewport: null });
  const page = await context.newPage();
  await page.goto(address(spec.entrada ?? ""));
  console.log("Entre no sistema na janela que abriu e depois feche a janela.");
  while (context.pages().length) {
    await context.storageState({ path: SESSION }).catch(() => {});
    await new Promise((done) => setTimeout(done, 1000));
  }
  await browser.close();
  console.log("ok: sessão salva em sessao.local.json");
  process.exit(0);
}

const width = spec.largura ?? 1440;
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width, height: 900 },
  deviceScaleFactor: SCALE,
  locale: spec.idioma ?? "pt-BR",
  colorScheme: "light",
  storageState: existsSync(SESSION) ? SESSION : undefined,
});
const page = await context.newPage();

mkdirSync(join(project, "telas"), { recursive: true });
const targetsFile = join(project, "telas", "alvos.json");
const targets = existsSync(targetsFile) ? JSON.parse(readFileSync(targetsFile, "utf8")) : {};

const act = async (action) => {
  if (action.clicar) return page.locator(action.clicar).first().click();
  if (action.esperar) return page.waitForTimeout(action.esperar);
  if (action.escolher) return page.locator(action.escolher[0]).first().selectOption(action.escolher[1]);
  if (action.preencher) {
    const field = page.locator(action.preencher[0]).first();
    if ((await field.getAttribute("type")) === "password") throw new Error("senha não é preenchida por aqui: use --login");
    return field.fill(action.preencher[1]);
  }
  throw new Error(`ação desconhecida: ${JSON.stringify(action)}`);
};

for (const screen of spec.telas) {
  await page.setViewportSize({ width, height: screen.altura ?? 900 });
  // Sem "url", a captura continua de onde a anterior parou.
  if (screen.url !== undefined) await page.goto(address(screen.url), { waitUntil: "networkidle" });
  for (const action of screen.antes ?? []) await act(action);
  await page.waitForTimeout(600);
  const file = `telas/${screen.nome}.png`;
  await page.screenshot({ path: join(project, file) });
  targets[file] = {};
  for (const [name, selector] of Object.entries(screen.alvos ?? {})) {
    const box = await page.locator(selector).first().boundingBox({ timeout: 3000 }).catch(() => null);
    if (!box) {
      console.log(`aviso: alvo "${name}" não encontrado em ${screen.nome}`);
      continue;
    }
    targets[file][name] = [box.x, box.y, box.width, box.height].map((value) => Math.round(value * SCALE));
  }
  console.log("ok", file);
}

writeFileSync(targetsFile, JSON.stringify(targets, null, 2));
await browser.close();
