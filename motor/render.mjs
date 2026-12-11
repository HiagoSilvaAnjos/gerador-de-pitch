// Desenha o vídeo quadro a quadro.
//   node motor/render.mjs <projeto>            gera <projeto>/build/imagem.mp4 (sem som)
//   node motor/render.mjs <projeto> --previa   gera <projeto>/build/previa.jpg, com uma cena por linha
//   node motor/render.mjs <projeto> --quadros 3,12.5   salva instantes soltos em <projeto>/build/quadros
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

if (!process.argv[2]) {
  console.error("uso: node motor/render.mjs <pasta-do-projeto> [--previa]");
  process.exit(1);
}
const ENGINE = fileURLToPath(new URL(".", import.meta.url));
const PROJECT = resolve(process.argv[2]);
const BUILD = join(PROJECT, "build");
const FPS = 30;
const WORKERS = 4;
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const FOLDERS = { player: join(ENGINE, "player"), projeto: PROJECT, node_modules: join(ENGINE, "..", "node_modules") };

// Servidor local só com o player, o projeto e as bibliotecas. Arquivos ".local." nunca são servidos.
const server = createServer(async (request, response) => {
  const [, folder, ...rest] = decodeURIComponent(new URL(request.url, "http://x").pathname).split("/");
  const base = FOLDERS[folder] && resolve(FOLDERS[folder]);
  const file = base && resolve(base, ...rest);
  if (!base || !file.startsWith(base + sep) || file.includes(".local.")) return response.writeHead(404).end();
  try {
    const body = await readFile(file);
    response.writeHead(200, { "content-type": TYPES[extname(file).toLowerCase()] ?? "application/octet-stream" }).end(body);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((done) => server.listen(0, "127.0.0.1", done));
const url = `http://127.0.0.1:${server.address().port}/player/index.html`;

const run = (args) =>
  new Promise((done, fail) =>
    spawn("ffmpeg", args, { stdio: "inherit" }).on("close", (code) => (code === 0 ? done() : fail(new Error(`ffmpeg ${code}`)))),
  );

const browser = await chromium.launch({ args: ["--force-color-profile=srgb"] });
const openPage = async () => {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on("pageerror", (error) => {
    console.error("erro no vídeo:", error.message);
    process.exit(1);
  });
  await page.goto(url);
  await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 });
  return page;
};

const frame = async (page, time, quality) => {
  await page.evaluate((t) => new Promise((done) => { window.seek(t); requestAnimationFrame(() => done()); }), time);
  return page.screenshot({ type: "jpeg", quality });
};

const first = await openPage();
writeFileSync(join(BUILD, "sons.json"), JSON.stringify(await first.evaluate(() => window.sounds)));

const stills = process.argv.indexOf("--quadros");
if (stills > -1) {
  const folder = join(BUILD, "quadros");
  mkdirSync(folder, { recursive: true });
  for (const value of process.argv[stills + 1].split(",")) {
    const file = join(folder, `${Number(value).toFixed(1)}.jpg`);
    writeFileSync(file, await frame(first, Number(value), 90));
    console.log(file);
  }
} else if (process.argv.includes("--previa")) {
  const { scenes } = JSON.parse(readFileSync(join(BUILD, "timeline.json"), "utf8"));
  const folder = join(BUILD, "previa");
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  let index = 0;
  for (const scene of scenes) {
    for (const point of [0.55, 0.93]) {
      writeFileSync(join(folder, `${String(index++).padStart(3, "0")}.jpg`), await frame(first, scene.start + scene.dur * point, 90));
    }
  }
  await run(["-y", "-loglevel", "error", "-framerate", "1", "-i", join(folder, "%03d.jpg"),
    "-vf", `scale=640:-1,tile=2x${scenes.length}:padding=6:color=red`, "-frames:v", "1", "-update", "1", join(BUILD, "previa.jpg")]);
  console.log(`ok: ${join(BUILD, "previa.jpg")} (uma cena por linha)`);
} else {
  const duration = await first.evaluate(() => window.duration);
  await first.close();
  const total = Math.round(duration * FPS);
  const size = Math.ceil(total / WORKERS);
  let rendered = 0;

  const segments = await Promise.all(
    Array.from({ length: WORKERS }, async (_, worker) => {
      const file = join(BUILD, `parte${worker}.mp4`);
      const ffmpeg = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-",
        "-vf", "scale=in_range=full:out_range=tv,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "18", file], { stdio: ["pipe", "inherit", "inherit"] });
      const closed = new Promise((done, fail) => ffmpeg.on("close", (code) => (code === 0 ? done() : fail(new Error(`ffmpeg ${code}`)))));
      const page = await openPage();
      for (let i = worker * size; i < Math.min((worker + 1) * size, total); i++) {
        const image = await frame(page, i / FPS, 94);
        if (!ffmpeg.stdin.write(image)) await new Promise((done) => ffmpeg.stdin.once("drain", done));
        if (++rendered % 300 === 0) console.log(`${rendered}/${total} quadros`);
      }
      ffmpeg.stdin.end();
      await closed;
      await page.close();
      return file;
    }),
  );

  const list = join(BUILD, "partes.txt");
  writeFileSync(list, segments.map((file) => `file '${file.replaceAll("\\", "/")}'`).join("\n"));
  await run(["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", list, "-c", "copy", join(BUILD, "imagem.mp4")]);
  console.log(`ok: ${total} quadros`);
}

await browser.close();
server.close();
