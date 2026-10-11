/* THE FIELDS: the machines' power plant. Endless towers wrapped in glowing pods under a permanent storm; the
   portfolio is the machines' infrastructure, quietly powered by the people sealed inside it. Scrolling down is the
   descent of tower 07, from the storm at its crown to the feed cables at its base: each section is one ring.
   This file sets the hooks the page needs while it is being built (window.SKIN, see
   docs/superpowers/specs/theme-contract.md): the copy, the pod field (DRAM), the power-draw meters, the pods in the
   tower wall (projects), the tower in cross-section (skills), the WAL's words, the Machine City seen from above
   (writing), the socket at the back of the neck (contact), and the pods and veins inside every chip.
   What runs once the page is up lives in themes/fields/: world.js (the backdrop, the rings, fog, cables, the lights a
   Sentinel dims) and fx.js (the Matrix effects in this world and its own events: lightning, the harvest, a Sentinel
   sweeping a ring). fields.css is the look.
   Assets in themes/fields/: generated for this world (Python, numpy), from CC0 Poly Haven sources: the sky is
   industrial_sunset_puresky regraded to night, the tower metal is rusty_metal_04. */
(() => {
  const SKIN = (window.SKIN = window.SKIN || {});
  // the entrance (the tower lighting row by row): every load of this world plays it (matrix/grid.js)
  SKIN.fx = Object.assign(SKIN.fx || {}, {
    arrival: (api) => import("./fields/enter.js").then((m) => m.enter(api)),
  });
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DIR = "themes/fields/"; // from main/index.html
  const RINGS = {
    hero: "crown",
    now: "ring 01",
    projects: "ring 02",
    skills: "ring 03",
    experience: "ring 04",
    writing: "ring 05",
    faq: "ring 06",
    contact: "base",
  };
  const seeded = (seed) => {
    let h = seed >>> 0 || 1;
    return () => {
      h ^= h << 13;
      h ^= h >>> 17;
      h ^= h << 5;
      return (h >>> 0) / 4294967296;
    };
  };
  const hash = (s) => {
    let h = 2166136261;
    for (const ch of String(s)) {
      h ^= ch.charCodeAt(0);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };
  const f1 = (v) => (+v).toFixed(1);
  // the shared state of the lights, read by the pod field, the backdrop and the effects (world.js and fx.js set it)
  const FIELDS = (window.FIELDS = window.FIELDS || {
    level: 1,
    lamp: 1,
    fire: {},
  });

  SKIN.id = "fields";
  SKIN.sound = { bed: "amb_fields", vol: 0.45, music: "thats_gotta_hurt" }; // (the pods' fluid bubbling; the score's That's Gotta Hurt: page/sound.js)
  // a Sentinel out here is lit from below by the pods (ember), with a little violet from the storm, in violet fog
  SKIN.sentinel = {
    fog: 0x07050d,
    rim: 0xff4a22,
    rimI: 1.7,
    top: 0x5c4c92,
    topI: 0.32,
    fill: 0x3a0c14,
    fillI: 0.4,
  };
  SKIN.cisternBubbles = false;

  /* ---------- the words ---------- */
  SKIN.copy = {
    ".bank-h b": "Pod field 07",
    ".bank-f > div:nth-child(1)": '<b id="dRow">0x0000</b>harvest row',
    ".bank-f > div:nth-child(2)": '<b id="dLive">0</b>pods holding',
    ".bank-f > div:nth-child(3)": '<b id="dLost">0</b>pods fading',
    ".bank-f > div:nth-child(4)": "<b>64 ms</b>harvest period",
    ".lat-h":
      '<span><i class="dot"></i>power draw, live</span><span>this tab</span>',
    "#now .lede":
      "One vpaddq drains four 64-bit pods in a single instruction and pulls their energy into one conduit. Each lane is a field I work in: what I'm learning plus what I'm building is what I ship. Lane 0 is what I'm on right now. The hex is the real bytes and the real sum.",
    "#projects .kicker": "Research",
    "#skills h2": "Skills, grown in a <em>pod tower.</em>",
    "#skills .lede":
      "Every key hashes to one rack in the wide upper ring. If that rack is full it gets two choices in the ring below and takes the emptier one. Only when both are full does it sink to the chained feeds in the core.",
    "#experience h2": "Experience, sealed in order.",
    "#experience .lede":
      "Written like a write-ahead log: every record is sealed onto the feed before the next one goes in.",
    "#writing .lede":
      "The graph lives in the silos. Only compressed vectors sit in RAM, so each hop between towers costs one disk read, and the CPU decides where to hop next.",
    "#faq .lede":
      "Opening a question prefills the prompt in one pass, then decodes the answer token by token. Keys and values fill small pods scattered through the rack, the prompt's pods are shared by every answer, and the least recently used answer is drained when the rack is full.",
    ".pool-h":
      '<span><b>KV pod rack</b> · 24 pods × 4 tokens</span><span id="kFreeH">24 free</span>',
    ".kvstat":
      '<div><b id="kHit">0</b>cache hits</div><div><b id="kTok">0</b>tokens reused</div><div><b id="kEv">0</b>pods drained</div>',
    "#mem .mem-h":
      '<span>Grid console, this query</span><span id="mStep">idle</span>',
    "#contact h2": "Unplug.",
    "#callId": "<i></i><span>Feed attached</span>",
  };

  /* ---------- DRAM: a pod field. Each cell a tiny pod; the lit ones spell the name ---------- */
  // pre-drawn pods: L levels from barely alive to full power, then a fading occupant (leaked), then an empty socket
  function pods(cell, dpr, L) {
    const S = cell * 2,
      s = Math.round(S * dpr),
      cv = document.createElement("canvas"),
      b = cv.getContext("2d");
    cv.width = s * (L + 2);
    cv.height = s;
    b.scale(s / S, s / S);
    const rx = cell * 0.3,
      ry = cell * 0.43;
    const capsule = (x, y, sx = 1, sy = 1) => {
      b.beginPath();
      b.ellipse(x, y, rx * sx, ry * sy, 0, 0, Math.PI * 2);
    };
    for (let l = 0; l < L + 2; l++) {
      const x = l * S + S / 2,
        y = S / 2;
      if (l < L) {
        const q = (l + 1) / L;
        // the glow it throws on its neighbours
        let g = b.createRadialGradient(x, y + ry * 0.2, 0, x, y, S / 2);
        g.addColorStop(0, `rgba(255,96,52,${(0.42 * q).toFixed(3)})`);
        g.addColorStop(0.45, `rgba(224,50,42,${(0.14 * q).toFixed(3)})`);
        g.addColorStop(1, "rgba(120,10,12,0)");
        b.fillStyle = g;
        b.fillRect(l * S, 0, S, S);
        // the pod: blood-maroon when weak, ember, then a hot core at full power, brighter at the bottom
        g = b.createLinearGradient(x, y - ry, x, y + ry);
        g.addColorStop(
          0,
          `rgba(${(90 + 120 * q) | 0},${(18 + 40 * q) | 0},${(20 + 20 * q) | 0},${(0.55 + 0.45 * q).toFixed(3)})`,
        );
        g.addColorStop(
          0.6,
          `rgba(${(170 + 85 * q) | 0},${(40 + 70 * q) | 0},${(30 + 40 * q) | 0},${(0.6 + 0.4 * q).toFixed(3)})`,
        );
        g.addColorStop(
          1,
          `rgba(255,${(110 + 110 * q) | 0},${(80 + 120 * q) | 0},1)`,
        );
        b.fillStyle = g;
        capsule(x, y);
        b.fill();
        // the occupant: a dark curl in the upper half
        b.fillStyle = `rgba(40,4,8,${(0.55 - 0.25 * q).toFixed(3)})`;
        b.beginPath();
        b.ellipse(
          x - rx * 0.1,
          y - ry * 0.38,
          rx * 0.36,
          ry * 0.3,
          0,
          0,
          Math.PI * 2,
        );
        b.fill();
        b.beginPath();
        b.ellipse(
          x + rx * 0.05,
          y + ry * 0.05,
          rx * 0.42,
          ry * 0.42,
          0.3,
          0,
          Math.PI * 2,
        );
        b.fill();
        b.strokeStyle = `rgba(255,220,205,${(0.12 + 0.35 * q).toFixed(3)})`;
        b.lineWidth = 0.6; // the glass rim
        b.beginPath();
        b.ellipse(x, y, rx, ry, 0, Math.PI * 0.95, Math.PI * 1.55);
        b.stroke();
      } else if (l === L) {
        // leaked: the occupant fading dark inside a cold pod
        b.fillStyle = "rgba(58,10,16,.62)";
        capsule(x, y);
        b.fill();
        b.fillStyle = "rgba(12,2,5,.7)";
        b.beginPath();
        b.ellipse(x, y - ry * 0.1, rx * 0.45, ry * 0.55, 0.2, 0, Math.PI * 2);
        b.fill();
        b.strokeStyle = "rgba(150,60,70,.28)";
        b.lineWidth = 0.5;
        capsule(x, y);
        b.stroke();
      } else {
        // an empty socket in the field
        b.strokeStyle = "rgba(120,96,150,.16)";
        b.lineWidth = 0.6;
        capsule(x, y, 0.9, 0.9);
        b.stroke();
        b.fillStyle = "rgba(30,22,44,.35)";
        capsule(x, y, 0.9, 0.9);
        b.fill();
      }
    }
    return { cv, S, s };
  }
  // the field's glass: condensation, a curved reflection, the dark at the edges
  function podGlass(gc, W, H) {
    const r = seeded(7);
    for (let k = 0; k < Math.round((W * H) / 2600); k++) {
      const x = r() * W,
        y = r() * H,
        d = 0.6 + r() ** 3 * 3.2;
      gc.fillStyle = `rgba(255,190,170,${(0.025 + r() * 0.05).toFixed(3)})`;
      gc.beginPath();
      gc.arc(x, y, d, 0, Math.PI * 2);
      gc.fill();
      gc.fillStyle = `rgba(255,236,226,${(0.08 + r() * 0.14).toFixed(3)})`;
      gc.beginPath();
      gc.arc(x - d * 0.3, y - d * 0.35, d * 0.3, 0, Math.PI * 2);
      gc.fill();
    }
    for (let k = 0; k < 5; k++) {
      // runs where beads slid down
      const x = r() * W,
        y = r() * H * 0.6,
        len = 30 + r() * 120;
      const g = gc.createLinearGradient(x, y, x, y + len);
      g.addColorStop(0, "rgba(255,200,185,.11)");
      g.addColorStop(1, "rgba(255,200,185,0)");
      gc.fillStyle = g;
      gc.fillRect(x, y, 1.2, len);
    }
    let g = gc.createLinearGradient(0, 0, W, H * 0.7);
    g.addColorStop(0, "rgba(255,220,210,0)");
    g.addColorStop(0.32, "rgba(255,220,210,.045)");
    g.addColorStop(0.36, "rgba(255,220,210,0)");
    g.addColorStop(1, "rgba(255,220,210,0)");
    gc.fillStyle = g;
    gc.fillRect(0, 0, W, H);
    g = gc.createRadialGradient(
      W / 2,
      H * 0.55,
      Math.min(W, H) * 0.3,
      W / 2,
      H / 2,
      Math.hypot(W, H) * 0.6,
    );
    g.addColorStop(0, "rgba(4,2,6,0)");
    g.addColorStop(1, "rgba(4,2,6,.78)");
    gc.fillStyle = g;
    gc.fillRect(0, 0, W, H);
  }
  // each frame, between the pods and the glass: the harvester riding the sweep, the claw at the cursor, and the
  // world's lights (a Sentinel dims them, the harvest flares then drains them, an EMP cuts them)
  function podOver(c, st) {
    const { W, gut, cell, cols, rows, TOP, row, refreshing, ptr } = st,
      lvl = FIELDS.level * FIELDS.lamp;
    if (lvl < 0.999) {
      c.fillStyle = `rgba(4,2,7,${Math.min(0.92, (1 - lvl) * 0.95).toFixed(3)})`;
      c.fillRect(gut, TOP, cols * cell, rows * cell);
    } else if (lvl > 1.001) {
      c.globalCompositeOperation = "lighter";
      c.fillStyle = `rgba(255,70,40,${Math.min(0.35, (lvl - 1) * 0.3).toFixed(3)})`;
      c.fillRect(gut, TOP, cols * cell, rows * cell);
      c.globalCompositeOperation = "source-over";
    }
    if (refreshing && !reduce) {
      const y = TOP + row * cell;
      c.fillStyle = "#0B0810";
      c.fillRect(gut - 4, y - 7, W - gut + 4, 6); // the harvester's carriage
      c.fillStyle = "rgba(160,140,190,.22)";
      c.fillRect(gut - 4, y - 7, W - gut + 4, 1);
      for (let x = gut + 4; x < W - 4; x += 18) {
        c.fillStyle = "#0B0810";
        c.fillRect(x, y - 2, 3, 4);
        c.fillStyle = "rgba(255,120,80,.9)";
        c.fillRect(x + 1, y + 1, 1, 1.5);
      }
    }
    if (!ptr) return;
    const x = ptr.x,
      y = ptr.y;
    if (x < gut || x > W || y < TOP || y > TOP + rows * cell) return;
    // the claw: a cable from above, a collar, three hooked fingers closing round the cell under it
    c.strokeStyle = "#06040A";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x + 6, 0);
    c.quadraticCurveTo(x + 10, (y - 18) / 2, x, y - 18);
    c.stroke();
    c.strokeStyle = "rgba(150,130,180,.25)";
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(x + 5, 0);
    c.quadraticCurveTo(x + 9, (y - 18) / 2, x - 1, y - 18);
    c.stroke();
    c.fillStyle = "#0D0A14";
    c.beginPath();
    c.ellipse(x, y - 15, 6, 4.5, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "rgba(255,80,50,.95)";
    c.beginPath();
    c.arc(x, y - 15, 1.4, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = "#120E1A";
    c.lineWidth = 2.2;
    c.lineCap = "round";
    [-1, 0, 1].forEach((k) => {
      c.beginPath();
      c.moveTo(x + k * 3, y - 12);
      c.quadraticCurveTo(x + k * 11, y - 4, x + k * 5, y + 6);
      c.stroke();
    });
    c.strokeStyle = "rgba(190,170,220,.3)";
    c.lineWidth = 0.7;
    [-1, 1].forEach((k) => {
      c.beginPath();
      c.moveTo(x + k * 3, y - 12);
      c.quadraticCurveTo(x + k * 11, y - 5, x + k * 5.4, y + 5);
      c.stroke();
    });
    c.lineCap = "butt";
  }
  SKIN.dram = {
    cells: pods,
    glass: podGlass,
    over: podOver,
    blend: "lighter",
    levels: 12,
    fps: 30,
    ink: {
      addr: "rgba(255,128,96,.42)",
      hi: "#FFE4DA",
      rule: "rgba(255,90,60,.16)",
      cross: "rgba(255,80,50,.05)",
      sweep: "255,92,56",
      line: "#FFB39A",
    },
    labels: {
      refreshing: "harvesting",
      leaking: "fading",
      idle: "waiting for the harvest",
      ref: "HARVEST row",
      wr: "CLAW row",
    },
  };

  /* ---------- latency: power draw. Four pods filling with energy, and the draw as an energy waveform ---------- */
  SKIN.gauges = {
    colors: ["#C24A3A", "#E0322A", "#FF5A2E", "#FFC7B4"],
    make(name, col, i) {
      const el = document.createElement("div");
      el.className = "gauge fl-meter";
      let ticks = "";
      for (let k = 0; k <= 10; k++) {
        const y = 84 - k * 7.2;
        ticks += `<line x1="${k % 5 ? 33 : 31}" y1="${f1(y)}" x2="36" y2="${f1(y)}"/>`;
      }
      el.innerHTML = `<svg viewBox="0 0 40 96" aria-hidden="true"><defs><clipPath id="flm${i}"><rect x="7" y="8" width="20" height="80" rx="10"/></clipPath>
          <linearGradient id="flmg${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}"/><stop offset=".5" stop-color="#B42A20"/><stop offset="1" stop-color="#4A0D12"/></linearGradient></defs>
        <rect x="5" y="6" width="24" height="84" rx="12" fill="#07050B" stroke="#000" stroke-width="1.4"/>
        <g clip-path="url(#flm${i})"><rect x="7" y="8" width="20" height="80" fill="#12080E"/>
          <g class="fl-lvl"><rect x="7" y="8" width="20" height="80" fill="url(#flmg${i})"/><rect x="7" y="8" width="20" height="1.6" fill="#FFE2D6" opacity=".85"/></g>
          <path d="M12 46c-2-4 1-8 5-8s6 3 5 7c3 2 4 6 3 11-1 4-4 6-7 6-4 0-7-3-7-7 0-4 1-7 1-9z" fill="#000" opacity=".38"/>
          <rect x="9" y="10" width="3" height="70" rx="1.5" fill="#fff" opacity=".1"/></g>
        <rect x="5.5" y="6.5" width="23" height="83" rx="11.5" fill="none" stroke="rgba(255,190,170,.18)"/>
        <g stroke="rgba(255,160,130,.45)" stroke-width=".8">${ticks}</g>
        <rect x="11" y="1" width="12" height="5" rx="1" fill="#1A1422"/><rect x="15.5" y="-6" width="3" height="7" fill="#0A070E"/>
      </svg><span class="fl-mn">${name}</span><b>…</b>`;
      return el;
    },
    set(el, v, mx, text) {
      el.querySelector("b").textContent = text;
      const q = Math.max(0.03, Math.min(1, v / mx));
      el.querySelector(".fl-lvl").style.transform =
        `translateY(${f1((1 - q) * 80)}px)`;
      el.classList.toggle("hot", q > 0.8);
    },
  };
  // the draw over the last frames as an energy waveform: a carrier oscillating inside an envelope as tall as each frame
  SKIN.spark = (c, w, h, st) => {
    const { recent, p95, p99, mx, total } = st,
      mid = h / 2,
      pen = w - 6,
      bw = pen / 120;
    c.strokeStyle = "rgba(255,120,90,.08)";
    c.lineWidth = 0.6;
    c.beginPath();
    for (let x = pen - ((total * bw) % 14); x > 0; x -= 14) {
      c.moveTo(x, 0);
      c.lineTo(x, h);
    }
    c.moveTo(0, mid);
    c.lineTo(w, mid);
    c.stroke();
    if (!recent.length) return;
    const amp = (v) => Math.max(0.06, Math.min(1, v / mx)) * (h / 2 - 3),
      xOf = (i) => pen - (recent.length - 1 - i) * bw;
    if (st.count) {
      const a = amp(p95);
      c.setLineDash([2, 3]);
      c.strokeStyle = "rgba(255,200,180,.32)";
      c.lineWidth = 0.8;
      c.beginPath();
      c.moveTo(0, mid - a);
      c.lineTo(w, mid - a);
      c.moveTo(0, mid + a);
      c.lineTo(w, mid + a);
      c.stroke();
      c.setLineDash([]);
    }
    // the envelope
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(224,50,42,.05)");
    g.addColorStop(0.5, "rgba(255,90,46,.32)");
    g.addColorStop(1, "rgba(224,50,42,.05)");
    c.fillStyle = g;
    c.beginPath();
    recent.forEach((v, i) => {
      const x = xOf(i),
        a = amp(v);
      if (i) c.lineTo(x, mid - a);
      else c.moveTo(x, mid - a);
    });
    for (let i = recent.length - 1; i >= 0; i--)
      c.lineTo(xOf(i), mid + amp(recent[i]));
    c.closePath();
    c.fill();
    // the carrier
    c.strokeStyle = "#FF7A52";
    c.lineWidth = 1.2;
    c.shadowColor = "rgba(255,70,40,.9)";
    c.shadowBlur = 6;
    c.beginPath();
    recent.forEach((v, i) => {
      const x = xOf(i),
        y = mid + Math.sin((total - recent.length + i) * 1.3) * amp(v);
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    });
    c.stroke();
    c.shadowBlur = 0;
    c.fillStyle = "#FFE0D4";
    recent.forEach((v, i) => {
      if (v >= p99) {
        c.beginPath();
        c.arc(xOf(i), mid - amp(v), 1.4, 0, Math.PI * 2);
        c.fill();
      }
    });
    c.fillStyle = "#FFF1EA";
    c.shadowColor = "#FF6A40";
    c.shadowBlur = 8;
    c.beginPath();
    c.arc(
      pen,
      mid + Math.sin(total * 1.3) * amp(recent[recent.length - 1]),
      1.8,
      0,
      Math.PI * 2,
    );
    c.fill();
    c.shadowBlur = 0;
  };

  /* ---------- projects: pods set into the tower wall, the photo behind curved red-lit glass ---------- */
  SKIN.card = (p) => {
    const big = p.cls === "a",
      src = `https://picsum.photos/seed/${encodeURIComponent(p.seed)}/${big ? 900 : 800}/${big ? 1000 : 520}`;
    return `<img src="${src}" alt="" loading="lazy" crossorigin="anonymous"><i class="fl-occ" aria-hidden="true"></i><i class="fl-glass" aria-hidden="true"></i>`;
  };
  // the photo as the pod's fluid sees it: luminance through blood-maroon, ember and a hot core
  const RAMP = [
    [0, [6, 2, 9]],
    [0.3, [44, 8, 16]],
    [0.58, [140, 30, 28]],
    [0.8, [228, 92, 60]],
    [1, [255, 214, 196]],
  ];
  const lut = (() => {
    const t = new Uint8ClampedArray(256 * 3);
    for (let v = 0; v < 256; v++) {
      const x = v / 255;
      let k = 0;
      while (k < RAMP.length - 2 && x > RAMP[k + 1][0]) k++;
      const [a, ca] = RAMP[k],
        [b, cb] = RAMP[k + 1],
        u = Math.min(1, Math.max(0, (x - a) / (b - a)));
      for (let c = 0; c < 3; c++) t[v * 3 + c] = ca[c] + (cb[c] - ca[c]) * u;
    }
    return t;
  })();
  SKIN.photo = (img) => {
    if (img.dataset.fl) return;
    try {
      const w = Math.min(900, img.naturalWidth),
        h = Math.round((img.naturalHeight * w) / img.naturalWidth);
      const cv = document.createElement("canvas");
      cv.width = w;
      cv.height = h;
      const c = cv.getContext("2d", { willReadFrequently: true });
      c.drawImage(img, 0, 0, w, h);
      const d = c.getImageData(0, 0, w, h),
        px = d.data;
      for (let i = 0; i < px.length; i += 4) {
        let v = (px[i] * 0.3 + px[i + 1] * 0.55 + px[i + 2] * 0.15) / 255;
        v = Math.min(1, Math.max(0, (v - 0.08) * 1.18)) ** 1.15;
        const k = ((v * 255) | 0) * 3;
        px[i] = lut[k];
        px[i + 1] = lut[k + 1];
        px[i + 2] = lut[k + 2];
      }
      c.putImageData(d, 0, 0);
      img.dataset.fl = "1";
      img.src = cv.toDataURL("image/jpeg", 0.86);
    } catch {
      img.dataset.fl = "css";
    } // a tainted photo keeps the CSS treatment
  };

  /* ---------- skills: the tower in cross-section. Fog fills it instead of water ---------- */
  const podSym = `<symbol id="flPod" viewBox="-10 -14 20 28"><ellipse rx="9" ry="13" fill="url(#flPodG)"/><path d="M-1.5-9.5c-2.6 0-3.6 2.4-3 4.4-2.3 1.6-3.2 5-1.8 8.2 1.6 3.4 5.7 4.2 8 1.8 1.9-2 1.5-5.4-.2-7.2.9-1.8.3-4.6-1.6-5.6-.4-.9-.8-1.6-1.4-1.6z" fill="#1A0306" opacity=".62"/><ellipse rx="9" ry="13" fill="none" stroke="rgba(255,210,195,.28)" stroke-width=".7"/><path d="M-6.5-6A9 13 0 0 1 0-12.6" fill="none" stroke="rgba(255,236,228,.45)" stroke-width=".8"/></symbol>`;
  const podGrad =
    '<radialGradient id="flPodG" cx=".5" cy=".7" r=".7"><stop offset="0" stop-color="#FFB08C"/><stop offset=".35" stop-color="#E8462C"/><stop offset=".8" stop-color="#7A1416"/><stop offset="1" stop-color="#2A0508"/></radialGradient>';
  function cistern({ L1, L3, w1 }) {
    const r = seeded(303);
    const BASIN = [
      [150, 150],
      [850, 150],
      [850, 392],
      [690, 392],
      [690, 505],
      [600, 505],
      [600, 700],
      [410, 700],
      [410, 505],
      [320, 505],
      [320, 392],
      [150, 392],
    ];
    const cavity = "M" + BASIN.map((p) => p.join(" ")).join("L") + "Z";
    // pods sunk in the walls of the tower, cut away: rows of them on both sides at every ring
    let wall = "";
    const pod = (x, y, s, dead) =>
      `<use href="#flPod" x="${f1(x - 10 * s)}" y="${f1(y - 14 * s)}" width="${f1(20 * s)}" height="${f1(28 * s)}"${dead ? ' class="dead"' : ""}/>`;
    const rows = [
      [160, 380, 22, 34, 1.05],
      [400, 494, 22, 30, 0.9],
      [512, 690, 26, 34, 0.9],
    ];
    const spans = [
      [
        [16, 140],
        [860, 984],
      ],
      [
        [16, 312],
        [698, 984],
      ],
      [
        [16, 402],
        [608, 984],
      ],
    ];
    rows.forEach(([y0, y1, gx, gy, s], k) =>
      spans[k].forEach(([x0, x1]) => {
        for (let y = y0 + gy / 2; y < y1; y += gy)
          for (let x = x0 + gx / 2; x < x1; x += gx) {
            if (r() < 0.1) continue;
            wall += pod(x + (r() - 0.5) * 2, y, s * 0.78, r() < 0.16);
          }
      }),
    );
    // the crown: the intake where every lookup comes in, under the storm
    let ribs = "";
    for (let x = 30; x < 1000; x += 46)
      ribs += `<path d="M${x} 82V150" stroke="#000" stroke-width="5" opacity=".55"/><path d="M${x + 2.5} 82V150" stroke="rgba(150,130,190,.12)" stroke-width="1"/>`;
    let grate = "";
    for (let x = 432; x < 580; x += 11)
      grate += `<rect x="${x}" y="0" width="5" height="22" fill="#14101C"/>`;
    // the hangers: feed cables from the crown down to each rack of the upper ring
    let hang = "";
    L1.blocks.forEach((_, b) =>
      [0.28, 0.72].forEach((f) => {
        const x = L1.x0 + b * w1 + w1 * f,
          s = (r() - 0.5) * 14;
        hang += `<path class="fl-hose" d="M${f1(x)} 80C${f1(x + s)} 120 ${f1(x - s)} 160 ${f1(x)} ${L1.y0}"/>`;
      }),
    );
    // the core: chained feeds hanging from the buckets, and the trunk coming in from below
    let core = "";
    L3.buckets.forEach((ch, b) => {
      if (!ch.length) return;
      const x = L3.xs[b],
        y1 = L3.chainY + ch.length * L3.gap - 16;
      core += `<path class="fl-hose thick" d="M${x} ${L3.y + 13}V${y1}"/><path class="fl-pulse" d="M${x} ${y1}V${L3.y + 13}" style="animation-delay:-${(b * 0.9).toFixed(1)}s"/>`;
    });
    for (let k = 0; k < 7; k++) {
      const x = 425 + k * 26;
      core += `<path class="fl-hose thick" d="M${x} 720C${x + (k - 3) * 6} 712 ${x} 706 ${x} 700"/>`;
    }
    const fogImg = (y, h, o) =>
      `<image href="${DIR}fog.webp" x="150" y="${y}" width="700" height="${h}" preserveAspectRatio="none" opacity="${o}"/>`;
    return `<svg viewBox="0 0 1000 720" preserveAspectRatio="none" aria-hidden="true"><defs>${podGrad}${podSym}
        <pattern id="flMet" patternUnits="userSpaceOnUse" width="384" height="384"><image href="${DIR}metal.webp" width="384" height="384"/></pattern>
        <linearGradient id="flCav" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0A0608"/><stop offset=".5" stop-color="#110B0E"/><stop offset="1" stop-color="#1E1014"/></linearGradient>
        <linearGradient id="flFogV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5C6678" stop-opacity="0"/><stop offset=".35" stop-color="#5C6678" stop-opacity=".12"/><stop offset="1" stop-color="#6A7486" stop-opacity=".3"/></linearGradient>
        <radialGradient id="flCoreG" cx=".5" cy="1" r=".8"><stop offset="0" stop-color="#FF5A2E" stop-opacity=".7"/><stop offset=".5" stop-color="#E0322A" stop-opacity=".12"/><stop offset="1" stop-color="#E0322A" stop-opacity="0"/></radialGradient>
        <radialGradient id="flIntake"><stop offset="0" stop-color="#FFB49A" stop-opacity=".5"/><stop offset="1" stop-color="#E0322A" stop-opacity="0"/></radialGradient>
        <clipPath id="flCavClip"><path d="${cavity}"/></clipPath></defs>
      <rect width="1000" height="720" fill="#08060D"/><rect width="1000" height="720" fill="url(#flMet)"/><rect width="1000" height="720" fill="#05040A" opacity=".45"/>
      <g class="fl-wallpods">${wall}</g>
      <path d="M0 150H1000V720H0Z${cavity}" fill-rule="evenodd" fill="#05040A" opacity=".38"/>
      <path d="${cavity}" fill="url(#flCav)"/>
      <g clip-path="url(#flCavClip)">
        <rect x="380" y="430" width="250" height="290" fill="url(#flCoreG)"/>
        <rect x="150" y="150" width="700" height="570" fill="url(#flFogV)"/>
        ${fogImg(250, 160, 0.3)}${fogImg(430, 110, 0.4)}${fogImg(560, 170, 0.55)}
      </g>
      <path d="${cavity}" fill="none" stroke="#000" stroke-width="6"/><path d="${cavity}" fill="none" stroke="rgba(255,120,90,.16)" stroke-width="1.2"/>
      <path d="M150 392H320M690 392H850M320 505H410M600 505H690" stroke="rgba(255,130,100,.24)" stroke-width="1.4" stroke-dasharray="3 5"/>
      <rect x="0" y="62" width="1000" height="20" fill="url(#flMet)"/><rect x="0" y="62" width="1000" height="20" fill="#06040A" opacity=".5"/>
      <path d="M0 62.6H1000" stroke="rgba(170,150,210,.22)"/><path d="M0 81.4H1000" stroke="#000" stroke-width="1.6"/>
      <g opacity=".9">${ribs}</g>
      <ellipse cx="505" cy="14" rx="130" ry="44" fill="url(#flIntake)"/><rect x="424" y="0" width="162" height="22" fill="#030206"/>${grate}
      <g>${hang}</g><g>${core}</g>
      <text x="24" y="136" font-family="'Share Tech Mono', monospace" font-size="13" letter-spacing="1.5" fill="rgba(255,190,170,.5)">CROWN · YOUR LOOKUP STARTS HERE</text>
      <text x="24" y="712" font-family="'Share Tech Mono', monospace" font-size="11" letter-spacing="1.5" fill="rgba(255,190,170,.32)">FEED TRUNK · TOWER 07</text>
    </svg>`;
  }
  SKIN.cistern = cistern;
  SKIN.levels = {
    l1: ["Ring 1", "upper ring · 5 racks × 4 pods"],
    l2: ["Ring 2", "two choices · the emptier rack"],
    l3: ["Core", "chained feeds · rare"],
  };

  /* ---------- experience: one feed cable, each record a pod sealed onto it; the checkpoint is the manifest ---------- */
  SKIN.wal = {
    sync: "sealed",
    lsn: (n) => "LSN " + String(n).padStart(4, "0"),
    ckpt: "MANIFEST",
    title: (n) =>
      `${n} pods sealed onto the feed. The rest of the manifest is on LinkedIn.`,
    d: "Three published papers are filed in it too:",
    more: "Read the full manifest",
  };

  /* ---------- writing: the Machine City from above. Towers linked by cables; the search hops tower to tower ---------- */
  function city() {
    const C = (window.SITE && window.SITE.content) || window.PORTFOLIO,
      N = C.writing.nodes,
      r = seeded(101);
    let blocks = "",
      trench = "",
      towers = "",
      lights = "";
    for (let k = 0; k < 70; k++) {
      // the city's plates: dark slabs with lit seams
      const x = r() * 1000,
        y = r() * 656,
        w = 30 + r() * 120,
        h = 20 + r() * 90;
      blocks += `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="rgba(${(14 + r() * 16) | 0},${(6 + r() * 8) | 0},${(8 + r() * 10) | 0},.85)" stroke="rgba(255,90,60,${(0.03 + r() * 0.06).toFixed(2)})" stroke-width=".8"/>`;
    }
    for (let k = 0; k < 9; k++) {
      const y = 30 + k * 76 + r() * 20;
      trench += `<path d="M0 ${f1(y)}C300 ${f1(y + (r() - 0.5) * 60)} 700 ${f1(y + (r() - 0.5) * 60)} 1000 ${f1(y + (r() - 0.5) * 40)}" stroke="#020104" stroke-width="${f1(3 + r() * 5)}" fill="none" opacity=".8"/>`;
    }
    for (let k = 0; k < 260; k++)
      lights += `<circle cx="${f1(r() * 1000)}" cy="${f1(r() * 656)}" r="${f1(0.5 + r() * 1.1)}" fill="rgba(255,${(80 + r() * 60) | 0},50,${(0.15 + r() * 0.4).toFixed(2)})"/>`;
    N.forEach((n) => {
      // each node is a tower seen from above: its rings, its pods around the rim, a dark core
      let rimPods = "";
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        rimPods += `<circle cx="${f1(n.x + Math.cos(a) * 24)}" cy="${f1(n.y + Math.sin(a) * 24 * 0.82)}" r="2.1" fill="rgba(255,96,56,${(0.25 + r() * 0.5).toFixed(2)})"/>`;
      }
      towers += `<g class="fl-twr"><ellipse cx="${n.x}" cy="${n.y}" rx="40" ry="33" fill="url(#flTwrGlow)"/><ellipse cx="${n.x}" cy="${n.y}" rx="30" ry="25" fill="#0D0A14" stroke="#000" stroke-width="2"/>${rimPods}<ellipse cx="${n.x}" cy="${n.y}" rx="17" ry="14" fill="#07050B" stroke="rgba(170,150,210,.18)"/><ellipse cx="${n.x}" cy="${n.y}" rx="9" ry="7.5" fill="#040306" stroke="rgba(255,120,90,.2)"/></g>`;
    });
    return `<defs><radialGradient id="flCityG" cx=".5" cy=".55" r=".7"><stop offset="0" stop-color="#E0322A" stop-opacity=".22"/><stop offset="1" stop-color="#E0322A" stop-opacity="0"/></radialGradient>
        <radialGradient id="flTwrGlow"><stop offset="0" stop-color="#E0322A" stop-opacity=".28"/><stop offset="1" stop-color="#E0322A" stop-opacity="0"/></radialGradient>
        <pattern id="flMetA" patternUnits="userSpaceOnUse" width="300" height="300"><image href="${DIR}metal.webp" width="300" height="300"/></pattern></defs>
      <rect width="1000" height="656" fill="#080305"/><rect width="1000" height="656" fill="url(#flMetA)" opacity=".55"/><rect width="1000" height="656" fill="url(#flCityG)"/>${blocks}${trench}${lights}
      <image href="${DIR}fog.webp" x="-100" y="380" width="1200" height="300" preserveAspectRatio="none" opacity=".32"/>
      <image href="${DIR}fog.webp" x="-100" y="-60" width="1200" height="220" preserveAspectRatio="none" opacity=".2" transform="scale(1,-1) translate(0,-100)"/>
      ${towers}`;
  }
  SKIN.ann = {
    // cables lie between the towers with a little slack
    curve: (a, b) => {
      const mx = (a.x + b.x) / 2,
        my = (a.y + b.y) / 2,
        dx = b.x - a.x,
        dy = b.y - a.y;
      return `M${a.x} ${a.y}Q${f1(mx - dy * 0.07)} ${f1(my + dx * 0.07 + 6)} ${b.x} ${b.y}`;
    },
    get backdrop() {
      try {
        return city();
      } catch {
        return "";
      }
    },
  };

  /* ---------- contact: Unplug. The socket at the back of the neck, a feed cable seated in it ---------- */
  SKIN.phone = (btn) => {
    btn.setAttribute("aria-label", "Pull the cable out");
    btn.innerHTML = `<svg viewBox="0 0 170 210" aria-hidden="true"><defs>
        <radialGradient id="flSkin" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#3A2A30"/><stop offset=".6" stop-color="#1A1016"/><stop offset="1" stop-color="#08050A"/></radialGradient>
        <linearGradient id="flRim" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#FF5A2E" stop-opacity=".75"/><stop offset=".25" stop-color="#E0322A" stop-opacity="0"/></linearGradient>
        <linearGradient id="flHose" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#030205"/><stop offset=".4" stop-color="#2A2236"/><stop offset=".55" stop-color="#0E0A14"/><stop offset="1" stop-color="#020103"/></linearGradient>
        <linearGradient id="flSteel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2A2530"/><stop offset=".45" stop-color="#B9AFC2"/><stop offset=".6" stop-color="#4A4252"/><stop offset="1" stop-color="#16121A"/></linearGradient>
        <radialGradient id="flPort"><stop offset="0" stop-color="#FFD2BF"/><stop offset=".35" stop-color="#FF5A2E"/><stop offset="1" stop-color="#4A0D12"/></radialGradient></defs>
      <g class="fl-head">
        <path d="M58 6C30 10 16 36 20 66c3 22 16 36 26 44l2 26c0 10-6 22-14 32-10 12-30 20-30 42h166c0-22-18-30-28-42-8-10-12-22-12-34l2-24c12-10 22-26 22-48 0-34-24-58-56-58-4 0-14 1-20 2z" fill="url(#flSkin)"/>
        <path d="M58 6C30 10 16 36 20 66c3 22 16 36 26 44l2 26c0 10-6 22-14 32-10 12-30 20-30 42h166c0-22-18-30-28-42-8-10-12-22-12-34l2-24c12-10 22-26 22-48 0-34-24-58-56-58-4 0-14 1-20 2z" fill="url(#flRim)"/>
        <path d="M30 40c10-22 40-30 66-24" fill="none" stroke="#000" stroke-width="10" opacity=".35"/>
        <path d="M70 118c4 6 22 6 28 0M68 128c6 5 26 5 32 0" fill="none" stroke="#000" stroke-width="1.4" opacity=".55"/>
        <path d="M84 150v40" stroke="#000" stroke-width="2" opacity=".35"/>
      </g>
      <g class="fl-socket"><circle cx="84" cy="104" r="13" fill="#0A070C" stroke="#000" stroke-width="2"/><circle cx="84" cy="104" r="11" fill="none" stroke="url(#flSteel)" stroke-width="3"/>
        <circle class="fl-port" cx="84" cy="104" r="6" fill="url(#flPort)"/><g stroke="#000" stroke-width="1"><path d="M84 92v4M84 112v4M72 104h4M92 104h4"/></g></g>
      <g class="fl-plug">
        <path class="fl-cord" d="M84 104C86 140 120 150 132 176S150 214 156 230" fill="none" stroke="url(#flHose)" stroke-width="15" stroke-linecap="round"/>
        <path d="M84 104C86 140 120 150 132 176S150 214 156 230" fill="none" stroke="#000" stroke-width="15" stroke-dasharray="1.6 5" opacity=".7" stroke-linecap="butt"/>
        <path class="fl-flow" d="M156 230S138 200 132 176 86 140 84 104" fill="none" stroke="#FF6A40" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="6 46"/>
        <rect x="74" y="94" width="20" height="22" rx="4" fill="url(#flSteel)" stroke="#000" stroke-width="1.5"/>
        <rect x="77" y="98" width="14" height="3" fill="#000" opacity=".5"/><rect x="77" y="106" width="14" height="3" fill="#000" opacity=".5"/>
      </g>
      <g class="waves"><circle cx="84" cy="104" r="20"/><circle cx="84" cy="104" r="30"/><circle cx="84" cy="104" r="40"/></g>
    </svg>`;
  };

  /* ---------- chips: pod capsules, an occupant curled inside, the die's wiring redrawn as veins ---------- */
  function veins(name) {
    const r = seeded(hash(name)),
      W = 52,
      H = 48;
    let out = "";
    // an umbilical line from the top of the pod down into the occupant, branching as it goes
    const branch = (x, y, a, len, w, depth) => {
      let d = `M${f1(x)} ${f1(y)}`,
        cx = x,
        cy = y;
      for (let s = 0; s < 3; s++) {
        const nx = cx + (Math.cos(a) * len) / 3 + (r() - 0.5) * 3,
          ny = cy + (Math.sin(a) * len) / 3 + (r() - 0.5) * 2;
        d += `Q${f1((cx + nx) / 2 + (r() - 0.5) * 4)} ${f1((cy + ny) / 2)} ${f1(nx)} ${f1(ny)}`;
        cx = nx;
        cy = ny;
        a += (r() - 0.5) * 0.7;
      }
      out += `<path class="w" d="${d}" style="stroke-width:${f1(w)}"/><path class="cur" d="${d}" pathLength="50" style="animation-delay:-${(r() * 0.8).toFixed(2)}s"/>`;
      if (depth > 0)
        for (let k = 0; k < 2; k++)
          branch(
            cx,
            cy,
            a + (k ? 0.7 : -0.7) + (r() - 0.5) * 0.4,
            len * 0.55,
            w * 0.6,
            depth - 1,
          );
    };
    branch(
      W / 2 + (r() - 0.5) * 4,
      0,
      Math.PI / 2 + (r() - 0.5) * 0.3,
      20,
      1.1,
      2,
    );
    branch(
      r() < 0.5 ? 2 : W - 2,
      H * (0.3 + r() * 0.4),
      r() < 0.5 ? 0.3 : Math.PI - 0.3,
      18,
      0.7,
      1,
    );
    return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${out}</svg>`;
  }
  function podChips() {
    document
      .querySelectorAll("main > section[data-chip] > .chip")
      .forEach((chip) => {
        const die = chip.querySelector(".die"),
          sec = chip.closest("section");
        if (!die || die.dataset.fl) return;
        die.dataset.fl = "1";
        const svg = die.querySelector("svg");
        if (svg) svg.outerHTML = veins(sec.dataset.chip);
        die.insertAdjacentHTML(
          "afterbegin",
          '<i class="fl-occupant" aria-hidden="true"></i>',
        );
        chip
          .querySelector(".pkg")
          .insertAdjacentHTML(
            "beforeend",
            '<i class="fl-cap" aria-hidden="true"></i>',
          );
      });
  }

  /* ---------- after the page is built ---------- */
  SKIN.built = (SITE) => {
    // the bus reads each section's depth for the packet's label: here, which ring of the tower you're on
    document.querySelectorAll("main > section[data-chip]").forEach((s) => {
      if (RINGS[s.id]) s.dataset.depth = RINGS[s.id];
    });
    try {
      podChips();
    } catch (e) {
      console.error("fields: chips", e);
    }
    const two = (n) => String(n).padStart(2, "0");
    SITE.callLine = (s) =>
      `Unplugged ${two((s / 60) | 0)}:${two(s % 60)}. You're awake. Say hi below.`;
    // contact.js puts the ringing words back when the cable goes back in; here, it's the feed reattaching
    const phone = document.getElementById("phone"),
      callId = document.getElementById("callId");
    if (phone)
      phone.addEventListener("click", () => {
        const out = phone.classList.contains("answered");
        phone.setAttribute(
          "aria-label",
          out ? "Plug the cable back in" : "Pull the cable out",
        );
        if (!out && callId)
          callId.querySelector("span").textContent = "Feed attached";
      });
  };

  /* ---------- once the page and the Matrix layer are up: the world itself, and its effects ---------- */
  let worldP = null,
    fxP = null;
  const world = () => (worldP ??= import("./fields/world.js"));
  const fx = () => (fxP ??= import("./fields/fx.js"));
  SKIN.mount = function mount() {
    if (window.top !== window) return; // the intro reads this page in a hidden frame
    world()
      .then((m) => m.mount(SKIN))
      .catch((e) => console.error("fields: world", e));
    fx()
      .then((m) => m.install(SKIN))
      .catch((e) => console.error("fields: fx", e));
  };
  // the world's own events, scheduled by the Matrix layer one at a time
  const ev = (name) => async (api) => {
    try {
      const m = await fx();
      await m[name](api);
    } catch (e) {
      console.error("fields: " + name, e);
    }
  };
  SKIN.events = [
    { name: "lightning", every: [24, 46], run: ev("lightning") },
    { name: "sentinel-sweep", every: [16, 32], run: ev("sweep") },
    { name: "harvest", every: [120, 220], run: ev("harvest") },
  ];
})();
