/* AGENT SMITH, the world behind the page: his code, columns of green falling over the dark that only ever spell SMITH.
   The rain-soaked street (street.js, three.js, his agents standing in the downpour; scrolling walks you down it) can sit
   behind it: STREET, off now. Drawn at about 30 fps, never in a hidden tab; reduced motion: one still frame. */
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const STREET = false; // the 3D street (street.js) behind the page: taken out (the fight still has its own)
let started = false;

function code() {
  const cv = document.createElement("canvas");
  cv.className = "sm-code";
  cv.setAttribute("aria-hidden", "true");
  document.body.prepend(cv);
  const c = cv.getContext("2d");
  let W = 0,
    H = 0,
    cols = [],
    F = 15;
  const size = () => {
    W = innerWidth;
    H = innerHeight;
    const d = Math.min(1.5, devicePixelRatio || 1);
    cv.width = W * d;
    cv.height = H * d;
    c.setTransform(d, 0, 0, d, 0, 0);
    F = W < 600 ? 13 : 16;
    cols = Array.from({ length: Math.ceil(W / (F * 1.6)) }, (_, i) => ({
      x: i * F * 1.6 + 4,
      y: Math.random() * H * 1.5 - H,
      v: 60 + Math.random() * 140,
      k: (Math.random() * 5) | 0,
      a: 0.12 + Math.random() * 0.3,
    }));
  };
  size();
  addEventListener("resize", size);
  const WORD = "SMITH";
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || window.SMITH_STREET_PAUSE) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    c.clearRect(0, 0, W, H);
    c.font = `600 ${F}px "IBM Plex Mono", monospace`;
    c.textAlign = "center";
    cols.forEach((col) => {
      if (!reduce) col.y += col.v * dt;
      if (col.y - 16 * F > H) {
        col.y = -Math.random() * H * 0.5;
        col.v = 60 + Math.random() * 140;
      }
      for (let j = 0; j < 16; j++) {
        const y = col.y - j * F * 1.15;
        if (y < -F || y > H + F) continue;
        const a = (j === 0 ? 1 : (1 - j / 16) * 0.7) * col.a;
        c.fillStyle =
          j === 0
            ? `rgba(220,255,230,${a.toFixed(3)})`
            : `rgba(80,190,110,${a.toFixed(3)})`;
        c.fillText(WORD[(col.k + j) % 5], col.x, y);
      }
    });
    if (reduce) return;
  }
  requestAnimationFrame(frame);
}

export async function mount() {
  if (started || window.top !== window) return;
  started = true;
  code();
  if (!STREET) return; // (the 3D street behind the page is off: his code over the dark)
  // the street is heavy to build: it waits until the entrance has played, so the rain and the lightning stay smooth
  await new Promise((res) => {
    const ok = () => document.documentElement.dataset.enter === "done";
    if (ok()) return res();
    const t = setInterval(() => {
      if (ok()) {
        clearInterval(t);
        res();
      }
    }, 100);
    setTimeout(() => {
      clearInterval(t);
      res();
    }, 9000);
  });
  const cv = document.createElement("canvas");
  cv.className = "sm-street";
  cv.setAttribute("aria-hidden", "true");
  document.body.prepend(cv);
  let S;
  try {
    const { createStreet } = await import("./street.js");
    S = createStreet({
      canvas: cv,
      quality: "low",
      agents: innerWidth < 700 ? 3 : 6,
    });
  } catch (e) {
    console.error("smith: the street failed (no WebGL?)", e);
    cv.remove();
    return;
  }
  window.SMITH_STREET = S;
  addEventListener("resize", () => S.resize());
  await Promise.race([S.ready, new Promise((r) => setTimeout(r, 2500))]);
  const t0 = performance.now();
  let last = t0,
    lastDraw = 0;
  const room = document.getElementById("architect");
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden || (room && !room.hidden) || window.SMITH_STREET_PAUSE)
      return; // (the fight has the street)
    if (now - lastDraw < 32) return;
    lastDraw = now;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // walking down the street as you go down the page (or along it, walking sideways)
    const m = document.documentElement.scrollHeight - innerHeight,
      u = m > 0 ? Math.min(1, scrollY / m) : 0;
    const z = 9 - u * 26,
      sway = Math.sin(now / 2400) * 0.15;
    S.setCamera(
      sway,
      1.72 + Math.sin(now / 700) * 0.015,
      z,
      sway * 0.5,
      1.55,
      z - 30,
    );
    S.update((now - t0) / 1000, dt);
    if (reduce) return;
  }
  if (reduce) {
    S.update(0, 0);
    return;
  }
  requestAnimationFrame(frame);
}
