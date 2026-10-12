// 10. Out in the open: Sentinels come for you, sooner the deeper you are: the first about 20 s in at the top of the
// page and about 2 s at the bottom (scrolling down while one is on its way brings it sooner); after that, far less
// often (about 80 s apart at the top, 30 s at the bottom). One comes out of the dark behind the page and the lights
// drop. It stares at you, it flashes red when it has you, and then it attacks, lunging through the page again and again, its claws raking the screen, for ten seconds (the
// red bar under the nav). If it's still alive then, it kills you: the screen floods red, the signal is lost, and you
// wake at the top. Aim at it (the cursor becomes a crosshair) and click to fire the ship's EMP: ten hits kill it,
// and each hit stuns it (it can't attack and its clock stops). The first kill unlocks the Last City.
// In the tunnels (a world with SKIN.sentinelsSearch, Broadcast Depth) it can't see you: it scans for you (a red scan
// sweeping down your screen; only there), sweeps again, reads NO MATCH and leaves without attacking (you can still shoot it while it looks: five hits there, and it won't leave mid-fight).
// Only worlds with Sentinels in them get hunted (THEMES.allows('sentinels')). The world's lights are SKIN.scene.
import { $, rand, wait, FX, mx, scene, skin, reduce } from "./state.js";
import { me, save } from "./visitor.js";

const HP = 10,
  ATTACK = 10000; // ten EMP hits to kill one; ten seconds of its attack to kill you
let lastShot = 0,
  huntCharge = 0,
  met = 0; // met: Sentinels that have come for you on this visit
const lamps = () => {
  const s = scene();
  return s && s.lamps;
};
const depth = () => {
  const m = document.documentElement.scrollHeight - innerHeight;
  return m > 0 ? Math.min(1, Math.max(0, scrollY / m)) : 0;
};
export const hunting = () =>
  mx.hunter && typeof mx.hunter === "object" ? mx.hunter : null;

export async function sentinel() {
  if (mx.roomOpen || mx.hunter || !window.SENTINEL) return;
  mx.hunter = "coming"; // the model may still be loading
  let ctl;
  // in the tunnels it only looks for you, so it's there for a few seconds: five hits bring it down there
  try {
    ctl = await window.SENTINEL.spawn({ hp: skin().sentinelsSearch ? 5 : HP });
  } catch {
    mx.hunter = null;
    return;
  } // no WebGL: no Sentinels
  if (mx.roomOpen) {
    ctl.stop();
    mx.hunter = null;
    return;
  }
  mx.hunter = ctl;
  document.body.appendChild(ctl.el);
  if (lamps()) lamps().dim(true);
  const hud = threat(ctl);
  ctl.elapsed = () => hud.elapsed;
  label(ctl);
  warn();
  let killed = false;
  await Promise.race([ctl.enter(), wait(1800)]);
  if (!ctl.dying) {
    ctl.stare(true);
    ctl.rage(0.35);
    await wait(400);
  }
  if (!ctl.dying) {
    ctl.rage(0.6);
    if (skin().sentinelsSearch) await scan(ctl, 1700);
    else await wait(700);
  } // (it scans for you only where it can't see you)
  if (skin().sentinelsSearch) {
    // the tunnels hide you (SKIN.sentinelsSearch): it sweeps again, finds nothing, and moves on
    if (!ctl.dying) {
      hud.searching = true;
      ctl.rage(0.45);
      await scan(ctl, 2200);
    }
    if (!ctl.dying) {
      hud.lost = true;
      ctl.stare(false);
      ctl.rage(0.2);
      await wait(900);
    }
    // it doesn't leave in the middle of being shot: while you keep hitting it, it stays to take it
    const t0 = performance.now();
    while (!ctl.dying && ctl.stunned() && performance.now() - t0 < 8000)
      await wait(100);
  } else {
    if (!ctl.dying) {
      ctl.rage(0.85);
      await alarm(ctl);
    }
    if (!ctl.dying) killed = await attack(ctl, hud);
  }
  hud.el.remove();
  if (killed) {
    await youDie(ctl);
  } else if (!ctl.dying) {
    await wait(500);
    await Promise.race([ctl.leave(), wait(4000)]);
  }
  if (ctl.dying) await ctl.dead;
  ctl.stop();
  ctl.el.remove();
  mx.hunter = null;
  document.documentElement.classList.remove("mx-aim");
  if (lamps()) lamps().dim(false);
}
// the navigation chart is open (the operator talking): nothing happens to you while you read
const reading = () => !!document.querySelector(".nav-chart[open]");
// the first Sentinel that finds you in the Fields brings the operator's warning (the pod left it waiting)
function warn() {
  const S = window.STATE;
  if (
    !S ||
    !window.THEMES ||
    window.THEMES.current !== "fields" ||
    !S.story.load().fieldsWarn
  )
    return;
  S.story.patch((v) => {
    v.fieldsWarn = false;
  });
  window.THEMES.navigate({
    to: "depth",
    lines: [
      "a sentinel. it’s found you.",
      "this place is very dangerous. get out.",
      "get to the tunnels. now.",
    ],
  });
}
// until you've shot one, every Sentinel carries a label: click it to shoot it
function label(ctl) {
  if (reduce || !window.STATE || window.STATE.story.load().shotOnce) return;
  const el = document.createElement("div");
  el.className = "mx-shoot-hint";
  el.setAttribute("role", "status");
  el.innerHTML =
    '<i class="ph ph-crosshair"></i><span>click it to shoot it</span>';
  document.body.appendChild(el);
  ctl._label = el;
  (function follow() {
    if (!el.isConnected) return;
    if (!ctl.el.isConnected || ctl.dying) {
      el.remove();
      return;
    }
    const [x, y] = ctl.head();
    el.style.transform = `translate3d(${x.toFixed(0)}px,${(y + 70).toFixed(0)}px,0) translateX(-50%)`;
    requestAnimationFrame(follow);
  })();
}
// under the nav: LOCKING ON while it scans you, then the ten seconds of its attack as a red bar draining
function threat(ctl) {
  const el = document.createElement("div");
  el.className = "mx-threat";
  el.setAttribute("role", "status");
  el.innerHTML = "<b>SENTINEL</b><i><s></s></i><span>LOCK</span>";
  document.body.appendChild(el);
  const bar = el.querySelector("s"),
    num = el.querySelector("span"),
    hud = { el, attacking: false, elapsed: 0 };
  (function tick() {
    if (!el.isConnected) return;
    const r = Math.max(0, ATTACK - hud.elapsed),
      stunned = !ctl.dying && ctl.stunned();
    bar.style.transform = `scaleX(${(r / ATTACK).toFixed(3)})`;
    num.textContent = ctl.dying
      ? "DOWN"
      : stunned
        ? "STUNNED"
        : hud.lost
          ? "NO MATCH"
          : hud.searching
            ? "SEARCH"
            : hud.attacking
              ? (r / 1000).toFixed(1)
              : "LOCK";
    el.classList.toggle("lost", !!hud.lost && !ctl.dying);
    el.classList.toggle(
      "locking",
      !hud.attacking && !hud.lost && !stunned && !ctl.dying,
    );
    el.classList.toggle("low", hud.attacking && !stunned && r < 3000);
    el.classList.toggle("stunned", stunned);
    el.classList.toggle("down", ctl.dying);
    requestAnimationFrame(tick);
  })();
  return hud;
}
// a fan of red light from its eyes sweeps down the screen and back up
async function scan(ctl, D) {
  const el = document.createElement("div");
  el.className = "mx-scan";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = `<svg width="100%" height="100%"><defs><linearGradient id="mxScanG" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff2414" stop-opacity="0"/><stop offset=".85" stop-color="#ff2414" stop-opacity=".16"/><stop offset="1" stop-color="#ff4030" stop-opacity=".34"/></linearGradient></defs><polygon class="fan" fill="url(#mxScanG)"/><line class="line"/></svg>`;
  document.body.appendChild(el);
  const fan = el.querySelector(".fan"),
    line = el.querySelector(".line"),
    grad = el.querySelector("linearGradient"),
    set = (n, a) => Object.entries(a).forEach(([k, v]) => n.setAttribute(k, v));
  const t0 = performance.now();
  await Promise.race([
    wait(D + 300),
    new Promise((res) =>
      (function frame(now) {
        const u = (now - t0) / D;
        if (ctl.dying || u >= 1) return res();
        const k = u < 0.5 ? u * 2 : 2 - u * 2,
          e = k * k * (3 - 2 * k),
          y = innerHeight * (0.04 + 0.92 * e),
          [hx, hy] = ctl.head();
        set(fan, { points: `${hx},${hy} 0,${y} ${innerWidth},${y}` });
        set(line, { x1: 0, x2: innerWidth, y1: y, y2: y });
        set(grad, { x1: hx, y1: hy, x2: hx, y2: y });
        requestAnimationFrame(frame);
      })(t0),
    ),
  ]);
  el.remove();
}
// it has you: the screen flashes red, twice
async function alarm(ctl) {
  const [hx, hy] = ctl.head(),
    f = document.createElement("div");
  f.className = "mx-alarm";
  f.setAttribute("aria-hidden", "true");
  f.style.setProperty("--ex", hx + "px");
  f.style.setProperty("--ey", hy + "px");
  document.body.appendChild(f);
  await wait(800);
  f.remove();
}
// it attacks for ten seconds: lunge after lunge through the page, each one raking the screen and shaking it.
// While it's stunned (each hit) it can't attack and its clock stops. Resolves true if it got you.
async function attack(ctl, hud) {
  ctl.el.style.zIndex = 9000; // while it attacks it comes through the page, in front of everything
  hud.attacking = true;
  ctl.rage(1);
  const m = $("main");
  let last = performance.now();
  const clock = () => {
    const n = performance.now();
    if (!ctl.stunned() && !reading()) hud.elapsed += n - last;
    last = n;
    return hud.elapsed;
  };
  const hold = async (ms) => {
    const end = hud.elapsed + ms;
    while (!ctl.dying && clock() < Math.min(end, ATTACK)) await wait(50);
  };
  while (!ctl.dying && clock() < ATTACK) {
    if (ctl.stunned() || reading()) {
      await wait(60);
      continue;
    }
    await ctl.lunge();
    if (ctl.dying) break;
    if (ctl.stunned()) continue; // hit mid-lunge: no claws this time
    const [hx, hy] = ctl.head(),
      s = document.createElement("div");
    s.className = "mx-slash";
    s.setAttribute("aria-hidden", "true");
    Object.assign(s.style, { left: hx + "px", top: hy + "px" });
    s.style.setProperty("--a", rand(-50, 50).toFixed(0) + "deg");
    s.innerHTML = "<i></i><i></i><i></i><b></b>";
    document.body.appendChild(s);
    setTimeout(() => s.remove(), 1200);
    if (m && m.animate)
      m.animate(
        [
          { transform: "none" },
          { transform: "translate(-14px,9px)" },
          { transform: "translate(11px,-7px)" },
          { transform: "translate(-8px,5px)" },
          { transform: "translate(5px,-3px)" },
          { transform: "none" },
        ],
        { duration: 460, easing: "ease-out" },
      );
    await hold(rand(650, 1150));
  }
  if (ctl.dying) ctl.el.style.zIndex = "";
  return !ctl.dying;
}
// you're dead: everything floods red, then black; the signal's lost; you wake at the top of the page
async function youDie(ctl) {
  const v = me();
  v.deaths = (v.deaths || 0) + 1;
  save();
  const d = document.createElement("div");
  d.className = "mx-death";
  d.setAttribute("role", "alert");
  d.innerHTML =
    "<p><b>SIGNAL LOST</b><span>A Sentinel found you.</span><em>reconnecting at the top of the line…</em></p>";
  document.body.appendChild(d);
  await wait(30);
  d.classList.add("on");
  await wait(900);
  ctl.stop();
  ctl.el.remove();
  ctl.el.style.zIndex = "";
  if (lamps()) lamps().dim(false);
  await wait(1100);
  scrollTo({ top: 0, behavior: "instant" });
  huntCharge = 0;
  await wait(350);
  d.classList.add("wake");
  await wait(900);
  d.remove();
}
// seconds apart at the bottom of the page and at the top: the first one's pace, then a slower one (FX.sentinel set
// out of reach stops them either way)
const pace = () => {
  const [a, b] = FX.sentinel;
  return met ? [a + 28, Math.max(a + 28, b * 4)] : [a, b];
};
// when the next one comes: it builds toward arriving, faster the deeper you are
export function hunt() {
  let last = performance.now();
  setInterval(() => {
    const now = performance.now(),
      dt = Math.min(1000, now - last);
    last = now;
    if (
      mx.hunter ||
      mx.busy ||
      mx.roomOpen ||
      mx.awakening ||
      document.hidden ||
      (window.THEMES && !window.THEMES.allows("sentinels")) ||
      document.documentElement.classList.contains("no-hunt")
    )
      return;
    const [soonest, latest] = pace();
    huntCharge +=
      dt / ((soonest + (latest - soonest) * (1 - depth()) ** 1.3) * 1000);
    if (huntCharge < 1) return;
    huntCharge = 0;
    mx.busy = true;
    met++;
    sentinel()
      .catch(() => {})
      .finally(() => {
        mx.busy = false;
      });
  }, 250);
}
// the ship fires from the packet on its conduit (or from below, on a phone, where there's no conduit)
const ship = () => {
  const r = $("#busPkt") && $("#busPkt").getBoundingClientRect();
  return r && r.width
    ? [r.left + r.width / 2, r.top + r.height / 2]
    : [innerWidth / 2, innerHeight + 10];
};
// a bolt from the ship to where you hit it, and a burst of light where it lands
function bolt(x0, y0, x1, y1) {
  const L = Math.hypot(x1 - x0, y1 - y0),
    a = (Math.atan2(-(x1 - x0), y1 - y0) * 180) / Math.PI;
  const b = document.createElement("i");
  b.className = "mx-bolt";
  b.setAttribute("aria-hidden", "true");
  Object.assign(b.style, {
    left: x0 + "px",
    top: y0 + "px",
    height: L + "px",
    transform: `rotate(${a.toFixed(1)}deg) scaleX(${Math.random() < 0.5 ? -1 : 1})`,
  });
  const hit = document.createElement("i");
  hit.className = "mx-impact";
  hit.setAttribute("aria-hidden", "true");
  Object.assign(hit.style, { left: x1 + "px", top: y1 + "px" });
  hit.innerHTML = "<b></b><b></b>";
  document.body.append(b, hit);
  setTimeout(() => {
    b.remove();
    hit.remove();
  }, 900);
}
// the full EMP: a flash, rings racing out, arcs of lightning, then every light on the ship dies
function empFlash(ex, ey) {
  const el = document.createElement("div");
  el.className = "mx-emp";
  el.setAttribute("aria-hidden", "true");
  el.style.setProperty("--ex", ex + "px");
  el.style.setProperty("--ey", ey + "px");
  el.innerHTML =
    '<i class="ring"></i><i class="ring r2"></i><i class="core"></i><i class="flare"></i>' +
    Array.from(
      { length: 8 },
      (_, k) =>
        `<i class="arc" style="--a:${(k * 45 + rand(-14, 14)).toFixed(0)}deg;--l:${rand(220, 460) | 0}px;animation-delay:${rand(0, 0.12).toFixed(2)}s"></i>`,
    ).join("");
  document.body.appendChild(el);
  return el;
}
async function blackout(el, ms) {
  await wait(20);
  el.classList.add("on");
  await wait(160);
  if (lamps()) lamps().cut(ms);
  el.classList.add("out");
  await wait(ms + 800);
  el.remove();
}
// the ship's own EMP, now and then (never while a Sentinel is hunting: shooting it is yours to do)
export async function emp() {
  if (
    mx.roomOpen ||
    mx.hunter ||
    (window.THEMES && !window.THEMES.allows("sentinels"))
  )
    return;
  await blackout(
    empFlash(rand(0.3, 0.7) * innerWidth, rand(0.3, 0.6) * innerHeight),
    700,
  );
}
export async function shoot(x, y) {
  const h = hunting(),
    now = performance.now();
  if (!h || h.dying || now - lastShot < 350) return;
  lastShot = now;
  bolt(...ship(), x, y);
  const r = h.struck(x, y);
  // the first hit: they know how now
  if (r && window.STATE && !window.STATE.story.load().shotOnce) {
    window.STATE.story.patch((v) => {
      v.shotOnce = true;
    });
    document.querySelectorAll(".mx-shoot-hint").forEach((e) => e.remove());
  }
  if (r !== "dead") return;
  // the last hit: it's held in the current, then the full EMP goes off and it falls
  document.documentElement.classList.remove("mx-aim");
  h.dead = (async () => {
    await wait(650);
    const [fx0, fy0] = h.head(),
      out = blackout(empFlash(fx0, fy0), 900);
    await wait(180);
    await h.die();
    const v = me();
    v.kills = (v.kills || 0) + 1;
    save();
    await out;
    if (window.THEMES) window.THEMES.unlock("lastcity");
  })();
}
export function aim() {
  if (reduce) return;
  const ACTIVE =
    'a, button, input, textarea, select, label, summary, [role="button"], [tabindex]';
  addEventListener(
    "click",
    (e) => {
      const h = hunting();
      if (
        !h ||
        !h.hit(e.clientX, e.clientY) ||
        (e.target.closest && e.target.closest(ACTIVE))
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      shoot(e.clientX, e.clientY);
    },
    true,
  );
  addEventListener(
    "pointermove",
    (e) => {
      const h = hunting(),
        on =
          !!h &&
          h.hit(e.clientX, e.clientY) &&
          !(e.target.closest && e.target.closest(ACTIVE));
      document.documentElement.classList.toggle("mx-aim", on);
    },
    { passive: true },
  );
}
