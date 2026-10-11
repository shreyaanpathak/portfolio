/* BROADCAST DEPTH, the entrance: total darkness in the tunnel, then the hovercraft's searchlight. Its pool of light
   comes in from the side, sweeping across the page through the dust, and finds it; then the ship's lights come up
   and the dark goes. */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export async function enter(api) {
  const el = document.createElement("div");
  el.className = "dp-enter";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = '<i class="dark"></i><i class="beam"></i><i class="dust"></i>';
  document.body.appendChild(el);
  api.uncover();
  const dark = el.querySelector(".dark"),
    beam = el.querySelector(".beam"),
    W = innerWidth,
    H = innerHeight,
    D = 1900;
  const t0 = performance.now();
  await new Promise((res) =>
    (function frame(now) {
      const u = Math.min(1, (now - t0) / D),
        e = ease(u);
      // the pool: in from the left, low, sweeping up and right; it widens as the ship turns its lamp on you
      const x = -0.15 * W + e * 0.7 * W,
        y = (0.75 - 0.32 * e) * H,
        rx = (0.16 + 0.25 * e) * W + (Math.max(0, u - 0.7) / 0.3) * W * 1.2,
        ry = rx * 0.62;
      dark.style.background = `radial-gradient(${rx.toFixed(0)}px ${ry.toFixed(0)}px at ${x.toFixed(0)}px ${y.toFixed(0)}px, rgba(4,8,12,0) 0, rgba(4,8,12,0) 55%, rgba(4,8,12,.6) 78%, #03060A 100%)`;
      beam.style.setProperty("--x", x.toFixed(0) + "px");
      beam.style.setProperty("--y", y.toFixed(0) + "px");
      beam.style.setProperty("--rx", (rx * 1.05).toFixed(0) + "px");
      beam.style.setProperty("--ry", (ry * 1.05).toFixed(0) + "px");
      if (u < 1) requestAnimationFrame(frame);
      else res();
    })(t0),
  );
  el.classList.add("done");
  await wait(450);
  el.remove();
}
