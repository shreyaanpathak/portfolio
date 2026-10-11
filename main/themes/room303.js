/* ROOM 303: the corridor, seen as code. The end of the first film: back in the hotel corridor outside room 303, the
   walls, the floor, the ceiling and the agents at the far end are all streams of green code following the shape of
   every surface. The page is that corridor: a WebGL tunnel of falling glyphs behind everything, with a bright
   vanishing point that you walk toward as you scroll (room303/corridor.js); phones and reduced motion get a flat,
   slow code background instead (room303/flat.js). Every component is something standing in the corridor, drawn as
   denser, brighter code (room303.css, room303/scenes.js). The Matrix effects are re-skinned and the world adds three
   of its own: bullets, agents and the flex (room303/fx.js).
   This file runs before the page is built, so it holds what the page needs while it builds: the glyphs, the glyph
   textures the CSS uses, the DRAM cells, the latency columns, and thin hooks that hand the rest to the modules.
   Everything in here is drawn at runtime; there are no image assets. */
(() => {
  const SKIN = (window.SKIN = window.SKIN || {});
  const R3 = (window.R3 = {});
  const BASE =
    (document.currentScript && document.currentScript.src) || location.href;
  const mod = (name) => import(new URL("room303/" + name + ".js", BASE).href);
  const reduce = (R3.reduce = matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches);
  const root = document.documentElement;
  SKIN.id = "room303";
  SKIN.sound = { bed: "amb_303", vol: 0.35, music: "trinity_infinity" }; // (the corridor's lights buzzing; the score's Main Title / Trinity Infinity: page/sound.js)

  /* ---------- the glyphs: mirrored half-width katakana, numerals and a few symbols, as in the film ---------- */
  const GL = (R3.GL = [
    ..."ｦｱｳｴｵｶｷｹｺｻｼｽｾｿﾀﾂﾃﾅﾆﾇﾈﾊﾋﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜﾁﾄﾉﾌﾍﾖﾙﾚﾛﾝ0123456789Z:.=*+<>|¦",
  ].slice(0, 64));
  R3.KANA =
    '"MS Gothic","Yu Gothic","Meiryo","Hiragino Kaku Gothic ProN","Noto Sans JP","Noto Sans CJK JP",monospace';
  const dpr = () => Math.min(devicePixelRatio || 1, 2);
  // a seeded random, so the textures are the same every visit
  const rng = (R3.rng = (seed) => () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  });
  // the brightness ramp of the code: deep code green, Matrix green, then the white-green of a leading glyph
  const STOPS = [
    [0, 8, 52, 22],
    [0.35, 24, 150, 64],
    [0.62, 61, 255, 124],
    [0.86, 196, 255, 214],
    [1, 246, 255, 249],
  ];
  const ramp = (R3.ramp = (q) => {
    q = Math.max(0, Math.min(1, q));
    let i = 0;
    while (i < STOPS.length - 2 && q > STOPS[i + 1][0]) i++;
    const [a, ...A] = STOPS[i],
      [b, ...B] = STOPS[i + 1],
      k = (q - a) / (b - a || 1);
    return A.map((v, j) => Math.round(v + (B[j] - v) * k));
  });
  const rgba = (q, a) => `rgba(${ramp(q).join(",")},${a})`;
  R3.rgba = rgba;
  // one glyph, mirrored, centred on (x, y)
  function glyph(c, ch, x, y) {
    c.save();
    c.translate(x, y);
    c.scale(-1, 1);
    c.fillText(ch, 0, 0);
    c.restore();
  }
  R3.glyph = glyph;
  /* A sprite sheet of every glyph at a few brightness levels: levels is a list of [q, alpha, glow] (q on the ramp).
     Drawing is then one drawImage per glyph: R3.put(c, sheet, glyphIndex, level, x, y). */
  // each glyph sits in its own slot with room for its glow, so no glow ever bleeds into a neighbour
  R3.sheet = function sheet(cell, levels, font = R3.KANA, weight = "") {
    const k = dpr(),
      pad = Math.ceil(Math.max(0, ...levels.map((v) => v[2] || 0)) * 1.6),
      slot = cell + pad * 2,
      s = Math.ceil(slot * k);
    const cv = document.createElement("canvas"),
      c = cv.getContext("2d");
    cv.width = s * GL.length;
    cv.height = s * levels.length;
    c.scale(k, k);
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = `${weight} ${Math.round(cell * 0.86)}px ${font}`;
    const step = s / k;
    levels.forEach(([q, a, glow], l) => {
      c.fillStyle = rgba(q, a);
      c.shadowColor = rgba(Math.min(1, q + 0.1), Math.min(1, a + 0.2));
      c.shadowBlur = glow ? glow * k : 0;
      GL.forEach((ch, g) =>
        glyph(c, ch, g * step + step / 2, l * step + step / 2 + cell * 0.04),
      );
    });
    return { cv, cell, s, pad, slot: step, L: levels.length };
  };
  R3.put = (c, sh, g, l, x, y, size = sh.cell) => {
    const f = size / sh.cell,
      o = ((sh.slot - sh.cell) / 2) * f;
    c.drawImage(
      sh.cv,
      g * sh.s,
      l * sh.s,
      sh.s,
      sh.s,
      x - o,
      y - o,
      sh.slot * f,
      sh.slot * f,
    );
  };

  /* ---------- glyph textures for the CSS (data URLs on :root), drawn once at twice the size for crispness ---------- */
  function tile(w, h, seed, draw) {
    const k = 2,
      cv = document.createElement("canvas"),
      c = cv.getContext("2d");
    cv.width = w * k;
    cv.height = h * k;
    c.scale(k, k);
    c.textAlign = "center";
    c.textBaseline = "middle";
    draw(c, rng(seed));
    return `url("${cv.toDataURL("image/png")}")`;
  }
  // a field of glyphs on a grid: alpha(rnd, col, row) -> [q, alpha] or null for an empty cell
  const field = (cell, cols, rows, font, pick) => (c, rnd) => {
    c.font = `${font}px ${R3.KANA}`;
    for (let x = 0; x < cols; x++) {
      // each column carries one frozen stream: brighter toward its head
      const head = (rnd() * rows) | 0,
        len = (4 + rnd() * rows * 0.6) | 0;
      for (let y = 0; y < rows; y++) {
        const d = (head - y + rows) % rows,
          s = d < len ? 1 - d / len : 0;
        const v = pick(rnd, s, d === 0);
        if (!v) continue;
        c.fillStyle = rgba(v[0], v[1]);
        glyph(
          c,
          GL[(rnd() * GL.length) | 0],
          x * cell + cell / 2,
          y * cell + cell / 2 + 0.3,
        );
      }
    }
  };
  const T = (R3.tex = {});
  function textures() {
    // the dim mass every panel is made of
    T.mass = tile(
      216,
      216,
      7,
      field(9, 24, 24, 8, (r, s) =>
        r() < 0.9
          ? [0.3 + s * 0.3, (0.06 + r() * 0.1 + s * 0.22).toFixed(3)]
          : null,
      ),
    );
    // denser, brighter code: chips, the checkpoint, a cache hit
    T.dense = tile(
      160,
      160,
      11,
      field(8, 20, 20, 7.4, (r, s, h) => [
        h ? 0.95 : 0.45 + s * 0.35,
        (0.16 + r() * 0.2 + s * 0.45).toFixed(3),
      ]),
    );
    // what headings are filled with: tiny white-green glyphs
    T.bright = tile(
      168,
      168,
      23,
      field(7, 24, 24, 6.6, (r, s, h) =>
        r() < 0.8
          ? [h ? 1 : 0.84 + s * 0.16, (0.55 + r() * 0.3 + s * 0.25).toFixed(3)]
          : null,
      ),
    );
    // one glyph wide strips that outline a box in code
    T.edgeV = tile(
      9,
      216,
      31,
      field(9, 1, 24, 8, (r, s) => [
        0.55 + s * 0.3,
        (0.32 + r() * 0.3 + s * 0.3).toFixed(3),
      ]),
    );
    T.edgeH = tile(216, 9, 37, (c, r) => {
      c.font = `8px ${R3.KANA}`;
      for (let x = 0; x < 24; x++) {
        c.fillStyle = rgba(0.55 + r() * 0.25, (0.3 + r() * 0.45).toFixed(3));
        glyph(c, GL[(r() * 64) | 0], x * 9 + 4.5, 4.8);
      }
    });
    // the bus: three columns of dim code, and the bright heads that run down it
    T.col = tile(
      24,
      264,
      41,
      field(8, 3, 33, 7.6, (r, s) => [
        0.4 + s * 0.3,
        (0.14 + r() * 0.16 + s * 0.3).toFixed(3),
      ]),
    );
    T.heads = tile(24, 640, 43, (c, r) => {
      c.font = `7.6px ${R3.KANA}`;
      for (let x = 0; x < 3; x++)
        for (let n = 0; n < 2; n++) {
          const head = 6 + ((r() * 74) | 0) + n * 40,
            len = (9 + r() * 16) | 0;
          for (let k = 0; k < len; k++) {
            const y = head - k;
            if (y < 0) continue;
            const q = k ? 0.85 - (k / len) * 0.4 : 1;
            c.fillStyle = rgba(q, (k ? 0.95 - (k / len) * 0.85 : 1).toFixed(3));
            if (!k) {
              c.shadowColor = "#3DFF7C";
              c.shadowBlur = 6;
            }
            glyph(c, GL[(r() * 64) | 0], x * 8 + 4, y * 8 + 4);
            c.shadowBlur = 0;
          }
        }
    });
    // a stream's head and its trail (falling down: the head is at the bottom)
    T.trail = tile(10, 150, 47, (c, r) => {
      c.font = `8.4px ${R3.KANA}`;
      for (let k = 0; k < 15; k++) {
        const q = k ? 0.9 - (k / 15) * 0.45 : 1;
        c.fillStyle = rgba(q, (k ? 1 - k / 15 : 1).toFixed(3));
        if (!k) {
          c.shadowColor = "#E9FFF0";
          c.shadowBlur = 5;
        }
        glyph(c, GL[(r() * 64) | 0], 5, 150 - 5 - k * 10);
        c.shadowBlur = 0;
      }
    });
    // a cluster of glyphs: a DiskANN node, dim and lit
    const cluster = (seed, hot) =>
      tile(40, 40, seed, (c, r) => {
        c.font = `7px ${R3.KANA}`;
        for (let y = 0; y < 5; y++)
          for (let x = 0; x < 5; x++) {
            const d = Math.hypot(x - 2, y - 2) / 2.9;
            if (d > 1 || r() < d * 0.55) continue;
            c.fillStyle = rgba(
              hot ? 1 - d * 0.4 : 0.62 - d * 0.25,
              (1 - d * 0.7).toFixed(3),
            );
            c.shadowColor = hot ? "#E9FFF0" : "#3DFF7C";
            c.shadowBlur = hot ? 5 : 2;
            glyph(c, GL[(r() * 64) | 0], 8 + x * 6, 8 + y * 6);
          }
      });
    T.node = cluster(53, false);
    T.nodeHot = cluster(59, true);
    Object.entries(T).forEach(([k, v]) =>
      root.style.setProperty("--r3-" + k, v),
    );
  }
  try {
    textures();
  } catch (e) {
    console.error("room303: textures", e);
  }

  /* ---------- falling code everywhere is this world's green ---------- */
  const fx = (SKIN.fx = {
    code: { head: "#F2FFF6", rgb: "61,255,124", glow: "#3DFF7C" },
  });

  /* ---------- DRAM: every cell is a glyph, the name spelled in the brighter ones ---------- */
  // the dim mass (and the stream washing down when it refreshes) is painted in over(), one glyph per cell
  let massSheet = null,
    massKey = "",
    seeds = null,
    rates = null,
    rain = null,
    lastT = 0;
  SKIN.dram = {
    font: '800 {px}px "JetBrains Mono", ui-monospace, monospace',
    blend: "lighter",
    levels: 12,
    fps: 30,
    ink: {
      addr: "rgba(61,255,124,.42)",
      hi: "#EFFFF4",
      rule: "rgba(61,255,124,.16)",
      cross: "rgba(61,255,124,.06)",
      sweep: "120,255,165",
      line: "#E9FFF0",
    },
    labels: {
      refreshing: "refresh stream",
      leaking: "decaying",
      idle: "waiting for the bus",
      ref: "REF row",
      wr: "WR row",
    },
    // lit cells: each brightness level is a different glyph, so a leaking cell flickers through code as it fades;
    // the dead cell and the empty socket are blank (over() draws them into the mass)
    cells(cell, k, L) {
      const S = cell * 2,
        s = Math.round(S * k),
        cv = document.createElement("canvas"),
        c = cv.getContext("2d");
      cv.width = s * (L + 2);
      cv.height = s;
      c.scale(s / S, s / S);
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.font = `${Math.round(cell * 1.18)}px ${R3.KANA}`;
      for (let l = 0; l < L; l++) {
        const q = (l + 1) / L;
        c.fillStyle = rgba(0.55 + q * 0.45, (0.5 + q * 0.5).toFixed(3));
        c.shadowColor = rgba(0.62, (0.35 + q * 0.5).toFixed(3));
        c.shadowBlur = cell * (0.25 + q * 0.6);
        glyph(c, GL[(l * 23 + 5) % 64], l * S + S / 2, S / 2 + 0.5);
      }
      return { cv, S, s };
    },
    glass() {}, // no glass in here: nothing has a surface any more
    over(c, st) {
      try {
        dramMass(c, st);
      } catch {
        /* the DRAM mass is decoration: skip this frame of it */
      }
    },
  };
  function dramMass(c, st) {
    const {
        W,
        H,
        gut,
        cell,
        cols,
        rows,
        TOP,
        row,
        refreshing,
        ptr,
        bits,
        charge,
        t,
      } = st,
      n = cols * rows;
    const key = cell + ":" + dpr();
    if (massKey !== key) {
      massKey = key;
      massSheet = R3.sheet(cell, [
        [0.3, 0.2],
        [0.42, 0.3],
        [0.55, 0.5],
        [0.7, 0.75, 2],
        [1, 1, 5],
      ]);
    }
    if (!seeds || seeds.length !== n) {
      seeds = new Uint8Array(n).map(() => Math.random() * 64);
      rates = new Float32Array(n).map(() => 0.2 + Math.random() ** 3 * 2.5);
      rain = Array.from({ length: Math.max(3, (cols / 6) | 0) }, () => ({
        x: (Math.random() * cols) | 0,
        y: Math.random() * rows,
        v: 4 + Math.random() * 9,
        len: 5 + Math.random() * 12,
      }));
    }
    const dt = Math.min(0.1, (t - (lastT || t)) / 1000);
    lastT = t;
    const boost = new Uint8Array(n);
    if (!reduce)
      rain.forEach((r) => {
        r.y += r.v * dt;
        if (r.y - r.len > rows) {
          r.y = -Math.random() * 10;
          r.x = (Math.random() * cols) | 0;
          r.v = 4 + Math.random() * 9;
        }
        for (let k = 0; k < r.len; k++) {
          const y = Math.floor(r.y) - k;
          if (y >= 0 && y < rows)
            boost[y * cols + r.x] = Math.max(
              boost[y * cols + r.x],
              k ? (k < r.len * 0.4 ? 2 : 1) : 4,
            );
        }
      });
    c.globalCompositeOperation = "source-over";
    const sec = t / 1000;
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        if (bits[i] && charge[i] > 0.3) continue; // a lit cell: the page drew it
        const l = Math.max(bits[i] ? 1 : 0, boost[i]); // a leaked cell fades back into the mass, a little brighter
        R3.put(
          c,
          massSheet,
          (seeds[i] + ((sec * rates[i]) | 0)) & 63,
          l,
          gut + x * cell,
          TOP + y * cell,
          cell,
        );
      }
    if (refreshing && !reduce) {
      // the refresh: a bright stream washing down the rows
      for (let k = 0; k < 3; k++) {
        const y = row - k;
        if (y < 0) continue;
        for (let x = 0; x < cols; x++)
          R3.put(
            c,
            massSheet,
            (x * 7 + y * 3 + ((sec * 20) | 0)) & 63,
            k ? 3 : 4,
            gut + x * cell,
            TOP + y * cell,
            cell,
          );
      }
    }
    // the address gutter, again, in this world's type
    c.clearRect(0, 0, gut - 8, H);
    const pr = ptr ? Math.floor((ptr.y - TOP) / cell) : -1,
      pc = ptr ? Math.floor((ptr.x - gut) / cell) : -1,
      inGrid = pr >= 0 && pr < rows && pc >= 0 && pc < cols;
    const addr = (y) =>
      "0x" + ((y * cols) >> 3).toString(16).toUpperCase().padStart(4, "0");
    c.font = `${W < 480 ? 9 : 10}px "JetBrains Mono", ui-monospace, monospace`;
    c.textBaseline = "middle";
    c.textAlign = "left";
    for (let y = 0; y < rows; y += 6) {
      if (Math.abs(y - row) < 3 || (inGrid && Math.abs(y - pr) < 3)) continue;
      c.fillStyle = SKIN.dram.ink.addr;
      c.fillText(addr(y), 8, TOP + y * cell + cell / 2);
    }
    c.fillStyle = SKIN.dram.ink.hi;
    if (refreshing && !reduce) c.fillText(addr(row), 8, TOP + row * cell);
    if (inGrid) c.fillText(addr(pr), 8, TOP + pr * cell + cell / 2);
  }

  /* ---------- latency: four columns of falling code whose heights are the values ---------- */
  SKIN.gauges = {
    colors: ["#3DFF7C", "#8CFFB0", "#C8FFD9", "#F2FFF6"],
    make(name, color) {
      const el = document.createElement("div");
      el.className = "gauge r3-gz";
      el.style.setProperty("--c", color);
      el.innerHTML = `<div class="r3-col"><i class="r3-fill"></i></div><span class="r3-nm">${name}</span><b>…</b>`;
      return el;
    },
    set(el, v, mx, text) {
      el.style.setProperty(
        "--h",
        (Math.max(0.04, Math.min(1, v / mx)) * 100).toFixed(1) + "%",
      );
      el.querySelector("b").textContent = text;
    },
  };
  // the strip under them: the last frames as a row of short streams, the p95 line as dim dashes
  SKIN.spark = (c, w, h, st) => {
    const { recent, mx, p95, p99, total } = st,
      step = 7,
      cell = 6.6,
      n = Math.floor((w - 2) / step),
      vals = recent.slice(-n);
    c.font = `${cell}px ${R3.KANA}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    vals.forEach((v, i) => {
      const x = w - (vals.length - i) * step + step / 2,
        k = Math.max(1, Math.round((Math.min(1, v / mx) * (h - 2)) / cell));
      for (let j = 0; j < k; j++) {
        const head = j === k - 1;
        c.fillStyle = head
          ? v >= p99
            ? "#FFFFFF"
            : "#C8FFD9"
          : rgba(0.35 + (0.3 * j) / k, (0.3 + (0.55 * j) / k).toFixed(2));
        glyph(c, GL[(i * 7 + j * 13 + total) & 63], x, h - cell / 2 - j * cell);
      }
    });
    if (st.count) {
      const y = Math.round(h - Math.min(1, p95 / mx) * h) + 0.5;
      c.fillStyle = "rgba(184,255,208,.3)";
      for (let x = 1; x < w; x += 6) c.fillRect(x, y, 3, 1);
    }
  };

  /* ---------- hooks the modules fill in (scenes.js): photos, the cistern, the phone ---------- */
  R3.photos = [];
  SKIN.photo = (img) => {
    R3.photos.push(img);
    if (R3.scenes) R3.scenes.photo(img);
  };
  SKIN.cistern = () =>
    '<svg viewBox="0 0 1000 720" preserveAspectRatio="none" aria-hidden="true"><rect width="1000" height="720" fill="#000"/></svg>';
  SKIN.cisternBubbles = false;
  SKIN.phone = (btn) => {
    btn.innerHTML = '<canvas class="r3-phone" aria-hidden="true"></canvas>';
  };
  SKIN.wal = { sync: "fsync ok · still" };
  SKIN.sysPrompt = [
    "<s>",
    "You",
    "are",
    "Shreyaan's",
    "portfolio,",
    "read",
    "as",
    "code.",
  ];
  SKIN.ann = { backdrop: "" };

  /* ---------- the Matrix effects: thin hooks into fx.js, with the default look until it has loaded ---------- */
  let FX = null;
  const fxReady = (R3.fxReady = mod("fx")
    .then((m) => (FX = m))
    .catch((e) => {
      console.error("room303: fx", e);
      return null;
    }));
  Object.assign(fx, {
    tribar: {
      faces: ["#010A04", "#03150A", "#000502"],
      lane: "#1E7A3C",
      edge: "#3DFF7C",
      loop: "#F2FFF6",
      glow: "rgba(61,255,124,.95)",
    },
    tribarExtra: (g) => (FX ? FX.tribarExtra(g) : ""),
    crackArt: (S) => (FX ? FX.crackArt(S) : window.MATRIX.api.crackSVG(S)),
    rabbit: async (api) => {
      const m = FX || (await fxReady);
      return m ? m.rabbit(api) : null;
    },
    strip: (box, o) => {
      if (FX) FX.strip(box, o);
    },
    glimpse: (mask, o) => {
      if (FX) FX.glimpse(mask, o);
    },
    glitch: (api) =>
      api.base.glitch({ mode: Math.random() < 0.72 ? "code" : "tear" }),
    arrival: async (api) => {
      const m = FX || (await fxReady);
      return m ? m.arrival(api) : api.codeGrid();
    },
  });
  SKIN.leave = async (toId) => {
    const m = FX || (await fxReady);
    if (m) return m.leave(toId);
  };
  // this world's own events: one at a time, scheduled by the Matrix layer
  SKIN.events = [
    {
      name: "bullets",
      every: [50, 95],
      run: async () => {
        const m = FX || (await fxReady);
        if (m) await m.bullets();
      },
    },
    {
      name: "agents",
      every: [35, 70],
      run: async () => {
        const m = FX || (await fxReady);
        if (m) await m.agents();
      },
    },
    {
      name: "flex",
      every: [80, 150],
      run: async () => {
        const m = FX || (await fxReady);
        if (m) await m.flex();
      },
    },
  ];

  /* ---------- after the page is built: the post-processing scenes.js does on the page's own DOM ---------- */
  SKIN.built = (SITE) => {
    R3.site = SITE;
  };
  // the corridor's lights: there are no lamps, only the code; a Sentinel or an EMP would dim the code itself
  const scene = {
    level: 1,
    set(v) {
      this.level = v;
      if (R3.bg) R3.bg.gain(v);
    },
  };
  SKIN.scene = {
    lamps: {
      dim(on) {
        scene.set(on ? 0.45 : 1);
      },
      cut(ms = 700) {
        scene.set(0.05);
        setTimeout(() => scene.set(1), ms);
      },
    },
    hold(on) {
      if (R3.bg) R3.bg.pause(!!on);
    },
  };

  /* ---------- mounting: the corridor (or the flat code on phones), then the scenes ---------- */
  let ready;
  R3.ready = new Promise((r) => {
    ready = r;
  });
  SKIN.mount = async function mount() {
    if (window.top !== window) {
      ready(null);
      return;
    } // the intro reads this page in a hidden frame
    root.classList.add("r3");
    try {
      const flat =
        reduce ||
        matchMedia("(max-width: 860px), (hover: none) and (pointer: coarse)")
          .matches;
      const cv = document.createElement("canvas");
      cv.className = "r3-bg";
      cv.setAttribute("aria-hidden", "true");
      document.body.prepend(cv);
      let bg = null;
      if (!flat) {
        try {
          bg = (await mod("corridor")).corridor(cv);
        } catch (e) {
          console.error("room303: corridor", e);
        }
      }
      if (!bg) bg = (await mod("flat")).flat(cv, { still: reduce });
      R3.bg = bg;
      root.classList.toggle("r3-flat", !!bg.flat);
    } catch (e) {
      console.error("room303: background", e);
    }
    ready(R3.bg);
    try {
      R3.scenes = await mod("scenes");
      R3.scenes.mount();
    } catch (e) {
      console.error("room303: scenes", e);
    }
    // testing: ROOM303.fire.bullets() / agents() / flex()
    window.ROOM303 = {
      R3,
      fire: {
        bullets: () => FX && FX.bullets(),
        agents: () => FX && FX.agents(),
        flex: () => FX && FX.flex(),
      },
    };
  };
})();
