// THE PAGE'S LIFE (the Source). Mono labels flicker into gold code for a moment, the way the résumé's glyphs do;
// panels carry a spark of light round their rims while they're on screen; FAQ answers stream in as gold code before
// they settle into ivory; the cistern's words become the tower's; a search on the writing graph hops as a spark of
// white light; answering the phone floods the screen with light from it.
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SCR = "01ZXV=*+<>:#%$&@"; // ASCII only: in Plex Mono every one is as wide as the letter it replaces
const rs = () => SCR[(Math.random() * SCR.length) | 0];

export default function glow(SKIN) {
  const parts = [seen, towerWords, faqCode, hops, phone];
  if (!reduce) parts.push(flicker);
  parts.forEach((fn) => {
    try {
      fn(SKIN);
    } catch (e) {
      console.error("source: glow", fn.name, e);
    }
  });
}

/* ---------- what's on screen: rims spark only there ---------- */
function seen(SKIN) {
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => e.target.classList.toggle("sx-vis", e.isIntersecting)),
    { rootMargin: "60px 0px" },
  );
  const watch = () => {
    if (SKIN._rim) SKIN._rim();
    document.querySelectorAll(".sx-rim").forEach((r) => {
      if (!r._sx) {
        r._sx = 1;
        io.observe(r.parentElement);
      }
    });
  };
  watch();
  // the projects and the log can be redrawn (a takeover rewrites them): rim the new ones too
  ["#bento", "#wal", "#faqList"].forEach((sel) => {
    const el = document.querySelector(sel);
    if (el) new MutationObserver(watch).observe(el, { childList: true });
  });
  document.querySelectorAll("main > section").forEach((s) => io.observe(s));
}

/* ---------- mono labels flicker into gold code, then decode back ---------- */
const LABELS =
  ".chip b, main .kicker, .rec .lsn b, .bank-h b, .lat-h > span:first-child, .asm-h > span:first-child, .side-h, .pool-h b, .card .kind, .kh > span:first-child, .sec-b b, .ruler .cells b, .sx-flare > span, .cl-label, .ice-lvl b, .ice-cap, .tier small, .mem-h > span:first-child, .regrow .nm small";
function flick(el) {
  const t = el.textContent,
    n = t.length;
  if (!t.trim() || el._fl) return;
  el._fl = 1;
  el.classList.add("sx-code");
  const code = (k) =>
    [...t].map((c, i) => (i < k || c === " " ? c : rs())).join("");
  let k = -3;
  const per = Math.max(1, Math.ceil(n / 6));
  (function step() {
    if (!el.isConnected) {
      el._fl = 0;
      return;
    }
    if (k >= n) {
      el.textContent = t;
      el.classList.remove("sx-code");
      el._fl = 0;
      return;
    }
    el.textContent = code(Math.max(0, k));
    k += k < 0 ? 1 : per;
    setTimeout(step, 46);
  })();
}
function flicker() {
  const tick = () => {
    setTimeout(tick, 650 + Math.random() * 900);
    if (document.hidden || (window.SOURCE && window.SOURCE.quiet)) return;
    const vis = [...document.querySelectorAll(LABELS)].filter((el) => {
      if (
        el.children.length ||
        el._fl ||
        el.closest(".mx-truth, .mx-swap, .room")
      )
        return false;
      const r = el.getBoundingClientRect();
      return r.width && r.bottom > 70 && r.top < innerHeight;
    });
    if (vis.length) flick(vis[(Math.random() * vis.length) | 0]);
  };
  setTimeout(tick, 1200);
  window.SOURCE.fire.flicker = (sel) =>
    flick(document.querySelector(sel || ".chip b"));
}

/* ---------- FAQ: each new token arrives as gold code and settles into ivory ---------- */
function faqCode() {
  const list = document.getElementById("faqList");
  if (!list || reduce) return;
  new MutationObserver((recs) =>
    recs.forEach((r) =>
      r.addedNodes.forEach((n) => {
        if (!n.classList || !n.classList.contains("tk")) return;
        n.dataset.g = [...n.textContent]
          .map((c) => (c === " " ? " " : rs()))
          .join("");
        n.classList.add("sx-g");
        setTimeout(() => n.classList.remove("sx-g"), 140);
      }),
    ),
  ).observe(list, { childList: true, subtree: true });
}

/* ---------- skills: the lookup climbs the tower instead of sinking ---------- */
const WORDS = [
  [/^surface\b/, "base"],
  [/Not in the cistern yet\./, "Not in the tower yet."],
  [/Sinking…/, "Climbing…"],
];
function towerWords() {
  const res = document.getElementById("iceRes");
  if (!res) return;
  const fix = () => {
    const w = document.createTreeWalker(res, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode()))
      WORDS.forEach(([re, to]) => {
        if (re.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(re, to);
      });
  };
  fix();
  new MutationObserver(fix).observe(res, { childList: true, subtree: true });
}

/* ---------- writing: every hop of the search is a spark of white light travelling the filament ---------- */
function hops() {
  const layer = document.getElementById("hopLayer"),
    graph = document.getElementById("graph");
  if (!layer || !graph || reduce) return;
  new MutationObserver((recs) =>
    recs.forEach((r) =>
      r.addedNodes.forEach((path) => {
        if (!path.getTotalLength) return;
        const L = path.getTotalLength(),
          frames = [];
        for (let k = 0; k <= 14; k++) {
          const q = path.getPointAtLength((L * k) / 14);
          frames.push({ left: q.x / 10 + "%", top: q.y / 6.56 + "%" });
        }
        const s = document.createElement("i");
        s.className = "sx-hop";
        graph.appendChild(s);
        const a = s.animate(frames, {
          duration: 600,
          easing: "ease-out",
          fill: "forwards",
        });
        const done = () => {
          s.classList.add("arrive");
          setTimeout(() => s.remove(), 650);
        };
        a.finished.then(done, done);
        setTimeout(
          () => s.isConnected && !s.classList.contains("arrive") && done(),
          900,
        );
      }),
    ),
  ).observe(layer, { childList: true });
}

/* ---------- contact: answering sends out light, the way it bursts from Neo ---------- */
function phone() {
  const btn = document.getElementById("phone");
  if (!btn || reduce) return;
  btn.addEventListener("click", () => {
    if (!btn.classList.contains("answered")) return;
    const r = btn.getBoundingClientRect(),
      f = document.createElement("div");
    f.className = "sx-flash";
    f.setAttribute("aria-hidden", "true");
    f.style.setProperty("--x", r.left + r.width / 2 + "px");
    f.style.setProperty("--y", r.top + r.height / 2 + "px");
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 1300);
  });
}
