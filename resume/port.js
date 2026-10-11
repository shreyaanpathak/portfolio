/* THE MAINFRAME, the port drawn (mainframe.js): a round opening onto the machines, their gold code falling in it,
   ringed by glyphs that light one by one as it fills (port.dataset.p, 0..1); all of them lit once it's connected
   (.lit), and dark and still while the machines are out of reach (.out). It draws while the port is on the page.
     drawPort(canvas, port, size)   size: css px across
   RING: the glyphs round it (how many, how far out, their size, how fast they turn); OPEN: the opening's radius;
   RAIN: its columns of falling code, their speed (all as shares of the size, and per second). */
const GL = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ0123456789";
const RING = { n: 36, r: 0.43, size: 0.075, turn: 0.12 },
  OPEN = { r: 0.31 },
  RAIN = { cols: 9, speed: 0.55, trail: 6 };
const RIMS = [
  [0.485, 0.28],
  [0.375, 0.5],
  [0.315, 0.7],
]; // (the socket's rims: radius, how bright)

export function drawPort(cv, port, size) {
  const dpr = Math.min(devicePixelRatio || 1, 2),
    c = cv.getContext("2d"),
    S = size,
    R = S / 2;
  cv.width = S * dpr;
  cv.height = S * dpr;
  c.scale(dpr, dpr);
  const ring = Array.from(
    { length: RING.n },
    () => GL[(Math.random() * GL.length) | 0],
  );
  const cols = Array.from({ length: RAIN.cols }, () => ({
    y: Math.random(),
    v: 0.7 + Math.random() * 0.6,
    g: Array.from(
      { length: RAIN.trail },
      () => GL[(Math.random() * GL.length) | 0],
    ),
  }));
  const t0 = performance.now();
  let last = t0;
  (function frame(now) {
    if (!port.isConnected) return;
    const t = (now - t0) / 1000,
      dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const p = +port.dataset.p || 0,
      lit = port.classList.contains("lit"),
      out = port.classList.contains("out"),
      k = out ? 0.12 : lit ? 1 : 0.35 + 0.65 * p;
    c.clearRect(0, 0, S, S);
    // the socket: dark metal, its rims catching the gold
    const bg = c.createRadialGradient(R, R, R * 0.2, R, R, R);
    bg.addColorStop(0, "#0b0700");
    bg.addColorStop(0.7, "#140d00");
    bg.addColorStop(1, "rgba(20,13,0,0)");
    c.fillStyle = bg;
    c.beginPath();
    c.arc(R, R, R, 0, Math.PI * 2);
    c.fill();
    for (const [r, a] of RIMS) {
      c.strokeStyle = `rgba(255,201,74,${(a * (0.4 + 0.6 * k)).toFixed(2)})`;
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(R, R, S * r, 0, Math.PI * 2);
      c.stroke();
    }
    // the opening: the machines' code falling in it, brighter as it fills
    c.save();
    c.beginPath();
    c.arc(R, R, S * OPEN.r, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = "#020100";
    c.fillRect(0, 0, S, S);
    const fs = S * 0.062,
      w = (S * OPEN.r * 2) / RAIN.cols;
    c.font = `600 ${fs.toFixed(1)}px "IBM Plex Mono", ui-monospace, monospace`;
    c.textAlign = "center";
    cols.forEach((col, i) => {
      if (!out) col.y = (col.y + dt * RAIN.speed * col.v * (0.5 + k)) % 1.4;
      const x = R - S * OPEN.r + w * (i + 0.5),
        y0 = (col.y - 0.2) * S;
      col.g.forEach((g, j) => {
        const a = (1 - j / RAIN.trail) * k;
        c.fillStyle = j
          ? `rgba(255,190,70,${(a * 0.7).toFixed(2)})`
          : `rgba(255,240,200,${a.toFixed(2)})`;
        c.fillText(g, x, y0 - j * fs);
      });
      if (Math.random() < 0.04)
        col.g[(Math.random() * RAIN.trail) | 0] =
          GL[(Math.random() * GL.length) | 0];
    });
    const glow = c.createRadialGradient(R, R, 0, R, R, S * OPEN.r);
    glow.addColorStop(0, `rgba(255,214,110,${(0.18 * k).toFixed(2)})`);
    glow.addColorStop(1, "rgba(255,214,110,0)");
    c.fillStyle = glow;
    c.fillRect(0, 0, S, S);
    c.restore();
    // the ring: a glyph for each step of the fill, lighting as it fills, turning slowly
    c.font = `600 ${(S * RING.size).toFixed(1)}px "IBM Plex Mono", ui-monospace, monospace`;
    c.textBaseline = "middle";
    ring.forEach((g, i) => {
      const on = lit || (!out && i / RING.n < p),
        a =
          (i / RING.n) * Math.PI * 2 + (out ? 0 : t * RING.turn) - Math.PI / 2;
      c.save();
      c.translate(R + Math.cos(a) * S * RING.r, R + Math.sin(a) * S * RING.r);
      c.rotate(a + Math.PI / 2);
      c.fillStyle = on ? "#FFEAB0" : `rgba(255,201,74,${out ? 0.12 : 0.24})`;
      c.shadowColor = "#FFC94A";
      c.shadowBlur = on ? 10 : 0;
      c.fillText(g, 0, 0);
      c.restore();
    });
    if (Math.random() < 0.05)
      ring[(Math.random() * RING.n) | 0] = GL[(Math.random() * GL.length) | 0];
    requestAnimationFrame(frame);
  })(t0);
}
