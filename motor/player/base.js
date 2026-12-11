// Peças usadas pelas cenas. Cada quadro é calculado a partir do instante pedido, sem animação por relógio.
export const FRAME = { left: 160, top: 240, width: 1600, height: 752, chrome: 48 };

export const el = (html) => {
  const template = document.createElement("template");
  template.innerHTML = html.trim();
  return template.content.firstElementChild;
};
export const add = (parent, html) => parent.appendChild(el(html));
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const E = {
  linear: (x) => x,
  out: (x) => 1 - (1 - x) ** 3,
  in: (x) => x ** 3,
  inOut: (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2),
  back: (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2,
};
export const prog = (t, at, dur = 0.5, ease = E.out) => ease(clamp((t - at) / dur));

export const put = (node, { o = 1, x = 0, y = 0, s = 1, r = 0, blur = 0 } = {}) => {
  node.style.opacity = o;
  node.style.transform = `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`;
  node.style.filter = blur > 0.05 ? `blur(${blur}px)` : "";
};
export const rise = (node, t, at, { y = 40, dur = 0.55 } = {}) => {
  const k = prog(t, at, dur);
  put(node, { o: k, y: (1 - k) * y, blur: (1 - k) * 8 });
};
export const pop = (node, t, at, { out = Infinity, r = 0 } = {}) => {
  const k = prog(t, at, 0.45, E.back);
  const gone = prog(t, out, 0.3);
  put(node, { o: clamp(prog(t, at, 0.2)) * (1 - gone), s: 0.5 + 0.5 * k - gone * 0.15, r });
};

// Interpola uma lista de [instante, valores].
export const keys = (t, frames) => {
  if (t <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    const [tb, b] = frames[i];
    const [ta, a] = frames[i - 1];
    if (t <= tb) {
      const k = E.inOut(clamp((t - ta) / (tb - ta || 1)));
      return Object.fromEntries(Object.keys(b).map((name) => [name, lerp(a[name], b[name], k)]));
    }
  }
  return frames.at(-1)[1];
};

const plain = (text) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]/g, "");

// Converte um trecho da narração (ou segundos) no instante, dentro da cena, em que ele é falado.
export const makeCue = (scene) => (when, offset = 0) => {
  if (typeof when === "number") return when + offset;
  const text = scene.narracao;
  const index = text.toLowerCase().indexOf(String(when).toLowerCase());
  if (index < 0) throw new Error(`cena "${scene.id}": o trecho "${when}" não aparece na narração`);
  const first = plain(when.split(" ")[0]);
  const earlier = text.slice(0, index).split(/\s+/).filter((word) => plain(word) === first).length;
  const spoken = scene.words.filter((word) => plain(word.text) === first)[earlier];
  // Palavra com grafia fonética na fala não é encontrada: o instante vem da posição no texto.
  return scene.voiceAt - scene.start + (spoken ? spoken.t : (index / text.length) * scene.speech) + offset;
};

// Quebra um texto em palavras animáveis, mantendo o destaque marcado com <em>.
export const words = (parent, html) => {
  let open = false;
  return html.split(/\s+/).filter(Boolean).map((token) => {
    const starts = token.includes("<em>");
    const ends = token.includes("</em>");
    let content = token.replace("<em>", '<span class="accent">').replace("</em>", "</span>");
    if (open && !starts) content = `<span class="accent">${content}`;
    if ((open || starts) && !ends) content = `${content}</span>`;
    open = (open || starts) && !ends;
    return add(parent, `<span class="word">${content} </span>`);
  });
};
export const stagger = (spans, t, at, gap = 0.09) => spans.forEach((span, i) => rise(span, t, at + i * gap, { y: 50 }));

// Fundo claro com pontos e duas manchas suaves, que se movem devagar.
export const backdrop = (root) => {
  const first = add(root, `<div class="glow accent-glow"></div>`);
  const second = add(root, `<div class="glow brand-glow"></div>`);
  add(root, `<div class="dots"></div>`);
  return (t) => {
    first.style.transform = `translate(${-t * 26}px, ${t * 10}px)`;
    second.style.transform = `translate(${t * 30}px, ${-t * 8}px)`;
  };
};

export const header = (root, kicker = "", title = "") =>
  add(root, `<div class="head"><div class="kicker">${kicker}</div><div class="title">${title}</div></div>`);

// Janela de navegador com uma ou mais capturas empilhadas.
export const browser = (root, sizes, images, label) => {
  const stage = add(
    root,
    `<div class="stage3d"><div class="browser"><div class="chrome"><i></i><i></i><i></i><span>${label}</span></div><div class="viewport"><div class="camera"></div></div></div></div>`,
  );
  const camera = stage.querySelector(".camera");
  const width = sizes[images[0]].width;
  camera.style.width = `${width}px`;
  const layers = images.map((path) => add(camera, `<img src="/projeto/${path}" style="width:${width}px" />`));
  const height = Math.max(...images.map((path) => (sizes[path].height * width) / sizes[path].width));
  return { stage, window: stage.querySelector(".browser"), camera, layers, width, height };
};

// Enquadramento que mostra o retângulo [x, y, largura, altura] com folga. Sem retângulo, mostra o topo da tela.
export const focus = (view, rect, zoom) => {
  const visible = (view.width * FRAME.height) / FRAME.width;
  if (!rect) return { cx: view.width / 2, cy: visible / 2, z: zoom ?? 1 };
  const [x, y, w, h] = rect;
  const fit = Math.min(view.width / (w * 1.35), visible / (h * 1.6));
  return { cx: x + w / 2, cy: y + h / 2, z: zoom ?? clamp(fit, 1.05, 1.55) };
};

// Aponta a câmera e devolve a conversão de pontos da captura para pontos do quadro.
export const aim = (view, { cx, cy, z }) => {
  const s = (FRAME.width / view.width) * z;
  const tx = clamp(FRAME.width / 2 - cx * s, FRAME.width - view.width * s, 0);
  const ty = clamp(FRAME.height / 2 - cy * s, Math.min(FRAME.height - view.height * s, 0), 0);
  view.camera.style.transform = `translate(${tx}px, ${ty}px) scale(${s})`;
  return (x, y) => ({ x: FRAME.left + tx + x * s, y: FRAME.top + FRAME.chrome + ty + y * s, s });
};

export const intro = (view, t, at = 0.05) => {
  const k = prog(t, at, 1);
  view.window.style.transform = `translateY(${(1 - k) * 150}px) rotateX(${(1 - k) * 22}deg) scale(${0.9 + 0.1 * k})`;
  view.window.style.opacity = prog(t, at, 0.4);
};

export const cursor = (root) => ({
  arrow: add(
    root,
    `<svg class="cursor" viewBox="0 0 24 24"><path d="M5 2.5 19.5 13l-6.4.9 3.7 6.9-3.2 1.7-3.7-7-4.6 4.5Z" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
  ),
  ripple: add(root, `<div class="ripple"></div>`),
});

// Leva o cursor até o alvo, clica no instante `click` e depois some.
export const pointAt = (pointer, t, target, click, { from = { x: 1500, y: 1050 }, travel = 0.8, stay = 0.7 } = {}) => {
  const k = prog(t, click - travel, travel - 0.08, E.inOut);
  const visible = prog(t, click - travel, 0.2) * (1 - prog(t, click + stay, 0.25));
  const press = 1 - 0.18 * Math.max(0, 1 - Math.abs(t - click) / 0.12);
  pointer.arrow.style.left = `${lerp(from.x, target.x, k) - 10}px`;
  pointer.arrow.style.top = `${lerp(from.y, target.y, k) - 5}px`;
  pointer.arrow.style.opacity = visible;
  pointer.arrow.style.transform = `scale(${press})`;
  const wave = clamp((t - click) / 0.55);
  pointer.ripple.style.left = `${target.x}px`;
  pointer.ripple.style.top = `${target.y}px`;
  pointer.ripple.style.opacity = t >= click ? 1 - wave : 0;
  pointer.ripple.style.transform = `scale(${0.2 + wave})`;
};

// Aviso flutuante, no canto de baixo.
export const floating = (root, icon, { titulo = "", texto = "", lado = "direita" }) =>
  add(
    root,
    `<div class="float" style="${lado === "esquerda" ? "left" : "right"}:90px"><div class="ico">${icon}</div><div><strong>${titulo}</strong><small>${texto}</small></div></div>`,
  );

export const ring = (root) => add(root, `<div class="ring"></div>`);
export const place = (node, project, [x, y, w, h], pad) => {
  const a = project(x - pad, y - pad);
  node.style.left = `${a.x}px`;
  node.style.top = `${a.y}px`;
  node.style.width = `${(w + pad * 2) * a.s}px`;
  node.style.height = `${(h + pad * 2) * a.s}px`;
};
