/* THE LAST CITY, mounted: the dressing lastcity.css styles, the air, and the lights.
   - Every section below the dock starts on a level: a riveted girder across the top with a hazard band, its bay
     stencilled on it, and sodium lamps hanging from it. The dock has the dome over it, where the shaft of light comes
     in; the contact section sits on the core, where the light ends.
   - Dust drifts through the air and glitters cold where it crosses the shaft; a few embers rise. One small canvas
     behind the content, at half resolution and 30 frames a second, paused while the tab is hidden, while the
     Architect's room is open or while something holds the city.
   - A lamp stutters now and then. A welder's sparks pour off a girder; a lift goes by in the shaft (SKIN.events).
   - SKIN.scene: a Sentinel dims the lamps, an EMP cuts them; everything stutters back on.
   Reduced motion: the dressing only, nothing moves. */
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];
const $ = (s) => document.querySelector(s);
const root = document.documentElement;
const busX = () =>
  parseFloat(getComputedStyle(root).getPropertyValue("--busx")) || 136;
const railMQ = matchMedia("(min-width: 1200px)");

/* ---------- the dressing ---------- */
// where each section's lamps hang (fractions across) and how far they drop
const LAMPS = {
  hero: [
    [0.47, 30],
    [0.93, 46],
  ],
  now: [
    [0.62, 38],
    [0.95, 26],
  ],
  projects: [
    [0.3, 44],
    [0.84, 30],
  ],
  skills: [
    [0.58, 34],
    [0.93, 50],
  ],
  experience: [
    [0.42, 30],
    [0.9, 44],
  ],
  writing: [
    [0.66, 40],
    [0.95, 28],
  ],
  faq: [
    [0.34, 36],
    [0.88, 46],
  ],
  contact: [
    [0.58, 32],
    [0.9, 42],
  ],
};
function dress(sec) {
  if (sec.querySelector(":scope > .lc-level, :scope > .lc-dome")) return;
  let html = "";
  if (sec.id === "hero")
    html += '<div class="lc-dome" aria-hidden="true"></div>';
  else
    html += `<div class="lc-level" aria-hidden="true" data-label="${sec.dataset.bay || ""} · ${sec.dataset.chip}"></div>`;
  (LAMPS[sec.id] || [[0.6, 36]]).forEach(([x, drop]) => {
    html += `<div class="lc-lamp" aria-hidden="true" style="left:${(x * 100).toFixed(1)}%;--drop:${drop}px;${sec.id === "hero" ? "top:0;" : ""}"><i></i><b></b></div>`;
  });
  if (sec.id === "contact")
    html += '<div class="lc-core" aria-hidden="true"></div>';
  sec.insertAdjacentHTML("afterbegin", html);
}

/* ---------- the air: dust motes, glittering cold in the shaft; a few embers ---------- */
function air(state) {
  const cv = document.createElement("canvas");
  cv.className = "lc-dust";
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const c = cv.getContext("2d"),
    K = 0.5; // half resolution: dust is soft anyway
  let W = 0,
    H = 0,
    motes = [],
    last = 0,
    lastY = scrollY,
    running = true;
  // pre-drawn sprites: a soft warm mote, a cold glint, an ember
  const sprite = (r, stops) => {
    const s = document.createElement("canvas");
    s.width = s.height = r * 2;
    const g = s.getContext("2d"),
      gr = g.createRadialGradient(r, r, 0, r, r, r);
    stops.forEach(([o, col]) => gr.addColorStop(o, col));
    g.fillStyle = gr;
    g.fillRect(0, 0, r * 2, r * 2);
    return s;
  };
  const SP = {
    mote: sprite(4, [
      [0, "rgba(230,205,170,.9)"],
      [0.45, "rgba(200,170,130,.35)"],
      [1, "rgba(200,170,130,0)"],
    ]),
    glint: sprite(5, [
      [0, "rgba(250,252,255,1)"],
      [0.35, "rgba(210,228,255,.55)"],
      [1, "rgba(190,214,250,0)"],
    ]),
    ember: sprite(5, [
      [0, "rgba(255,236,190,1)"],
      [0.3, "rgba(255,170,70,.75)"],
      [1, "rgba(230,100,20,0)"],
    ]),
  };
  function size() {
    W = Math.ceil(innerWidth * K);
    H = Math.ceil(innerHeight * K);
    cv.width = W;
    cv.height = H;
    const n = Math.round(Math.min(120, (innerWidth * innerHeight) / 14000));
    motes = Array.from({ length: n }, (_, i) =>
      spawn(i < n * 0.32, i % 14 === 0, true),
    );
  }
  function spawn(inShaft, ember, anywhere) {
    const bx = busX() * K,
      onRail = railMQ.matches;
    const x = inShaft && onRail ? bx + rand(-40, 40) * K * 2 : rand(0, W);
    return {
      x,
      y: anywhere ? rand(0, H) : ember ? H + 4 : rand(-4, H),
      z: rand(0.15, 1),
      vx: rand(-2, 2),
      vy: ember ? -rand(6, 14) : rand(-1.5, 3.5),
      ph: rand(0, 6.28),
      ember,
      a: ember ? rand(0.5, 0.9) : rand(0.25, 0.7),
      s: ember ? rand(0.5, 0.9) : rand(0.35, 1),
    };
  }
  function frame(t) {
    requestAnimationFrame(frame);
    if (!running || t - last < 32) return;
    const dt = Math.min(0.1, (t - (last || t)) / 1000);
    last = t;
    const dy = (scrollY - lastY) * K;
    lastY = scrollY;
    c.clearRect(0, 0, W, H);
    const light = state.light(),
      bx = busX() * K,
      onRail = railMQ.matches;
    if (light <= 0.02) return;
    for (let i = 0; i < motes.length; i++) {
      const m = motes[i];
      m.ph += dt * 0.7;
      m.x += (m.vx + Math.sin(m.ph) * 2.2) * dt * K * 2 * m.z;
      m.y += m.vy * dt * K * 2 * m.z - dy * (0.15 + m.z * 0.5);
      if (m.y < -10 || m.y > H + 10 || m.x < -10 || m.x > W + 10) {
        motes[i] = spawn(Math.random() < 0.32, m.ember, false);
        if (!m.ember) motes[i].y = dy > 0 ? H + 4 : dy < 0 ? -4 : rand(-4, H);
        continue;
      }
      const d = onRail ? Math.abs(m.x - bx) / K : 999;
      const lit = Math.exp(-((d / 38) ** 2));
      let sp = SP.mote,
        a = m.a * (0.25 + 0.45 * m.z),
        r = (1.2 + 2.2 * m.z) * m.s;
      if (m.ember) {
        sp = SP.ember;
        a = m.a * (0.6 + 0.4 * Math.sin(m.ph * 5));
        r = 2.4 * m.s;
      } else if (lit > 0.08) {
        sp = SP.glint;
        a = Math.min(1, a + lit * 0.9);
        r *= 1 + lit * 0.4;
      }
      c.globalAlpha = Math.max(0, Math.min(1, a * light));
      c.drawImage(sp, m.x - r, m.y - r, r * 2, r * 2);
    }
    c.globalAlpha = 1;
  }
  size();
  let rt = 0;
  addEventListener("resize", () => {
    clearTimeout(rt);
    rt = setTimeout(size, 200);
  });
  requestAnimationFrame(frame);
  return {
    pause(on) {
      running = !on;
      if (on) c.clearRect(0, 0, W, H);
    },
    canvas: cv,
  };
}

/* ---------- a welder up on a girder: sparks pour off it, and its arc lights the haze ---------- */
async function weld(state) {
  if (reduce || state.quiet()) return;
  const secs = [...document.querySelectorAll("main > section")].filter((s) => {
    const r = s.getBoundingClientRect();
    return r.top < innerHeight * 0.5 && r.bottom > innerHeight * 0.4;
  });
  const sec = pick(secs);
  if (!sec) return;
  // under the level's girder if it's on screen, otherwise high on the far wall at the edge of the page
  const lvl = sec.querySelector(":scope > .lc-level"),
    lr = lvl && lvl.getBoundingClientRect();
  const W0 = innerWidth,
    wide = W0 > 1300;
  const x = wide ? rand(W0 * 0.72, W0 * 0.95) : rand(W0 * 0.55, W0 * 0.92);
  const y =
    lr && lr.bottom > 70 && lr.bottom < innerHeight * 0.6
      ? lr.bottom - 4
      : rand(110, innerHeight * 0.35);
  const cw = 260,
    ch = 420,
    cv = document.createElement("canvas");
  cv.className = "lc-weld";
  cv.setAttribute("aria-hidden", "true");
  const K = Math.min(devicePixelRatio || 1, 1.5);
  cv.width = cw * K;
  cv.height = ch * K;
  Object.assign(cv.style, {
    left: x - cw / 2 + scrollX + "px",
    top: y + scrollY + "px",
    width: cw + "px",
    height: ch + "px",
  });
  document.body.appendChild(cv);
  const c = cv.getContext("2d");
  c.scale(K, K);
  const sparks = [],
    D = 2600,
    t0 = performance.now();
  let last = t0;
  await new Promise((res) =>
    (function frame(now) {
      if (!cv.isConnected) return res();
      const t = now - t0,
        dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (t < D * 0.8 && !state.quiet())
        for (let k = 0; k < 7; k++)
          sparks.push({
            x: cw / 2 + rand(-2, 2),
            y: 6,
            vx: rand(-70, 70),
            vy: rand(-40, 60),
            life: rand(0.6, 1.4),
            age: 0,
          });
      c.clearRect(0, 0, cw, ch);
      c.globalCompositeOperation = "lighter";
      for (const s of sparks) {
        const px = s.x,
          py = s.y;
        s.age += dt;
        s.vy += 420 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.y > ch - 6 && s.vy > 0) {
          s.vy *= -0.25;
          s.vx *= 0.5;
        } // a bounce off the deck below
        const k = s.age / s.life;
        if (k >= 1) continue;
        c.strokeStyle =
          k < 0.25
            ? `rgba(255,246,220,${1 - k})`
            : k < 0.6
              ? `rgba(255,184,90,${1 - k})`
              : `rgba(210,90,30,${(1 - k) * 0.9})`;
        c.lineWidth = 1.3 - k * 0.6;
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(s.x, s.y);
        c.stroke();
      }
      for (let i = sparks.length - 1; i >= 0; i--)
        if (sparks[i].age >= sparks[i].life) sparks.splice(i, 1);
      if (t < D * 0.8 && Math.random() < 0.8) {
        // the arc itself: blue-white, stuttering
        const g = c.createRadialGradient(cw / 2, 6, 0, cw / 2, 6, rand(10, 26));
        g.addColorStop(0, "rgba(245,250,255,.95)");
        g.addColorStop(0.3, "rgba(190,215,255,.45)");
        g.addColorStop(1, "rgba(160,190,250,0)");
        c.fillStyle = g;
        c.fillRect(cw / 2 - 30, 0, 60, 40);
      }
      c.globalCompositeOperation = "source-over";
      if (t < D + 1400) requestAnimationFrame(frame);
      else res();
    })(t0),
  );
  cv.remove();
}

/* ---------- a lift goes by in the shaft, another car on its own business ---------- */
async function lift(state) {
  if (
    reduce ||
    state.quiet() ||
    !railMQ.matches ||
    document.querySelector(".lc-lift")
  )
    return;
  const el = document.createElement("div");
  el.className = "lc-lift";
  el.setAttribute("aria-hidden", "true");
  const up = Math.random() < 0.5;
  el.style.left = busX() + "px";
  document.body.appendChild(el);
  const a = el.animate(
    [
      { transform: `translateY(${up ? innerHeight + 80 : -120}px)` },
      { transform: `translateY(${up ? -120 : innerHeight + 80}px)` },
    ],
    { duration: rand(2600, 3600), easing: "cubic-bezier(.45,0,.55,1)" },
  );
  await Promise.race([
    a.finished.catch(() => {}),
    new Promise((r) => setTimeout(r, 4200)),
  ]);
  el.remove();
}

export function mount(SKIN) {
  const secs = [...document.querySelectorAll("main > section[data-chip]")];
  secs.forEach(dress);
  // the condensed face the lamp board spells in may arrive after the board is first drawn
  if (document.fonts && document.fonts.load)
    document.fonts
      .load('700 40px "IBM Plex Sans Condensed"')
      .then(() => {
        const S = window.SITE;
        if (S && S.dram) S.dram.rebuild();
      })
      .catch(() => {});

  /* ---------- the lights ---------- */
  let held = false,
    cutT = 0,
    backT = 0,
    dark = null,
    darkT = 0;
  const room = $("#architect");
  const quiet = () => held || document.hidden || (room && !room.hidden);
  const state = {
    quiet,
    light: () =>
      root.classList.contains("lc-out")
        ? 0.05
        : root.classList.contains("lc-dim")
          ? 0.4
          : 1,
  };
  function darkness() {
    const need =
      root.classList.contains("lc-dim") ||
      root.classList.contains("lc-out") ||
      root.classList.contains("lc-back");
    clearTimeout(darkT);
    if (need && !dark) {
      dark = document.createElement("div");
      dark.className = "lc-dark";
      dark.setAttribute("aria-hidden", "true");
      document.body.appendChild(dark);
    }
    if (!need && dark)
      darkT = setTimeout(() => {
        if (dark) {
          dark.remove();
          dark = null;
        }
      }, 1200);
  }
  const lamps = {
    dim(on) {
      root.classList.toggle("lc-dim", !!on);
      darkness();
    },
    cut(ms = 700) {
      clearTimeout(cutT);
      clearTimeout(backT);
      root.classList.remove("lc-back");
      root.classList.add("lc-out");
      darkness();
      cutT = setTimeout(() => {
        root.classList.remove("lc-out");
        root.classList.add("lc-back");
        darkness();
        backT = setTimeout(() => {
          root.classList.remove("lc-back");
          darkness();
        }, 1150);
      }, ms);
    },
  };
  let dust = null;
  function hold(on) {
    held = !!on;
    root.classList.toggle("lc-hold", held);
    if (dust) dust.pause(held);
  }
  if (!reduce) dust = air(state);
  document.addEventListener(
    "visibilitychange",
    () => dust && dust.pause(document.hidden || held),
  );
  if (room)
    new MutationObserver(
      () => dust && dust.pause(!room.hidden || held),
    ).observe(room, { attributes: true, attributeFilter: ["hidden"] });

  // a lamp stutters now and then (only lamps you can see)
  function flicker() {
    const ls = [...document.querySelectorAll(".lc-lamp")].filter((l) => {
      const r = l.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight;
    });
    const l = pick(ls);
    if (!l || l.classList.contains("flick")) return;
    l.classList.add("flick");
    setTimeout(() => l.classList.remove("flick"), 1150);
  }
  function every(a, b, fn) {
    setTimeout(
      function run() {
        if (!quiet()) fn();
        setTimeout(run, rand(a, b) * 1000);
      },
      rand(a, b) * 1000,
    );
  }
  if (!reduce) every(5, 12, flicker);

  SKIN.scene = { lamps, hold };
  window.LASTCITY = {
    lamps,
    hold,
    state,
    fire: { weld: () => weld(state), lift: () => lift(state), flicker },
  };
}
