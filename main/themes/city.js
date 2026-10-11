/* 01 · THE MACHINE CITY. The end of the third film: you've broken through the storm and stand on the ship's nose,
   looking out over the machines' capital. A storm-lit indigo sky, gothic biomechanical spires to the horizon, and
   lightning as the main light. Your work is the infrastructure that keeps a machine civilisation running.
   This script runs before the page is built and leaves the world's hooks in window.SKIN (see
   docs/superpowers/specs/theme-contract.md); city.css is the look. What can wait for the page is in themes/city/:
     sky.js     the skyline behind the page (clouds, lightning, far/mid/near spires, Neo's sight), on a canvas
     fore.js    the depth of the view sky.js draws in: the spires' glow, the cable masses, the platform in front
     towers.js  the procedural spires, far city and edge shapes it draws (and their gold twins)
     parts.js   the dressing on the page: tower markers, bolts into components, SIMD spires, WAL strikes, the
                city grid under DiskANN, the great spire behind the skills
     face.js    the Deus Ex Machina over the FAQ, and the swarm sphere that is the contact phone
     events.js  lightning strikes, Neo's sight (and the way to the mainframe)
     fx.js      the Matrix effects as they look here (frozen-lightning cracks, interference, a rabbit by lightning)
   Colour: indigo-ultramarine night, violet storm haze, cold blue-white for lightning and the city's pinpoint lights;
   tiny ember lights only far down in the city, never UI. No Sentinels here: they hunt only in the tunnels and the
   Last City. */
(() => {
  const SKIN = (window.SKIN = window.SKIN || {});
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAU = Math.PI * 2;
  // shared with the modules in city/ once they load (CITY.ready resolves with them, or null if they failed)
  const CITY = (window.CITY = { surge: 0, sky: null, m: null });
  CITY.ready = new Promise((res) => {
    CITY._ready = res;
  });
  setTimeout(() => CITY._ready(null), 15000); // never leave the Matrix layer waiting on a module that won't come
  // arriving by travelling here (breaking through the storm), as opposed to an ordinary visit
  let travelled = false;
  try {
    travelled = sessionStorage.getItem("travel") === "city";
  } catch {
    /* storage is blocked (a private window): go on without it */
  }

  SKIN.id = "city";
  SKIN.sound = {
    bed: "rain",
    vol: 0.3,
    enter: "thunder",
    music: "nascent_nauseous_neo",
  }; // (the storm's rain; arriving, its thunder; the score's Nascent Nauseous Neo: page/sound.js)

  /* ---------- words ---------- */
  SKIN.copy = {
    ".bank-h b": "DRAM bank 0 · the fields",
    ".bank-f > div:nth-child(1)": '<b id="dRow">0x0000</b>harvester row',
    ".bank-f > div:nth-child(2)": '<b id="dLive">0</b>pods lit',
    ".bank-f > div:nth-child(3)": '<b id="dLost">0</b>pods dimming',
    ".bank-f > div:nth-child(4)": "<b>64 ms</b>harvest period",
    "#skills h2": "Skills, wired through the <em>great spire.</em>",
    "#skills .lede":
      "Every key hashes to one block in the upper city, just under the clouds. If that block is full it gets two choices in the mid-city and takes the emptier bin. Only when both are full does it fall to the chained hooks in the furnace depths.",
    "#iceRes p":
      "Every lookup starts at the clouds and falls only as deep as it has to.",
    "#experience .lede":
      "Written like a write-ahead log: each record is a floor made durable before the next one lights.",
    "#writing .lede":
      "The graph lives on the SSD, down in the deep vaults. Only compressed vectors sit in RAM, in the mid-city, so each hop costs one disk read, and the CPU, up in the sky, decides where to hop next.",
    "#mem .mrow:nth-child(2) .th":
      "<b>Sky · CPU</b><small>~1 ns · distance math</small>",
    "#mem .mrow:nth-child(3) .th":
      "<b>Mid-city · RAM</b><small>~100 ns · PQ codes + buffer</small>",
    "#mem .mrow:nth-child(4) .th":
      "<b>Deep vaults · SSD</b><small>~100 µs · one 4 KB sector per node</small>",
    "#contact h2": "Make <em>contact.</em>",
  };
  // the Deus Ex Machina answers one more question, for whoever is curious enough to ask it
  SKIN.content = (C) => {
    C.faq = [
      ...C.faq,
      [
        "Is there anything else down here?",
        "There is a mainframe under this city. Its door is gold: open the résumé, and connect.",
      ],
    ];
    return C;
  };
  SKIN.sysPrompt = [
    "<s>",
    "You",
    "keep",
    "the",
    "city",
    "running.",
    "Answer",
    "briefly.",
  ];

  /* ---------- DRAM: the human fields, a glowing pod in every cell; the refresh is a harvester ---------- */
  let podSheet = null,
    podL = 12;
  function pods(cell, dpr, L) {
    const S = cell * 2,
      s = Math.round(S * dpr),
      sh = document.createElement("canvas"),
      b = sh.getContext("2d");
    sh.width = s * (L + 2);
    sh.height = s;
    b.scale(s / S, s / S);
    const pw = cell * 0.3,
      ph = cell * 0.43,
      cap = (x, y, w, h) => {
        b.beginPath();
        b.ellipse(x, y, w, h, 0, 0, TAU);
      };
    for (let l = 0; l < L + 2; l++) {
      const x = l * S + S / 2,
        y = S / 2;
      if (l < L) {
        const q = (l + 1) / L;
        let g = b.createRadialGradient(x, y, 0, x, y, S / 2);
        g.addColorStop(0, `rgba(150,165,255,${(0.36 * q).toFixed(3)})`);
        g.addColorStop(0.42, `rgba(120,108,240,${(0.12 * q).toFixed(3)})`);
        g.addColorStop(1, "rgba(110,100,230,0)");
        b.fillStyle = g;
        b.fillRect(l * S, 0, S, S);
        g = b.createRadialGradient(
          x - pw * 0.3,
          y - ph * 0.35,
          0,
          x,
          y,
          ph * 1.05,
        );
        g.addColorStop(0, `rgba(246,248,255,${(0.35 + 0.65 * q).toFixed(3)})`);
        g.addColorStop(0.45, `rgba(170,184,255,${(0.3 + 0.7 * q).toFixed(3)})`);
        g.addColorStop(1, `rgba(96,84,214,${(0.25 + 0.6 * q).toFixed(3)})`);
        cap(x, y, pw, ph);
        b.fillStyle = g;
        b.fill();
        b.fillStyle = `rgba(20,16,60,${(0.5 - 0.3 * q).toFixed(3)})`;
        b.fillRect(x - pw, y + ph * 0.18, pw * 2, 0.45); // the pod's seam
        cap(x, y, pw + 0.45, ph + 0.45);
        b.strokeStyle = `rgba(215,222,255,${(0.12 + 0.3 * q).toFixed(3)})`;
        b.lineWidth = 0.45;
        b.stroke();
      } else if (l === L) {
        cap(x, y, pw, ph);
        b.fillStyle = "rgba(46,38,104,.5)";
        b.fill();
        b.strokeStyle = "rgba(140,140,230,.24)";
        b.lineWidth = 0.45;
        b.stroke();
      } else {
        cap(x, y, pw * 0.85, ph * 0.85);
        b.strokeStyle = "rgba(130,130,230,.11)";
        b.lineWidth = 0.45;
        b.stroke();
      }
    }
    podSheet = { cv: sh, S, s };
    podL = L;
    return podSheet;
  }
  // the front layer: every column of pods hangs on a stalk, every eighth on a tower's spine; mist low down
  function fieldGlass(gc, W, H) {
    const cell = W < 480 ? 7 : 9,
      gut = W < 480 ? 48 : 62,
      cols = Math.floor((W - gut - 8) / cell);
    for (let x = 0; x < cols; x++) {
      const cx = gut + x * cell + cell / 2;
      gc.fillStyle =
        x % 8 === 3 ? "rgba(150,150,255,.09)" : "rgba(140,140,240,.035)";
      gc.fillRect(
        cx - (x % 8 === 3 ? 0.6 : 0.25),
        6,
        x % 8 === 3 ? 1.2 : 0.5,
        H - 12,
      );
    }
    const mist = gc.createLinearGradient(0, H * 0.55, 0, H);
    mist.addColorStop(0, "rgba(60,50,150,0)");
    mist.addColorStop(1, "rgba(60,50,150,.16)");
    gc.fillStyle = mist;
    gc.fillRect(0, H * 0.55, W, H * 0.45);
    const vg = gc.createRadialGradient(
      W / 2,
      H / 2,
      Math.min(W, H) * 0.32,
      W / 2,
      H / 2,
      Math.hypot(W, H) * 0.6,
    );
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(2,1,10,.72)");
    gc.fillStyle = vg;
    gc.fillRect(0, 0, W, H);
    const top = gc.createLinearGradient(0, 0, 0, 40);
    top.addColorStop(0, "rgba(140,150,255,.10)");
    top.addColorStop(1, "rgba(140,150,255,0)");
    gc.fillStyle = top;
    gc.fillRect(0, 0, W, 40);
  }
  // each frame: the harvester riding the refresh row, and the pods surging when lightning strikes
  function fieldOver(c, st) {
    const { W, gut, cell, cols, rows, TOP, row, refreshing, bits, charge } = st;
    const s = CITY.surge;
    if (s > 0.03 && podSheet) {
      c.save();
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = Math.min(1, s * 0.9);
      const { cv, S, s: ps } = podSheet;
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          if (bits[i] && charge[i] > 0.3)
            c.drawImage(
              cv,
              (podL - 1) * ps,
              0,
              ps,
              ps,
              gut + x * cell - cell / 2,
              TOP + y * cell - cell / 2,
              S,
              S,
            );
        }
      c.restore();
    }
    if (reduce || !refreshing) return;
    const y = TOP + row * cell,
      x0 = gut - 6,
      x1 = Math.min(W - 6, gut + cols * cell + 4);
    c.fillStyle = "#0B0924";
    c.fillRect(x0, y - 4, x1 - x0, 3.2);
    c.fillStyle = "rgba(205,214,255,.6)";
    c.fillRect(x0, y - 4, x1 - x0, 0.7);
    c.strokeStyle = "rgba(180,190,255,.75)";
    c.lineWidth = 0.8;
    c.beginPath();
    for (let x = gut + cell / 2; x < x1; x += cell * 2) {
      c.moveTo(x, y - 0.8);
      c.lineTo(x - 1.6, y + 2.6);
      c.moveTo(x, y - 0.8);
      c.lineTo(x + 1.6, y + 2.6);
    }
    c.stroke();
    c.fillStyle = "#0B0924";
    c.fillRect(x1 - 12, y - 8, 12, 9);
    c.fillStyle = "rgba(200,210,255,.85)";
    c.fillRect(x1 - 9, y - 6, 2, 1.4);
    c.fillRect(x1 - 5, y - 6, 2, 1.4);
  }
  SKIN.dram = {
    cells: pods,
    glass: fieldGlass,
    over: fieldOver,
    blend: "lighter",
    levels: 12,
    fps: 30,
    ink: {
      addr: "rgba(160,168,255,.5)",
      hi: "#EEF0FF",
      rule: "rgba(150,158,255,.16)",
      cross: "rgba(150,158,255,.07)",
      sweep: "170,184,255",
      line: "#DCE3FF",
    },
    labels: {
      refreshing: "harvesting",
      leaking: "dimming",
      idle: "awaiting the harvester",
      ref: "HARVEST row",
      wr: "SOW row",
    },
  };

  /* ---------- latency: four energy pylons filling with light; the strip is a strike log ---------- */
  const PY = ["#8FB4FF", "#9C8CFF", "#C59BFF", "#EEE8FF"];
  function pylon(name, col, i) {
    const id = "cityPy" + i,
      el = document.createElement("div");
    el.className = "gauge pylon";
    const lx = (y) => 10 + ((124 - y) / 94) * 16,
      rx = (y) => 54 - ((124 - y) / 94) * 16,
      lv = [124, 104, 86, 70, 56, 44, 34];
    let brace = "";
    for (let k = 0; k < lv.length - 1; k++) {
      const a = lv[k],
        b = lv[k + 1];
      brace += `M${lx(a).toFixed(1)} ${a}L${rx(b).toFixed(1)} ${b}M${rx(a).toFixed(1)} ${a}L${lx(b).toFixed(1)} ${b}`;
    }
    el.innerHTML = `<svg viewBox="0 0 64 128" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${col}" stop-opacity=".3"/><stop offset=".72" stop-color="${col}" stop-opacity=".95"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient></defs>
      <path class="py-leg" d="M10 124L26 30M54 124L38 30"/><path class="py-brace" d="${brace}"/>
      <path class="py-arm" d="M7 31H57M15 23H49"/><g class="py-ins"><rect x="8" y="31" width="3" height="7" rx="1"/><rect x="53" y="31" width="3" height="7" rx="1"/><rect x="15" y="23" width="3" height="6" rx="1"/><rect x="46" y="23" width="3" height="6" rx="1"/></g>
      <rect class="py-tube" x="26.5" y="26" width="11" height="96" rx="5.5"/><rect class="py-lvl" x="28.5" y="28" width="7" height="92" rx="3.5" fill="url(#${id})"/>
      <path class="py-arc" d="M32 21l-2.6-4.6 3.2-2.2-2.4-6.2M32 21l3-3.4-1.4-3"/><circle class="py-cap" cx="32" cy="23.5" r="2.5"/>
    </svg><span class="py-n">${name}</span><b>…</b>`;
    el.style.setProperty("--c", col);
    return el;
  }
  SKIN.gauges = {
    colors: PY,
    make: pylon,
    set(el, v, mx, text) {
      el.querySelector("b").textContent = text;
      const k = Math.min(1, v / mx);
      el.querySelector(".py-lvl").style.transform =
        `scaleY(${Math.max(0.02, k).toFixed(3)})`;
      el.classList.toggle("hot", k > 0.78);
    },
  };
  // every frame is a strike: a tick of lightning from the cloud line, as long as the frame took; p99 spikes fork
  SKIN.spark = (sc, w, h, st) => {
    const { recent, p95, p99, mx, total } = st,
      pen = w - 6,
      bw = pen / 120;
    const sky = sc.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, "rgba(90,76,190,.32)");
    sky.addColorStop(0.35, "rgba(40,32,110,.12)");
    sky.addColorStop(1, "rgba(10,8,30,0)");
    sc.fillStyle = sky;
    sc.fillRect(0, 0, w, h);
    const yOf = (v) => 2 + Math.min(1, v / mx) * (h - 5);
    sc.fillStyle = "rgba(160,170,255,.28)";
    sc.fillRect(0, h - 1, w, 1);
    for (let x = pen - ((total * bw) % 14); x > 0; x -= 14)
      sc.fillRect(x, h - 3, 0.6, 2);
    if (st.count) {
      sc.setLineDash([2, 4]);
      sc.strokeStyle = "rgba(190,160,255,.45)";
      sc.lineWidth = 1;
      sc.beginPath();
      sc.moveTo(0, yOf(p95));
      sc.lineTo(w, yOf(p95));
      sc.stroke();
      sc.setLineDash([]);
    }
    sc.lineJoin = "round";
    sc.lineCap = "round";
    recent.forEach((v, i) => {
      const x = pen - (recent.length - 1 - i) * bw,
        idx = total - (recent.length - 1 - i),
        y1 = yOf(v),
        big = v >= p99 && st.count > 20;
      let s = (idx * 2654435761) >>> 0;
      const r = () =>
        (s = Math.imul(s ^ (s >>> 15), 2246822507) >>> 0) / 4294967296;
      const pts = [[x, 1]];
      for (let k = 1; k <= 3; k++)
        pts.push([x + (r() - 0.5) * (big ? 6 : 2.4), 1 + ((y1 - 1) * k) / 3]);
      const line = (p, w2, c) => {
        sc.strokeStyle = c;
        sc.lineWidth = w2;
        sc.beginPath();
        p.forEach(([a, b], j) => (j ? sc.lineTo(a, b) : sc.moveTo(a, b)));
        sc.stroke();
      };
      if (big) {
        line(pts, 4, "rgba(140,150,255,.25)");
        line(pts, 1.2, "#F4F6FF");
        line(
          [pts[1], [pts[1][0] + 5, pts[1][1] + 6]],
          0.8,
          "rgba(220,226,255,.8)",
        );
      } else
        line(
          pts,
          0.75,
          i === recent.length - 1 ? "#EEF2FF" : "rgba(150,165,255,.5)",
        );
    });
  };

  /* ---------- projects: photos graded indigo, once, on a canvas ---------- */
  const LUT = (() => {
    const stops = [
        [0, [5, 4, 22]],
        [0.3, [24, 20, 74]],
        [0.55, [62, 60, 160]],
        [0.8, [150, 162, 250]],
        [1, [238, 242, 255]],
      ],
      lut = new Uint8ClampedArray(768);
    for (let i = 0; i < 256; i++) {
      let v = i / 255;
      v = v * v * (3 - 2 * v) * 0.7 + v * 0.3;
      let k = 1;
      while (k < stops.length - 1 && stops[k][0] < v) k++;
      const [a, ca] = stops[k - 1],
        [b, cb] = stops[k],
        u = Math.min(1, Math.max(0, (v - a) / (b - a)));
      for (let j = 0; j < 3; j++) lut[i * 3 + j] = ca[j] + (cb[j] - ca[j]) * u;
    }
    return lut;
  })();
  SKIN.photo = (img) => {
    if (img.dataset.graded) return;
    try {
      const w = img.naturalWidth,
        h = img.naturalHeight,
        cv = document.createElement("canvas");
      cv.width = w;
      cv.height = h;
      const c = cv.getContext("2d", { willReadFrequently: true });
      c.drawImage(img, 0, 0);
      const d = c.getImageData(0, 0, w, h),
        p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const l = (p[i] * 77 + p[i + 1] * 151 + p[i + 2] * 28) >> 8;
        p[i] = LUT[l * 3];
        p[i + 1] = LUT[l * 3 + 1];
        p[i + 2] = LUT[l * 3 + 2];
      }
      c.putImageData(d, 0, 0);
      img.dataset.graded = "1";
      img.src = cv.toDataURL("image/jpeg", 0.86);
    } catch {
      img.dataset.graded = "css";
    }
  };

  /* ---------- skills: the great spire (its art is drawn by city/parts.js once the page is up) ---------- */
  SKIN.cistern = (g) => {
    CITY.ice = g;
    return '<svg class="city-ice-ph" viewBox="0 0 1000 720" preserveAspectRatio="none" aria-hidden="true"><rect width="1000" height="720" fill="#070620"/></svg>';
  };
  SKIN.cisternBubbles = false;
  SKIN.levels = {
    l1: ["Upper city", "under the clouds · 5 blocks × 4 slots"],
    l2: ["Mid-city", "two choices · the emptier bin"],
    l3: ["Furnace depths", "chained buckets · rare"],
  };

  /* ---------- experience: lit floors climbing a tower's flank; the checkpoint is the gate at the top ---------- */
  SKIN.wal = {
    sync: "grounded · fsync ok",
    lsn: (n) => "LSN " + String(n).padStart(4, "0"),
    ckpt: "CHECKPOINT · THE GATE",
    title: (n) =>
      `${n} floors lit, each made durable before the next. The tower keeps climbing on LinkedIn.`,
    d: "Three published papers are up there too:",
    more: "Climb the rest of the tower",
  };

  /* ---------- writing: the city's grid from above; power lines run along the streets (octilinear) ---------- */
  const route = (a, b) => {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      d = Math.min(Math.abs(dx), Math.abs(dy)),
      sx = Math.sign(dx),
      sy = Math.sign(dy);
    const diagFirst = ((a.x * 7 + b.y * 13) | 0) % 2 === 0;
    const m = diagFirst
      ? [a.x + sx * d, a.y + sy * d]
      : [b.x - sx * d, b.y - sy * d];
    return [[a.x, a.y], m, [b.x, b.y]];
  };
  CITY.route = route;
  SKIN.ann = {
    curve: (a, b) =>
      "M" +
      route(a, b)
        .map((p) => p.map((v) => Math.round(v * 10) / 10).join(" "))
        .join("L"),
    backdrop: "",
  };

  /* ---------- contact: the phone is a swarm sphere (face.js animates it) ---------- */
  SKIN.phone = (btn) => {
    btn.innerHTML =
      '<canvas class="city-swarm" aria-hidden="true"></canvas><span class="city-ph-ring" aria-hidden="true"></span>';
  };

  /* ---------- after the page is built: the Deus Ex Machina above the questions, a tower marker per section ---------- */
  SKIN.built = (SITE) => {
    const list = document.getElementById("faqList");
    if (list) {
      const col = document.createElement("div");
      col.className = "city-faqcol";
      list.before(col);
      col.innerHTML =
        '<figure class="city-dem" aria-hidden="true"><canvas></canvas><figcaption><span>Deus Ex Machina</span><span class="st">listening</span></figcaption></figure>';
      col.appendChild(list);
    }
    document.querySelectorAll("main > section[data-chip]").forEach((sec, i) => {
      const m = document.createElement("div");
      m.className = "city-tower";
      m.setAttribute("aria-hidden", "true");
      m.innerHTML = `<b>TOWER ${String(i + 1).padStart(2, "0")}</b><span> · ${sec.dataset.chip}</span>`;
      sec.appendChild(m);
    });
    SITE.callLine = (s) =>
      `Link open · ${String((s / 60) | 0).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}. Say hi below.`;
  };

  /* ---------- the world's own events, and the Matrix effects as they look here ---------- */
  const via = (part, name) => async (api) => {
    const m = await CITY.ready;
    if (m && m[part] && m[part][name]) return m[part][name](api);
  };
  SKIN.events = [
    { name: "lightning", every: [20, 40], run: via("events", "lightning") },
    { name: "sight", every: [70, 150], run: via("events", "sight") },
  ];
  const own = (name) => CITY.m && CITY.m.fx && CITY.m.fx[name];
  SKIN.fx = {
    get glitch() {
      return own("glitch");
    },
    get crackArt() {
      return own("crackArt");
    },
    get rabbit() {
      return own("rabbit");
    },
    get strip() {
      return own("strip");
    },
    get glimpse() {
      return own("glimpse");
    },
    get onSwap() {
      return own("onSwap");
    },
    get impossible() {
      return own("impossible");
    },
    get tribarExtra() {
      return own("tribarExtra");
    },
    tribar: {
      faces: ["#1A1546", "#2C2472", "#110E32"],
      lane: "#9AA8FF",
      edge: "#A9B6FF",
      loop: "#F2F4FF",
      glow: "rgba(150,165,255,.95)",
    },
    // travelling here: break through the storm; any other visit: the usual code grid
    arrival: (api) => {
      if (!travelled) return api.codeGrid();
      return Promise.race([
        CITY.ready,
        new Promise((r) => setTimeout(() => r(null), 2500)),
      ]).then((m) =>
        m && m.fx && m.fx.arrival ? m.fx.arrival(api) : api.codeGrid(),
      );
    },
  };

  /* ---------- mounting: the sky, the dressing, the face, the events; the world's lights ---------- */
  SKIN.mount = function mount() {
    if (window.top !== window) {
      CITY._ready(null);
      return;
    } // the intro reads this page in a hidden frame
    const root = document.documentElement;
    Promise.all([
      import("./city/sky.js"),
      import("./city/parts.js"),
      import("./city/face.js"),
      import("./city/events.js"),
      import("./city/fx.js"),
    ])
      .then(([sky, parts, face, events, fx]) => {
        const S = (CITY.sky = sky.createSky({ reduce }));
        let cutT = 0;
        SKIN.scene = {
          lamps: {
            dim(on) {
              S.dim(on);
              root.classList.toggle("city-dim", !!on);
            },
            cut(ms = 700) {
              S.cut(ms);
              root.classList.add("city-out");
              clearTimeout(cutT);
              cutT = setTimeout(
                () => root.classList.remove("city-out"),
                ms + 700,
              );
            },
          },
          hold(on) {
            S.hold(on);
            root.classList.toggle("city-hold", !!on);
          },
        };
        const ctx = { CITY, SKIN, sky: S, reduce };
        try {
          parts.dress(ctx);
        } catch (e) {
          console.error("01: dressing failed", e);
        }
        try {
          face.mount(ctx);
        } catch (e) {
          console.error("01: the face failed", e);
        }
        const m = (CITY.m = { events: events.create(ctx), fx: fx.create(ctx) });
        CITY._ready(m);
      })
      .catch((e) => {
        console.error("01: the city failed to load", e);
        CITY._ready(null);
      });
  };
})();
