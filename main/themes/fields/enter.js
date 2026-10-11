/* THE FIELDS, the entrance: pitch black, then the pod tower comes on row by row from the ground up, each ring of
   pods lighting ember red from inside as the power reaches it, until the whole page is lit. */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function enter(api) {
  const cv = document.createElement("canvas");
  cv.className = "fl-enter";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const W = innerWidth,
    H = innerHeight,
    dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * dpr;
  cv.height = H * dpr;
  const c = cv.getContext("2d");
  c.scale(dpr, dpr);
  api.uncover();
  const ROWS = W < 600 ? 9 : 12,
    rh = H / ROWS,
    STEP = 150,
    FADE = 420,
    D = ROWS * STEP + FADE + 200;
  // the pods on each row: ovals spaced along it, a little uneven, like the tower's rings
  const pods = Array.from({ length: ROWS }, (_, r) => {
    const n = Math.ceil(W / 70) + 1,
      out = [];
    for (let k = 0; k < n; k++)
      out.push({
        x: k * 70 + (r % 2) * 35 + (Math.random() - 0.5) * 10,
        w: 22 + Math.random() * 8,
        d: Math.random() * 120,
      });
    return out;
  });
  const t0 = performance.now();
  await new Promise((res) =>
    (function frame(now) {
      const t = now - t0;
      c.clearRect(0, 0, W, H);
      for (let r = 0; r < ROWS; r++) {
        const on = (ROWS - 1 - r) * STEP,
          k = Math.min(1, Math.max(0, (t - on) / FADE)); // bottom row first
        const y = r * rh;
        // the dark, lifting off this row
        c.fillStyle = `rgba(5,1,1,${(1 - k).toFixed(3)})`;
        c.fillRect(0, y, W, rh + 1);
        if (k <= 0 || k >= 1) continue;
        // the ring's pods catching: a hot ember inside each, a red bloom round it, strongest as the row comes on
        const glow = Math.sin(k * Math.PI);
        pods[r].forEach((p) => {
          const kk = Math.min(1, Math.max(0, (t - on - p.d) / 260));
          if (!kk) return;
          const cx = p.x,
            cy = y + rh * 0.55,
            g = c.createRadialGradient(cx, cy, 0, cx, cy, p.w * 1.8);
          g.addColorStop(
            0,
            `rgba(255,190,120,${(0.95 * glow * kk).toFixed(3)})`,
          );
          g.addColorStop(
            0.35,
            `rgba(240,64,44,${(0.6 * glow * kk).toFixed(3)})`,
          );
          g.addColorStop(1, "rgba(120,10,6,0)");
          c.fillStyle = g;
          c.beginPath();
          c.ellipse(cx, cy, p.w * 1.8, p.w * 1.3, 0, 0, Math.PI * 2);
          c.fill();
        });
        c.fillStyle = `rgba(255,90,60,${(0.5 * glow).toFixed(3)})`;
        c.fillRect(0, y + rh - 1, W, 1.5); // the power line reaching it
      }
      if (t < D) requestAnimationFrame(frame);
      else res();
    })(t0),
  );
  cv.remove();
  await wait(0);
}
