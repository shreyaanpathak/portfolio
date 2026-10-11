/* AGENT SMITH, the entrance: dark, and heavy rain coming down hard through a green gloom; then lightning, and in
   its flash the page is there; the rain thins away. */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function enter(api) {
  const el = document.createElement("div");
  el.className = "sm-enter";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = '<canvas></canvas><i class="flash"></i>';
  document.body.appendChild(el);
  api.uncover();
  const cv = el.querySelector("canvas"),
    W = innerWidth,
    H = innerHeight,
    dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = W * dpr;
  cv.height = H * dpr;
  const c = cv.getContext("2d");
  c.scale(dpr, dpr);
  // rain: long streaks, slanted, three depths
  const drops = Array.from({ length: Math.round((W * H) / 2600) }, () => ({
    x: Math.random() * W,
    y: Math.random() * H,
    z: Math.random(),
  }));
  let dark = 1,
    run = true,
    last = performance.now();
  (function frame(now) {
    if (!run) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    c.clearRect(0, 0, W, H);
    c.fillStyle = `rgba(3,9,5,${(0.96 * dark).toFixed(3)})`;
    c.fillRect(0, 0, W, H);
    c.lineCap = "round";
    drops.forEach((d) => {
      const v = 900 + d.z * 1500,
        len = 18 + d.z * 40;
      d.y += v * dt;
      d.x -= v * 0.18 * dt;
      if (d.y > H) {
        d.y = -len;
        d.x = Math.random() * W * 1.2;
      }
      c.strokeStyle = `rgba(${(150 + d.z * 80) | 0},${(200 + d.z * 55) | 0},${(160 + d.z * 60) | 0},${(0.12 + d.z * 0.3) * Math.max(0.25, dark)})`;
      c.lineWidth = 0.6 + d.z * 1.2;
      c.beginPath();
      c.moveTo(d.x, d.y);
      c.lineTo(d.x + len * 0.18, d.y - len);
      c.stroke();
    });
    requestAnimationFrame(frame);
  })(last);
  await wait(1000);
  // lightning: two strokes of white, and in them the page
  const flash = el.querySelector(".flash");
  flash.animate(
    [
      { opacity: 0 },
      { opacity: 1, offset: 0.08 },
      { opacity: 0.25, offset: 0.22 },
      { opacity: 0.95, offset: 0.3 },
      { opacity: 0 },
    ],
    { duration: 900, easing: "linear", fill: "forwards" },
  );
  await wait(90);
  dark = 0;
  await wait(900);
  await el
    .animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 400,
      fill: "forwards",
    })
    .finished.catch(() => {});
  run = false;
  el.remove();
}
