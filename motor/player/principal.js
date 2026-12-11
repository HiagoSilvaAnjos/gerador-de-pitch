// Lê o projeto, monta as cenas e expõe window.seek(t) para o render.
import * as ui from "./base.js";
import builtin from "./cenas.js";

const json = async (url, optional = false) => {
  const response = await fetch(url);
  if (response.ok) return response.json();
  if (optional) return {};
  throw new Error(`arquivo ausente: ${url}`);
};
const config = await json("/projeto/video.json");
const timeline = await json("/projeto/build/timeline.json");
const targets = await json("/projeto/telas/alvos.json", true);
// Um projeto pode criar tipos de cena próprios em cenas.js.
const custom = (await fetch("/projeto/cenas.js", { method: "HEAD" })).ok ? (await import("/projeto/cenas.js")).default : {};
const types = { ...builtin, ...custom };

const colors = config.marca.cores ?? {};
for (const [name, variable] of [["principal", "--brand"], ["destaque", "--accent"], ["texto", "--ink"]]) {
  if (colors[name]) document.documentElement.style.setProperty(variable, colors[name]);
}

// Reúne os ícones (campo "icone") e as imagens citadas no projeto, para carregar tudo antes do primeiro quadro.
const iconNames = new Set(["bot", "check"]);
const imagePaths = new Set();
JSON.stringify(config, (key, value) => {
  if (typeof value !== "string") return value;
  if (/^\S+\.(png|jpe?g|webp|svg)$/i.test(value)) imagePaths.add(value);
  else if (key === "icone") iconNames.add(value);
  return value;
});
const icons = Object.fromEntries(
  await Promise.all(
    [...iconNames].map(async (name) => {
      const response = await fetch(`/node_modules/lucide-static/icons/${name}.svg`);
      if (!response.ok) throw new Error(`ícone inexistente: ${name} (veja os nomes em lucide.dev/icons)`);
      return [name, await response.text()];
    }),
  ),
);
const icon = (name) => icons[name] ?? icons.check;
const sizes = Object.fromEntries(
  await Promise.all(
    [...imagePaths].map(async (path) => {
      const image = new Image();
      image.src = `/projeto/${path}`;
      await image.decode().catch(() => {
        throw new Error(`imagem ausente ou inválida: ${path}`);
      });
      return [path, { width: image.naturalWidth, height: image.naturalHeight }];
    }),
  ),
);

const FADE = 0.38;
// Instantes dos efeitos sonoros, lidos por trilha.py.
window.sounds = [];
const mounted = timeline.scenes.map((timing, index) => {
  const scene = { ...config.cenas.find((c) => c.id === timing.id), ...timing };
  const build = types[scene.tipo];
  if (!build) throw new Error(`tipo de cena desconhecido: ${scene.tipo}`);
  const root = ui.add(document.body, `<section class="scene" style="z-index:${index + 1}"></section>`);
  const sfx = (at, type) => window.sounds.push({ t: Number((scene.start + at).toFixed(3)), type });
  if (index > 0 && scene.tipo !== "revelacao") sfx(0, "whoosh");
  const context = { cue: ui.makeCue(scene), sfx, dur: scene.dur, brand: config.marca, sizes, targets, icon, ui };
  return { ...scene, root, index, render: build(root, scene, context) };
});

window.seek = (time) => {
  for (const scene of mounted) {
    const local = time - scene.start;
    const isLast = scene.index === mounted.length - 1;
    const active = local >= 0 && (isLast || local < scene.dur + FADE);
    scene.root.style.display = active ? "block" : "none";
    if (!active) continue;
    // A revelação entra com um círculo que se abre; as demais cenas, com fusão.
    scene.root.style.opacity = scene.index === 0 || scene.tipo === "revelacao" ? 1 : ui.prog(local, 0, FADE, ui.E.inOut);
    scene.render(local);
  }
};

window.duration = timeline.total;
await document.fonts.ready;
window.seek(0);
await Promise.all([...document.images].map((image) => image.decode()));
window.ready = true;
