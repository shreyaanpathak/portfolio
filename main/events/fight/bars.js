/* THE FIGHT, the health bars: a solid bar on a dark track, the code flowing inside its fill (glyphs drifting along
   it, glowing white, as the Matrix's rain does); a blow flashes it white where it took the health, and the glyphs that were there
   are knocked loose and fall away, fading. Yours in the Matrix's green, his in his world's darker one (his fills
   from the right).
     makeCodeBar(canvas, {ink, rtl}) -> {set(frac), update(dt)}
       ink: [r, g, b] the fill; rtl: filled from the right; set: 0..1, each frame; update: dt seconds (real), each frame */
export const GL = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789";
// the bar (px: its height, the glyphs' size and spacing, their drift a second), the knocked-loose glyphs (gravity
// px/s², their life s), the flash (s)
export const BAR = {
  h: 16,
  glyph: 12,
  step: 10,
  drift: 14,
  gravity: 420,
  life: [0.5, 1],
  flash: 0.25,
  flicker: 2,
};
const TOP = 3; // (the bar's top, px from the canvas top: the glyphs knocked loose fall the rest of its height)
const any = () => GL[Math.floor(Math.random() * GL.length)];

export function makeCodeBar(
  canvas,
  { ink = [150, 255, 190], rtl = false } = {},
) {
  const c = canvas.getContext("2d"),
    falling = [];
  let shown = 1,
    w = 0,
    h = 0,
    dpr = 1,
    flow = 0,
    flash = 0,
    cells = [];
  const fit = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    w = canvas.clientWidth;
    h = canvas.clientHeight || 60;
    canvas.width = Math.max(1, w * dpr);
    canvas.height = Math.max(1, h * dpr);
    cells = Array.from({ length: Math.ceil(w / BAR.step) + 2 }, any);
  };
  const ch = (v, k) => Math.min(255, Math.round(v * k)),
    rgb = (a, k = 1) =>
      `rgba(${ch(ink[0], k)},${ch(ink[1], k)},${ch(ink[2], k)},${a})`; // (each channel kept within 255: a gradient refuses more)
  const span = (f) => (rtl ? [w * (1 - f), w] : [0, w * f]); // (the filled part's left and right, px)
  function set(frac) {
    frac = Math.max(0, Math.min(1, frac));
    if (!w) fit();
    if (frac < shown - 0.002) {
      // (a blow: the glyphs where it took the health knocked loose, and a flash)
      const [a0, a1] = span(shown),
        [b0, b1] = span(frac),
        lo = rtl ? a0 : b1,
        hi = rtl ? b0 : a1;
      for (let x = lo; x < hi; x += BAR.step)
        falling.push({
          x,
          y: TOP + BAR.h / 2,
          vx: (Math.random() - 0.5) * 50,
          vy: -40 - Math.random() * 60,
          ch: any(),
          t: 0,
          life: BAR.life[0] + Math.random() * (BAR.life[1] - BAR.life[0]),
        });
      flash = BAR.flash;
    }
    shown = frac;
  }
  function update(dt) {
    if (canvas.clientWidth !== w) fit();
    flow += dt * BAR.drift;
    flash = Math.max(0, flash - dt);
    for (let i = 0; i < cells.length; i++)
      if (Math.random() < (BAR.flicker * dt) / 4) cells[i] = any();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    // the track, and the fill
    c.fillStyle = "rgba(0,18,8,.6)";
    c.strokeStyle = rgb(0.35);
    c.lineWidth = 1;
    c.beginPath();
    c.roundRect(0.5, TOP + 0.5, w - 1, BAR.h, 3);
    c.fill();
    c.stroke();
    const [x0, x1] = span(shown);
    if (x1 > x0) {
      const g = c.createLinearGradient(0, TOP, 0, TOP + BAR.h);
      g.addColorStop(0, rgb(0.95, 1.05));
      g.addColorStop(1, rgb(0.85, 0.7));
      c.save();
      c.beginPath();
      c.roundRect(x0 + 1, TOP + 1, x1 - x0 - 2, BAR.h - 2, 2);
      c.clip();
      c.shadowBlur = 8;
      c.shadowColor = rgb(0.8);
      c.fillStyle = g;
      c.fillRect(x0, TOP, x1 - x0, BAR.h);
      c.shadowBlur = 0;
      // the code inside it, drifting along
      c.font = `700 ${BAR.glyph}px "IBM Plex Mono", monospace`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "rgba(245,255,248,.95)";
      c.shadowBlur = 6;
      c.shadowColor = "rgba(255,255,255,.9)";
      const off = flow % BAR.step;
      for (let i = 0; i < cells.length; i++) {
        const x = rtl ? w - i * BAR.step + off : i * BAR.step - off;
        if (x >= x0 - BAR.step && x <= x1 + BAR.step)
          c.fillText(cells[i], x, TOP + BAR.h / 2 + 0.5);
      }
      c.shadowBlur = 0;
      // the leading edge, bright; a blow's flash over it all
      c.fillStyle = "rgba(235,255,240,.9)";
      c.fillRect(rtl ? x0 : x1 - 2, TOP, 2, BAR.h);
      if (flash > 0) {
        c.fillStyle = `rgba(255,255,255,${(flash / BAR.flash) * 0.7})`;
        c.fillRect(x0, TOP, x1 - x0, BAR.h);
      }
      c.restore();
    }
    // the glyphs knocked loose
    c.font = `700 ${BAR.glyph + 2}px "IBM Plex Mono", monospace`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (let i = falling.length - 1; i >= 0; i--) {
      const p = falling[i];
      p.t += dt;
      if (p.t >= p.life) {
        falling.splice(i, 1);
        continue;
      }
      p.vy += BAR.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      c.fillStyle = rgb(0.9 * (1 - p.t / p.life));
      c.fillText(p.ch, p.x, p.y);
    }
  }
  fit();
  return { set, update };
}
