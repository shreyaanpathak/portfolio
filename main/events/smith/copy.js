// Copying a section: Smith doesn't break things, he copies himself over them. A glossy black liquid with green code
// shimmering inside sweeps across the section (the copy-wave), and it comes out the other side as him: every word
// reads Smith, and each component becomes its Smith version (the brief's table). Everything he overwrites is kept, so
// the surge can play the wave backwards in gold and put it all back.
import { drawSmith } from "./faces.js";

const GL = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789";
const site = () => window.SITE || {};
const original = new WeakMap(); // text node -> what it said before him
const changed = new Map(); // section id -> Set of text nodes he rewrote
const watchers = new Map(); // section id -> MutationObserver keeping it his
const KEEP =
  ".gold-link, .chip, input, textarea, script, style, [data-sm-keep], .th-switch";

/* ---------- every word, Smith ---------- */
const smithWord = (w) =>
  w === w.toUpperCase() && w.length > 1
    ? "SMITH"
    : w[0] === w[0].toUpperCase()
      ? "Smith"
      : "smith";
const WORD = /[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ'’-]*[A-Za-zÀ-ÿ]|[A-Za-zÀ-ÿ]{2,}/g;
function smithText(node, id) {
  const t = node.data;
  if (!WORD.test(t)) return;
  WORD.lastIndex = 0;
  const next = t.replace(WORD, smithWord);
  if (next === t) return;
  if (!original.has(node)) original.set(node, t);
  (changed.get(id) || changed.set(id, new Set()).get(id)).add(node);
  node.data = next;
}
function walk(root, id) {
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) =>
      n.parentElement && n.parentElement.closest(KEEP)
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });
  for (let n = tw.nextNode(); n; n = tw.nextNode()) smithText(n, id);
}
// keep it his: anything the component writes later (labels, decoded answers, search results) turns into him too
function keep(sec) {
  if (watchers.has(sec.id)) return;
  const mo = new MutationObserver((ms) =>
    ms.forEach((m) => {
      if (m.type === "characterData")
        return (
          m.target.parentElement &&
          !m.target.parentElement.closest(KEEP) &&
          smithText(m.target, sec.id)
        );
      m.addedNodes.forEach((n) =>
        n.nodeType === 3
          ? !n.parentElement.closest(KEEP) && smithText(n, sec.id)
          : n.nodeType === 1 && walk(n, sec.id),
      );
    }),
  );
  mo.observe(sec, { subtree: true, childList: true, characterData: true });
  watchers.set(sec.id, mo);
}

/* ---------- each component's Smith version ---------- */
const name = () =>
  (window.MATRIX && window.MATRIX.me && window.MATRIX.me().name) || "stranger";
const today = () => new Date().toISOString().slice(0, 10);
const C = () => site().content || window.PORTFOLIO;
// a heartbeat that flatlines, instead of the frame times
function heartbeat(c, w, h, st) {
  c.strokeStyle = "rgba(90,170,110,.16)";
  c.lineWidth = 0.6;
  c.beginPath();
  for (let x = 12; x < w; x += 12) {
    c.moveTo(x, 0);
    c.lineTo(x, h);
  }
  c.stroke();
  const t = performance.now() / 1000,
    mid = h * 0.55,
    flat = Math.min(1, (st.total % 600) / 420);
  c.strokeStyle = "#8FCF9F";
  c.lineWidth = 1.3;
  c.shadowColor = "rgba(120,220,150,.7)";
  c.shadowBlur = 4;
  c.beginPath();
  for (let x = 0; x <= w; x += 2) {
    const ph = ((x / w) * 3 - t * 0.6) % 1,
      beat =
        (1 - flat) *
        (ph > 0.4 && ph < 0.44 ? -1 : ph > 0.44 && ph < 0.48 ? 1.4 : 0);
    const y = mid - beat * h * 0.35;
    if (x) c.lineTo(x, y);
    else c.moveTo(x, y);
  }
  c.stroke();
  c.shadowBlur = 0;
}
// a rain-soaked silhouette in sunglasses, for a project's photo
function silhouette(cv) {
  const r = cv.getBoundingClientRect(),
    dpr = Math.min(devicePixelRatio || 1, 2),
    w = Math.max(80, r.width),
    h = Math.max(80, r.height);
  cv.width = w * dpr;
  cv.height = h * dpr;
  const c = cv.getContext("2d");
  c.scale(dpr, dpr);
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#1A1F1C");
  g.addColorStop(1, "#050606");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  drawSmith(c, w / 2, h * 0.38, h * 0.3, {
    suit: "#020302",
    skin: "#7E847F",
    shirt: "#BFC5BF",
    ink: "#010101",
  });
  c.strokeStyle = "rgba(190,215,200,.2)";
  c.lineWidth = 1;
  for (let i = 0; i < (w * h) / 900; i++) {
    const x = Math.random() * w,
      y = Math.random() * h,
      l = 8 + Math.random() * 18;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - l * 0.18, y + l);
    c.stroke();
  }
}
const SUNGLASSES =
  '<svg viewBox="0 0 52 48" aria-hidden="true"><path d="M7 18h16l-1 9q-1 6-7 6q-7 0-8-7z M29 18h16l-1 8q-1 7-8 7q-6 0-7-6z" fill="#020302" stroke="#5FAF7A" stroke-width=".8"/><path d="M23 20h6" stroke="#5FAF7A" stroke-width="1.4"/><path d="M10 21h6M32 21h6" stroke="rgba(220,255,230,.5)" stroke-width="1"/></svg>';

const COPY = {
  hero() {
    const S = site(),
      act = (window.STATE && window.STATE.story.load().smith.act) || 2;
    if (S.dram)
      S.dram.write(act >= 4 ? ["SMITH", "SMITH", "SMITH"] : ["SMITH"]);
    if (S.lat) S.lat.label = () => "me";
    S.spark = heartbeat;
  },
  now() {
    const S = site();
    if (S.simd)
      S.simd.load(
        ["smith", "smith", "smith", "smith"],
        ["Smith", "Smith", "Smith", "Smith"],
        ["Smith", "Smith", "Smith", "Smith"],
        ["More of him", "More of him", "More of him", "More of him"],
      );
  },
  projects() {
    const S = site(),
      sk = window.SKIN || {};
    if (!S.projects) return;
    const own = sk.card;
    sk.card = () => '<canvas class="sm-sil" aria-hidden="true"></canvas>';
    S.projects.draw(
      C().projects.map((p) =>
        Object.assign({}, p, {
          name: "Smith",
          body: "This was always mine.",
          stack: ["Smith"],
          kind: "smith",
        }),
      ),
    );
    sk.card = own;
    requestAnimationFrame(() =>
      document.querySelectorAll("#bento .sm-sil").forEach(silhouette),
    );
  },
  skills(sec) {
    const S = site();
    if (S.cistern && S.cistern.where && !S.cistern.where.__smith) {
      // every key is found, at once: whatever you look up, it's him
      Object.setPrototypeOf(
        S.cistern.where,
        new Proxy(
          {},
          {
            get: (t, k) =>
              k === "__smith"
                ? true
                : typeof k === "string"
                  ? { level: 1, block: 0 }
                  : undefined,
          },
        ),
      );
    }
    // the chained level 3: an endless chain of him, hanging into the dark
    const ice = sec.querySelector("#ice");
    if (ice && !ice.querySelector(".sm-chain"))
      for (let j = 0; j < 7; j++) {
        const el = document.createElement("div");
        el.className = "ice-chip sm-chain";
        el.textContent = "smith";
        el.style.left = "56.5%";
        el.style.top = 88 + j * 6.4 + "%";
        ice.appendChild(el);
      }
  },
  experience() {
    const S = site();
    if (S.wal)
      S.wal.draw(
        C().wal.map(() => ({ yr: today(), t: "Smith · Smith", d: "Smith." })),
      );
  },
  writing() {
    const S = site();
    if (S.writing) {
      S.writing.rename(() => "Smith");
      S.writing.oneHop = true;
    }
  },
  faq() {
    const S = site();
    if (S.faq) {
      S.faq.noEvict = true;
      S.faq.set(
        C().faq.map(([q]) => [q, Array(17).fill("Smith").join(" ") + "."]),
      );
    }
  },
  contact(sec) {
    const S = site();
    S.callLine = () => `No one is coming, ${name()}.`;
    const phone = sec.querySelector("#phone");
    if (phone && !phone._sm) {
      phone._sm = true;
      // it rings and won't stop: answering gets a dial tone and his line, then it rings again
      phone.addEventListener("click", () => {
        if (!document.documentElement.classList.contains("sm-on")) return;
        setTimeout(() => {
          if (phone.classList.contains("answered")) phone.click();
        }, 2600);
      });
    }
  },
};
const UNDO = {
  hero() {
    const S = site();
    if (S.dram) S.dram.write(C().name.toUpperCase().split(" "));
    if (S.lat) S.lat.label = (n, v, k) => (k ? v.toFixed(1) + " ms" : "…");
    S.spark = null;
  },
  now() {
    const S = site(),
      N = C().now;
    if (S.simd) S.simd.load(N.fields, N.learning, N.building, N.shipping);
  },
  projects() {
    const S = site();
    if (S.projects) S.projects.draw(C().projects);
  },
  skills(sec) {
    const S = site();
    if (S.cistern && S.cistern.where)
      Object.setPrototypeOf(S.cistern.where, Object.prototype);
    sec.querySelectorAll(".sm-chain").forEach((e) => e.remove());
  },
  experience() {
    const S = site();
    if (S.wal) S.wal.draw(C().wal);
  },
  writing() {
    const S = site();
    if (S.writing) {
      S.writing.oneHop = false;
      S.writing.rename(
        (n) =>
          (C().writing.nodes.find((o) => o.x === n.x && o.y === n.y) || n).t,
      );
    }
  },
  faq() {
    const S = site();
    if (S.faq) {
      S.faq.noEvict = false;
      S.faq.set(C().faq);
    }
  },
  contact() {
    site().callLine = null;
  },
};

// the section's chip: SMITH, and its wiring knots into a tiny pair of sunglasses
function chip(sec, on) {
  const c = sec.querySelector(":scope > .chip");
  if (!c) return;
  const b = c.querySelector(".mark b"),
    sm = c.querySelector(".mark small"),
    die = c.querySelector(".die svg");
  if (on) {
    c._was = c._was || {
      b: b.textContent,
      sm: sm.textContent,
      die: die && die.outerHTML,
    };
    b.textContent = "SMITH";
    sm.textContent = "agent";
    if (die) die.outerHTML = SUNGLASSES;
  } else if (c._was) {
    b.textContent = c._was.b;
    sm.textContent = c._was.sm;
    const d = c.querySelector(".die svg");
    if (d && c._was.die) d.outerHTML = c._was.die;
    c._was = null;
  }
}

export function copySection(sec) {
  if (!sec || sec.classList.contains("sm-copy")) return;
  sec.classList.add("sm-copy");
  try {
    (COPY[sec.id] || (() => {}))(sec);
  } catch (e) {
    console.error("smith: copying", sec.id, e);
  }
  walk(sec, sec.id);
  keep(sec);
  chip(sec, true);
}
export function restoreSection(sec) {
  if (!sec || !sec.classList.contains("sm-copy")) return;
  const mo = watchers.get(sec.id);
  if (mo) {
    mo.disconnect();
    watchers.delete(sec.id);
  }
  (changed.get(sec.id) || new Set()).forEach((n) => {
    if (original.has(n)) n.data = original.get(n);
  });
  changed.delete(sec.id);
  try {
    (UNDO[sec.id] || (() => {}))(sec);
  } catch (e) {
    console.error("smith: restoring", sec.id, e);
  }
  chip(sec, false);
  sec.classList.remove("sm-copy");
}

/* ---------- the copy-wave ---------- */
// A glossy black liquid sweeps down across the visible part of `el` (top to bottom), code shimmering inside it;
// at the moment it covers everything, `mid()` runs (the component becomes his underneath), then it drains away.
// gold: the same wave, played backwards in gold (the surge).
export function copyWave(el, { mid = () => {}, gold = false, ms = 1700 } = {}) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const r = el.getBoundingClientRect(),
    top = Math.max(0, r.top),
    bottom = Math.min(innerHeight, r.bottom);
  if (reduce || bottom - top < 20) {
    mid();
    return Promise.resolve();
  }
  const W = Math.round(r.width),
    H = Math.round(bottom - top),
    cv = document.createElement("canvas"),
    dpr = Math.min(devicePixelRatio || 1, 1.5);
  cv.className = "sm-wave";
  cv.width = W * dpr;
  cv.height = H * dpr;
  Object.assign(cv.style, {
    left: r.left + "px",
    top: top + "px",
    width: W + "px",
    height: H + "px",
  });
  document.body.appendChild(cv);
  const c = cv.getContext("2d");
  c.scale(dpr, dpr);
  const cols = Math.ceil(W / 14),
    glyphs = Array.from({ length: cols }, () => ({
      y: Math.random() * H,
      v: 40 + Math.random() * 90,
    }));
  const body = gold ? ["#2A1600", "#120900"] : ["#000000", "#020403"],
    code = gold ? "255,200,90" : "95,190,120",
    shine = gold ? "255,240,200" : "200,230,215";
  const t0 = performance.now();
  let fired = false;
  return new Promise((res) =>
    (function frame(now) {
      const u = Math.min(1, (now - t0) / ms);
      // the front: in over the first half, out over the second (reversed when gold: it drains upward, back where it came from)
      const inP = Math.min(1, u * 2),
        outP = Math.max(0, u * 2 - 1),
        e = (x) => x * x * (3 - 2 * x);
      let y0 = 0,
        y1 = e(inP) * H;
      if (u > 0.5) y0 = e(outP) * H;
      if (gold) {
        const a = H - y1,
          b = H - y0;
        y0 = a;
        y1 = b;
      }
      c.clearRect(0, 0, W, H);
      if (y1 > y0) {
        const wob = (x) =>
          Math.sin(x / 37 + now / 210) * 6 + Math.sin(x / 13 - now / 130) * 2.5;
        c.beginPath();
        c.moveTo(0, y0 + (y0 > 0 ? wob(0) : 0));
        for (let x = 0; x <= W; x += 8) c.lineTo(x, y0 > 0 ? y0 + wob(x) : 0);
        for (let x = W; x >= 0; x -= 8)
          c.lineTo(x, y1 < H ? y1 + wob(x + 99) : H);
        c.closePath();
        const g = c.createLinearGradient(0, y0, 0, y1);
        g.addColorStop(0, body[0]);
        g.addColorStop(1, body[1]);
        c.fillStyle = g;
        c.fill();
        c.save();
        c.clip();
        c.font = '13px "IBM Plex Mono", monospace';
        c.textAlign = "center";
        glyphs.forEach((gl, i) => {
          gl.y = (gl.y + gl.v / 60) % (H + 40);
          c.fillStyle = `rgba(${code},${(0.25 + Math.random() * 0.4).toFixed(2)})`;
          c.fillText(GL[(Math.random() * GL.length) | 0], i * 14 + 7, gl.y);
        });
        // the gloss: a soft highlight riding the leading edge
        const edge = gold ? y0 : y1,
          hg = c.createLinearGradient(0, edge - 26, 0, edge);
        hg.addColorStop(0, `rgba(${shine},0)`);
        hg.addColorStop(1, `rgba(${shine},.32)`);
        c.fillStyle = hg;
        c.fillRect(0, edge - 26, W, 28);
        c.restore();
      }
      if (!fired && u >= 0.5) {
        fired = true;
        try {
          mid();
        } catch (err) {
          console.error(err);
        }
      }
      if (u < 1) requestAnimationFrame(frame);
      else {
        cv.remove();
        res();
      }
    })(t0),
  );
}
