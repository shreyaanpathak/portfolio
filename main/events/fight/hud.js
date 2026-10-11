/* THE FIGHT, on the glass: his lines and yours, the prompts, the cracks his blows leave in your view, the flashes, and
   at the end the DRAM's dot matrix spelling out what he's come to say, with the one button under it.
     makeHUD(root, {reduce}) -> {say(text, {you, ms}), help(text), crack(x, y), cracks(ms), flash(k), red(k),
                                 dram(text), letIn() -> Promise, count(n, of), wave(on),
                                 fade(then) -> Promise,
                                 combo(keys, at, how), mark(how, name, style), hitFrom(angle, k)}
   The glass: the whole HUD as if on the inside of his sunglasses: the frame's silhouette round the edge of the view
   (a slim wraparound lens, LENS_PATH: a faint glow where its edge is, faint curves round it, no tint; faint scanlines over the view), the HUD's own
   glow, projected on it.
   hitFrom(angle, k): a blow landed on you: a short red arc flaring on the side it came from, and the whole frame
   flashing red (angle: radians from straight ahead, clockwise; k: how hard, 0..1), fading in
   ARC_MS.
   mark(how, name, style): what your move did, its name to the right of the middle, its style small beside it
   (MARK_MS): 'hit' (it landed): green, popping in, a green ring flashing out from the middle; 'gold' (a plate taken:
   it landed strong): the same in gold; 'miss' (missed or stopped): red, shaking, a red ring; 'block' (one of his blows your block turned aside): blue, fading in, no ring.
   combo(keys, at, how): his telegraph's combo, a key at a time, huge across the screen behind everything: the one to
   press now (keys[at]); one put in pops green and the next comes; how: 'done' (the last pops green and it goes),
   'failed' (it shakes red and goes), or nothing; small marks under it count them off. combo(null) hides it.
   wave(on): a set piece waiting for your click: rings rippling out from the middle of the screen, over and over, while on.
   fade(then): the screen fades to black (FADE_MS), then() runs (the view switched), and it fades back. */
import { UI_FONT } from "../../shared/fonts.js";
const FADE_MS = 220,
  COMBO_MS = 450,
  MARK_MS = 1600,
  ARC_MS = 650; // (MARK_MS: a move's name stays this long, fight.css's fx-mark-out fading it at the end)
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// the visor, from inside, as the photo has it (in a 1600 x 900 view, stretched to the screen): a slim wraparound
// lens, wide and short, pointed at the temples, its top nearly level and its bottom sweeping round; and round the
// edges of the screen, a heads-up display's faint frame in two pieces, the top and the bottom (each a rail the screen's
// width, its ends chamfered down toward the sides), with dots and a striped block
const LENS_PATH =
  "M 90 470 Q 260 268 800 254 Q 1340 268 1510 470 Q 1390 640 800 652 Q 210 640 90 470 Z";
const DETAILS = [
  "M 40 70 L 90 22 L 640 22 L 660 34 L 940 34 L 960 22 L 1510 22 L 1560 70",
  "M 40 830 L 90 878 L 640 878 L 660 866 L 940 866 L 960 878 L 1510 878 L 1560 830",
]; // (the top, the bottom)
const SOLID =
  '<rect x="1300" y="10" width="150" height="8" fill="url(#fx-stripes)"/>' + // (the striped block)
  [180, 200, 220].map((x) => `<circle cx="${x}" cy="22" r="3"/>`).join("") +
  [1380, 1400, 1420].map((x) => `<circle cx="${x}" cy="878" r="3"/>`).join(""); // (the dots)
const LENS =
  '<svg viewBox="0 0 1600 900" preserveAspectRatio="none" aria-hidden="true">' +
  '<defs><filter id="fx-lens-glow" x="-10%" y="-20%" width="120%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>' +
  '<pattern id="fx-stripes" width="6" height="10" patternUnits="userSpaceOnUse"><rect width="3" height="10" fill="rgba(170,255,205,.16)"/></pattern></defs>' +
  '<path d="' +
  LENS_PATH +
  '" fill="none" stroke="rgba(150,255,190,.08)" stroke-width="12" filter="url(#fx-lens-glow)"/>' +
  DETAILS.map(
    (d) =>
      '<path class="fx-frame" d="' +
      d +
      '" fill="none" stroke-width="1" vector-effect="non-scaling-stroke"/>',
  ).join("") + // (the frame: it flashes red when a blow lands)
  '<g fill="rgba(170,255,205,.12)">' +
  SOLID +
  "</g></svg>";

export function makeHUD(root, { reduce = false } = {}) {
  const $ = (s) => root.querySelector(s);
  const fadeEl = document.createElement("div");
  fadeEl.className = "fx-fade";
  fadeEl.style.transitionDuration = FADE_MS + "ms";
  root.appendChild(fadeEl);
  async function fade(then) {
    fadeEl.classList.add("on");
    await wait(FADE_MS);
    then();
    fadeEl.classList.remove("on");
    await wait(FADE_MS);
  }
  const comboEl = document.createElement("div");
  comboEl.className = "fx-combo";
  comboEl.innerHTML = "<b></b><i></i>";
  root.appendChild(comboEl);
  let comboT = 0,
    comboKeys = "",
    comboAt = 0;
  function pop(text, how) {
    const g = document.createElement("b");
    g.className = "ghost " + how + (text.length > 1 ? " word" : "");
    g.textContent = text;
    comboEl.appendChild(g);
    setTimeout(() => g.remove(), COMBO_MS);
  } // (the key just pressed, popping green or shaking red as the next comes)
  function combo(keys, at = 0, how = null) {
    clearTimeout(comboT);
    if (!keys) {
      comboEl.classList.remove("on");
      comboKeys = "";
      return;
    }
    const fresh = comboKeys !== keys.join();
    if (fresh) {
      comboKeys = keys.join();
      comboAt = 0;
      comboEl.lastChild.innerHTML = keys.map(() => "<s></s>").join("");
    }
    const big = comboEl.firstChild;
    if (!fresh && at > comboAt) pop(keys[at - 1], "good"); // (put in: it pops green)
    if (how === "failed") pop(keys[at], "bad"); // (wrong: it shakes red)
    comboAt = at;
    big.textContent = how ? "" : keys[at];
    big.classList.toggle("word", big.textContent.length > 1);
    big.style.animation = "none";
    void big.offsetWidth;
    big.style.animation = ""; // (each key comes in afresh)
    [...comboEl.lastChild.children].forEach((d, i) =>
      d.classList.toggle("in", i < at),
    );
    comboEl.classList.add("on");
    if (how) comboT = setTimeout(() => combo(null), COMBO_MS);
  }
  const markEl = document.createElement("div");
  markEl.className = "fx-mark";
  markEl.innerHTML = "<i></i><span><b></b><small></small></span>";
  root.appendChild(markEl);
  let markT = 0;
  function mark(how, name = "", style = "") {
    markEl.classList.remove("hit", "gold", "miss", "block", "on");
    void markEl.offsetWidth;
    const t = markEl.lastChild;
    t.firstChild.textContent = name;
    t.lastChild.textContent = style;
    markEl.classList.add("on", how); // (void: restarts it on a quick second one)
    clearTimeout(markT);
    markT = setTimeout(() => markEl.classList.remove("on"), MARK_MS);
  }
  const lensEl = document.createElement("div");
  lensEl.className = "fx-lens";
  lensEl.innerHTML = LENS;
  root.prepend(lensEl); // (the glass: under the rest of the HUD)
  function hitFrom(angle, k = 0.5) {
    const el = document.createElement("div");
    el.className = "fx-arc";
    el.style.setProperty("--a", angle + "rad");
    el.style.setProperty("--k", Math.max(0.3, Math.min(1, k)));
    el.style.animationDuration = ARC_MS + "ms";
    root.appendChild(el);
    setTimeout(() => el.remove(), ARC_MS + 50);
    lensEl.classList.remove("hit");
    void lensEl.offsetWidth;
    lensEl.classList.add("hit");
    clearTimeout(lensEl.t);
    lensEl.t = setTimeout(() => lensEl.classList.remove("hit"), ARC_MS);
  } // (void: restarts it on a quick second one)
  const waveEl = document.createElement("div");
  waveEl.className = "fx-wave";
  waveEl.innerHTML = "<i></i><i></i>";
  root.appendChild(waveEl);
  const wave = (on) => waveEl.classList.toggle("on", !!on);
  const hud = $(".ff-hud"),
    sayEl = $(".ff-say"),
    helpEl = $(".ff-help"),
    flashEl = $(".ff-flash"),
    redEl = $(".ff-red"),
    countEl = $(".ff-count");
  let sayN = 0;
  async function say(text, { you = false, ms = 2600 } = {}) {
    const n = ++sayN;
    sayEl.classList.toggle("you", you);
    sayEl.textContent = "";
    sayEl.classList.add("on");
    if (reduce) sayEl.textContent = text;
    else
      for (let i = 1; i <= text.length && n === sayN; i++) {
        sayEl.textContent = text.slice(0, i);
        await wait(32);
      }
    await wait(reduce ? Math.min(ms, 1200) : ms);
    if (n === sayN) sayEl.classList.remove("on");
  }
  function help(text) {
    if (text) {
      helpEl.textContent = text;
      helpEl.classList.add("on");
    } else helpEl.classList.remove("on");
  }

  // his blows crack the glass: a star of fractures where it lands, fading away over 2 seconds
  const cv = $(".ff-crack"),
    c = cv.getContext("2d");
  const fit = () => {
    const d = Math.min(devicePixelRatio || 1, 2);
    cv.width = innerWidth * d;
    cv.height = innerHeight * d;
    c.setTransform(d, 0, 0, d, 0, 0);
  };
  fit();
  addEventListener("resize", fit);
  let crackT = 0;
  function crack(x, y) {
    // the older cracks fade a little each time, so the view never silts up
    c.save();
    c.globalCompositeOperation = "destination-out";
    c.fillStyle = "rgba(0,0,0,.3)";
    c.fillRect(0, 0, innerWidth, innerHeight);
    c.restore();
    c.save();
    c.lineCap = "round";
    const arms = 9 + ((Math.random() * 6) | 0),
      R = Math.min(innerWidth, innerHeight) * (0.16 + Math.random() * 0.12);
    const line = (x0, y0, a, len, w, depth) => {
      let x1 = x0,
        y1 = y0;
      c.beginPath();
      c.moveTo(x0, y0);
      const steps = 6 + ((Math.random() * 5) | 0);
      for (let i = 0; i < steps; i++) {
        a += (Math.random() - 0.5) * 0.5;
        x1 += (Math.cos(a) * len) / steps;
        y1 += (Math.sin(a) * len) / steps;
        c.lineTo(x1, y1);
        if (depth < 2 && Math.random() < 0.22) {
          c.stroke();
          line(
            x1,
            y1,
            a + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6),
            len * 0.45,
            w * 0.7,
            depth + 1,
          );
          c.beginPath();
          c.moveTo(x1, y1);
        }
      }
      c.lineWidth = w;
      c.stroke();
    };
    c.strokeStyle = "rgba(235,255,240,.75)";
    c.shadowColor = "rgba(200,255,220,.6)";
    c.shadowBlur = 4;
    for (let k = 0; k < arms; k++)
      line(
        x,
        y,
        (k / arms) * Math.PI * 2 + Math.random() * 0.3,
        R * (0.5 + Math.random() * 0.7),
        1.4,
        0,
      );
    // the rings of the impact
    for (let r = 1; r <= 3; r++) {
      c.beginPath();
      for (let k = 0; k <= arms; k++) {
        const a = (k / arms) * Math.PI * 2,
          rr = R * 0.12 * r * (0.8 + Math.random() * 0.4);
        if (k) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      c.lineWidth = 0.9;
      c.stroke();
    }
    c.fillStyle = "rgba(255,255,255,.5)";
    c.beginPath();
    c.arc(x, y, 3, 0, 7);
    c.fill();
    c.restore();
    cv.style.transition = "none";
    cv.style.opacity = "1";
    clearTimeout(crackT);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        cv.style.transition = "opacity 2000ms linear";
        cv.style.opacity = "0";
      }),
    );
    crackT = setTimeout(() => {
      c.clearRect(0, 0, innerWidth, innerHeight);
    }, 2100);
  }
  function cracks(ms) {
    cv.style.transition = "opacity " + ms + "ms";
    cv.style.opacity = "0";
    setTimeout(() => {
      c.clearRect(0, 0, innerWidth, innerHeight);
      cv.style.opacity = "";
    }, ms);
  }
  const pulse = (el, k, ms) => {
    el.style.transition = "none";
    el.style.opacity = String(k);
    requestAnimationFrame(() => {
      el.style.transition = `opacity ${ms}ms`;
      el.style.opacity = "0";
    });
  };

  // the DRAM: his words come up in its dots, row by row, the way the page's DRAM paints
  const dv = $(".ff-dram");
  function dram(text) {
    const W = 880,
      H = 150,
      d = Math.min(devicePixelRatio || 1, 2);
    dv.width = W * d;
    dv.height = H * d;
    const x = dv.getContext("2d");
    x.scale(d, d);
    // (fine enough dots for sentence case: lowercase needs the rows)
    const off = document.createElement("canvas"),
      COLS = 352,
      ROWS = 56;
    off.width = COLS;
    off.height = ROWS;
    const o = off.getContext("2d");
    o.fillStyle = "#000";
    o.fillRect(0, 0, COLS, ROWS);
    o.fillStyle = "#fff";
    o.textAlign = "center";
    o.textBaseline = "middle";
    const F = (n) => `500 ${n}px ${UI_FONT}`;
    let fs = 40;
    o.font = F(fs);
    while (o.measureText(text).width > COLS - 16 && fs > 10) {
      fs--;
      o.font = F(fs);
    }
    o.fillText(text, COLS / 2, ROWS / 2 + 1);
    const px = o.getImageData(0, 0, COLS, ROWS).data,
      cw = W / COLS,
      ch = H / ROWS;
    dv.classList.add("on");
    const t0 = performance.now();
    (function f(now) {
      const u = reduce ? 1 : Math.min(1, (now - t0) / 1400);
      x.clearRect(0, 0, W, H);
      for (let r = 0; r < ROWS; r++)
        for (let k = 0; k < COLS; k++) {
          const on = px[(r * COLS + k) * 4] > 110,
            lit = on && r / ROWS < u * 1.15,
            cx = k * cw + cw / 2,
            cy = r * ch + ch / 2;
          x.fillStyle = lit
            ? Math.random() < 0.015
              ? "#ffffff"
              : "#9CFFC0"
            : "rgba(62,138,87,.16)";
          x.beginPath();
          x.arc(cx, cy, lit ? cw * 0.38 : cw * 0.22, 0, 7);
          x.fill();
        }
      if (dv.isConnected) requestAnimationFrame(f);
    })(t0);
  }
  function letIn() {
    const b = $(".ff-let");
    b.classList.add("on");
    b.disabled = false;
    setTimeout(() => b.focus({ preventScroll: true }), 300);
    return new Promise((r) =>
      b.addEventListener(
        "click",
        (e) => {
          e.stopPropagation();
          b.disabled = true;
          b.classList.remove("on");
          r();
        },
        { once: true },
      ),
    );
  }
  return {
    say,
    help,
    crack,
    cracks,
    wave,
    fade,
    combo,
    mark,
    hitFrom,
    flash: (k = 1, ms = 380) => pulse(flashEl, k, ms),
    red: (k = 0.8, ms = 500) => pulse(redEl, k, ms),
    dram,
    letIn,
    count(n, of) {
      countEl.textContent = n ? `${n} / ${of}` : "";
    },
    hide() {
      hud.style.opacity = "0";
    },
    dispose() {
      removeEventListener("resize", fit);
    },
  };
}
