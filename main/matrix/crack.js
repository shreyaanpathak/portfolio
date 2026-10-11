// 6. A crack in the page; click it and the page's source shows through. The first time, the visitor starts to see
// the page as code and it carries them to the terminal. Opening a crack also unlocks Room 303.
// A world draws its own crack (SKIN.fx.crackArt(S) -> svg markup, S px square) and what it leaks.
import { rand, wait, mx, fx, reduce } from "./state.js";
import { cover } from "./code.js";
import { over } from "./dom.js";
import { me, save } from "./visitor.js";

// Shattered glass: radial cracks and rings cut the glass into shards, small at the centre and larger further out.
// Each shard has its own tint (some catch the light, most are darker, a few are knocked slightly out of place);
// the cracks are dark hairlines and the point of impact is a hole you can't see into.
export function crackSVG(S) {
  const cx = S / 2 + rand(-6, 6),
    cy = S / 2 + rand(-6, 6),
    R = S / 2 - 3,
    n = 9 + ((Math.random() * 4) | 0);
  const RINGS = [0, 0.16, 0.4, 0.7, 1],
    f = (v) => v.toFixed(1);
  const ang = Array.from(
    { length: n },
    (_, i) => (i / n) * Math.PI * 2 + rand(-0.18, 0.18),
  );
  const reach = ang.map(() => 2 + ((Math.random() * 3) | 0)); // how many rings out each crack runs
  const P = ang.map((a) =>
    RINGS.map((t, k) => {
      const aa = a + rand(-0.08, 0.08),
        rr = k ? R * t * rand(0.9, 1.05) : rand(4, 8);
      return [cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr];
    }),
  );
  let shards = "",
    cracks = "";
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    for (let k = 0; k < Math.min(reach[i], reach[j]); k++) {
      const q = [P[i][k], P[i][k + 1], P[j][k + 1], P[j][k]],
        light = Math.random() < 0.4;
      const dx = k && Math.random() < 0.3 ? rand(-1.3, 1.3) : 0,
        dy = dx ? rand(-1.3, 1.3) : 0;
      const fill = light
        ? `rgba(225,235,255,${rand(0.05, 0.13).toFixed(3)})`
        : `rgba(0,0,0,${rand(0.2, 0.5).toFixed(3)})`;
      shards += `<polygon points="${q.map((p) => f(p[0] + dx) + "," + f(p[1] + dy)).join(" ")}" fill="${fill}"/>`;
      if (light && Math.random() < 0.5)
        shards += `<path d="M${f(q[1][0] + dx)} ${f(q[1][1] + dy)}L${f(q[2][0] + dx)} ${f(q[2][1] + dy)}" stroke="rgba(235,242,255,.2)" stroke-width=".6"/>`;
    }
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    cracks +=
      "M" +
      P[i]
        .slice(0, reach[i] + 1)
        .map((p) => f(p[0]) + " " + f(p[1]))
        .join("L");
    for (let k = 1; k <= Math.min(reach[i], reach[j]); k++)
      if (Math.random() < 0.8)
        cracks += `M${f(P[i][k][0])} ${f(P[i][k][1])}L${f(P[j][k][0])} ${f(P[j][k][1])}`;
  }
  const hole = P.map((p) => f(p[0][0]) + "," + f(p[0][1])).join(" ");
  return `<svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" aria-hidden="true">${shards}
    <path d="${cracks}" fill="none" stroke="rgba(0,0,0,.9)" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"/>
    <polygon points="${hole}" fill="#000"/></svg>`;
}
// The first crack of a visit (while the terminal is still locked) comes early, bigger and nearer the middle.
// opts.open replaces what clicking it does (a takeover's crack can leak something else entirely).
export async function crack(first = false, opts = {}) {
  const S = (first ? rand(150, 180) : rand(90, 140)) | 0,
    el = document.createElement("div");
  el.className = "mx-crack";
  el.setAttribute("role", "button");
  el.setAttribute("aria-label", "A crack in the page");
  el.tabIndex = 0;
  const art = opts.art || fx().crackArt;
  el.innerHTML = art
    ? art(S)
    : crackSVG(S) +
      '<i class="mx-seep"></i><i class="mx-seep"></i><i class="mx-seep"></i>'; // by default, water seeps out of it
  if (opts.cls) el.classList.add(opts.cls);
  over(
    el,
    first
      ? {
          left: rand(innerWidth * 0.25, innerWidth * 0.65 - S),
          top: rand(
            innerHeight * 0.3,
            Math.max(innerHeight * 0.3, innerHeight * 0.62 - S),
          ),
        }
      : {
          left: rand(30, innerWidth - S - 30),
          top: rand(90, innerHeight - S - 30),
        },
  );
  const open = () => {
    if (el.dataset.open) return;
    if (opts.open) {
      el.dataset.open = "1";
      return opts.open(el);
    }
    // Room 303 is announced once they've seen the code through the crack, never over it. The first crack carries
    // them on to the terminal, so its coordinates wait for their next visit here.
    showSource(el).then(() => {
      if (!me().found.fault) {
        window.STATE.themes.unlock("room303", true);
        awaken();
      } else if (window.THEMES) window.THEMES.unlock("room303");
    });
  };
  el.addEventListener("click", open);
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open();
    }
  });
  setTimeout(
    () => {
      if (el.isConnected && !el.dataset.open) {
        el.classList.add("seal");
        setTimeout(() => el.remove(), 700);
      }
    },
    first ? 40000 : 25000,
  );
  return el;
}
// Through the crack, the visitor starts to see the page the way Neo finally sees the corridor: as code. The page
// tints and falling code pours over it until there is nothing but code, and the code carries them to the terminal,
// which lives on its own page (../terminal/) and picks up the moment from there.
export async function awaken() {
  if (mx.awakening) return;
  mx.awakening = true;
  const v = me();
  v.found.fault = true;
  save();
  mx.busy = true;
  document.documentElement.classList.add("mx-seeing");
  await cover(reduce ? 0 : 2300);
  try {
    sessionStorage.setItem("mx.awaken", "1");
  } catch {
    /* storage is blocked (a private window): go on without it */
  }
  location.href = "../terminal/";
}
let source = null;
export async function showSource(crackEl) {
  crackEl.dataset.open = "1";
  if (!source) {
    try {
      source = await (await fetch(location.pathname)).text();
    } catch {
      source = document.documentElement.outerHTML;
    }
  }
  const lines = source.split("\n"),
    from = (Math.random() * Math.max(1, lines.length - 80)) | 0;
  const pre = document.createElement("pre");
  pre.className = "mx-src";
  pre.setAttribute("aria-hidden", "true");
  pre.textContent = lines.slice(from, from + 140).join("\n");
  document.body.appendChild(pre);
  for (let k = 0; k < 6; k++) {
    await wait(k ? 110 : 60);
    pre.scrollTop += rand(40, 160);
    pre.style.opacity = k % 3 === 2 ? 0.55 : 1;
  }
  crackEl.classList.add("seal");
  pre.style.transition = "opacity .28s";
  pre.style.opacity = 0;
  await wait(320);
  pre.remove();
  crackEl.remove();
}
