/* THE LAST CITY: the last human city, deep underground. One cold light in a warm, dark world: a blue-white shaft
   falls from the dome into the core (the page's bus); everything else is gunmetal, brass, sepia haze and small
   sodium lamps. The blue-white is only ever power: the shaft, the signals it sends down the catwalks, a DRAM
   refresh, the elevator car that rides it (your scroll position). Rust red is danger. It's the real world, so no
   green code leaks in here: what code there is shows on amber phosphor.
   This script runs before the page is built and leaves the build-time hooks in window.SKIN (see
   docs/superpowers/specs/theme-contract.md). Everything that happens after the page is built lives in modules:
     lastcity/mount.js   the dressing (lamps, level beams, the dome, the core), dust and embers, the lights
     lastcity/fx.js      the Matrix effects as the real world has them (brownouts, cracks, tremors, a sparking loop)
     lastcity/gate.js    arriving and leaving through the dock gate
     lastcity/alarm.js   the siege alarm (SKIN.alarm)
     lastcity/siege.js   after root: the alarm, then the siege (main/events/siege/game.js), until it's won
   lastcity.css is the whole look. Textures in lastcity/ are CC0 photo textures (ambientCG, Poly Haven), relit and
   recoloured warm; the walls behind each section are rendered from a small 3D scene (see lastcity/README.md). */
(() => {
  const SKIN = (window.SKIN = window.SKIN || {});
  const mod = (name) => import("./lastcity/" + name + ".js");
  SKIN.id = "lastcity";
  SKIN.sound = {
    bed: "amb_lastcity",
    vol: 0.4,
    enter: "gate",
    music: "oracle_cookies",
  }; // (the city's machines; arriving, the dock gate; the score's Oracle Cookies: page/sound.js)

  /* ---------- copy ---------- */
  SKIN.copy = {
    "#skills h2": "Skills, stored <em>three levels down.</em>",
    "#skills .lede":
      "Every key hashes to one block on the dock, the wide level at the top. If that block is full it gets two choices in the city below and takes the emptier bin. Only when both are full does it go all the way down, to the chains in the core.",
    "#iceRes p":
      "Every lookup starts at the dock and goes only as deep as it has to.",
  };
  SKIN.levels = {
    l1: ["The dock", "level 1 · 5 blocks × 4 slots"],
    l2: ["The city", "level 2 · two choices, emptier bin"],
    l3: ["The core", "level 3 · chained buckets, rare"],
  };
  SKIN.cisternBubbles = false;
  SKIN.wal = { sync: "logged · fsync ok", ckpt: "CHECKPOINT" };

  /* ---------- DRAM: a board of sodium indicator lamps; the refresh is the core's light ---------- */
  function bulbs(cell, dpr, L) {
    const S = cell * 2,
      s = Math.round(S * dpr),
      sh = document.createElement("canvas"),
      b = sh.getContext("2d"),
      r = cell * 0.36;
    sh.width = s * (L + 2);
    sh.height = s;
    b.scale(s / S, s / S);
    for (let l = 0; l < L + 2; l++) {
      const x = l * S + S / 2,
        y = S / 2;
      // the socket: a dark brass ring every cell has
      b.fillStyle = "rgba(0,0,0,.55)";
      b.beginPath();
      b.arc(x, y + 0.4, r + 1.1, 0, Math.PI * 2);
      b.fill();
      b.strokeStyle = "rgba(140,108,66,.35)";
      b.lineWidth = 0.7;
      b.beginPath();
      b.arc(x, y, r + 0.55, 0, Math.PI * 2);
      b.stroke();
      if (l < L) {
        const q = (l + 1) / L;
        let g = b.createRadialGradient(x, y, 0, x, y, S / 2); // the bloom in the air around it
        g.addColorStop(0, `rgba(255,170,70,${(0.5 * q).toFixed(3)})`);
        g.addColorStop(0.42, `rgba(230,120,30,${(0.16 * q).toFixed(3)})`);
        g.addColorStop(1, "rgba(200,90,20,0)");
        b.fillStyle = g;
        b.fillRect(l * S, 0, S, S);
        g = b.createRadialGradient(x - r * 0.25, y - r * 0.3, 0, x, y, r); // the glass, hot in the middle
        g.addColorStop(0, `rgba(255,246,226,${(0.35 + 0.65 * q).toFixed(3)})`);
        g.addColorStop(0.4, `rgba(255,196,110,${(0.3 + 0.7 * q).toFixed(3)})`);
        g.addColorStop(1, `rgba(190,96,26,${(0.35 + 0.6 * q).toFixed(3)})`);
        b.fillStyle = g;
        b.beginPath();
        b.arc(x, y, r, 0, Math.PI * 2);
        b.fill();
      } else if (l === L) {
        // a dead lamp: dark glass, the filament barely warm
        const g = b.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
        g.addColorStop(0, "rgba(150,96,50,.55)");
        g.addColorStop(1, "rgba(70,40,20,.5)");
        b.fillStyle = g;
        b.beginPath();
        b.arc(x, y, r, 0, Math.PI * 2);
        b.fill();
      } else {
        // an empty socket
        b.fillStyle = "rgba(120,96,64,.10)";
        b.beginPath();
        b.arc(x, y, r * 0.75, 0, Math.PI * 2);
        b.fill();
        b.fillStyle = "rgba(255,230,190,.08)";
        b.beginPath();
        b.arc(x - r * 0.3, y - r * 0.35, r * 0.25, 0, Math.PI * 2);
        b.fill();
      }
    }
    return { cv: sh, S, s };
  }
  // the board's cover: thick, scratched glass with dirt in the corners and one long reflection
  function coverGlass(gc, W, H) {
    const vg = gc.createRadialGradient(
      W / 2,
      H * 0.45,
      Math.min(W, H) * 0.3,
      W / 2,
      H / 2,
      Math.hypot(W, H) * 0.6,
    );
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(10,6,2,.72)");
    gc.fillStyle = vg;
    gc.fillRect(0, 0, W, H);
    const g = gc.createLinearGradient(0, 0, W, H * 0.6);
    g.addColorStop(0, "rgba(255,236,205,0)");
    g.addColorStop(0.34, "rgba(255,236,205,0)");
    g.addColorStop(0.4, "rgba(255,236,205,.045)");
    g.addColorStop(0.47, "rgba(255,236,205,0)");
    gc.fillStyle = g;
    gc.fillRect(0, 0, W, H);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 9; k++) {
      // smudges
      const x = rnd() * W,
        y = rnd() * H,
        r = 30 + rnd() * 90,
        s = gc.createRadialGradient(x, y, 0, x, y, r);
      s.addColorStop(
        0,
        `rgba(255,226,180,${(0.018 + rnd() * 0.02).toFixed(3)})`,
      );
      s.addColorStop(1, "rgba(255,226,180,0)");
      gc.fillStyle = s;
      gc.fillRect(x - r, y - r, r * 2, r * 2);
    }
    gc.strokeStyle = "rgba(255,232,196,.06)";
    gc.lineWidth = 0.6; // scratches
    for (let k = 0; k < 14; k++) {
      const x = rnd() * W,
        y = rnd() * H,
        a = rnd() * Math.PI,
        l = 20 + rnd() * 120;
      gc.beginPath();
      gc.moveTo(x, y);
      gc.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.3);
      gc.stroke();
    }
  }
  // while the refresh passes, each lamp in its row flares with the core's cold light
  function refreshFlare(c, st) {
    if (!st.refreshing) return;
    const y = st.row,
      cy = st.TOP + y * st.cell + st.cell / 2;
    c.globalCompositeOperation = "lighter";
    c.fillStyle = "rgba(205,226,255,.55)";
    for (let x = 0; x < st.cols; x++)
      if (st.bits[y * st.cols + x]) {
        c.beginPath();
        c.arc(
          st.gut + x * st.cell + st.cell / 2,
          cy,
          st.cell * 0.3,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
    c.globalCompositeOperation = "source-over";
  }
  SKIN.dram = {
    cells: bulbs,
    glass: coverGlass,
    over: refreshFlare,
    blend: "lighter",
    levels: 12,
    fps: 30,
    font: '700 {px}px "IBM Plex Sans Condensed", "IBM Plex Sans", system-ui, sans-serif',
    ink: {
      addr: "rgba(230,162,60,.5)",
      hi: "#FFE3B8",
      rule: "rgba(230,162,60,.16)",
      cross: "rgba(255,196,120,.07)",
      sweep: "205,226,255",
      line: "#EEF6FF",
    },
    labels: {
      refreshing: "core refresh",
      leaking: "draining",
      idle: "waiting for the core",
      ref: "REF row",
      wr: "WR row",
    },
  };

  /* ---------- latency: brass pressure gauges over a strip-chart recorder ---------- */
  const polar = (a, r) => [
    (50 + r * Math.sin((a * Math.PI) / 180)).toFixed(2),
    (50 - r * Math.cos((a * Math.PI) / 180)).toFixed(2),
  ];
  SKIN.gauges = {
    colors: ["#B39A5A", "#E6A23C", "#D2702C", "#B8402A"],
    make(name, col, i) {
      let ticks = "";
      for (let k = 0; k <= 24; k++) {
        const a = -120 + k * 10,
          major = k % 4 === 0,
          [x1, y1] = polar(a, major ? 31 : 34.5),
          [x2, y2] = polar(a, 38.5);
        ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#2A2016" stroke-width="${major ? 1.6 : 0.7}"/>`;
      }
      const [ax, ay] = polar(40, 36.5),
        [bx, by] = polar(120, 36.5);
      const el = document.createElement("div");
      el.className = "gauge";
      el.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><defs>
          <linearGradient id="lcBz${i}" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#D9B979"/><stop offset=".35" stop-color="#8A6A3A"/><stop offset=".7" stop-color="#4A3720"/><stop offset="1" stop-color="#1E160D"/></linearGradient>
          <radialGradient id="lcFc${i}" cx=".42" cy=".36" r=".72"><stop offset="0" stop-color="#E9DDBF"/><stop offset=".7" stop-color="#C7B48C"/><stop offset="1" stop-color="#8C7652"/></radialGradient></defs>
        <circle cx="50" cy="50" r="49" fill="url(#lcBz${i})"/><circle cx="50" cy="50" r="44.2" fill="#100C08"/><circle cx="50" cy="50" r="42.6" fill="url(#lcFc${i})"/>
        <g fill="#1E160D"><circle cx="50" cy="3.6" r="1.3"/><circle cx="50" cy="96.4" r="1.3"/><circle cx="3.6" cy="50" r="1.3"/><circle cx="96.4" cy="50" r="1.3"/></g>
        <path d="M${ax} ${ay}A36.5 36.5 0 0 1 ${bx} ${by}" fill="none" stroke="${col}" stroke-width="4.2"/>${ticks}
        <text class="gu" x="50" y="33">MS</text><text class="gl" x="50" y="72" fill="#2A2016">${name}</text>
        <g class="needle" style="transform:rotate(-120deg)"><path d="M50 58L48.3 50L50 14L51.7 50Z" fill="#17110B"/><path d="M50 14L51.1 24L48.9 24Z" fill="${col}"/></g>
        <circle cx="50" cy="50" r="4.8" fill="url(#lcBz${i})"/><circle cx="50" cy="50" r="1.5" fill="#1E160D"/>
        <path d="M17 38A35 35 0 0 1 64 15A39 39 0 0 0 17 38Z" fill="#FFF6E4" opacity=".22"/>
        <path d="M70 80A34 34 0 0 1 38 84" fill="none" stroke="rgba(60,40,20,.25)" stroke-width="6"/>
      </svg><b>…</b>`;
      return el;
    },
    set(el, v, mx, text) {
      el.querySelector("b").textContent = text;
      el.querySelector(".needle").style.transform =
        `rotate(${(-120 + 240 * Math.min(1, v / mx)).toFixed(1)}deg)`;
    },
  };
  // a strip-chart recorder: aged paper scrolling under an ink pen, a rust line at p95, spikes stamped red
  SKIN.spark = function chart(sc, w, h, st) {
    const { recent, p95, mx, total } = st,
      pen = w - 14,
      bw = (pen - 4) / 120;
    const pg = sc.createLinearGradient(0, 0, 0, h);
    pg.addColorStop(0, "#B4A27F");
    pg.addColorStop(0.5, "#C4B28C");
    pg.addColorStop(1, "#A79572");
    sc.fillStyle = pg;
    sc.fillRect(0, 0, w, h);
    const off = (total * bw) % 10; // the paper moves on one division every few frames
    sc.strokeStyle = "rgba(150,62,38,.22)";
    sc.lineWidth = 0.5;
    sc.beginPath();
    for (let x = pen - off; x > 0; x -= 10) {
      sc.moveTo(x, 0);
      sc.lineTo(x, h);
    }
    for (let k = 1; k < 5; k++) {
      sc.moveTo(0, (k * h) / 5);
      sc.lineTo(w, (k * h) / 5);
    }
    sc.stroke();
    sc.strokeStyle = "rgba(150,62,38,.4)";
    sc.lineWidth = 0.8;
    sc.beginPath();
    for (let x = pen - ((total * bw) % 50); x > 0; x -= 50) {
      sc.moveTo(x, 0);
      sc.lineTo(x, h);
    }
    sc.stroke();
    const yOf = (v) => h - 4 - Math.min(1, v / mx) * (h - 8);
    if (st.count) {
      sc.setLineDash([4, 3]);
      sc.strokeStyle = "rgba(168,52,30,.85)";
      sc.lineWidth = 1;
      sc.beginPath();
      sc.moveTo(0, yOf(p95));
      sc.lineTo(pen, yOf(p95));
      sc.stroke();
      sc.setLineDash([]);
    }
    if (recent.length) {
      const xOf = (i) => pen - (recent.length - 1 - i) * bw;
      sc.strokeStyle = "#24170E";
      sc.lineWidth = 1.25;
      sc.lineJoin = "round";
      sc.beginPath();
      recent.forEach((v, i) =>
        i ? sc.lineTo(xOf(i), yOf(v)) : sc.moveTo(xOf(i), yOf(v)),
      );
      sc.stroke();
      sc.fillStyle = "#A8341E";
      recent.forEach((v, i) => {
        if (v >= st.p99) {
          sc.beginPath();
          sc.arc(xOf(i), yOf(v), 1.7, 0, Math.PI * 2);
          sc.fill();
        }
      });
      const py = yOf(recent[recent.length - 1]); // the pen arm
      sc.strokeStyle = "#3B2C1A";
      sc.lineWidth = 1.2;
      sc.beginPath();
      sc.moveTo(w, py - 6);
      sc.lineTo(pen + 1, py);
      sc.stroke();
      sc.fillStyle = "#14100A";
      sc.beginPath();
      sc.arc(pen, py, 1.6, 0, Math.PI * 2);
      sc.fill();
    }
    const sh = sc.createLinearGradient(0, 0, w, 0);
    sh.addColorStop(0, "rgba(30,20,10,.55)");
    sh.addColorStop(0.12, "rgba(30,20,10,0)");
    sh.addColorStop(0.9, "rgba(30,20,10,0)");
    sh.addColorStop(1, "rgba(30,20,10,.4)");
    sc.fillStyle = sh;
    sc.fillRect(0, 0, w, h);
  };

  /* ---------- skills: a cross-section of the city, three levels underground ---------- */
  SKIN.cistern = function section({ L1, L3, chain }) {
    let s = 5;
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const w1 = (L1.x1 - L1.x0) / L1.blocks.length;
    const hangers = L1.blocks
      .map((_, b) =>
        [0.28, 0.72]
          .map((f) => chain(+(L1.x0 + b * w1 + w1 * f).toFixed(1), 80, L1.y0))
          .join(""),
      )
      .join("");
    const links =
      L3.buckets
        .map((ch, b) => {
          const x = L3.xs[b];
          if (!ch.length) return "";
          let c = "",
            y = L3.y + 13;
          ch.forEach((_, j) => {
            const ny = L3.chainY + j * L3.gap;
            c += chain(x, y, ny - 11);
            y = ny + 11;
          });
          return c + chain(x, y, L3.chainY + ch.length * L3.gap - 16);
        })
        .join("") + L3.xs.map((x) => chain(x, 516, L3.y - 12)).join("");
    // the open space, stepping in at each level: wide at the dock, narrower through the city, the core at the bottom
    const AIR = [
      [150, 120],
      [850, 120],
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
    const air = AIR.map((p) => p.join(",")).join(" "),
      airD = "M" + AIR.map((p) => p.join(" ")).join("L") + "Z";
    // tiny lamps far back in the rock, and small lit windows in the city's walls
    let pins = "";
    for (let k = 0; k < 70; k++) {
      const x = rnd() * 1000,
        y = 90 + rnd() * 600;
      if (x > 150 && x < 850 && y < 392) continue;
      pins += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(0.6 + rnd() * 0.9).toFixed(1)}" fill="rgba(255,${(170 + rnd() * 40) | 0},90,${(0.25 + rnd() * 0.6).toFixed(2)})"/>`;
    }
    let wins = "";
    for (let k = 0; k < 46; k++) {
      const x = 330 + rnd() * 350,
        y = 400 + rnd() * 92;
      if (x > 355 && x < 655) continue;
      wins += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="3" height="2" fill="rgba(255,190,100,${(0.3 + rnd() * 0.6).toFixed(2)})"/>`;
    }
    // lattice girders behind each level
    const truss = (x0, y0, x1, y1, h, n, cls) => {
      let d = `M${x0} ${y0}L${x1} ${y1}M${x0} ${y0 + h}L${x1} ${y1 + h}`;
      for (let k = 0; k <= n; k++) {
        const t = k / n,
          x = x0 + (x1 - x0) * t,
          y = y0 + (y1 - y0) * t;
        d += `M${x.toFixed(1)} ${y.toFixed(1)}L${x.toFixed(1)} ${(y + h).toFixed(1)}`;
        if (k < n) {
          const t2 = (k + 1) / n,
            x2 = x0 + (x1 - x0) * t2,
            y2 = y0 + (y1 - y0) * t2;
          d +=
            k % 2
              ? `M${x.toFixed(1)} ${(y + h).toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`
              : `M${x.toFixed(1)} ${y.toFixed(1)}L${x2.toFixed(1)} ${(y2 + h).toFixed(1)}`;
        }
      }
      return `<path class="${cls}" d="${d}"/>`;
    };
    let rivets = "";
    for (let x = 14; x < 1000; x += 28)
      rivets += `<circle cx="${x}" cy="70" r="1.7"/><circle cx="${x}" cy="77" r="1.7"/>`;
    const deck = (x0, x1, y, hz) =>
      `<rect x="${x0}" y="${y}" width="${x1 - x0}" height="9" fill="url(#lcTread)"/><rect x="${x0}" y="${y}" width="${x1 - x0}" height="9" fill="rgba(10,8,6,.45)"/><path d="M${x0} ${y + 0.6}H${x1}" stroke="rgba(255,206,140,.28)" stroke-width="1.1"/>` +
      (hz
        ? hz
            .map(
              ([a, b]) =>
                `<rect x="${a}" y="${y + 9}" width="${b - a}" height="4" fill="url(#lcHaz)"/>`,
            )
            .join("")
        : "");
    const lampsAt = (xs, y) =>
      xs
        .map(
          (x) =>
            `<g class="lamp"><circle cx="${x}" cy="${y}" r="16" fill="url(#lcLamp)"/><path d="M${x - 4} ${y - 3}h8l-1.4 4h-5.2z" fill="#1C1610"/><circle cx="${x}" cy="${y + 2.4}" r="2" fill="#FFD9A0"/></g><path d="M${x - 3} ${y + 3}L${x - 26} ${y + 70}H${x + 26}L${x + 3} ${y + 3}Z" fill="url(#lcCone)"/>`,
        )
        .join("");
    return `<svg viewBox="0 0 1000 720" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <pattern id="lcRock" patternUnits="userSpaceOnUse" width="384" height="384"><image href="themes/lastcity/plates.webp" width="384" height="384"/></pattern>
      <pattern id="lcTread" patternUnits="userSpaceOnUse" width="64" height="64"><image href="themes/lastcity/tread.webp" width="64" height="64"/></pattern>
      <pattern id="lcHaz" patternUnits="userSpaceOnUse" width="12" height="12" patternTransform="rotate(45)"><rect width="6" height="12" fill="#C98A2C"/><rect x="6" width="6" height="12" fill="#17120C"/></pattern>
      <linearGradient id="lcAir" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#20180F"/><stop offset=".3" stop-color="#3A2B1B"/><stop offset=".55" stop-color="#271D13"/><stop offset=".8" stop-color="#151514"/><stop offset="1" stop-color="#0D1218"/></linearGradient>
      <linearGradient id="lcShaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EEF6FF" stop-opacity=".5"/><stop offset=".55" stop-color="#C9DEF7" stop-opacity=".16"/><stop offset="1" stop-color="#B9D3F2" stop-opacity=".34"/></linearGradient>
      <radialGradient id="lcOculus"><stop offset="0" stop-color="#F4F9FF" stop-opacity=".95"/><stop offset=".3" stop-color="#CFE2F8" stop-opacity=".4"/><stop offset="1" stop-color="#9DBBE0" stop-opacity="0"/></radialGradient>
      <radialGradient id="lcCoreGlow" cx=".5" cy="1"><stop offset="0" stop-color="#E8F2FF" stop-opacity=".7"/><stop offset=".4" stop-color="#9FBCE0" stop-opacity=".22"/><stop offset="1" stop-color="#6F8FB8" stop-opacity="0"/></radialGradient>
      <radialGradient id="lcLamp"><stop offset="0" stop-color="#FFC060" stop-opacity=".55"/><stop offset="1" stop-color="#FF9A30" stop-opacity="0"/></radialGradient>
      <linearGradient id="lcCone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB050" stop-opacity=".16"/><stop offset="1" stop-color="#FFB050" stop-opacity="0"/></linearGradient>
      <filter id="lcSoft" x="-30%" y="-5%" width="160%" height="110%"><feGaussianBlur stdDeviation="7"/></filter>
    </defs>
    <rect width="1000" height="720" fill="#0C0A08"/>
    <polygon points="${air}" fill="url(#lcAir)"/>
    <g fill="none" stroke="rgba(120,96,66,.32)" stroke-width="1.4">${truss(170, 150, 840, 196, 22, 16, "tr1")}${truss(160, 300, 845, 262, 18, 18, "tr1")}</g>
    <g fill="none" stroke="rgba(110,88,60,.3)" stroke-width="1.2">${truss(330, 430, 680, 452, 12, 10, "tr2")}</g>
    ${wins}
    <polygon class="shaft" points="490,40 520,40 560,700 450,700" fill="url(#lcShaft)" filter="url(#lcSoft)"/>
    <polygon class="shaft s2" points="499,40 511,40 528,700 482,700" fill="url(#lcShaft)"/>
    <path d="M0 0H1000V720H0Z${airD}" fill-rule="evenodd" fill="url(#lcRock)"/>
    <path d="M0 0H1000V720H0Z${airD}" fill-rule="evenodd" fill="#0B0907" opacity=".8"/>
    ${pins}
    <path d="M150 120V392M320 392V505M410 505V700M850 120V392M690 392V505M600 505V700" stroke="rgba(0,0,0,.7)" stroke-width="5"/>
    <path d="M152 120V392M322 392V505M412 505V700M848 120V392M688 392V505M598 505V700" stroke="rgba(255,200,130,.08)" stroke-width="1.2"/>
    ${deck(150, 320, 392, [[290, 320]])}${deck(690, 850, 392, [[690, 720]])}${deck(320, 410, 505, [[384, 410]])}${deck(600, 690, 505, [[600, 626]])}
    <ellipse cx="505" cy="700" rx="110" ry="46" fill="url(#lcCoreGlow)"/>
    <rect x="410" y="690" width="190" height="30" fill="#141210"/><path d="M410 690.6H600" stroke="rgba(220,236,255,.55)" stroke-width="1.4"/>
    <g fill="#2A241D">${[430, 470, 540, 580].map((x) => `<rect x="${x}" y="694" width="14" height="26"/>`).join("")}</g>
    <rect x="404" y="508" width="202" height="8" fill="#1E1913"/><path d="M404 508.5H606" stroke="rgba(255,206,140,.22)"/>
    ${lampsAt([210, 790], 400)}${lampsAt([360, 650], 513)}
    <rect x="0" y="0" width="1000" height="62" fill="url(#lcRock)"/><rect x="0" y="0" width="1000" height="62" fill="#0A0806" opacity=".62"/>
    <ellipse cx="505" cy="40" rx="60" ry="26" fill="url(#lcOculus)"/>
    <path d="M470 62Q505 44 540 62" fill="none" stroke="#0A0806" stroke-width="5"/>
    <rect x="0" y="62" width="1000" height="20" fill="url(#lcRock)"/><rect x="0" y="62" width="1000" height="20" fill="#1A1611" opacity=".5"/>
    <path d="M0 62.6H1000" stroke="rgba(255,214,160,.2)"/><path d="M0 81.4H1000" stroke="#000" stroke-width="1.4"/>
    <g fill="#0E0B08">${rivets}</g>
    <g>${hangers}</g><g>${links}</g>
    <text x="24" y="112" class="note">the dock: your lookup starts here</text>
  </svg>`;
  };

  /* ---------- writing: a plan of the city, rings around the core, bridges between landings ---------- */
  SKIN.ann = {
    curve: (a, b) => `M${a.x} ${a.y}L${b.x} ${b.y}`,
    backdrop: (() => {
      const cx = 500,
        cy = 328;
      let rings = "",
        spokes = "",
        ticks = "";
      [60, 130, 210, 300, 400].forEach((r, i) => {
        rings += `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 0.62}" class="plan-r${i % 2 ? " b" : ""}"/>`;
      });
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        spokes += `<path class="plan-s" d="M${(cx + Math.cos(a) * 60).toFixed(1)} ${(cy + Math.sin(a) * 37).toFixed(1)}L${(cx + Math.cos(a) * 470).toFixed(1)} ${(cy + Math.sin(a) * 291).toFixed(1)}"/>`;
      }
      for (let k = 0; k < 72; k++) {
        const a = (k / 72) * Math.PI * 2,
          r0 = 400,
          r1 = k % 6 ? 408 : 420;
        ticks += `<path class="plan-t" d="M${(cx + Math.cos(a) * r0).toFixed(1)} ${(cy + Math.sin(a) * r0 * 0.62).toFixed(1)}L${(cx + Math.cos(a) * r1).toFixed(1)} ${(cy + Math.sin(a) * r1 * 0.62).toFixed(1)}"/>`;
      }
      return `<g class="plan" aria-hidden="true">${spokes}${rings}${ticks}<circle cx="${cx}" cy="${cy}" r="9" class="plan-core"/><text x="${cx + 16}" y="${cy + 4}" class="plan-l">CORE</text></g>`;
    })(),
  };

  /* ---------- contact: the gate's comms unit, beacon on top, handset on its cradle ---------- */
  SKIN.phone = function comms(btn) {
    btn.innerHTML = `<svg viewBox="0 0 150 196" aria-hidden="true"><defs>
        <pattern id="lcPh" patternUnits="userSpaceOnUse" width="160" height="160"><image href="themes/lastcity/steel.webp" width="160" height="160"/></pattern>
        <linearGradient id="lcPhBody" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4A4136"/><stop offset=".5" stop-color="#2B251E"/><stop offset="1" stop-color="#15110D"/></linearGradient>
        <radialGradient id="lcBeacon" cx=".45" cy=".35" r=".7"><stop offset="0" stop-color="#FFE9C4"/><stop offset=".4" stop-color="#FFAE45"/><stop offset="1" stop-color="#8A4A10"/></radialGradient>
        <pattern id="lcPhHaz" patternUnits="userSpaceOnUse" width="10" height="10" patternTransform="rotate(45)"><rect width="5" height="10" fill="#C98A2C"/><rect x="5" width="5" height="10" fill="#17120C"/></pattern>
      </defs>
      <rect x="2" y="16" width="146" height="178" rx="3" fill="url(#lcPh)"/><rect x="2" y="16" width="146" height="178" rx="3" fill="rgba(18,14,10,.55)" stroke="#050403" stroke-width="2"/>
      <path d="M4 17.5H146" stroke="rgba(255,226,180,.18)"/>
      <g fill="#0D0A07"><circle cx="10" cy="24" r="2.6"/><circle cx="140" cy="24" r="2.6"/><circle cx="10" cy="186" r="2.6"/><circle cx="140" cy="186" r="2.6"/></g>
      <g fill="rgba(255,226,180,.28)"><circle cx="9.3" cy="23.3" r=".9"/><circle cx="139.3" cy="23.3" r=".9"/><circle cx="9.3" cy="185.3" r=".9"/><circle cx="139.3" cy="185.3" r=".9"/></g>
      <rect x="2" y="176" width="146" height="9" fill="url(#lcPhHaz)" opacity=".85"/>
      <g class="lc-rays"><path d="M92 14L40 -60L144 -60Z" fill="rgba(255,170,60,.16)"/><path d="M92 14L144 88L40 88Z" fill="rgba(255,170,60,.1)"/></g>
      <rect x="80" y="12" width="24" height="7" rx="1.5" fill="#1C1711"/>
      <path class="lc-beacon" d="M82 12A10 10 0 0 1 102 12Z" fill="url(#lcBeacon)"/>
      <path d="M82 12A10 10 0 0 1 102 12M86 4V12M92 2V12M98 4V12" fill="none" stroke="#1C1711" stroke-width="1.3"/>
      <rect x="52" y="30" width="80" height="132" rx="4" fill="url(#lcPhBody)" stroke="#050403" stroke-width="1.5"/>
      <path d="M54 31.5H130" stroke="rgba(255,226,180,.22)"/>
      <g fill="#0A0806">${[40, 45, 50, 55, 60].map((y) => `<rect x="66" y="${y}" width="52" height="2.4" rx="1.2"/>`).join("")}</g>
      <circle class="ind" cx="122" cy="40" r="3.4"/>
      <g>${[0, 1, 2].map((k) => `<rect x="${64 + k * 20}" y="76" width="14" height="22" rx="2" fill="#16120E" stroke="#050403"/><rect x="${67 + k * 20}" y="${k === 1 ? 79 : 86}" width="8" height="9" rx="1.4" fill="#8E7A5C"/>`).join("")}</g>
      <rect x="62" y="108" width="60" height="16" rx="1.5" fill="#E2D6BC"/><text x="92" y="120" text-anchor="middle" font-family="'Big Shoulders Stencil Display', 'IBM Plex Sans Condensed', sans-serif" font-weight="800" font-size="11" letter-spacing="1.4" fill="#1B140C">GATE 3</text>
      <text x="92" y="146" text-anchor="middle" font-family="'IBM Plex Mono', monospace" font-size="6.5" letter-spacing="1.2" fill="rgba(233,223,201,.55)">DOCK COMMS</text>
      <g fill="#100D0A"><rect x="40" y="48" width="14" height="10" rx="2"/><rect x="40" y="128" width="14" height="10" rx="2"/></g>
      <path class="cord-rest" d="M24 142c-5 5 5 7 0 12c-5 5 5 7 0 12c-5 5 5 7 2 12c6 2 22-2 32-22" fill="none" stroke="#0C0A08" stroke-width="3.2" stroke-linecap="round"/>
      <path class="cord-up" d="M30 128c-9 9 9 13-1 20c-9 7 9 11-1 18c-6 5 12 8 26-10" fill="none" stroke="#0C0A08" stroke-width="3.2" stroke-linecap="round"/>
      <g class="handset">
        <path d="M22 36h16a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4h-4v62h4a4 4 0 0 1 4 4v14a4 4 0 0 1-4 4h-16a6 6 0 0 1-6-6v-94a6 6 0 0 1 6-6z" fill="#14100C" stroke="#050403"/>
        <path d="M20 44v92" stroke="rgba(255,226,180,.16)" stroke-width="2" stroke-linecap="round"/>
        <g fill="#2A231B"><circle cx="28" cy="47" r="3"/><circle cx="28" cy="133" r="3"/></g>
      </g>
    </svg>`;
  };

  /* ---------- after the page is built: bay numbers, and the signs that carry them ---------- */
  SKIN.built = function built() {
    const secs = [...document.querySelectorAll("main > section[data-chip]")];
    secs.forEach((sec, i) => {
      const bay = "BAY " + String(i + 1).padStart(2, "0");
      sec.dataset.bay = bay;
      const k = sec.querySelector(":scope > .wrap .kicker");
      if (k) k.dataset.bay = bay;
      else {
        const host = sec.querySelector(":scope > .wrap h1, :scope > .wrap h2");
        if (!host) return;
        const sign = document.createElement("span");
        sign.className = "kicker lc-bay rv in";
        sign.setAttribute("aria-hidden", "true");
        sign.dataset.bay = bay;
        sign.textContent = sec.dataset.name;
        host.before(sign);
      }
    });
    // the panels each section drives get a stencilled bay plate
    const MAIN = {
      hero: ".bank",
      now: "#simd",
      skills: "#iceRes",
      writing: ".ann",
      faq: ".pool",
    };
    secs.forEach((sec) => {
      const p = sec.querySelector(MAIN[sec.id]);
      if (p) p.dataset.plate = sec.dataset.bay + " · " + sec.dataset.chip;
    });
  };

  /* ---------- the Matrix effects: amber phosphor for any code; the rest is loaded with the dressing ---------- */
  SKIN.fx = {
    code: { head: "#FFF1D8", rgb: "230,162,60", glow: "#E6A23C" },
    arrival: (api) => mod("gate").then((m) => m.arrive(api)),
  };
  SKIN.leave = (to) => mod("gate").then((m) => m.leave(to));
  SKIN.alarm = () =>
    mod("alarm")
      .then((m) => m.alarm())
      .catch((e) => console.error("lastcity: alarm failed", e));
  // the world's own events: a welder's sparks pouring off a girder now and then, and a lift going by in the shaft
  SKIN.events = [
    {
      name: "weld",
      every: [24, 48],
      run: () => window.LASTCITY && window.LASTCITY.fire.weld(),
    },
    {
      name: "lift",
      every: [40, 80],
      run: () => window.LASTCITY && window.LASTCITY.fire.lift(),
    },
  ];
  SKIN.mount = function mount() {
    if (window.top !== window) return; // the intro reads this page in a hidden frame
    Promise.all([mod("mount"), mod("fx")])
      .then(([m, f]) => {
        try {
          Object.assign(SKIN.fx, f.hooks);
        } catch (e) {
          console.error("lastcity: fx failed", e);
        }
        try {
          m.mount(SKIN);
        } catch (e) {
          console.error("lastcity: mount failed", e);
        }
        // after root, the dock is under attack until the siege is won (lastcity/siege.js)
        mod("siege")
          .then((s) => s.run(SKIN))
          .catch((e) => console.error("lastcity: siege failed", e));
      })
      .catch((e) => console.error("lastcity: modules failed to load", e));
  };
})();
