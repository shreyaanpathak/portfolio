// Falling code, shared by every effect that shows the page as code. Its colours come from the world
// (SKIN.fx.code = {head, rgb, glow}): Matrix green by default; a world that sees code differently (Smith's darker,
// regimented green, the Source's gold) changes it here once.
import { rand, wait, fx, reduce } from "./state.js";

export const GL =
  "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789Z:.=*+-<>¦";
const ink = () =>
  Object.assign(
    { head: "#E8FFF0", rgb: "69,224,127", glow: "#45E07F" },
    fx().code || {},
  );

// glyphs pre-drawn in brightness steps (0 = the white-hot head), so the rain is drawImage calls, not text
export function glyphSheet(cell, colours) {
  const k = Object.assign(ink(), colours || {});
  const dpr = Math.min(devicePixelRatio || 1, 2),
    L = 7,
    cv = document.createElement("canvas"),
    c = cv.getContext("2d");
  cv.width = GL.length * cell * dpr;
  cv.height = L * cell * dpr;
  c.scale(dpr, dpr);
  c.font = `${Math.round(cell * 0.82)}px "IBM Plex Mono", ui-monospace, monospace`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (let l = 0; l < L; l++) {
    c.shadowBlur = l ? 0 : 8;
    c.shadowColor = k.glow;
    c.fillStyle = l
      ? `rgba(${k.rgb},${(1 - ((l - 1) / (L - 1)) * 0.82).toFixed(2)})`
      : k.head;
    for (let i = 0; i < GL.length; i++)
      c.fillText(GL[i], i * cell + cell / 2, l * cell + cell / 2);
  }
  return { cv, cell, s: cell * dpr, L };
}
export const glyph = (c, sh, g, l, x, y) =>
  c.drawImage(sh.cv, g * sh.s, l * sh.s, sh.s, sh.s, x, y, sh.cell, sh.cell);
// one column of falling code per x cell; draw(c, dt, visible(px, py) -> alpha)
export function rainField(cols, rows, sh) {
  const glyphs = new Uint8Array(cols * rows).map(
    () => (Math.random() * GL.length) | 0,
  );
  const heads = Array.from({ length: cols }, () => ({
    y: rand(-rows * 0.3, rows * 1.1),
    v: rand(14, 30),
    len: (8 + Math.random() * 18) | 0,
  }));
  return (c, dt, alphaAt) => {
    for (let x = 0; x < cols; x++) {
      const h = heads[x];
      h.y += h.v * dt;
      if (h.y - h.len > rows) {
        h.y = rand(-8, 0);
        h.v = rand(14, 30);
        h.len = (8 + Math.random() * 18) | 0;
      }
      const hy = Math.floor(h.y);
      for (let k = 0; k < h.len; k++) {
        const y = hy - k;
        if (y < 0 || y >= rows) continue;
        const px = x * sh.cell,
          py = y * sh.cell,
          a = alphaAt(px, py);
        if (a <= 0) continue;
        if (Math.random() < 0.03)
          glyphs[y * cols + x] = (Math.random() * GL.length) | 0;
        c.globalAlpha = a;
        glyph(
          c,
          sh,
          glyphs[y * cols + x],
          k ? Math.min(sh.L - 1, 1 + (((k * (sh.L - 1)) / h.len) | 0)) : 0,
          px,
          py,
        );
      }
    }
    c.globalAlpha = 1;
  };
}
export function hiDPI(cv, w, h, cap = 1.5) {
  const dpr = Math.min(devicePixelRatio || 1, cap),
    c = cv.getContext("2d");
  cv.width = w * dpr;
  cv.height = h * dpr;
  cv.style.width = w + "px";
  cv.style.height = h + "px";
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  return c;
}

// the whole screen fills with code and goes dark behind it (leaving for another world, going to the terminal).
// Resolves after ms with the canvas still covering everything; the page is about to go.
export async function cover(ms = 900, colours) {
  const cv = document.createElement("canvas");
  cv.className = "mx-vision";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const W = innerWidth,
    H = innerHeight,
    c = hiDPI(cv, W, H, 1),
    draw = rainField(
      Math.ceil(W / 14),
      Math.ceil(H / 14),
      glyphSheet(14, colours),
    );
  const t0 = performance.now(),
    D = reduce ? 0 : ms;
  let last = t0;
  await Promise.race([
    wait(D + 500),
    new Promise((res) =>
      (function frame(now) {
        const t = now - t0,
          dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const dark = Math.max(0, Math.min(1, (t - D * 0.45) / (D * 0.3))); // the page goes; only the code is left (and stays a beat)
        c.clearRect(0, 0, W, H);
        if (dark) {
          c.globalAlpha = dark;
          c.fillStyle = "#000";
          c.fillRect(0, 0, W, H);
        }
        draw(c, dt, () => Math.min(1, t / 300) * (0.9 + 0.1 * dark));
        if (t < D) requestAnimationFrame(frame);
        else res();
      })(t0),
    ),
  ]);
  return cv;
}
