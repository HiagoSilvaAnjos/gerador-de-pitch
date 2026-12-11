// Os tipos de cena do estilo padrão. Cada um recebe a cena do video.json e devolve a função que desenha o instante t.
import * as ui from "./base.js";

const { add, prog, put, rise, pop, E } = ui;

// Nome do sistema: a primeira palavra na cor principal, o resto em cinza.
const wordmark = (root, brand, top) => {
  const [first, ...rest] = brand.nome.split(" ");
  const size = Math.min(138, Math.floor(2200 / Math.max(brand.nome.length, 1)));
  const icon = brand.icone ? `<img src="/projeto/${brand.icone}" style="height:${size * 1.35}px" />` : "";
  return add(
    root,
    `<div class="logo abs" style="top:${top}px;font-size:${size}px"><span class="name"><span class="first">${first}</span> <span class="rest">${rest.join(" ")}</span></span>${icon}</div>`,
  );
};

// Logo da empresa, ou o nome dela quando não há imagem.
const company = (root, brand, height, top) =>
  add(
    root,
    brand.logo
      ? `<div class="center" style="top:${top}px"><img src="/projeto/${brand.logo}" style="height:${height}px" /></div>`
      : `<div class="center company-name" style="top:${top + height / 4}px">${brand.empresa ?? ""}</div>`,
  );

export default {
  // Abertura com uma pergunta que prende a atenção.
  gancho(root, scene, { cue, sfx, dur, brand }) {
    root.classList.add("white");
    const drift = ui.backdrop(root);
    const spots = [[170, 170], [1420, 180], [140, 850], [1320, 880], [770, 935]];
    const ghosts = (scene.flutuantes ?? []).slice(0, spots.length).map((label, i) =>
      add(root, `<div class="ghost" style="left:${spots[i][0]}px;top:${spots[i][1]}px"><span class="q">?</span>${label}</div>`),
    );
    const top = company(root, brand, 120, 135);
    const small = add(root, `<div class="center hook-small"></div>`);
    const smallWords = ui.words(small, scene.linha ?? "");
    const big = add(root, `<div class="center hook-big"></div>`);
    const bigWords = ui.words(big, scene.pergunta);
    const lineAt = cue(scene.quandoLinha ?? 0.6);
    const askAt = cue(scene.quandoPergunta ?? dur * 0.35);
    ghosts.forEach((_, i) => sfx(0.3 + i * 0.22, "blip"));
    sfx(0.45, "pop");

    return (t) => {
      drift(t);
      ghosts.forEach((ghost, i) => {
        const k = prog(t, 0.3 + i * 0.22, 0.8);
        put(ghost, { o: k, y: Math.sin(t * 1.1 + i * 1.7) * 14 + (1 - k) * 30, s: 0.92 + 0.08 * k });
      });
      put(top, { o: prog(t, 0.3, 0.3), s: 0.75 + 0.25 * prog(t, 0.3, 0.7, E.back) });
      ui.stagger(smallWords, t, lineAt - 0.2, 0.12);
      ui.stagger(bigWords, t, askAt - 0.2, 0.14);
      big.style.transform = `scale(${1 + prog(t, 0, dur, E.linear) * 0.045})`;
    };
  },

  // Como era antes: janelas, planilha e etiquetas que se acumulam.
  problema(root, scene, { cue, sfx, dur }) {
    root.classList.add("light");
    add(root, `<div class="glow problem-glow"></div>`);
    add(root, `<div class="dots"></div>`);
    const title = add(root, `<div class="center problem-title">${scene.titulo}</div>`);
    const sheet = scene.planilha;
    const slots = sheet
      ? [[40, 225, 430, 270], [510, 245, 430, 270], [980, 225, 430, 270], [1450, 245, 430, 270], [60, 640, 440, 300], [1420, 640, 440, 300]]
      : [[180, 260, 480, 300], [720, 280, 480, 300], [1260, 260, 480, 300], [180, 630, 480, 300], [720, 650, 480, 300], [1260, 630, 480, 300]];
    const win = (name, body, [x, y, width, height], extra = "") =>
      add(
        root,
        `<div class="window ${extra}" style="left:${x}px;top:${y}px;width:${width}px;height:${height}px"><div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="tab">${name}</span></div><div class="body">${body}</div></div>`,
      );

    const items = (scene.janelas ?? []).slice(0, slots.length).map((item, i) => ({
      at: cue(item.quando ?? 0.8 + i * 0.5) - 0.15,
      tilt: [-3, 2, -2, 3, 3, -3][i],
      node: win(item.nome, (item.linhas ?? []).map((line) => `<div class="field">${line}</div>`).join(""), slots[i]),
    }));
    if (sheet) {
      const table = `<table><tr>${sheet.colunas.map((c) => `<th>${c}</th>`).join("")}</tr>${sheet.linhas
        .map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`)
        .join("")}</table>`;
      items.push({ at: cue(sheet.quando ?? dur * 0.65) - 0.2, tilt: -1, node: win(sheet.nome, table, [495, 560, 930, 430], "sheet-window") });
    }
    const spots = [[760, 490], [110, 920], [1560, 915], [1090, 515], [590, 985], [300, 505]];
    const stickers = (scene.etiquetas ?? []).slice(0, spots.length).map((item, i) => ({
      node: add(root, `<div class="sticker" style="left:${spots[i][0]}px;top:${spots[i][1]}px">${item.texto}</div>`),
      at: cue(item.quando ?? 1.5 + i * 0.6),
      r: [-6, -5, 6, 5, -4, 4][i],
    }));
    items.forEach(({ at }) => sfx(at, "pop"));
    stickers.forEach(({ at }) => sfx(at, "tick"));
    sfx(dur - 0.42, "suck");

    return (t) => {
      rise(title, t, 0.3);
      const leave = prog(t, dur - 0.42, 0.42, E.in);
      items.forEach(({ node, at, tilt }, i) => {
        const k = prog(t, at, 0.5, E.back);
        const dx = (960 - (parseFloat(node.style.left) + parseFloat(node.style.width) / 2)) * leave;
        const dy = (600 - (parseFloat(node.style.top) + parseFloat(node.style.height) / 2)) * leave;
        put(node, {
          o: prog(t, at, 0.2) * (1 - leave),
          x: dx,
          y: dy + Math.sin(t * 2 + i * 2) * 5,
          s: (0.6 + 0.4 * k) * (1 - 0.85 * leave),
          r: tilt + leave * 50 * (i % 2 ? 1 : -1),
        });
      });
      stickers.forEach(({ node, at, r }) => pop(node, t, at, { out: dur - 0.42, r }));
    };
  },

  // O sistema aparece, com o slogan e a lista de recursos.
  revelacao(root, scene, { cue, sfx, dur, brand, icon }) {
    root.classList.add("white");
    const drift = ui.backdrop(root);
    const logo = wordmark(root, brand, 270);
    const name = logo.querySelector(".name");
    const mascot = logo.querySelector("img");
    const tagline = add(root, `<div class="center tagline" style="top:525px">${scene.slogan ?? ""}</div>`);
    const row = add(root, `<div class="pills"></div>`);
    const pills = (scene.recursos ?? []).slice(0, 6).map((item) => add(row, `<div class="pill">${icon(item.icone)}${item.texto}</div>`));
    const nameAt = cue(scene.quandoNome ?? 0.5);
    const sloganAt = cue(scene.quandoSlogan ?? dur * 0.4);
    const spread = cue(scene.quandoRecursos ?? dur * 0.6);
    sfx(0, "impact");
    pills.forEach((_, i) => sfx(spread + i * 0.18, "pop"));

    return (t) => {
      root.style.clipPath = `circle(${prog(t, 0, 0.7, E.inOut) * 1200}px at 960px 540px)`;
      drift(t);
      if (mascot) {
        const drop = prog(t, 0.3, 0.7, E.back);
        put(mascot, { o: prog(t, 0.3, 0.25), y: (1 - drop) * -260 + Math.sin(t * 3) * 5, s: 0.6 + 0.4 * drop });
      }
      const k = prog(t, nameAt, 0.7);
      put(name, { o: k, x: (1 - k) * -70, blur: (1 - k) * 10 });
      rise(tagline, t, sloganAt - 0.1);
      pills.forEach((pill, i) => pop(pill, t, spread + i * 0.18));
    };
  },

  // Uma funcionalidade mostrada na tela real: a câmera aproxima, o cursor clica, os destaques aparecem.
  tela(root, scene, { cue, sfx, dur, brand, sizes, targets, icon }) {
    root.classList.add("light");
    const head = ui.header(root, scene.rotulo, scene.titulo);
    const moments = (scene.momentos ?? [])
      .map((moment) => ({ ...moment, at: cue(moment.quando ?? 0, moment.mais ?? 0) }))
      .sort((a, b) => a.at - b.at);

    let current = scene.imagem;
    for (const moment of moments) {
      moment.before = current;
      current = moment.trocar ?? current;
      moment.after = current;
    }
    const images = [scene.imagem, ...moments.filter((m) => m.trocar).map((m) => m.trocar)];
    const view = ui.browser(root, sizes, images, scene.aba ?? brand.nome);
    const pad = view.width / 220;
    const rectOf = (reference, image) => {
      if (Array.isArray(reference)) return reference;
      const rect = targets[image]?.[reference];
      if (!rect) throw new Error(`cena "${scene.id}": o alvo "${reference}" não existe em telas/alvos.json para ${image}`);
      return rect;
    };

    // Câmera: parte da tela inteira e chega a cada foco no instante certo.
    const camera = [[0, ui.focus(view)]];
    for (const moment of moments) {
      if (moment.foco === undefined) continue;
      const rect = moment.foco === "tudo" ? null : rectOf(moment.foco, moment.clicar ? moment.before : moment.after);
      const arrive = moment.clicar ? moment.at - 0.15 : moment.at + 0.35;
      const start = Math.max(arrive - 0.9, camera.at(-1)[0]);
      camera.push([start, camera.at(-1)[1]]);
      camera.push([Math.max(arrive, start + 0.2), ui.focus(view, rect, moment.zoom)]);
    }
    const [lastTime, lastShot] = camera.at(-1);
    if (lastTime < dur) camera.push([dur, { ...lastShot, z: lastShot.z * 1.025 }]);

    const clicks = moments.filter((m) => m.clicar).map((m) => {
      sfx(m.at, "click");
      return { at: m.at, rect: rectOf(m.clicar, m.before), pointer: ui.cursor(root) };
    });
    const swaps = moments.filter((m) => m.trocar).map((m) => {
      const at = m.clicar ? m.at + 0.25 : m.at;
      sfx(at, m.clicar ? "success" : "pop");
      return { at, layer: view.layers[images.indexOf(m.trocar)] };
    });
    // Um destaque some quando a câmera ou a tela muda.
    const marks = moments.filter((m) => m.destacar).map((m) => {
      sfx(m.at, "tick");
      const next = moments.find((other) => other.at > m.at && (other.foco !== undefined || other.trocar || other.destacar));
      return { at: m.at, out: next ? next.at - 0.3 : Infinity, rect: rectOf(m.destacar, m.after), node: ui.ring(root) };
    });
    const typing = moments.filter((m) => m.digitar).map((m) => {
      const [x, y, w, h] = rectOf(m.digitar.alvo, m.after);
      // Um pouco para dentro, para a borda do campo continuar visível.
      const edge = h * 0.05;
      const node = add(view.camera, `<div class="typed" style="left:${x + edge}px;top:${y + edge}px;width:${w - edge * 2}px;height:${h - edge * 2}px;line-height:${h - edge * 2}px;font-size:${h * 0.36}px;padding-left:${h * 0.24}px"></div>`);
      sfx(m.at, "count");
      const next = swaps.find((swap) => swap.at > m.at);
      return { at: m.at, text: m.digitar.texto, node, out: next ? next.at : Infinity };
    });
    const cards = moments.filter((m) => m.aviso).map((m) => {
      const at = m.clicar ? m.at + 0.35 : m.at;
      sfx(at, "pop");
      return { at, side: m.aviso.lado ?? "direita", node: ui.floating(root, icon(m.aviso.icone ?? "check"), m.aviso) };
    });
    cards.forEach((card, i) => {
      const next = cards.slice(i + 1).find((other) => other.side === card.side);
      card.out = next ? next.at - 0.2 : Infinity;
    });

    return (t) => {
      rise(head, t, 0.1);
      ui.intro(view, t);
      const project = ui.aim(view, ui.keys(t, camera));
      swaps.forEach(({ at, layer }) => (layer.style.opacity = prog(t, at, 0.35)));
      clicks.forEach(({ at, rect: [x, y, w, h], pointer }) => ui.pointAt(pointer, t, project(x + w * 0.55, y + h * 0.6), at));
      marks.forEach(({ at, out, rect, node }) => {
        ui.place(node, project, rect, pad);
        node.style.opacity = prog(t, at, 0.25) * (1 - prog(t, out, 0.25));
      });
      typing.forEach(({ at, text, node, out }) => {
        const length = Math.min(1.8, text.length * 0.08);
        node.textContent = text.slice(0, Math.round(text.length * prog(t, at, length, E.linear)));
        node.style.opacity = t >= at && t < out ? 1 : 0;
      });
      cards.forEach(({ at, out, node }) => pop(node, t, at, { out }));
    };
  },

  // Uma automação, passo a passo, com a página em que ela trabalha ao lado.
  passos(root, scene, { cue, sfx, dur, sizes, icon }) {
    root.classList.add("light");
    const head = ui.header(root, scene.rotulo, scene.titulo);
    const panel = add(root, `<div class="steps"></div>`);
    const steps = (scene.passos ?? []).slice(0, 4).map((step, i) => ({
      node: add(panel, `<div class="step"><div class="ico">${icon(step.icone)}</div><span>${step.texto}</span></div>`),
      at: cue(step.quando ?? 1 + i * 1.2),
    }));
    const bot = add(
      root,
      `<div class="bot"><div class="bar">${icon("bot")}<b>${scene.janela ?? "Automação"}</b></div><div class="page"><img class="shot" src="/projeto/${scene.imagem}" /><div class="scan"></div></div></div>`,
    );
    const shot = bot.querySelector(".shot");
    const scan = bot.querySelector(".scan");
    const size = sizes[scene.imagem];
    const travel = Math.max((size.height * 1000) / size.width - 708, 0);
    const begin = steps[0]?.at ?? 1;
    const card = scene.aviso && { node: ui.floating(root, icon(scene.aviso.icone ?? "check"), scene.aviso), at: cue(scene.aviso.quando ?? dur * 0.75) };
    steps.forEach(({ at }) => sfx(at, "tick"));
    sfx(begin, "whoosh");
    if (card) sfx(card.at, "success");

    return (t) => {
      rise(head, t, 0.1);
      steps.forEach(({ node, at }, i) => {
        const k = prog(t, 0.45 + i * 0.14, 0.5);
        put(node, { o: k, x: (1 - k) * -60 });
        node.classList.toggle("on", t >= at);
      });
      const k = prog(t, 0.35, 0.8);
      put(bot, { o: prog(t, 0.35, 0.35), y: (1 - k) * 110 });
      const down = prog(t, begin, Math.max(dur - begin - 1, 1), E.inOut);
      shot.style.transform = `translateY(${-travel * down}px)`;
      const sweep = prog(t, begin, 1.6, E.inOut);
      scan.style.top = `${sweep * 700}px`;
      scan.style.opacity = prog(t, begin, 0.15) * (1 - prog(t, begin + 1.5, 0.2));
      if (card) pop(card.node, t, card.at);
    };
  },

  // Encerramento com o nome, o slogan e a empresa.
  final(root, scene, { cue, sfx, brand }) {
    root.classList.add("white");
    const drift = ui.backdrop(root);
    const logo = wordmark(root, brand, 230);
    const mascot = logo.querySelector("img");
    const tagline = add(root, `<div class="center tagline" style="top:490px;font-size:58px">${scene.slogan ?? ""}</div>`);
    const group = company(root, brand, 135, 695);
    const footer = add(root, `<div class="center companies">${scene.rodape ?? ""}</div>`);
    const sloganAt = cue(scene.quandoSlogan ?? 1.6);
    sfx(0.2, "impact");
    sfx(0.9, "pop");

    return (t) => {
      drift(t);
      put(logo, { o: prog(t, 0.2, 0.35), s: 0.8 + 0.2 * prog(t, 0.2, 0.8, E.back) });
      if (mascot) mascot.style.transform = `translateY(${Math.sin(t * 3) * 6}px)`;
      put(group, { o: prog(t, 0.9, 0.3), s: 0.75 + 0.25 * prog(t, 0.9, 0.7, E.back) });
      rise(footer, t, 1.3);
      rise(tagline, t, sloganAt - 0.15);
    };
  },
};
