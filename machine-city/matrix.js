/* THE MATRIX LAYER for main/.
   Everything here intrudes on the page without changing what it says:
     1. the red-pill code grid      5. sections swapping slots on the way down or up
     2. small glitches              6. cracks that show the page's source
     3. a bus that loops impossibly 7. the white rabbit
     4. a square in the wrong place 8. the Architect's room   9. the way into the terminal (unlocked through a crack)
   Rates live in FX. Only one event runs at a time. Reduced motion keeps the room and the console only. */
(() => {
  const $ = (s) => document.querySelector(s);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const GL =
    "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789Z:.=*+-<>¦";
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const SITE = window.SITE || {};
  if (window.top !== window) return; // the intro reads this page in a hidden frame: no Matrix there

  // seconds between events, [min, max]
  const FX = {
    glitch: [12, 20],
    wrongPanel: [20, 35],
    impossible: [45, 75],
    crack: [35, 60],
    rabbit: [10, 20],
  };
  let busy = false,
    awakening = false;

  /* ---------- shared: green code ---------- */
  // glyphs pre-drawn in brightness steps (0 = the white-hot head), so the rain is drawImage calls, not text
  function glyphSheet(cell) {
    const dpr = Math.min(devicePixelRatio || 1, 2),
      L = 7,
      cv = document.createElement("canvas"),
      c = cv.getContext("2d");
    cv.width = GL.length * cell * dpr;
    cv.height = L * cell * dpr;
    c.scale(dpr, dpr);
    c.font = `${Math.round(cell * 0.82)}px "IBM Plex Mono", ui-monospace, monospace`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (let l = 0; l < L; l++) {
      c.shadowBlur = l ? 0 : 8;
      c.shadowColor = "#45E07F";
      c.fillStyle = l
        ? `rgba(69,224,127,${(1 - ((l - 1) / (L - 1)) * 0.82).toFixed(2)})`
        : "#E8FFF0";
      for (let i = 0; i < GL.length; i++)
        c.fillText(GL[i], i * cell + cell / 2, l * cell + cell / 2);
    }
    return { cv, cell, s: cell * dpr, L };
  }
  const glyph = (c, sh, g, l, x, y) =>
    c.drawImage(sh.cv, g * sh.s, l * sh.s, sh.s, sh.s, x, y, sh.cell, sh.cell);
  // one column of falling code per x cell; draw(c, dt, visible(px, py) -> alpha)
  function rainField(cols, rows, sh) {
    const glyphs = new Uint8Array(cols * rows).map(
      () => (Math.random() * GL.length) | 0,
    );
    const heads = Array.from({ length: cols }, () => ({
      y: rand(-rows * 0.3, rows * 1.1),
      v: rand(14, 30),
      len: (8 + Math.random() * 18) | 0,
    }));
    return (c, dt, alphaAt) => {
      for (let x = 0; x < cols; x++) {
        const h = heads[x];
        h.y += h.v * dt;
        if (h.y - h.len > rows) {
          h.y = rand(-8, 0);
          h.v = rand(14, 30);
          h.len = (8 + Math.random() * 18) | 0;
        }
        const hy = Math.floor(h.y);
        for (let k = 0; k < h.len; k++) {
          const y = hy - k;
          if (y < 0 || y >= rows) continue;
          const px = x * sh.cell,
            py = y * sh.cell,
            a = alphaAt(px, py);
          if (a <= 0) continue;
          if (Math.random() < 0.03)
            glyphs[y * cols + x] = (Math.random() * GL.length) | 0;
          c.globalAlpha = a;
          glyph(
            c,
            sh,
            glyphs[y * cols + x],
            k ? Math.min(sh.L - 1, 1 + (((k * (sh.L - 1)) / h.len) | 0)) : 0,
            px,
            py,
          );
        }
      }
      c.globalAlpha = 1;
    };
  }
  function hiDPI(cv, w, h, cap = 1.5) {
    const dpr = Math.min(devicePixelRatio || 1, cap),
      c = cv.getContext("2d");
    cv.width = w * dpr;
    cv.height = h * dpr;
    cv.style.width = w + "px";
    cv.style.height = h + "px";
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    return c;
  }
  // place an overlay over a page rect, in document coordinates, so it scrolls with the page
  function over(el, r, pad = 0) {
    Object.assign(el.style, {
      left: r.left + scrollX - pad + "px",
      top: r.top + scrollY - pad + "px",
    });
    document.body.appendChild(el);
    return el;
  }
  // parts of the page on screen (wholly, or for big components mostly), not under the pointer, not being typed in
  function onScreen(sel, minW = 24, maxArea = Infinity, mostly = false) {
    return [...document.querySelectorAll(sel)].filter((el) => {
      const r = el.getBoundingClientRect();
      const inView = mostly
        ? r.top < innerHeight * 0.7 && r.bottom > innerHeight * 0.35
        : r.top > 76 && r.bottom < innerHeight - 8;
      return (
        r.width >= minW &&
        r.height >= 12 &&
        r.width * r.height <= maxArea &&
        inView &&
        r.left >= 0 &&
        r.right <= innerWidth &&
        !el.matches(":hover") &&
        !el.contains(document.activeElement) &&
        !el.closest(".mx-truth, .mx-swap")
      );
    });
  }
  // a copy of a section that can sit anywhere: no ids, nothing focusable, everything revealed
  function inertClone(sec) {
    const c = sec.cloneNode(true);
    c.removeAttribute("id");
    c.removeAttribute("data-intro-fragment");
    c.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
    c.querySelectorAll("[data-intro-fragment]").forEach((e) =>
      e.removeAttribute("data-intro-fragment"),
    );
    c.querySelectorAll(".rv").forEach((e) => e.classList.add("in"));
    c.inert = true;
    c.setAttribute("aria-hidden", "true");
    return c;
  }
  // change the DOM without anything on screen moving: measure an on-screen element before and after
  function holdStill(mutate) {
    const ref =
      [...document.querySelectorAll("main > section")].find((s) => {
        const r = s.getBoundingClientRect();
        return r.bottom > 0 && r.top < innerHeight;
      }) || document.body;
    const before = ref.getBoundingClientRect().top;
    mutate();
    const d = ref.getBoundingClientRect().top - before;
    if (d) scrollBy({ top: d, behavior: "instant" });
  }

  /* ---------- 1. the red pill: the first screen resolves from code, square by square ---------- */
  function redPillGrid() {
    let came = false;
    try {
      came = !!sessionStorage.getItem("redpill");
      sessionStorage.removeItem("redpill");
    } catch (e) {}
    const uncover = () => document.documentElement.classList.remove("redpill");
    if (!came || reduce) {
      uncover();
      return Promise.resolve();
    }
    busy = true;
    const cv = document.createElement("canvas");
    cv.className = "mx-grid";
    document.body.appendChild(cv);
    const W = innerWidth,
      H = innerHeight,
      c = hiDPI(cv, W, H),
      T = 120,
      tc = Math.ceil(W / T),
      tr = Math.ceil(H / T),
      N = tc * tr;
    const sh = glyphSheet(14),
      cols = Math.ceil(W / 14),
      rows = Math.ceil(H / 14),
      draw = rainField(cols, rows, sh);
    const HOLD = 500,
      SPREAD = 1500,
      FADE = 240;
    const at = Array.from({ length: N }, () => HOLD + Math.random() * SPREAD); // each square's own moment, random order
    const alpha = new Float32Array(N);
    const t0 = performance.now();
    let last = t0,
      first = true;
    return new Promise((res) => {
      (function frame(now) {
        const t = now - t0,
          dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        let alive = 0;
        for (let i = 0; i < N; i++) {
          alpha[i] = 1 - Math.min(1, Math.max(0, (t - at[i]) / FADE));
          if (alpha[i] > 0) alive++;
        }
        c.clearRect(0, 0, W, H);
        for (let i = 0; i < N; i++)
          if (alpha[i] > 0) {
            c.globalAlpha = alpha[i];
            c.fillStyle = "#000";
            c.fillRect((i % tc) * T, ((i / tc) | 0) * T, T, T);
          }
        draw(
          c,
          dt,
          (px, py) =>
            alpha[
              Math.min(tc - 1, (px / T) | 0) +
                Math.min(tr - 1, (py / T) | 0) * tc
            ],
        );
        c.strokeStyle = "#45E07F";
        c.lineWidth = 1; // a square's edge flares as it resolves
        for (let i = 0; i < N; i++)
          if (alpha[i] > 0 && alpha[i] < 1) {
            c.globalAlpha = alpha[i];
            c.strokeRect(
              (i % tc) * T + 0.5,
              ((i / tc) | 0) * T + 0.5,
              T - 1,
              T - 1,
            );
          }
        c.globalAlpha = 1;
        if (first) {
          first = false;
          uncover();
        }
        if (alive) requestAnimationFrame(frame);
        else {
          cv.remove();
          busy = false;
          res();
        }
      })(t0);
    });
  }

  /* ---------- 2. a small part glitches: into code for a second, or a tear ---------- */
  const SMALL =
    "h3, .rec .title, .reg-lane, .tier, .repo, .kvstat > div, .ice-chip, .chips button, .nav ul a, .card .meta span, .bank-f > div, .hits li, .kb, .sec-b, .slot, .asm .l, .qa button.q, .btn, .ice-res .know, .lat-row";
  async function glitch() {
    const el = pick(onScreen(SMALL, 24, 340 * 140));
    if (!el) return;
    if (Math.random() < 0.45) {
      el.classList.add("mx-tear");
      await wait(470);
      el.classList.remove("mx-tear");
      return;
    }
    const r = el.getBoundingClientRect(),
      cv = document.createElement("canvas");
    cv.className = "mx-code";
    const c = hiDPI(cv, r.width, r.height, 2),
      sh = glyphSheet(11),
      draw = rainField(Math.ceil(r.width / 11), Math.ceil(r.height / 11), sh);
    over(cv, r);
    const t0 = performance.now(),
      D = rand(800, 1200);
    let last = t0;
    await new Promise((res) =>
      (function frame(now) {
        const t = now - t0,
          dt = Math.min(0.05, (now - last) / 1000),
          a = Math.min(1, t / 70, (D - t) / 180);
        last = now;
        c.clearRect(0, 0, r.width, r.height);
        c.globalAlpha = Math.max(0, a);
        c.fillStyle = "#020503";
        c.fillRect(0, 0, r.width, r.height);
        draw(c, dt, () => Math.max(0, a));
        if (t < D) requestAnimationFrame(frame);
        else res();
      })(t0),
    );
    cv.remove();
  }

  /* ---------- 3. a component's bus loops impossibly ---------- */
  // The section's four-lane bus bends out of the component's edge into a Penrose triangle: three bars that
  // can't exist together, each striped with bus lanes, with pulses running round the loop forever. Then it
  // pulls back into the bus. The triangle sits on a triangular grid (side 9, bars 2 wide) as three identical
  // hockey-stick faces; each is the outer face of one bar and the inner face of the next, which is what makes
  // the corners join impossibly. The pulses ride the bars' front edges, a loop that also can't exist.
  function tribar(S) {
    const N = 9,
      u = S / N,
      h = 0.8660254,
      pad = 6;
    const P = (a, b) => [pad + (a + b / 2) * u, pad + (N - b) * h * u];
    const pts = (list) =>
      list
        .map(([a, b]) =>
          P(a, b)
            .map((v) => v.toFixed(1))
            .join(","),
        )
        .join(" ");
    const faces = [
      {
        at: [
          [0, 0],
          [N, 0],
          [N - 2, 1],
          [2, 1],
          [2, N - 4],
          [1, N - 3],
          [1, 1],
        ],
        fill: "#1C2B47",
        rot: 0,
      },
      {
        at: [
          [N, 0],
          [0, N],
          [1, N - 2],
          [N - 3, 2],
          [2, 2],
          [2, 1],
          [N - 2, 1],
        ],
        fill: "#2D4675",
        rot: 60,
      },
      {
        at: [
          [0, N],
          [0, 0],
          [1, 1],
          [1, N - 3],
          [N - 4, 2],
          [N - 3, 2],
          [1, N - 2],
        ],
        fill: "#111B2E",
        rot: 120,
      },
    ];
    const id = "tb" + ((Math.random() * 1e9) | 0),
      lane = Math.max(3, u * 0.3).toFixed(1);
    const loop = [
      [1, 1],
      [N - 2, 1],
      [1, N - 2],
    ].map(([a, b]) =>
      P(a, b)
        .map((v) => v.toFixed(1))
        .join(" "),
    );
    const W = Math.ceil(N * u + pad * 2),
      H = Math.ceil(N * h * u + pad * 2);
    return (
      `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs>` +
      faces
        .map(
          (f, k) =>
            `<pattern id="${id}${k}" width="${lane}" height="${lane}" patternUnits="userSpaceOnUse" patternTransform="rotate(${f.rot})"><line x1="0" y1="${lane / 2}" x2="${lane}" y2="${lane / 2}" stroke="#4D8DFF" stroke-opacity=".5" stroke-width=".9"/></pattern>`,
        )
        .join("") +
      `</defs><g stroke="#4D8DFF" stroke-opacity=".85" stroke-width="1.2" stroke-linejoin="round">` +
      faces
        .map(
          (f, k) =>
            `<polygon fill="${f.fill}" points="${pts(f.at)}"/><polygon fill="url(#${id}${k})" points="${pts(f.at)}"/>`,
        )
        .join("") +
      `</g><path class="loop" d="M${loop.join("L")}Z" pathLength="300"/></svg>`
    );
  }
  async function impossible() {
    const el = pick(
      onScreen(
        ".bank, #simd, .ann, .pool, .card, .ice-res, .rec.ckpt, .qa.open",
        180,
        Infinity,
        true,
      ),
    );
    if (!el) return;
    const b = el.getBoundingClientRect(),
      top = Math.max(b.top, 84),
      bottom = Math.min(b.bottom, innerHeight - 10);
    const S = Math.min(380, b.width * 0.7, ((bottom - top) * 0.85) / 0.866);
    if (S < 120) return;
    const wrap = document.createElement("div");
    wrap.className = "mx-imp";
    wrap.innerHTML = tribar(S);
    const w = S + 12,
      h = S * 0.866 + 12;
    over(wrap, {
      left: b.left + (b.width - w) / 2,
      top: top + (bottom - top - h) / 2,
    });
    el.classList.add("mx-dim");
    requestAnimationFrame(() => wrap.classList.add("in"));
    await wait(rand(2600, 3200));
    wrap.classList.remove("in");
    el.classList.remove("mx-dim");
    await wait(550);
    wrap.remove();
  }

  /* ---------- 4. a wide strip of another part sits in the wrong component for 3 s, glitching like the intro's headings ---------- */
  async function wrongPanel() {
    const target = pick(
      onScreen(".panel, .card, .qa, .rec, .ice-stage", 160, Infinity, true),
    );
    if (!target) return;
    const home = target.closest("section"),
      main = $("main");
    const sources = [...main.querySelectorAll(":scope > section")].filter(
      (s) => s !== home && s.id !== "hero",
    );
    const src = pick(sources);
    if (!src) return;
    const anchor = pick([
      ...src.querySelectorAll(
        "h2, .panel, .card, .rec, .qa, .tier, .lede, .btn",
      ),
    ]);
    if (!anchor) return;
    let ax = 0,
      ay = 0;
    for (let n = anchor; n && n !== src; n = n.offsetParent) {
      ax += n.offsetLeft;
      ay += n.offsetTop;
    }
    const mr = main.getBoundingClientRect(),
      b = target.getBoundingClientRect();
    const r = {
      left: b.left,
      width: b.width,
      top: Math.max(b.top, 84),
      height: Math.min(b.bottom, innerHeight - 10) - Math.max(b.top, 84),
    }; // the part you can see
    const w = Math.min(r.width - 16, rand(380, 520)) | 0,
      h = Math.min(r.height - 16, rand(110, 170)) | 0; // a wide strip, over three times the old squares
    if (w < 160 || h < 60) return;
    const sx = ax + rand(0, Math.max(0, anchor.offsetWidth - w)),
      sy = ay + rand(0, Math.max(0, anchor.offsetHeight - h));
    const box = document.createElement("div");
    box.className = "mx-swap live";
    box.setAttribute("aria-hidden", "true");
    Object.assign(box.style, {
      left: r.left - mr.left + rand(0, Math.max(0, r.width - w)) + "px",
      top: r.top - mr.top + rand(0, Math.max(0, r.height - h)) + "px",
      width: w + "px",
      height: h + "px",
    });
    const clone = inertClone(src);
    clone.style.cssText = `position:absolute;left:${-sx}px;top:${-sy}px;width:${src.offsetWidth}px;margin:0`;
    box.appendChild(clone);
    main.appendChild(box);
    await wait(2600);
    box.classList.add("gone"); // fades out of phase, then it is gone
    await wait(400);
    box.remove();
  }

  /* ---------- 5. sections swap slots, on the way down or the way up ---------- */
  // The page has a fixed order. As you scroll toward the next section, in either direction, there is a 40%
  // chance another off-screen section has taken its slot, and you simply find it there. The only hint is
  // subliminal: as it comes into view, some of its squares flash a glimpse of the section that belongs there
  // and some flash green code, for a fraction of a second. Now and then (at most once per scrolling
  // direction) the section in the slot is one you have already passed, so it feels like you have looped.
  // When the wrong section has left the screen, the fixed order quietly comes back. Nothing on screen jumps.
  const ORDER = [...document.querySelectorAll("main > section")];
  const SWAP = 0.4,
    LOOP = 0.3,
    LOOK = 600; // chance per approach; chance it's a loop; how near (px) the next section is when it rolls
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
  function swapSlot(down, force) {
    if (swapped || roomOpen) return;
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
    let wrong;
    if (!loopUsed && behind.length && (Math.random() < LOOP || !ahead.length)) {
      wrong = pick(behind);
      loopUsed = true;
    } else if (ahead.length) wrong = pick(ahead);
    else return;
    holdStill(() => {
      const mark = document.createComment("");
      truth.before(mark);
      wrong.before(truth);
      mark.replaceWith(wrong);
    });
    SITE.placeBus && SITE.placeBus();
    swapped = { wrong, truth, phase: "waiting" };
  }
  // As the wrong section comes into view: about a quarter of the squares on screen flash a glimpse of the
  // right section (then a flicker of code), about a fifth flash green code, all within 0.9 s. Every third
  // swap, one square never quite lets go: it keeps showing the right section, glitching, until you scroll away.
  function glimpse() {
    const sw = swapped;
    sw.phase = "glimpse";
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
    const draw = rainField(
      Math.ceil(W / 14),
      Math.ceil(H / 14),
      glyphSheet(14),
    );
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
            Math.min(tc - 1, (px / T) | 0) +
              Math.min(tr - 1, (py / T) | 0) * tc,
          ),
          ms,
        ),
      );
      c.strokeStyle = "#45E07F";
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
      // The lingering square must show something of the right section, never empty background: at least half of
      // it has to cover the section's actual text (line by line) or a solid component (panel, card, question, button).
      // If this swap has no such spot, the next swap gets it instead, so it stays about one in three.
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
    SITE.placeBus && SITE.placeBus();
  }
  function settle() {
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
      } // you turned back before reaching it
    } else if (sw.phase === "shown" && !inView(sw.wrong)) {
      if (sw.linger) sw.linger.remove();
      swapped = null;
      restoreOrder();
    }
  }
  function watchScroll() {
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

  /* ---------- 6. a crack; click it and the page's source shows through ---------- */
  // Shattered glass: radial cracks and rings cut the glass into shards, small at the centre and larger
  // further out. Each shard has its own tint (some catch the light, most are darker, a few are knocked
  // slightly out of place); the cracks are dark hairlines and the point of impact is a hole you can't see into.
  function crackSVG(S) {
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
  async function crack(first = false) {
    const S = (first ? rand(150, 180) : rand(90, 140)) | 0,
      el = document.createElement("div");
    el.className = "mx-crack";
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", "A crack in the page");
    el.tabIndex = 0;
    el.innerHTML = crackSVG(S);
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
      showSource(el).then(() => {
        if (!ME.found.fault) awaken();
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
  }
  // Through the crack, the visitor starts to see the page the way Neo finally sees the corridor: as code.
  // The page tints green and falling code pours over it until there is nothing but code, and the code carries
  // them to the terminal, which lives on its own page (../terminal/) and picks up the moment from there.
  async function awaken() {
    if (awakening) return;
    awakening = true;
    ME.found.fault = true;
    store.save(ME);
    busy = true;
    document.documentElement.classList.add("mx-seeing");
    const cv = document.createElement("canvas");
    cv.className = "mx-vision";
    cv.setAttribute("aria-hidden", "true");
    document.body.appendChild(cv);
    const W = innerWidth,
      H = innerHeight,
      c = hiDPI(cv, W, H, 1),
      draw = rainField(Math.ceil(W / 14), Math.ceil(H / 14), glyphSheet(14));
    const t0 = performance.now(),
      D = reduce ? 0 : 2300;
    let last = t0;
    await Promise.race([
      wait(D + 700),
      new Promise((res) =>
        (function frame(now) {
          const t = now - t0,
            dt = Math.min(0.05, (now - last) / 1000);
          last = now;
          const dark = Math.max(0, Math.min(1, (t - 1400) / 700)); // the page goes, only the code is left
          c.clearRect(0, 0, W, H);
          if (dark) {
            c.globalAlpha = dark;
            c.fillStyle = "#000";
            c.fillRect(0, 0, W, H);
          }
          draw(c, dt, () => Math.min(1, t / 300) * (0.9 + 0.1 * dark));
          if (t < D) requestAnimationFrame(frame);
          else res();
        })(t0),
      ),
    ]);
    try {
      sessionStorage.setItem("mx.awaken", "1");
    } catch (e) {}
    location.href = "../terminal/";
  }
  let source = null;
  async function showSource(crackEl) {
    crackEl.dataset.open = "1";
    if (!source) {
      try {
        source = await (await fetch(location.pathname)).text();
      } catch (e) {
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

  /* ---------- 7. the white rabbit: one second, anywhere; the spot stays clickable a moment longer ---------- */
  const RABBIT = ["  //", " ('>", " /rr", "*\\))_"].join("\n");
  async function rabbit() {
    const el = document.createElement("pre");
    el.className = "mx-rabbit";
    el.textContent = RABBIT;
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", "The white rabbit");
    if (Math.random() < 0.5) el.style.transform = "scaleX(-1)";
    over(el, {
      left: rand(16, innerWidth - 90),
      top: rand(84, innerHeight - 80),
    });
    el.addEventListener(
      "click",
      () => {
        el.remove();
        ME.found.follower = true;
        store.save(ME);
        followRabbit();
      },
      { once: true },
    );
    el.classList.add("show");
    await wait(1000); // a full second: long enough to be sure, gone before you can point
    el.classList.remove("show");
    await wait(1500); // the afterimage: invisible, still clickable
    el.remove();
  }
  async function followRabbit(line = "Follow the white rabbit.") {
    if (!room || roomOpen) return;
    const white = document.createElement("div");
    white.className = "mx-white";
    document.body.appendChild(white);
    const toast = document.createElement("div");
    toast.className = "mx-toast";
    toast.textContent = line;
    document.body.appendChild(toast);
    requestAnimationFrame(() => {
      white.classList.add("on");
      toast.classList.add("on");
    });
    await wait(reduce ? 0 : 700);
    openRoom();
    await wait(reduce ? 0 : 500);
    toast.classList.remove("on");
    white.classList.remove("on");
    await wait(600);
    white.remove();
    toast.remove();
  }

  /* ---------- 8. the Architect's room: off the page, reached only by the rabbit or the console ---------- */
  const room = $("#architect");
  let roomOpen = false,
    beforeRoom = null;
  function openRoom() {
    if (!room || roomOpen) return;
    roomOpen = true;
    beforeRoom = document.activeElement;
    room.hidden = false;
    document.documentElement.style.overflow = "hidden";
    room.scrollTop = 0;
    requestAnimationFrame(() => room.classList.add("open"));
    buildRoom(); // drawn on entry, while the screens have a size
    $("#roomX").focus({ preventScroll: true });
  }
  function closeRoom() {
    if (!roomOpen) return;
    roomOpen = false;
    room.classList.remove("open");
    document.documentElement.style.overflow = "";
    setTimeout(() => {
      if (!roomOpen) room.hidden = true;
    }, 420);
    if (beforeRoom && beforeRoom.focus)
      beforeRoom.focus({ preventScroll: true });
  }
  if (room) {
    $("#roomX").addEventListener("click", closeRoom);
    addEventListener("keydown", (e) => {
      if (e.key === "Escape" && roomOpen) closeRoom();
    });
  }
  // Visitors are stored in this browser for now, so the wall knows one anomaly: you. To share the wall
  // between visitors, give `store` a hosted table (e.g. Supabase) with the same load/save/list shape.
  const store = {
    key: "architect.v1",
    load() {
      try {
        return JSON.parse(localStorage.getItem(this.key));
      } catch (e) {
        return null;
      }
    },
    save(v) {
      try {
        localStorage.setItem(this.key, JSON.stringify(v));
      } catch (e) {}
    },
    async list() {
      const v = this.load();
      return v ? [v] : [];
    },
  };
  const NAMES = [
    "Latch",
    "Parity",
    "Cache",
    "Daemon",
    "Socket",
    "Tensor",
    "Shard",
    "Relay",
    "Strobe",
    "Vector",
    "Kernel",
    "Bitwise",
    "Quill",
    "Vesper",
    "Rune",
    "Halcyon",
    "Lumen",
    "Sable",
    "Cinder",
    "Moth",
    "Wren",
    "Glyph",
    "Hex",
    "Pike",
    "Flux",
    "Kestrel",
    "Onyx",
    "Ember",
    "Sigil",
    "Nonce",
    "Mutex",
    "Opcode",
    "Spline",
    "Raster",
    "Vesta",
    "Ostinato",
  ];
  const CHIPS = ["DRAM", "CPU", "PCH", "DPU", "SSD", "NAND", "GPU", "NIC"];
  function anomaly() {
    let v = store.load();
    if (!v || typeof v.id !== "number") {
      const id = crypto.getRandomValues(new Uint32Array(1))[0];
      v = {
        id,
        name: NAMES[id % NAMES.length],
        first: Date.now(),
        visits: 0,
        deepest: "DRAM",
      };
    }
    let counted = false;
    try {
      counted = !!sessionStorage.getItem("architect.counted");
      sessionStorage.setItem("architect.counted", "1");
    } catch (e) {}
    if (!counted) v.visits++;
    v.found = Object.assign(
      { fault: false, follower: false, root: false },
      v.found,
    ); // the ways in this visitor has found
    v.last = Date.now();
    store.save(v);
    return v;
  }
  const ME = anomaly();
  const tag = (v) =>
    "0x" + (v.id >>> 16).toString(16).toUpperCase().padStart(4, "0");
  function trackDeepest() {
    setInterval(() => {
      const on = document.querySelector("main > section.on"),
        chip = on && on.dataset.chip;
      if (chip && CHIPS.indexOf(chip) > CHIPS.indexOf(ME.deepest)) {
        ME.deepest = chip;
        store.save(ME);
      }
    }, 1500);
  }
  // a character, in grey, on a CRT: seeded by the visitor, posed by the reaction
  function portrait(cv, v, reaction, w, h) {
    const c = hiDPI(cv, w, h, 2);
    let s = v.id || 1;
    const r = () => {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      return (s >>> 0) / 4294967296;
    };
    const hair = (r() * 4) | 0,
      shades = r() < 0.62,
      skin = (150 + r() * 60) | 0,
      hairTone = (30 + r() * 50) | 0;
    const g = c.createRadialGradient(w / 2, h * 0.45, 4, w / 2, h / 2, w * 0.7);
    g.addColorStop(0, "#4A4B4E");
    g.addColorStop(1, "#141516");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const S = h / 150,
      cx = w / 2,
      cy = h * 0.47;
    const tilt =
      {
        denial: -0.1,
        anger: 0.04,
        curiosity: 0.12,
        recognition: 0,
        doubt: -0.06,
        acceptance: 0.02,
        "déjà vu": 0.09,
        defiance: -0.03,
        you: 0,
      }[reaction] || 0;
    c.save();
    c.translate(cx, cy);
    c.rotate(tilt);
    c.scale(S, S);
    // shoulders and the coat's collar
    c.fillStyle = "#1E1F21";
    c.beginPath();
    c.moveTo(-70, 90);
    c.quadraticCurveTo(-60, 42, -20, 34);
    c.lineTo(20, 34);
    c.quadraticCurveTo(60, 42, 70, 90);
    c.fill();
    c.strokeStyle = "#3A3B3E";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-20, 36);
    c.lineTo(-6, 62);
    c.moveTo(20, 36);
    c.lineTo(6, 62);
    c.stroke();
    c.fillStyle = `rgb(${skin - 20},${skin - 20},${skin - 22})`;
    c.fillRect(-9, 22, 18, 16);
    // head
    const hg = c.createLinearGradient(-28, -40, 28, 30);
    hg.addColorStop(0, `rgb(${skin + 25},${skin + 25},${skin + 22})`);
    hg.addColorStop(1, `rgb(${skin - 30},${skin - 30},${skin - 32})`);
    c.fillStyle = hg;
    c.beginPath();
    c.ellipse(0, -6, 26, 33, 0, 0, Math.PI * 2);
    c.fill();
    // hair
    c.fillStyle = `rgb(${hairTone},${hairTone},${hairTone + 2})`;
    if (hair === 0) {
      c.beginPath();
      c.ellipse(0, -26, 27, 16, 0, Math.PI, 0);
      c.fill();
    } else if (hair === 1) {
      c.beginPath();
      c.ellipse(0, -24, 28, 19, 0, Math.PI, 0);
      c.fill();
      c.fillRect(-28, -26, 9, 40);
      c.fillRect(19, -26, 9, 40);
    } else if (hair === 2) {
      c.beginPath();
      c.ellipse(-4, -28, 27, 13, -0.15, Math.PI, 0);
      c.fill();
    }
    // eyes or shades, brows, mouth: the reaction lives here
    const brow = {
      anger: [0.35, -0.35],
      curiosity: [-0.3, 0],
      doubt: [0, -0.25],
      denial: [0, 0],
      recognition: [-0.15, -0.15],
      acceptance: [0, 0],
      "déjà vu": [-0.2, 0.1],
      defiance: [0.2, -0.2],
      you: [0, 0],
    }[reaction] || [0, 0];
    c.strokeStyle = `rgb(${hairTone},${hairTone},${hairTone})`;
    c.lineWidth = 2.4;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(-17, -15 - brow[0] * 8);
    c.lineTo(-5, -15 + brow[0] * 8);
    c.moveTo(5, -15 + brow[1] * 8);
    c.lineTo(17, -15 - brow[1] * 8);
    c.stroke();
    if (shades) {
      c.fillStyle = "#0B0B0C";
      c.beginPath();
      c.roundRect(-19, -9, 15, 9, 3);
      c.roundRect(4, -9, 15, 9, 3);
      c.fill();
      c.fillRect(-4, -7, 8, 2);
      c.fillStyle = "rgba(255,255,255,.35)";
      c.fillRect(-16, -8, 4, 2);
      c.fillRect(7, -8, 4, 2);
    } else {
      c.fillStyle = "#151516";
      const wide =
        reaction === "recognition" || reaction === "déjà vu" ? 3 : 2.2;
      c.beginPath();
      c.arc(-11, -5, wide, 0, Math.PI * 2);
      c.arc(11, -5, wide, 0, Math.PI * 2);
      c.fill();
    }
    c.strokeStyle = "#3B3536";
    c.lineWidth = 2;
    c.beginPath();
    if (reaction === "anger" || reaction === "denial") {
      c.moveTo(-9, 16);
      c.quadraticCurveTo(0, 11, 9, 16);
    } else if (reaction === "recognition" || reaction === "déjà vu") {
      c.ellipse(0, 14, 4, 5, 0, 0, Math.PI * 2);
    } else if (reaction === "acceptance" || reaction === "curiosity") {
      c.moveTo(-9, 13);
      c.quadraticCurveTo(0, 18, 9, 13);
    } else if (reaction === "defiance") {
      c.moveTo(-9, 15);
      c.lineTo(9, 12);
    } else {
      c.moveTo(-8, 14);
      c.lineTo(8, 14);
    }
    c.stroke();
    c.restore();
    // grain
    const img = c.getImageData(0, 0, cv.width, cv.height),
      d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (Math.random() - 0.5) * 26;
      d[i] += n;
      d[i + 1] += n;
      d[i + 2] += n;
    }
    c.putImageData(img, 0, 0);
  }
  let snow = null;
  function snowTile() {
    if (snow) return snow;
    const cv = document.createElement("canvas");
    cv.width = 160;
    cv.height = 120;
    const c = cv.getContext("2d"),
      img = c.createImageData(160, 120);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = (Math.random() * 200) | 0;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    return (snow = cv.toDataURL());
  }
  async function buildRoom() {
    const wall = $("#tvWall");
    if (!wall) return;
    const visitors = await store.list(),
      others = visitors.filter((v) => v.id !== ME.id);
    const REACT = [
      "denial",
      "curiosity",
      "anger",
      "doubt",
      "recognition",
      "déjà vu",
      "acceptance",
    ];
    const narrow = matchMedia("(max-width: 860px)").matches,
      small = narrow ? 9 : 14;
    const screens = [{ v: ME, react: "you", big: true }];
    REACT.forEach((rc) => screens.push({ v: ME, react: rc }));
    others
      .slice(0, small - REACT.length)
      .forEach((v) => screens.push({ v, react: "you" }));
    while (screens.length < small + 1) screens.push({ v: null });
    // the wall curves toward you: outer columns turn inward
    wall.innerHTML = screens
      .map(
        (
          s,
          i,
        ) => `<div class="tv${s.big ? " big" : ""}" data-i="${i}"><div class="scr">${s.v ? "<canvas></canvas>" : `<div class="noise" style="background-image:url(${snowTile()})"></div>`}</div>
      <div class="cap">${s.v ? (s.big ? `<span>${s.v.name} · anomaly ${tag(s.v)}</span><span>you</span>` : `<span>${s.v.name}</span><span>${s.react === "you" ? tag(s.v) : s.react}</span>`) : "<span>no signal</span><span>awaiting</span>"}</div></div>`,
      )
      .join("");
    const cols = narrow ? 3 : 6;
    requestAnimationFrame(() => {
      [...wall.children].forEach((tv) => {
        const box = tv.getBoundingClientRect(),
          wr = wall.getBoundingClientRect(),
          mid = (box.left + box.width / 2 - wr.left) / wr.width;
        if (!narrow)
          tv.style.setProperty("--ry", ((0.5 - mid) * 34).toFixed(1) + "deg");
        const s = screens[+tv.dataset.i],
          cv = tv.querySelector("canvas");
        if (cv) {
          const sr = cv.parentElement.getBoundingClientRect();
          portrait(
            cv,
            s.v,
            s.react,
            Math.max(80, sr.width),
            Math.max(60, sr.height),
          );
        }
      });
    });
    const days = Math.max(0, Math.round((Date.now() - ME.first) / 864e5));
    $("#roomNote").textContent =
      `This browser is anomaly ${tag(ME)}, known as ${ME.name}. Visits: ${ME.visits}. First seen ${days ? days + " days ago" : "today"}. Deepest chip reached: ${ME.deepest}. Screens without a signal are waiting for the next anomaly.`;
  }

  /* ---------- 9. the way into the terminal ---------- */
  // The terminal lives on its own page. It is locked until a crack is opened (or three quick knocks on the
  // backtick key, so keyboard users are never shut out). Once unlocked, the nav's >_ button and the backtick
  // key take you there. Coming back from the terminal, #architect and #rabbit carry its requests.
  const btn = $("#conBtn");
  let knocks = [];
  function deny() {
    const d = document.createElement("div");
    d.className = "mx-deny";
    d.setAttribute("role", "status");
    d.textContent = "ACCESS DENIED";
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 900);
  }
  function knock() {
    const now = performance.now();
    knocks = knocks.filter((t) => now - t < 1200);
    knocks.push(now);
    if (knocks.length >= 3) {
      knocks = [];
      awaken();
    } else deny();
  }
  const goTerminal = () => {
    if (!ME.found.fault) return deny();
    location.href = "../terminal/";
  };
  if (btn) {
    btn.hidden = !ME.found.fault;
    btn.addEventListener("click", goTerminal);
  }
  addEventListener("keydown", (e) => {
    const typing =
      e.target.closest &&
      e.target.closest("input, textarea, [contenteditable]");
    if ((e.key === "`" || e.key === "~") && !typing) {
      e.preventDefault();
      ME.found.fault ? goTerminal() : knock();
    }
  });
  if (location.hash === "#architect" || location.hash === "#rabbit") {
    const line =
      location.hash === "#architect"
        ? "Entering the Architect's room."
        : "Follow the white rabbit.";
    history.replaceState(null, "", location.pathname + location.search);
    setTimeout(() => followRabbit(line), 400);
  }

  /* ---------- the scheduler: one event at a time, never in a hidden tab or in the Architect's room ---------- */
  function every(name, fn) {
    const [a, b] = FX[name];
    setTimeout(
      async function run() {
        if (busy || roomOpen || document.hidden) {
          setTimeout(run, 3000);
          return;
        }
        busy = true;
        try {
          await fn();
        } catch (e) {
          /* an effect failing must never break the page */
        }
        busy = false;
        every(name, fn);
      },
      rand(a, b) * 1000,
    );
  }

  window.MATRIX = {
    FX,
    follow: followRabbit,
    room: { open: openRoom, close: closeRoom },
    fire: {
      glitch,
      impossible,
      wrongPanel,
      crack,
      rabbit,
      awaken,
      swap: (down = true) => swapSlot(down, true),
      settle,
    },
  }; // fire.* runs one effect now (for testing)

  trackDeepest();
  redPillGrid().then(() => {
    if (reduce) return;
    every("glitch", glitch);
    every("wrongPanel", wrongPanel);
    every("impossible", impossible);
    every("crack", crack);
    every("rabbit", rabbit);
    // while the terminal is locked, the first crack comes early (10 to 20 s in) so there's a fair chance to find it
    if (!ME.found.fault)
      setTimeout(
        function first() {
          if (busy || roomOpen || document.hidden)
            return setTimeout(first, 3000);
          crack(true);
        },
        rand(10, 20) * 1000,
      );
    watchScroll();
  });
})();
