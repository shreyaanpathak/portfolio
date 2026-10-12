/* THE WHITE ROOM (id white): the Architect's room, where the system is designed. The page becomes one long white
   wall of monitors you walk along; each section is a bay of it, standing on a glossy floor. Shreyaan is the architect of
   systems, the visitor is the anomaly the room observes, and the portfolio is the system's own record, played back on
   the screens. Clinical pure white walls and light grey seams; charcoal bezels are the only large dark masses; every
   screen is grayscale with a warm sepia cast; Neo black is the single accent; Matrix green appears only in code.
   This script runs before the page is built and leaves the world's hooks in window.SKIN (white.css is the look):
     - the components' drawings: DRAM pixels on a CRT, four latency monitors and a sepia oscilloscope, the cistern as
       a plaster scale model on the floor, the WAL as versions, DiskANN as a blueprint, the phone on a small monitor
     - the copy: the WAL in versions, the FAQ in the Architect's voice
     - the Matrix effects, re-skinned (the code itself stays green) and two new events, Echo and Observed
   The rest lives in modules loaded on demand: white/screens.js (the character and the screens), white/room.js (the
   wall, the floor, the banks of monitors, the doors, Observed) and white/fx.js (the effects, arrival, leaving). */
(() => {
  const SKIN = (window.SKIN = window.SKIN || {});
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) =>
    String(s).replace(
      /[<>&"]/g,
      (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c],
    );
  const rand = (a, b) => a + Math.random() * (b - a);
  SKIN.id = "white";
  SKIN.sound = { bed: "amb_white", vol: 0.3, hum: false }; // (only white noise: page/sound.js)

  // the screens' sepia: bright, mid and dim warm greys (also in white.css as --sep, --sep-2, --sep-3)
  const SEP = {
    hi: "#F2EBDC",
    mid: "#CDBFA3",
    lo: "#8C826F",
    rgb: "242,235,220",
  };

  // a tile of warm static, made once: CSS uses it for every screen that snaps to static (--wr-noise)
  try {
    const cv = document.createElement("canvas");
    cv.width = 160;
    cv.height = 120;
    const c = cv.getContext("2d"),
      img = c.createImageData(160, 120);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = (Math.random() ** 1.4 * 235) | 0;
      img.data[i] = v;
      img.data[i + 1] = (v * 0.95) | 0;
      img.data[i + 2] = (v * 0.84) | 0;
      img.data[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    document.documentElement.style.setProperty(
      "--wr-noise",
      `url(${cv.toDataURL()})`,
    );
  } catch {
    /* no canvas: the screens go without their static */
  }

  /* ---------- modules, loaded when first needed ---------- */
  const load = {};
  const lazy = (name) =>
    load[name] || (load[name] = import(`./white/${name}.js`));
  // run fn of a module, never letting it take the page down
  const call = async (name, fn, ...args) => {
    try {
      const m = await lazy(name);
      return await m[fn](...args);
    } catch (e) {
      console.error(`white: ${name}.${fn} failed`, e);
    }
  };
  let mountedDone;
  const mounted = new Promise((r) => (mountedDone = r));
  SKIN.whenMounted = () =>
    Promise.race([mounted, new Promise((r) => setTimeout(r, 2500))]);

  /* ---------- copy: the WAL becomes versions, the FAQ is answered in the Architect's voice ---------- */
  SKIN.copy = {
    "#skills h2": "Skills, as a <em>scale model.</em>",
    "#skills .lede":
      "Every key hashes to one block in the wide front yard. If that block is full it gets two choices in the backyard and takes the emptier bin. Only when both are full does it sink to the chained lists at the very bottom. Only the tip of the model stands above the floor; the levels are in its reflection.",
    "#skills .kicker": "Iceberg hashing",
    "#experience h2": "Experience, in <em>versions.</em>",
    "#experience .lede":
      "Each version of the system was written in full and made durable before the next one began. Nothing is overwritten. The record only grows.",
    "#walReplay":
      '<i class="ph ph-arrow-counter-clockwise"></i> Replay the versions',
    "#contact h2": "Choose a <em>door.</em>",
    "#callId span": "Incoming call",
  };
  // every fact kept; only the voice is his: calm, exact, a little formal
  const VOICE = {
    "What do you build?":
      "I build systems that hold data close: caches, databases, and the memory beneath large language model training. Each of them is measured, without exception, all the way down to the p99.",
    "What are you working on right now?":
      "At present, in-memory Bε-trees, constructed for better caching. In parallel, a precise study of how GPUs share memory during distributed training.",
    "Are you looking for work?":
      "Yes. I graduate in 2027. The work I intend to do next concerns databases, caching or LLM inference. Any of the three would be a correct outcome.",
    "What fix are you proudest of?":
      "A denial-of-service vulnerability in Windows. I patched it during my internship at Microsoft, and the correction reached 1.5 billion devices. A considerable number of systems, made whole again.",
    "How do I reach you?":
      "Email is the most efficient channel: pathak.shr@northeastern.edu. Every message receives a reply within two days.",
  };
  SKIN.content = (C) => {
    C.faq = C.faq.map(([q, a]) => [q, VOICE[q] || a]);
    return C;
  };
  SKIN.sysPrompt = [
    "<s>",
    "You",
    "are",
    "the",
    "system’s",
    "record.",
    "Answer",
    "precisely.",
  ];

  /* ---------- DRAM: a monitor in the wall, the name in grayscale pixels ---------- */
  // Sprite strip: L brightness levels of a lit pixel (a soft square of phosphor with a little bloom), a dead cell
  // (faded into a speck of static) and an empty socket.
  function pixels(cell, dpr, L) {
    const S = cell * 2,
      s = Math.round(S * dpr),
      sh = document.createElement("canvas"),
      b = sh.getContext("2d");
    sh.width = s * (L + 2);
    sh.height = s;
    b.scale(s / S, s / S);
    const r = cell * 0.4;
    for (let l = 0; l < L + 2; l++) {
      const x = l * S + S / 2,
        y = S / 2;
      if (l < L) {
        const q = (l + 1) / L;
        let g = b.createRadialGradient(x, y, 0, x, y, S / 2);
        g.addColorStop(0, `rgba(255,244,222,${(0.34 * q).toFixed(3)})`);
        g.addColorStop(0.45, `rgba(240,222,190,${(0.1 * q).toFixed(3)})`);
        g.addColorStop(1, "rgba(230,210,180,0)");
        b.fillStyle = g;
        b.fillRect(l * S, 0, S, S);
        g = b.createLinearGradient(x, y - r, x, y + r);
        g.addColorStop(0, `rgba(255,252,244,${(0.32 + 0.68 * q).toFixed(3)})`);
        g.addColorStop(1, `rgba(214,198,170,${(0.26 + 0.6 * q).toFixed(3)})`);
        b.fillStyle = g;
        b.beginPath();
        b.roundRect(x - r, y - r, r * 2, r * 2, r * 0.35);
        b.fill();
      } else if (l === L) {
        // decayed: a few grains of static where the charge was
        for (let k = 0; k < 7; k++) {
          b.fillStyle = `rgba(200,190,172,${(0.12 + Math.random() * 0.3).toFixed(2)})`;
          b.fillRect(
            x - r + Math.random() * r * 2,
            y - r + Math.random() * r * 2,
            0.9,
            0.9,
          );
        }
      } else {
        b.fillStyle = "rgba(210,198,176,.06)";
        b.beginPath();
        b.roundRect(x - r * 0.7, y - r * 0.7, r * 1.4, r * 1.4, r * 0.3);
        b.fill();
      }
    }
    return { cv: sh, S, s };
  }
  // the CRT's glass: scanlines, the tube's curvature darkening the corners, and a soft glare from the room's light
  function crt(gc, W, H) {
    gc.fillStyle = "rgba(0,0,0,.24)";
    for (let y = 0; y < H; y += 3) gc.fillRect(0, y, W, 1);
    const vg = gc.createRadialGradient(
      W / 2,
      H / 2,
      Math.min(W, H) * 0.32,
      W / 2,
      H / 2,
      Math.hypot(W, H) * 0.6,
    );
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,.62)");
    gc.fillStyle = vg;
    gc.fillRect(0, 0, W, H);
    const gl = gc.createLinearGradient(0, 0, W * 0.55, H * 0.7);
    gl.addColorStop(0, "rgba(255,255,255,.075)");
    gl.addColorStop(0.5, "rgba(255,255,255,.02)");
    gl.addColorStop(1, "rgba(255,255,255,0)");
    gc.fillStyle = gl;
    gc.beginPath();
    gc.moveTo(0, 0);
    gc.lineTo(W * 0.62, 0);
    gc.quadraticCurveTo(W * 0.3, H * 0.22, 0, H * 0.58);
    gc.closePath();
    gc.fill();
  }
  // each frame: decayed cells crawl with static; the beam's glow follows the sweep; a faint roll bar drifts down
  function overDram(c, st) {
    const { cell, cols, rows, TOP, bits, drawn, charge, gut, W, H, t } = st;
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        if (!(bits[i] || drawn[i]) || charge[i] > 0.3 || Math.random() < 0.55)
          continue; // (decayed: the picture's, or what you wrote)
        c.fillStyle = `rgba(222,210,188,${(0.1 + Math.random() * 0.38).toFixed(2)})`;
        c.fillRect(
          gut + x * cell + Math.random() * (cell - 1.5),
          TOP + y * cell + Math.random() * (cell - 1.5),
          1.3,
          1.3,
        );
      }
    if (!reduce) {
      const ry = ((t / 7200) % 1) * (H + 160) - 80,
        g = c.createLinearGradient(0, ry - 80, 0, ry + 80);
      g.addColorStop(0, "rgba(242,235,220,0)");
      g.addColorStop(0.5, "rgba(242,235,220,.035)");
      g.addColorStop(1, "rgba(242,235,220,0)");
      c.fillStyle = g;
      c.fillRect(0, ry - 80, W, 160);
    }
    if (st.refreshing && !reduce) {
      const sy = TOP + st.row * cell,
        g = c.createLinearGradient(0, sy, 0, sy + 10);
      g.addColorStop(0, "rgba(255,250,240,.22)");
      g.addColorStop(1, "rgba(255,250,240,0)");
      c.fillStyle = g;
      c.fillRect(gut - 7, sy, W - gut + 7, 10);
    }
  }
  SKIN.dram = {
    cells: pixels,
    glass: crt,
    over: overDram,
    blend: "lighter",
    levels: 12,
    fps: 30,
    font: '600 {px}px "IBM Plex Sans", system-ui, sans-serif',
    ink: {
      addr: "rgba(205,191,163,.42)",
      hi: SEP.hi,
      rule: "rgba(205,191,163,.14)",
      cross: "rgba(242,235,220,.05)",
      sweep: SEP.rgb,
      line: "rgba(255,250,240,.9)",
    },
    labels: {
      refreshing: "vertical sweep",
      leaking: "decaying",
      idle: "observing",
      ref: "SWEEP",
      wr: "WRITE",
    },
  };

  /* ---------- latency: four small monitors with large numerals, and a sepia oscilloscope ---------- */
  const GAUGE_CAP = ["median", "tail", "far tail", "worst"];
  SKIN.gauges = {
    colors: ["#F2EBDC", "#E3D6BC", "#D3C29F", "#C3AD84"],
    make(name, color, i) {
      const el = document.createElement("div");
      el.className = "gauge wr-g";
      el.style.setProperty("--gc", color);
      el.innerHTML = `<div class="wr-g-scr"><span class="wr-g-n">${esc(name)}</span><b>…</b><i class="wr-g-bar"><s></s></i></div><span class="wr-g-cap"><i></i>${GAUGE_CAP[i] || ""}</span>`;
      return el;
    },
    set(el, v, mx, text) {
      const m = /^(-?[\d.]+)\s*([a-zµ]*)$/i.exec(String(text));
      el.querySelector("b").innerHTML = m
        ? `${m[1]}<small>${esc(m[2])}</small>`
        : esc(text);
      el.querySelector(".wr-g-bar s").style.transform =
        `scaleX(${Math.max(0.02, Math.min(1, v / mx)).toFixed(3)})`;
    },
  };
  SKIN.spark = function scope(sc, w, h, st) {
    const { recent, p95, mx, total } = st,
      pen = w - 8,
      bw = pen / 120;
    sc.fillStyle = "#151412";
    sc.fillRect(0, 0, w, h);
    sc.strokeStyle = "rgba(242,235,220,.07)";
    sc.lineWidth = 1;
    sc.beginPath();
    for (let x = pen - ((total * bw) % 16); x > 0; x -= 16) {
      sc.moveTo(x + 0.5, 0);
      sc.lineTo(x + 0.5, h);
    }
    for (let k = 1; k < 4; k++) {
      sc.moveTo(0, Math.round((k * h) / 4) + 0.5);
      sc.lineTo(w, Math.round((k * h) / 4) + 0.5);
    }
    sc.stroke();
    const yOf = (v) => h - 4 - Math.min(1, v / mx) * (h - 8);
    if (st.count) {
      sc.setLineDash([2, 3]);
      sc.strokeStyle = "rgba(205,191,163,.45)";
      sc.beginPath();
      sc.moveTo(0, yOf(p95));
      sc.lineTo(w, yOf(p95));
      sc.stroke();
      sc.setLineDash([]);
    }
    if (!recent.length) return;
    const xOf = (i) => pen - (recent.length - 1 - i) * bw;
    sc.strokeStyle = SEP.hi;
    sc.lineWidth = 1.1;
    sc.lineJoin = "round";
    sc.shadowColor = "rgba(255,236,200,.75)";
    sc.shadowBlur = 4;
    sc.beginPath();
    recent.forEach((v, i) =>
      i ? sc.lineTo(xOf(i), yOf(v)) : sc.moveTo(xOf(i), yOf(v)),
    );
    sc.stroke();
    sc.shadowBlur = 0;
    sc.fillStyle = "#FFF6E6";
    recent.forEach((v, i) => {
      if (v >= st.p99) {
        sc.fillRect(xOf(i) - 1.5, yOf(v) - 1.5, 3, 3);
      }
    });
    const py0 = yOf(recent[recent.length - 1]);
    sc.fillStyle = "#FFFBF2";
    sc.shadowColor = "#FFE9C4";
    sc.shadowBlur = 8;
    sc.beginPath();
    sc.arc(pen, py0, 1.8, 0, Math.PI * 2);
    sc.fill();
    sc.shadowBlur = 0;
    sc.fillStyle = "rgba(0,0,0,.22)";
    for (let y = 0; y < h; y += 3) sc.fillRect(0, y, w, 1);
  };

  /* ---------- projects: photos in sepia, through the screen's scanlines (white.css) ---------- */
  SKIN.photo = (img) => {
    if (img.closest(".media")) img.closest(".media").classList.add("wr-lit");
  };

  /* ---------- skills: the cistern as a white plaster scale model standing on the glossy floor ---------- */
  // The floor is the waterline (y 150). Above it, the model's tip: faceted white plaster. Below it, in the floor's
  // reflection, the rest of the model: the wide level 1 band of blocks, the narrower level 2 bins, the sump of level 3
  // with its chains. The page lays its cages, bins, keys and chains over the same coordinates.
  SKIN.cisternBubbles = false;
  SKIN.levels = {
    l1: ["Level 1", "front yard · 5 blocks × 4 slots"],
    l2: ["Level 2", "backyard · two choices, emptier bin"],
    l3: ["Level 3", "chained buckets · rare"],
  };
  SKIN.cistern = function model({ L1, L2, L3, chain }) {
    const f = (v) => v.toFixed(1);
    // the tip: an irregular faceted peak, lit evenly from the room, the faces told apart by soft greys
    const TIP = [
      [330, 150],
      [372, 104],
      [420, 92],
      [462, 58],
      [505, 40],
      [548, 62],
      [586, 70],
      [628, 108],
      [690, 150],
    ];
    const ridge = [
        [505, 40],
        [500, 150],
      ],
      ridge2 = [
        [462, 58],
        [446, 150],
      ],
      ridge3 = [
        [586, 70],
        [572, 150],
      ],
      ridge4 = [
        [420, 92],
        [404, 150],
      ];
    const tipFaces = [
      [
        [330, 150],
        [372, 104],
        [420, 92],
        [404, 150],
      ],
      [
        [420, 92],
        [462, 58],
        [446, 150],
        [404, 150],
      ],
      [
        [462, 58],
        [505, 40],
        [500, 150],
        [446, 150],
      ],
      [
        [505, 40],
        [548, 62],
        [586, 70],
        [572, 150],
        [500, 150],
      ],
      [
        [586, 70],
        [628, 108],
        [690, 150],
        [572, 150],
      ],
    ];
    const tones = ["#ECECEA", "#F7F7F6", "#FFFFFF", "#E2E2DF", "#D6D6D3"];
    const tip =
      tipFaces
        .map(
          (p, i) =>
            `<polygon points="${p.map((q) => q.join(",")).join(" ")}" fill="${tones[i]}"/>`,
        )
        .join("") +
      [ridge, ridge2, ridge3, ridge4]
        .map(
          ([a, b]) =>
            `<path d="M${a.join(" ")}L${b.join(" ")}" stroke="rgba(13,15,14,.07)" stroke-width="1"/>`,
        )
        .join("") +
      `<polygon points="${TIP.map((q) => q.join(",")).join(" ")}" fill="none" stroke="rgba(13,15,14,.22)" stroke-width="1.1" stroke-linejoin="round"/>`;
    // the reflected body: three stepped bands of plaster, recessed compartments where the keys are kept
    // a band of plaster around a level, with a recessed compartment exactly where each of the page's blocks sits
    const band = (lv, x0, x1, y0, y1, tone) => {
      let s = `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="${tone}"/>`;
      const w = (lv.x1 - lv.x0) / lv.blocks.length;
      for (let k = 0; k < lv.blocks.length; k++)
        s += `<rect x="${f(lv.x0 + k * w + 5)}" y="${lv.y0}" width="${f(w - 10)}" height="${lv.y1 - lv.y0}" fill="url(#wrCell)" stroke="rgba(13,15,14,.07)"/>`;
      return (
        s +
        `<path d="M${x0} ${y0 + 0.5}H${x1}" stroke="rgba(255,255,255,.9)"/><path d="M${x0} ${y1 - 0.5}H${x1}" stroke="rgba(13,15,14,.09)"/><path d="M${x0 + 0.5} ${y0}V${y1}M${x1 - 0.5} ${y0}V${y1}" stroke="rgba(13,15,14,.1)"/>`
      );
    };
    const b1 = [L1.x0 - 34, L1.x1 + 34],
      b2 = [L2.x0 - 30, L2.x1 + 30],
      b3 = [Math.min(...L3.xs) - 44, Math.max(...L3.xs) + 44];
    const body =
      band(L1, b1[0], b1[1], 150, L1.y1 + 22, "#EAEAE8") +
      band(L2, b2[0], b2[1], L1.y1 + 22, L2.y1 + 22, "#E2E2DF") +
      `<rect x="${b3[0]}" y="${L2.y1 + 22}" width="${b3[1] - b3[0]}" height="${700 - L2.y1 - 22}" fill="#DADAD7"/>` +
      `<rect x="${b3[0] + 8}" y="${L3.y - 22}" width="${b3[1] - b3[0] - 16}" height="${700 - L3.y + 14}" fill="url(#wrCell)" stroke="rgba(13,15,14,.07)"/>` +
      `<path d="M${b3[0] + 0.5} ${L2.y1 + 22}V700M${b3[1] - 0.5} ${L2.y1 + 22}V700" stroke="rgba(13,15,14,.1)"/>`;
    // level 3's chains, drawn the page's way (links alternately face-on and edge-on), in graphite
    const chains = L3.buckets
      .map((ch, b) => {
        if (!ch.length) return "";
        const x = L3.xs[b];
        let c = "",
          y = L3.y + 13;
        ch.forEach((_, j) => {
          const ny = L3.chainY + j * L3.gap;
          c += chain(x, y, ny - 11);
          y = ny + 11;
        });
        return c + chain(x, y, L3.chainY + ch.length * L3.gap - 16);
      })
      .join("");
    // seams of the wall above, mirrored faintly in the floor; the measured scale along the model's base
    let seams = "",
      ticks = "";
    for (let x = 60; x < 1000; x += 140) {
      seams += `<path d="M${x} 0V150" stroke="rgba(13,15,14,.05)"/><path d="M${x} 152V330" stroke="url(#wrSeamR)"/>`;
    }
    for (let x = 150; x <= 850; x += 14)
      ticks += `<path d="M${x} 712V${x % 70 === 10 ? 703 : 707}" stroke="rgba(13,15,14,.3)" stroke-width=".7"/>`;
    return `<svg viewBox="0 0 1000 720" preserveAspectRatio="none" aria-hidden="true"><defs>
        <linearGradient id="wrWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#F3F3F2"/></linearGradient>
        <linearGradient id="wrFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ECECEA"/><stop offset=".35" stop-color="#F4F4F3"/><stop offset="1" stop-color="#FBFBFB"/></linearGradient>
        <linearGradient id="wrFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".55" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity=".28"/></linearGradient>
        <linearGradient id="wrSeamR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0D0F0E" stop-opacity=".05"/><stop offset="1" stop-color="#0D0F0E" stop-opacity="0"/></linearGradient>
        <linearGradient id="wrCell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D2D2CF"/><stop offset=".12" stop-color="#E3E3E0"/><stop offset="1" stop-color="#EEEEEC"/></linearGradient>
        <radialGradient id="wrAO" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#0D0F0E" stop-opacity=".22"/><stop offset="1" stop-color="#0D0F0E" stop-opacity="0"/></radialGradient>
        <mask id="wrRefl"><rect x="0" y="150" width="1000" height="570" fill="url(#wrFade)"/></mask>
        <filter id="wrSoft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation=".7"/></filter>
      </defs>
      <rect width="1000" height="150" fill="url(#wrWall)"/>${seams}
      <rect y="150" width="1000" height="570" fill="url(#wrFloor)"/>
      <g mask="url(#wrRefl)" filter="url(#wrSoft)">${body}</g>
      <g class="wr-chains">${chains}</g>
      <ellipse cx="510" cy="151" rx="210" ry="7" fill="url(#wrAO)"/>
      <path d="M0 150.5H1000" stroke="rgba(13,15,14,.16)"/><path d="M0 152H1000" stroke="rgba(255,255,255,.9)"/>
      <g>${tip}</g>
      <path d="M150 714H850" stroke="rgba(13,15,14,.25)" stroke-width=".7"/>${ticks}
      <text x="24" y="30" class="wr-svg-cap">scale model · 1 : 100</text>
      <text x="24" y="136" class="wr-svg-cap">the floor: every lookup starts at the surface</text>
      <text x="24" y="176" class="wr-svg-cap dim">in the reflection</text>
      <text x="500" y="708" text-anchor="middle" class="wr-svg-cap dim">700 units</text>
    </svg>`;
  };

  /* ---------- WAL: versions of the system ---------- */
  SKIN.wal = {
    sync: "sealed · durable",
    lsn: (n) =>
      `<span class="wr-v">version</span><span class="wr-vn">${n}</span>`,
    ckpt: "being written",
    title: () => "The seventh version is being written.",
    d: "Six versions are sealed. Three published papers are recorded in them:",
    more: "Read the rest of the record",
  };

  /* ---------- DiskANN: a blueprint on a light table ---------- */
  SKIN.ann = {
    curve: (a, b) => `M${a.x} ${a.y}L${b.x} ${b.y}`, // a draughtsman's straight lines
    backdrop: (() => {
      let ruler = "";
      for (let x = 0; x <= 1000; x += 20)
        ruler += `<path d="M${x} 0V${x % 100 ? 5 : 11}"/>`;
      for (let y = 0; y <= 656; y += 20)
        ruler += `<path d="M0 ${y}H${y % 100 ? 5 : 11}"/>`;
      const nums =
        [100, 200, 300, 400, 500, 600, 700, 800, 900]
          .map((x) => `<text x="${x + 3}" y="19">${x}</text>`)
          .join("") +
        [100, 200, 300, 400, 500, 600]
          .map((y) => `<text x="14" y="${y + 3}">${y}</text>`)
          .join("");
      const crop = "M8 22V8H22M978 8H992V22M8 634V648H22M978 648H992V634";
      return `<defs><pattern id="wrBp" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="rgba(13,15,14,.045)" stroke-width=".6"/></pattern>
          <pattern id="wrBp5" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="rgba(13,15,14,.08)" stroke-width=".7"/></pattern></defs>
        <rect width="1000" height="656" fill="url(#wrBp)"/><rect width="1000" height="656" fill="url(#wrBp5)"/>
        <g class="wr-ruler" stroke="rgba(13,15,14,.35)" stroke-width=".7">${ruler}</g><g class="wr-ruler-n">${nums}</g>
        <path d="${crop}" fill="none" stroke="rgba(13,15,14,.5)" stroke-width=".9"/>
        <g class="wr-tb"><rect x="22" y="602" width="196" height="40" fill="rgba(255,255,255,.7)" stroke="rgba(13,15,14,.4)" stroke-width=".8"/>
          <path d="M22 618H218M150 602V642" stroke="rgba(13,15,14,.3)" stroke-width=".6"/>
          <text x="28" y="613">DRAWING 06 · RETRIEVAL GRAPH</text><text x="28" y="635">SCALE 1:1 · UNITS: HOPS</text><text x="156" y="635">REV 6</text></g>`;
    })(),
  };

  /* ---------- the phone: a small monitor over the doors, the call on its screen ---------- */
  SKIN.phone = (btn) => {
    btn.innerHTML = `<svg viewBox="0 0 220 176" aria-hidden="true"><defs>
        <linearGradient id="wrPhB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A3D3C"/><stop offset=".08" stop-color="#2D302F"/><stop offset="1" stop-color="#1D1F1E"/></linearGradient>
        <radialGradient id="wrPhS" cx=".5" cy=".42" r=".7"><stop offset="0" stop-color="#2E2B26"/><stop offset=".7" stop-color="#191816"/><stop offset="1" stop-color="#0E0D0C"/></radialGradient>
        <linearGradient id="wrPhBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DCD0B8"/><stop offset="1" stop-color="#8E846F"/></linearGradient>
        <pattern id="wrPhScan" width="4" height="3" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="rgba(0,0,0,.28)"/></pattern></defs>
      <rect x="2" y="2" width="216" height="172" rx="14" fill="url(#wrPhB)"/>
      <rect x="2.5" y="2.5" width="215" height="171" rx="13.5" fill="none" stroke="rgba(255,255,255,.1)"/>
      <rect x="14" y="12" width="192" height="136" rx="16" fill="url(#wrPhS)"/>
      <g class="wr-ph-art">
        <g class="wr-ph-waves" fill="none" stroke="#E9DFC9" stroke-width="1.5" stroke-linecap="round"><path d="M62 72q-7 12 0 24"/><path d="M52 66q-12 18 0 36"/><path d="M158 72q7 12 0 24"/><path d="M168 66q12 18 0 36"/></g>
        <path d="M78 122l8-34h48l8 34z" fill="url(#wrPhBody)"/><path d="M78 122h64v5H78z" fill="#6E6656"/>
        <circle cx="110" cy="106" r="11.5" fill="#2A2724" stroke="#C9BDA4" stroke-width="1.2"/><circle cx="110" cy="106" r="3.2" fill="#C9BDA4"/>
        <g fill="#C9BDA4">${[0, 1, 2, 3, 4, 5, 6, 7]
          .map((k) => {
            const a = -2.2 + k * 0.55;
            return `<circle cx="${(110 + Math.cos(a) * 7.6).toFixed(1)}" cy="${(106 + Math.sin(a) * 7.6).toFixed(1)}" r="1.1"/>`;
          })
          .join("")}</g>
        <g class="wr-ph-hs"><path d="M72 84c0-9 6-12 12-12h52c6 0 12 3 12 12c0 4-3 6-6 6h-6c-3 0-4-2-4-5v-2H88v2c0 3-1 5-4 5h-6c-3 0-6-2-6-6z" fill="url(#wrPhBody)"/><path d="M80 75h60" stroke="rgba(255,255,255,.35)" stroke-width="1.2" stroke-linecap="round"/></g>
        <text class="wr-ph-t ring" x="110" y="39" text-anchor="middle" letter-spacing="2.6">INCOMING</text><text class="wr-ph-t open" x="110" y="39" text-anchor="middle" letter-spacing="2.6">LINE OPEN</text>
      </g>
      <rect x="14" y="12" width="192" height="136" rx="16" fill="url(#wrPhScan)"/>
      <path d="M22 22q50-12 120-6" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="8" stroke-linecap="round"/>
      <text class="wr-ph-cap" x="20" y="165" letter-spacing="1.4">LINE 1</text><text class="wr-ph-cap" x="188" y="165" text-anchor="end" letter-spacing="1.4">ANSWER</text><circle class="wr-ph-led" cx="200" cy="162" r="2.6"/>
    </svg>`;
  };

  /* ---------- the Matrix effects in the white room (the code itself stays Matrix green) ---------- */
  // a fracture in the pristine wall: dark hairlines on white, branching from the point of impact, each crack lit on
  // one edge and shaded on the other; a few flakes of plaster gone at the centre, and the dust that falls from it
  function crackArt(S) {
    const cx = S / 2 + rand(-5, 5),
      cy = S / 2 + rand(-5, 5),
      f = (v) => v.toFixed(1);
    let dark = "",
      lite = "",
      flakes = "";
    const branch = (x, y, a, len, w, depth) => {
      const pts = [[x, y]];
      let px = x,
        py = y,
        aa = a;
      const steps = 4 + ((len / 14) | 0);
      for (let k = 0; k < steps; k++) {
        aa += rand(-0.42, 0.42);
        px += (Math.cos(aa) * len) / steps;
        py += (Math.sin(aa) * len) / steps;
        pts.push([px, py]);
      }
      const d = "M" + pts.map((p) => f(p[0]) + " " + f(p[1])).join("L");
      dark += `<path d="${d}" stroke-width="${w.toFixed(2)}"/>`;
      lite += `<path d="${d}" stroke-width="${(w * 0.7).toFixed(2)}" transform="translate(.7 .8)"/>`;
      if (depth < 2)
        pts.slice(2).forEach((p) => {
          if (Math.random() < 0.32)
            branch(
              p[0],
              p[1],
              aa + rand(-1, 1),
              len * rand(0.3, 0.55),
              w * 0.6,
              depth + 1,
            );
        });
    };
    const n = 6 + ((Math.random() * 4) | 0);
    for (let i = 0; i < n; i++)
      branch(
        cx,
        cy,
        (i / n) * Math.PI * 2 + rand(-0.3, 0.3),
        S * rand(0.24, 0.48),
        rand(1, 1.6),
        0,
      );
    for (let k = 0; k < 5; k++) {
      // plaster flakes knocked out around the impact
      const a = rand(0, Math.PI * 2),
        r = rand(3, 13),
        x = cx + Math.cos(a) * r,
        y = cy + Math.sin(a) * r,
        s = rand(3, 7);
      const p = Array.from({ length: 5 }, (_, j) => {
        const b = (j / 5) * Math.PI * 2 + rand(-0.3, 0.3),
          rr = s * rand(0.5, 1);
        return f(x + Math.cos(b) * rr) + "," + f(y + Math.sin(b) * rr);
      }).join(" ");
      flakes += `<polygon points="${p}" fill="rgba(222,222,219,.9)" stroke="rgba(13,15,14,.28)" stroke-width=".6"/>`;
    }
    const hole = Array.from({ length: 7 }, (_, j) => {
      const b = (j / 7) * Math.PI * 2 + rand(-0.2, 0.2),
        rr = rand(2.4, 4.6);
      return f(cx + Math.cos(b) * rr) + "," + f(cy + Math.sin(b) * rr);
    }).join(" ");
    const dust = Array.from(
      { length: 6 },
      (_, k) =>
        `<i class="wr-dust" style="left:${f(cx + rand(-10, 10))}px;top:${f(cy + rand(2, 8))}px;animation-delay:${(k * 0.38 + rand(0, 0.3)).toFixed(2)}s;--dx:${rand(-12, 12).toFixed(0)}px"></i>`,
    ).join("");
    return `<svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" aria-hidden="true">
      <radialGradient id="wrCrAO" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#0D0F0E" stop-opacity=".16"/><stop offset="1" stop-color="#0D0F0E" stop-opacity="0"/></radialGradient>
      <circle cx="${f(cx)}" cy="${f(cy)}" r="${f(S * 0.2)}" fill="url(#wrCrAO)"/>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="rgba(255,255,255,.95)">${lite}</g><g stroke="rgba(20,21,20,.85)">${dark}</g></g>
      ${flakes}<polygon points="${hole}" fill="#141514"/></svg>${dust}`;
  }

  // the impossible loop: a smooth white plaster sculpture, soft grey shading, a fine black line running round it
  const PLASTER = "wrPl" + ((Math.random() * 1e6) | 0);
  SKIN.fx = {
    glitch: (api) => call("fx", "glitch", api),
    crack: (api, first) =>
      api.base.crack(first, { open: (el) => call("fx", "openCrack", api, el) }),
    crackArt,
    rabbit: (args) => call("fx", "rabbit", args),
    strip(box) {
      box.classList.add("wr-strip");
      box.insertAdjacentHTML(
        "beforeend",
        '<i class="wr-strip-snow" aria-hidden="true"></i><i class="wr-strip-scan" aria-hidden="true"></i>',
      );
    },
    // the glimpse squares: screens changing channel, the right section seen through sepia static, not green rain
    glimpse(mask, info) {
      mask.classList.add("wr-glimpse");
      mask.insertAdjacentHTML(
        "beforeend",
        '<i class="wr-glimpse-snow" aria-hidden="true"></i>',
      );
      call("fx", "channelTiles", mask, info);
    },
    onSwap(info) {
      if (info.phase === "shown") call("room", "react", "déjà vu", 2600);
    },
    tribar: {
      faces: [`url(#${PLASTER}a)`, `url(#${PLASTER}b)`, `url(#${PLASTER}c)`],
      lane: "rgba(13,15,14,0)",
      edge: "rgba(13,15,14,.18)",
      loop: "#0D0F0E",
      glow: "rgba(13,15,14,.18)",
    },
    tribarExtra({ W, H }) {
      return `<defs>
        <linearGradient id="${PLASTER}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#ECECEA"/></linearGradient>
        <linearGradient id="${PLASTER}b" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4E4E1"/><stop offset="1" stop-color="#D2D2CE"/></linearGradient>
        <linearGradient id="${PLASTER}c" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#C6C6C2"/><stop offset="1" stop-color="#DCDCD9"/></linearGradient>
        <radialGradient id="${PLASTER}s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#0D0F0E" stop-opacity=".2"/><stop offset="1" stop-color="#0D0F0E" stop-opacity="0"/></radialGradient></defs>
        <ellipse cx="${(W / 2).toFixed(0)}" cy="${(H - 2).toFixed(0)}" rx="${(W * 0.46).toFixed(0)}" ry="${(H * 0.05).toFixed(0)}" fill="url(#${PLASTER}s)" style="mix-blend-mode:multiply"/>`;
    },
    arrival: (api) => import("./white/enter.js").then((m) => m.enter(api)), // the blinding light, slowly coming down
  };
  SKIN.leave = (toId) => call("fx", "leave", toId);

  /* ---------- the world's own events ---------- */
  SKIN.events = [
    // Echo: every monitor on screen shows the same frame at once, then they drift back out of step
    { name: "echo", every: [30, 55], run: (api) => call("fx", "echo", api) },
    // Observed: the screens nearest you turn to look at you, with the reaction your browsing has earned
    {
      name: "observed",
      every: [38, 66],
      run: (api) => call("fx", "observed", api),
    },
  ];

  /* ---------- built and mounted ---------- */
  SKIN.built = (SITE) => {
    // the bays of the wall: the packet's caption says which bay you're passing
    (SITE.sections || []).forEach((s, i) => {
      s.dataset.depth = "bay " + String(i + 1).padStart(2, "0");
    });
    SITE.callLine = (s) =>
      `Line open ${String((s / 60) | 0).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}. The left door is yours.`;
  };
  SKIN.mount = function mount() {
    if (window.top !== window) return; // the intro reads this page in a hidden frame
    call("room", "mount", SKIN).finally(() => mountedDone());
  };
})();
