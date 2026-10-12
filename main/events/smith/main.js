/* AGENT SMITH: the takeover, on the main page. root was always the dangerous command; typing it (the terminal, Act 1)
   lets him in. He doesn't break things, he copies himself over them.
     root      you're sent back to the tunnels, and you watch him take them: section after section overwritten, the page
               following each one, until about 80% of it is his. Then the operator breaks in on the navigation chart,
               urgent: the Last City needs every ship.
     the rest  every world is his now, except Mobil Ave (limbo, outside the system), the Last City and 01 Machine City
               (the real world). In each infected world he starts small and spreads, slowly at first and faster as he
               takes more (one section about a minute apart early on, every quarter minute by the end); his copies
               stay through reloads and wait while you're away. The acts (rain, suits, lightning, your name crossed out,
               the terminal his) follow how much of everything he has.
     Act 6     the mainframe, on the résumé (resume/mainframe.js).   Act 7  the fight and the burn (events/fight/).
   The story lives in STATE.story.smith: {act, worlds:{id:[section ids]}, clock, next}. Once he's beaten ('done') the
   infection is gone everywhere; only his own world, Agent Smith, keeps his remains. */
import { copySection, copyWave } from "./copy.js";
import { setRain, setSuits, reflections, lightning } from "./crowd.js";
import { install as hijack } from "./hijack.js";
import { drawSmith } from "./faces.js";

const S = window.STATE,
  reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const ORDER = [
  "hero",
  "now",
  "projects",
  "skills",
  "experience",
  "writing",
  "faq",
  "contact",
];
export const CLEAN = ["mobil", "lastcity", "city"]; // never his
const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
const sec = (id) => document.getElementById(id);
const WORLD = window.THEME_ID || "depth";
const story = () => (S ? S.story.load().smith : { act: 0 });
const st = story();
const active = typeof st.act === "number" && st.act >= 2;
const done = st.act === "done";
const here = active && !CLEAN.includes(WORLD); // this world is infected
const remains = WORLD === "smith" && (active || done); // his own world: all his, always
const name = () =>
  (window.MATRIX && window.MATRIX.me && window.MATRIX.me().name) || "stranger";

// the old saves kept one list for the page; it was the tunnels'
const worldsOf = (v) => {
  if (!v.worlds) {
    v.worlds = {};
    if (Array.isArray(v.taken) && v.taken.length)
      v.worlds.depth = v.taken.slice();
  }
  return v.worlds;
};
const takenHere = () => worldsOf(story())[WORLD] || [];
const total = () =>
  Object.values(worldsOf(story())).reduce((n, l) => n + l.length, 0);
// the act follows how much of everything he has (eight worlds can be his, eight sections each)
const actFor = (n) => (n >= 40 ? 5 : n >= 18 ? 4 : n >= 1 ? 3 : 2);
function save(fn) {
  S.story.patch((v) => {
    worldsOf(v.smith);
    fn(v.smith);
  });
}

// his lines: clipped, polite, always your name
async function say(text, ms = 4200) {
  const t = document.createElement("div");
  t.className = "sm-say";
  t.setAttribute("role", "status");
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add("on"));
  for (let i = 1; i <= text.length; i++) {
    t.textContent = text.slice(0, i);
    await wait(34);
  }
  await wait(ms);
  t.classList.remove("on");
  await wait(600);
  t.remove();
}
const TAKEN_LINES = [
  "Mine.",
  "This one too, {n}.",
  "You built all of this for me.",
  "Every part of it.",
  "You are helping, {n}. Thank you.",
  "Almost.",
  "And this.",
  "There. All of it.",
];

/* ---------- how the page looks at each act ---------- */
function stage(act, taken) {
  const html = document.documentElement;
  html.classList.add("sm-on");
  [2, 3, 4, 5, 6, 7].forEach((a) =>
    html.classList.toggle("sm-act-" + a, act >= a),
  );
  setRain(act >= 5 ? 3 : act >= 4 ? 2 : act >= 3 ? 1 : 0);
  setSuits(Math.min(8, taken));
  lightning(act >= 5);
  reflections(act >= 3);
  if (act >= 4) possess();
}
// Act 4: the Architect's screens show him, and the names are crossed out
function possess() {
  if (window.MATRIX && window.MATRIX.room)
    window.MATRIX.room.hooks.portrait = (cv, v, reaction, w, h) => {
      const dpr = Math.min(devicePixelRatio || 1, 2),
        c = cv.getContext("2d");
      cv.width = w * dpr;
      cv.height = h * dpr;
      cv.style.width = w + "px";
      cv.style.height = h + "px";
      c.scale(dpr, dpr);
      const g = c.createRadialGradient(
        w / 2,
        h * 0.45,
        4,
        w / 2,
        h / 2,
        w * 0.7,
      );
      g.addColorStop(0, "#4A4B4E");
      g.addColorStop(1, "#141516");
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      drawSmith(c, w / 2, h * 0.42, h * 0.42, {
        turn: reaction === "curiosity" ? 0.5 : reaction === "doubt" ? -0.5 : 0,
        skin: "#A5A9A3",
        suit: "#121314",
        shirt: "#D9DCD8",
      });
    };
  const brand = document.querySelector(".brand");
  if (brand && !brand.querySelector(".sm-name")) {
    const tn = [...brand.childNodes].find(
      (n) => n.nodeType === 3 && n.data.trim(),
    );
    if (tn) {
      const s = document.createElement("span");
      s.className = "sm-name";
      s.innerHTML = `<s>${tn.data.trim()}</s> Smith`;
      s.dataset.smKeep = "";
      tn.replaceWith(s);
    }
  }
}

/* ---------- taking a section ---------- */
// black pulses edged in green, from the last chip he took down the bus to the next
async function pulse(fromId, toId) {
  const a =
      fromId && sec(fromId) && sec(fromId).querySelector(":scope > .chip"),
    b = sec(toId) && sec(toId).querySelector(":scope > .chip");
  if (!b || !b.offsetParent) return;
  const y0 = a ? a.getBoundingClientRect().top + scrollY + 36 : scrollY,
    y1 = b.getBoundingClientRect().top + scrollY + 36;
  const p = document.createElement("i");
  p.className = "sm-pulse";
  p.setAttribute("aria-hidden", "true");
  document.body.appendChild(p);
  if (reduce || !p.animate) {
    p.remove();
    return;
  }
  const anim = p.animate(
    [
      { top: y0 + "px", opacity: 0 },
      { opacity: 1, offset: 0.1 },
      { top: y1 + "px", opacity: 1 },
    ],
    {
      duration: Math.min(2600, 600 + Math.abs(y1 - y0) * 0.6),
      easing: "cubic-bezier(.5,0,.5,1)",
    },
  );
  await anim.finished.catch(() => {});
  p.remove();
}
// how long until the next: a minute apart at first, faster the more of everything he has (a quarter minute at the end)
const gap = () => Math.max(15000, 70000 / (1 + 0.3 * total()));
async function infect(id, { quietly = false, ms } = {}) {
  const prev = takenHere().slice(-1)[0];
  save((v) => {
    v.worlds[WORLD] = [...new Set([...(v.worlds[WORLD] || []), id])];
    v.act = Math.max(
      typeof v.act === "number" ? v.act : 2,
      actFor(Object.values(v.worlds).reduce((n, x) => n + x.length, 0)),
    );
    v.clock = 0;
    v.next = gap();
  });
  const el = sec(id);
  if (!el) return;
  const r = el.getBoundingClientRect(),
    seen = r.bottom > 60 && r.top < innerHeight - 60;
  if (seen && !quietly) {
    await pulse(prev, id);
    await copyWave(el, { mid: () => copySection(el), ms });
  } else copySection(el);
  const n = takenHere().length;
  stage(story().act, n);
  if (quietly) return;
  const line = TAKEN_LINES[n - 1];
  if (line) say(line.replace("{n}", name()));
  if (total() >= 18 && !story().hinted) {
    save((v) => {
      v.hinted = true;
    });
    setTimeout(
      () =>
        say(
          "there is one program I cannot read. gold. go and look at it while you still can.",
          6500,
        ),
      5200,
    );
  }
}

let busy = false;
// he spreads while you're here; faster while you look at what's already his
function spread() {
  let last = performance.now(),
    saveAt = 0,
    helping = false;
  const latLine = document.querySelector(".lat-h > span:first-child"),
    latWas = latLine ? latLine.innerHTML : "";
  const watching = () =>
    [...document.querySelectorAll("main > section.sm-copy")].some((s) => {
      const r = s.getBoundingClientRect();
      return r.top < innerHeight * 0.6 && r.bottom > innerHeight * 0.4;
    });
  setInterval(() => {
    const now = performance.now(),
      dt = Math.min(1000, now - last);
    last = now;
    const v = story();
    if (typeof v.act !== "number" || v.act >= 6 || document.hidden || busy)
      return;
    const next = ORDER.find((id) => !takenHere().includes(id));
    if (!next) return;
    const fast = watching();
    if (latLine && fast !== helping) {
      helping = fast;
      latLine.dataset.smKeep = "";
      latLine.innerHTML = fast
        ? '<i class="dot"></i>you’re helping me'
        : latWas;
    }
    const clock = (v.clock || 0) + dt * (fast ? 3 : 1),
      need = v.next || gap();
    if (clock >= need) {
      infect(next);
      return;
    }
    if (now - saveAt > 2000) {
      saveAt = now;
      save((x) => {
        x.clock = clock;
        x.next = need;
      });
    }
  }, 500);
}

/* ---------- root: back in the tunnels, watching him take them ---------- */
async function corrupt() {
  busy = true;
  await new Promise((r) => {
    const ok = () => document.documentElement.dataset.enter === "done";
    if (ok()) return r();
    const t = setInterval(() => {
      if (ok()) {
        clearInterval(t);
        r();
      }
    }, 100);
    setTimeout(() => {
      clearInterval(t);
      r();
    }, 8000);
  });
  document.documentElement.classList.add("no-hunt"); // nothing else comes for you now
  await wait(900);
  say(`Thank you for the invitation, ${name()}.`, 2400);
  await wait(1400);
  const target = ORDER.slice(0, 6); // about 80% of it
  for (const id of target) {
    if (takenHere().includes(id)) continue;
    const el = sec(id);
    if (!el) continue;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    await wait(650);
    await infect(id, { ms: 900 });
    await wait(250);
  }
  scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  await wait(900);
  document.documentElement.classList.remove("no-hunt");
  // the operator, breaking in: the Last City
  if (S) S.themes.unlock("lastcity");
  if (window.THEMES)
    await window.THEMES.navigate({
      to: "lastcity",
      urgent: true,
      lines: [
        "URGENT. this is the last city. all ships.",
        "he’s in everything. the tunnels are gone. so is every world we had.",
        "the machines are coming for the dock and we need every ship that can still fly.",
        "get to the last city. now. we need help.",
      ],
    });
  busy = false;
}

/* ---------- start ---------- */
function begin() {
  hijack();
  document.title = "Smith · Smith";
  const fav =
    document.querySelector('link[rel="icon"]') ||
    document.head.appendChild(
      Object.assign(document.createElement("link"), { rel: "icon" }),
    );
  fav.href =
    "data:image/svg+xml," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="#000"/><rect x="5" y="12" width="9" height="6" rx="1.5" fill="#3E8A57"/><rect x="18" y="12" width="9" height="6" rx="1.5" fill="#3E8A57"/><rect x="14" y="13" width="4" height="1.6" fill="#3E8A57"/></svg>',
    );
  if (remains) {
    ORDER.forEach((id) => copySection(sec(id)));
    stage(5, ORDER.length);
    return;
  }
  takenHere().forEach((id) => copySection(sec(id)));
  stage(Math.max(story().act, 2), takenHere().length);
  let corrupting = false;
  try {
    corrupting = sessionStorage.getItem("smith.corrupt") === "1";
    sessionStorage.removeItem("smith.corrupt");
    sessionStorage.removeItem("smith.arrive");
  } catch {
    /* storage is blocked (a private window): go on without it */
  }
  if (corrupting && WORLD === "depth") {
    corrupt().then(spread);
    return;
  }
  // a world he hasn't reached yet: he arrives, one section first
  if (!takenHere().length)
    setTimeout(() => {
      infect("hero");
      say(`You can't leave me behind, ${name()}.`, 3000);
    }, 2800);
  spread();
}
if (S && (here || remains)) {
  // the effects are his before the Matrix layer starts (early.js), and the page is his when it's built
  document.documentElement.classList.add("sm-on");
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", begin);
  else setTimeout(begin);
}
window.SMITH = {
  active,
  done,
  here,
  remains,
  infect: (id) => infect(id),
  ORDER,
  CLEAN,
  worlds: () => worldsOf(story()),
};
