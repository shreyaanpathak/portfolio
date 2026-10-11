/* MOBIL AVE, the tunnel loop. Past the footer the page goes on into the tunnel: dark, rails running to a point, a
   small lit platform far off at the end of it. Keep scrolling past the end (wheel or touch, on purpose: a firm push,
   not a nudge) and you walk out of the tunnel at the top of the same platform: the dark closes in, the far light
   swells, and you're at the top with the strip lights on. Nothing is trapped: the loop only answers a deliberate wheel
   or swipe past the very bottom; the keyboard and screen readers get a plain link that does the same thing (and moves
   focus to the top), and the footer above stays reachable. Reduced motion: the link only, and it jumps. */
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function loop() {
  if (document.querySelector(".mb-runout")) return;
  const run = document.createElement("div");
  run.className = "mb-runout";
  run.innerHTML = `<svg class="mb-bore" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">${bore()}</svg>
    <i class="mb-far" aria-hidden="true"><b><span class="mb-name">MOBIL</span> AVE</b></i>
    <p class="mb-eol"><span>End of the line.</span> This line runs in a loop: the tunnel comes out at the top of the same platform.
    <a href="#top" class="mb-back">Walk through to the top</a></p>`;
  const foot = document.querySelector("body > footer");
  (foot || document.querySelector("main")).after(run);
  const far = run.querySelector(".mb-far");
  const link = run.querySelector(".mb-back");
  let busy = false,
    acc = 0,
    accT = 0,
    raf = 0,
    ty0 = null,
    inView = false;
  const atEnd = () =>
    scrollY + innerHeight >= document.documentElement.scrollHeight - 2;

  // walking into it: the far light grows as you go
  new IntersectionObserver((es) => {
    inView = es[0].isIntersecting;
    if (inView) tick();
  }).observe(run);
  function tick() {
    if (raf || !inView) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = run.getBoundingClientRect(),
        p = Math.min(1, Math.max(0, (innerHeight - r.top) / r.height));
      far.style.transform = `translate(-50%,-50%) scale(${(0.55 + p * 0.7).toFixed(3)})`;
    });
  }
  addEventListener("scroll", tick, { passive: true });

  // past the end: a firm push on the wheel or a swipe up at the very bottom
  addEventListener(
    "wheel",
    (e) => {
      if (busy || reduce || e.deltaY <= 0 || e.ctrlKey || !atEnd()) {
        if (e.deltaY < 0) acc = 0;
        return;
      }
      acc += Math.min(120, e.deltaY);
      clearTimeout(accT);
      accT = setTimeout(() => (acc = 0), 500);
      if (acc > 260) {
        acc = 0;
        through(false);
      }
    },
    { passive: true },
  );
  addEventListener(
    "touchstart",
    (e) => {
      ty0 = atEnd() ? e.touches[0].clientY : null;
    },
    { passive: true },
  );
  addEventListener(
    "touchmove",
    (e) => {
      if (
        ty0 !== null &&
        !busy &&
        !reduce &&
        ty0 - e.touches[0].clientY > 110 &&
        atEnd()
      ) {
        ty0 = null;
        through(false);
      }
    },
    { passive: true },
  );
  link.addEventListener("click", (e) => {
    e.preventDefault();
    through(true);
  });

  // the walk through: the dark closes in, the light at the far end swells, and you come out at the top
  async function through(focus) {
    if (busy) return;
    busy = true;
    const veil = document.createElement("div");
    veil.className = "mb-veil";
    veil.setAttribute("aria-hidden", "true");
    veil.innerHTML = "<i></i>";
    document.body.appendChild(veil);
    try {
      if (!reduce) {
        const glow = veil.firstChild;
        veil.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 520,
          easing: "ease-in",
          fill: "forwards",
        });
        glow.animate(
          [
            { transform: "translate(-50%,-50%) scale(.2)", opacity: 0.0 },
            { opacity: 0.9, offset: 0.5 },
            { transform: "translate(-50%,-50%) scale(6)", opacity: 1 },
          ],
          {
            duration: 1100,
            easing: "cubic-bezier(.6,0,.9,.5)",
            fill: "forwards",
          },
        );
        await wait(1080);
      }
      scrollTo({ top: 0, behavior: "instant" });
      if (window.MOBIL && window.MOBIL.lamps) window.MOBIL.lamps.cut(90);
      if (focus) {
        const b = document.querySelector(".nav .brand");
        if (b) b.focus({ preventScroll: true });
      }
      sign();
      if (!reduce) {
        await wait(60);
        await veil
          .animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: 900,
            easing: "ease-out",
            fill: "forwards",
          })
          .finished.catch(() => {});
      }
    } finally {
      veil.remove();
      busy = false;
    }
  }
  // a quiet note at the top, so the jump reads as the loop it is
  function sign() {
    const s = document.createElement("div");
    s.className = "mb-again";
    s.setAttribute("role", "status");
    s.innerHTML =
      '<b><span class="mb-name">MOBIL</span> AVE</b><small>platform 01, again</small>';
    document.body.appendChild(s);
    requestAnimationFrame(() => s.classList.add("on"));
    setTimeout(() => {
      s.classList.remove("on");
      setTimeout(() => s.remove(), 700);
    }, 2600);
  }
  window.MOBIL = Object.assign(window.MOBIL || {}, {
    fire: Object.assign((window.MOBIL || {}).fire || {}, {
      loop: () => through(false),
    }),
  });
}

// the bore of the tunnel in perspective: rings of the lining closing on a point, the rails converging, cables
function bore() {
  const cx = 500,
    cy = 420;
  let s = "";
  for (let k = 0; k < 9; k++) {
    const t = Math.pow(0.72, k),
      w = 1000 * t * 0.62,
      h = 900 * t * 0.66;
    s += `<rect x="${(cx - w).toFixed(1)}" y="${(cy - h * 0.62).toFixed(1)}" width="${(w * 2).toFixed(1)}" height="${(h * 1.62).toFixed(1)}" rx="${(w * 0.9).toFixed(1)}" ry="${(h * 0.8).toFixed(1)}" fill="none" stroke="rgba(150,210,180,${(0.03 + 0.05 * t).toFixed(3)})" stroke-width="${(1 + 5 * t).toFixed(1)}"/>`;
  }
  s += `<path d="M300 1000L${cx - 5} ${cy + 30}M700 1000L${cx + 5} ${cy + 30}" stroke="rgba(170,200,185,.32)" stroke-width="3"/>`;
  s += `<path d="M380 1000L${cx - 2} ${cy + 30}M620 1000L${cx + 2} ${cy + 30}" stroke="rgba(170,200,185,.14)" stroke-width="2"/>`;
  for (let k = 0; k < 14; k++) {
    const t = Math.pow(0.8, k),
      y = cy + 30 + (1000 - cy - 30) * t,
      hw = 230 * t + 6;
    s += `<path d="M${cx - hw} ${y.toFixed(1)}H${cx + hw}" stroke="rgba(120,150,135,${(0.05 + 0.12 * t).toFixed(3)})" stroke-width="${(1 + 5 * t).toFixed(1)}"/>`;
  }
  s += `<path d="M0 180Q250 260 ${cx - 8} ${cy - 10}M0 220Q260 300 ${cx - 8} ${cy - 4}M1000 200Q760 270 ${cx + 8} ${cy - 8}" stroke="rgba(0,0,0,.6)" stroke-width="5" fill="none"/>`;
  return s;
}
