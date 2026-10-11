// 5. Sections swap slots, on the way down or the way up.
// The page has a fixed order. As you scroll toward the next section, in either direction, there is a 40% chance
// another off-screen section has taken its slot, and you simply find it there. The only hint is subliminal: as it
// comes into view, some of its squares flash a glimpse of the section that belongs there and some flash green code,
// for a fraction of a second. Now and then (at most once per scrolling direction) the section in the slot is one you
// have already passed, so it feels like you have looped. When the wrong section has left the screen, the fixed order
// quietly comes back. Nothing on screen jumps.
// A world can tell it what the glimpse squares show (SKIN.fx.glimpse(mask, {wrong, truth}): dress the mask, e.g. sepia
// static) and hear about every swap (SKIN.fx.onSwap({wrong, truth, phase}): 'swapped' | 'shown' | 'restored').
import { rand, pick, $, mx, fx } from "./state.js";
import { glyphSheet, rainField } from "./code.js";
import { inertClone, holdStill } from "./dom.js";
import { sfx } from "../shared/sfx.js";

const SWAP = 0.4,
  LOOP = 0.3,
  LOOK = 600; // chance per approach; chance it's a loop; how near (px) the next section is when it rolls
const ORDER = [...document.querySelectorAll("main > section")];
const rolled = new WeakSet(); // sections already rolled on this approach
let lastY = scrollY,
  swapped = null,
  loopUsed = false,
  swaps = 0,
  lingerDue = false; // swapped: {wrong, truth, phase, linger}
const sectionsNow = () => [...document.querySelectorAll("main > section")];
const inView = (s) => {
  const r = s.getBoundingClientRect();
  return r.bottom > 0 && r.top < innerHeight;
};
const site = () => window.SITE || {};
const tell = (phase, sw) => {
  if (fx().onSwap)
    try {
      fx().onSwap({ wrong: sw.wrong, truth: sw.truth, phase });
    } catch {
      /* a world's hook failing must never break the swap */
    }
};
function upcoming(down) {
  let best = null,
    bd = Infinity;
  sectionsNow().forEach((s) => {
    const r = s.getBoundingClientRect(),
      d = down ? r.top - innerHeight : -r.bottom;
    if (d >= 0 && d < bd) {
      bd = d;
      best = s;
    }
  });
  return bd < LOOK ? best : null;
}
// force: swap now, whatever the dice say; choose(off): a world or a takeover picks the section that slides in
export function swapSlot(down, force, choose) {
  if (swapped || mx.roomOpen) return;
  const truth = upcoming(down);
  if (!truth || truth.id === "hero" || (!force && rolled.has(truth))) return;
  rolled.add(truth);
  if (!force && Math.random() >= SWAP) return;
  const off = sectionsNow().filter(
    (s) => s !== truth && s.id !== "hero" && !inView(s),
  );
  const ahead = off.filter((s) =>
    down
      ? s.getBoundingClientRect().top >= innerHeight
      : s.getBoundingClientRect().bottom <= 0,
  );
  const behind = off.filter((s) => !ahead.includes(s)); // already passed: bringing one of these back is a loop
  const pickOne = choose || fx().chooseSwap;
  let wrong = pickOne ? pickOne(off) : null;
  if (!wrong) {
    if (!loopUsed && behind.length && (Math.random() < LOOP || !ahead.length)) {
      wrong = pick(behind);
      loopUsed = true;
    } else if (ahead.length) wrong = pick(ahead);
    else return;
  }
  holdStill(() => {
    const mark = document.createComment("");
    truth.before(mark);
    wrong.before(truth);
    mark.replaceWith(wrong);
  });
  if (site().placeBus) site().placeBus();
  swapped = { wrong, truth, phase: "waiting" };
  tell("swapped", swapped);
}
// As the wrong section comes into view: about a quarter of the squares on screen flash a glimpse of the right section
// (then a flicker of code), about a fifth flash code, all within 0.9 s. Every third swap, one square never quite lets
// go: it keeps showing the right section, glitching, until you scroll away.
function glimpse() {
  const sw = swapped;
  sw.phase = "glimpse";
  sfx.play("glitch", { vol: 0.6 });
  const { wrong, truth } = sw,
    main = $("main"),
    T = 80,
    W = wrong.offsetWidth,
    H = wrong.offsetHeight,
    top0 = wrong.offsetTop + "px";
  const mask = document.createElement("div");
  mask.className = "mx-truth";
  mask.setAttribute("aria-hidden", "true");
  mask.innerHTML = '<div class="bus"></div>';
  const clone = inertClone(truth);
  clone.style.cssText = "position:absolute;left:0;top:0;width:100%;margin:0";
  mask.appendChild(clone);
  Object.assign(mask.style, {
    top: top0,
    width: W + "px",
    height: H + "px",
    clipPath: "inset(50%)",
  }); // shown only through the glimpse squares
  if (fx().glimpse) fx().glimpse(mask, { wrong, truth });
  const cv = document.createElement("canvas");
  cv.className = "mx-truth-code";
  cv.width = W;
  cv.height = H;
  cv.style.top = top0;
  main.append(mask, cv);
  const c = cv.getContext("2d"),
    tc = Math.ceil(W / T),
    tr = Math.ceil(H / T),
    rt = wrong.getBoundingClientRect().top;
  const tiles = new Map(),
    inner = [];
  for (let i = 0; i < tc * tr; i++) {
    const y = ((i / tc) | 0) * T;
    if (rt + y + T < 0 || rt + y > innerHeight) continue; // only squares you can see take part
    if (
      i % tc > 1 &&
      i % tc < tc - 2 &&
      rt + y > 90 &&
      rt + y + T < innerHeight - 40
    )
      inner.push(i); // candidates for the one that lingers
    const r = Math.random(),
      s0 = rand(0, 320);
    if (r < 0.26) {
      const s1 = s0 + rand(120, 300);
      tiles.set(i, { truth: true, s0, s1, e: s1 + 160 });
    } else if (r < 0.46) {
      const s1 = s0 + rand(180, 420);
      tiles.set(i, { truth: false, s0, s1, e: s1 + 200 });
    }
  }
  const end = Math.max(0, ...[...tiles.values()].map((t) => t.e));
  const code = (t, ms) =>
    !t || ms < (t.truth ? t.s1 : t.s0) || ms >= t.e
      ? 0
      : ms < t.s1
        ? 1
        : 1 - (ms - t.s1) / (t.e - t.s1);
  const draw = rainField(Math.ceil(W / 14), Math.ceil(H / 14), glyphSheet(14));
  const edge = (fx().code && fx().code.glow) || "#45E07F";
  const t0 = performance.now();
  let last = t0;
  (function frame(now) {
    const ms = now - t0,
      dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    let clip = "";
    c.clearRect(0, 0, W, H);
    c.fillStyle = "#000";
    tiles.forEach((t, i) => {
      const x = (i % tc) * T,
        y = ((i / tc) | 0) * T;
      if (t.truth && ms >= t.s0 && ms < t.s1)
        clip += `M${x} ${y}h${T}v${T}h${-T}Z`;
      const a = code(t, ms);
      if (a > 0) {
        c.globalAlpha = a;
        c.fillRect(x, y, T, T);
      }
    });
    mask.style.clipPath = clip ? `path('${clip}')` : "inset(50%)";
    draw(c, dt, (px, py) =>
      code(
        tiles.get(
          Math.min(tc - 1, (px / T) | 0) + Math.min(tr - 1, (py / T) | 0) * tc,
        ),
        ms,
      ),
    );
    c.strokeStyle = edge;
    c.lineWidth = 1;
    tiles.forEach((t, i) => {
      const a = code(t, ms);
      if (a > 0) {
        c.globalAlpha = a;
        c.strokeRect(
          (i % tc) * T + 0.5,
          ((i / tc) | 0) * T + 0.5,
          T - 1,
          T - 1,
        );
      }
    });
    c.globalAlpha = 1;
    if (ms < end) return requestAnimationFrame(frame);
    cv.remove();
    sw.phase = "shown";
    tell("shown", sw);
    // The lingering square must show something of the right section, never empty background: at least half of it
    // has to cover the section's actual text (line by line) or a solid component (panel, card, question, button). If
    // this swap has no such spot, the next swap gets it instead, so it stays about one in three.
    if (++swaps % 3 === 0) lingerDue = true;
    const tr0 = truth.getBoundingClientRect(),
      parts = [],
      range = document.createRange();
    truth
      .querySelectorAll("h2, h3, .lede, .rec .title, .rec .d")
      .forEach((el) => {
        range.selectNodeContents(el);
        [...range.getClientRects()].forEach((r) =>
          parts.push({
            x: r.left - tr0.left,
            y: r.top - tr0.top,
            w: r.width,
            h: r.height,
          }),
        );
      });
    truth.querySelectorAll(".panel, .card, .qa, .btn").forEach((el) => {
      const r = el.getBoundingClientRect();
      parts.push({
        x: r.left - tr0.left,
        y: r.top - tr0.top,
        w: r.width,
        h: r.height,
      });
    });
    const cover = (i) => {
      const x = (i % tc) * T,
        y = ((i / tc) | 0) * T;
      return (
        parts.reduce(
          (a, p) =>
            a +
            Math.max(0, Math.min(x + T, p.x + p.w) - Math.max(x, p.x)) *
              Math.max(0, Math.min(y + T, p.y + p.h) - Math.max(y, p.y)),
          0,
        ) /
        (T * T)
      );
    };
    const spots = inner.filter((i) => cover(i) >= 0.5);
    const keep = lingerDue && spots.length ? pick(spots) : -1;
    if (keep >= 0) lingerDue = false;
    if (keep < 0) return mask.remove();
    mask.style.clipPath = `inset(${((keep / tc) | 0) * T}px ${W - ((keep % tc) + 1) * T}px ${H - (((keep / tc) | 0) + 1) * T}px ${(keep % tc) * T}px)`;
    mask.classList.add("linger");
    sw.linger = mask;
  })(t0);
}
// the fixed order comes back, but only while every section out of place is off screen
function restoreOrder() {
  const now = sectionsNow();
  if (
    now.every((s, i) => s === ORDER[i]) ||
    now.some((s, i) => s !== ORDER[i] && inView(s))
  )
    return;
  const main = $("main");
  holdStill(() => ORDER.forEach((s) => main.appendChild(s)));
  if (site().placeBus) site().placeBus();
}
export function settle() {
  sectionsNow().forEach((s) => {
    if (inView(s)) rolled.delete(s);
  }); // seen again: it rolls again on the next approach
  if (!swapped) return restoreOrder();
  const sw = swapped,
    r = sw.wrong.getBoundingClientRect(),
    vis = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
  if (sw.phase === "waiting") {
    if (vis >= Math.min(innerHeight * 0.3, r.height * 0.6)) glimpse();
    else if (r.top > innerHeight + LOOK * 2 || r.bottom < -LOOK * 2) {
      swapped = null;
      restoreOrder();
      tell("restored", sw);
    } // you turned back before reaching it
  } else if (sw.phase === "shown" && !inView(sw.wrong)) {
    if (sw.linger) sw.linger.remove();
    swapped = null;
    restoreOrder();
    tell("restored", sw);
  }
}
export function watchScroll() {
  let tick = 0,
    dir = 0;
  addEventListener(
    "scroll",
    () => {
      const y = scrollY;
      if (y !== lastY) {
        const d = y > lastY ? 1 : -1;
        if (d !== dir) loopUsed = false;
        dir = d;
      } // a new direction: one loop allowed again
      lastY = y;
      if (!tick)
        tick = requestAnimationFrame(() => {
          tick = 0;
          if (dir) swapSlot(dir > 0);
          settle();
        });
    },
    { passive: true },
  );
}
