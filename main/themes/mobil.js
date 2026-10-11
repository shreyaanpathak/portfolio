/* MOBIL AVE: limbo between the Matrix and the machine world, the station from the third film. The site's first light
   world, and a station you walk along: the platform is drawn behind the whole page (mint tile, strip lights, square
   pillars, MOBIL AVE on the wall, benches, the track bed, the near edge you stand on), the content stands on panes of
   frosted glass in front of it, and on a wide screen scrolling walks you sideways from bay to bay. Now and then a
   Boston Green Line trolley comes along the track behind the glass, through or stopping with its doors open. The
   last bay is the tunnel mouth with the payphone; walk on into the tunnel and you come out at platform 01 again.
   MOBIL is LIMBO rearranged.
   This file is the hooks the page builds with (window.SKIN, see docs/superpowers/specs/theme-contract.md): the
   departures board, the arrivals board, the depth below the platform, the train log, the line map, the payphone.
   The rest are modules in themes/mobil/, loaded by mount(): scene.js (the station behind the page), station.js (the
   poster, the tunnel mouth, the lamps), cork.js (the cork boards behind the components), rail.js (walking sideways),
   limbo.js (the station repeating, MOBIL reading LIMBO), lrv.js and trolley.js (the trolley), train.js (the train on
   the line on narrow screens), loop.js (the tunnel loop), enter.js (the entrance: a train through at full speed),
   fx.js (the Matrix effects here).
   mobil.css is the look. Textures in themes/mobil/tex/ were generated for this page, except the tunnel's concrete:
   Poly Haven's concrete_wall_006, CC0. Spec: docs/superpowers/specs/2026-10-04-mobil-ave-platform-design.md */
(() => {
  const SKIN = (window.SKIN = window.SKIN || {});
  SKIN.id = "mobil";
  SKIN.sound = { bed: "amb_clock", vol: 0.5, hum: false }; // (only a clock ticking, and the trains: page/sound.js, mobil/trolley.js)
  const esc = (s) =>
    String(s).replace(
      /[<>&"]/g,
      (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c],
    );
  const rr = (b, x, y, w, h, r) => {
    b.beginPath();
    b.moveTo(x + r, y);
    b.arcTo(x + w, y, x + w, y + h, r);
    b.arcTo(x + w, y + h, x, y + h, r);
    b.arcTo(x, y + h, x, y, r);
    b.arcTo(x, y, x + w, y, r);
    b.closePath();
  };

  /* ---------- words: the same content, said the way a station says it ---------- */
  SKIN.copy = {
    "#skills h2": "Skills, kept <em>below the platform.</em>",
    "#skills .lede":
      "Every key hashes to one bay on the platform. If that bay is full it gets two choices down on the track bed and takes the emptier siding. Only when both are full does it sink into the dark alcoves under the lip.",
    "#experience .lede":
      "Kept like a train log: every stop is written down before the train departs for the next.",
    ".bank-h b": "Departures · DRAM bank 0",
    ".lat-h > span:first-child": '<i class="dot"></i>Arrivals · frame time',
    "#mem .mem-h span:first-child": "Platforms and depots, this query",
    "#mem > .mrow:nth-of-type(2) .th":
      "<b>Signal box</b><small>CPU · ~1 ns · distance math</small>",
    "#mem > .mrow:nth-of-type(3) .th":
      "<b>Platforms</b><small>RAM · ~100 ns · PQ codes + buffer</small>",
    "#mem > .mrow:nth-of-type(4) .th":
      "<b>Depots</b><small>SSD · ~100 µs · one 4 KB sector per node</small>",
  };
  // the years in the log read as departure times (2019 leaves at 20:19)
  SKIN.content = (C) => {
    C.wal = C.wal.map((r) =>
      Object.assign({}, r, {
        yr: /^\d{4}$/.test(r.yr)
          ? r.yr.slice(0, 2) + ":" + r.yr.slice(2)
          : r.yr,
      }),
    );
    return C;
  };

  /* ---------- DRAM: a departures board hung from the ceiling; every bit is a small lit tile ---------- */
  SKIN.dram = {
    levels: 12,
    fps: 30,
    blend: "lighter",
    font: '700 {px}px "IBM Plex Sans", system-ui, sans-serif',
    // a sprite strip: L lit tiles (dim to full), a dead one (its light gone out), an unlit socket
    cells(cell, dpr, L) {
      const S = cell * 2,
        s = Math.round(S * dpr),
        cv = document.createElement("canvas"),
        b = cv.getContext("2d");
      cv.width = s * (L + 2);
      cv.height = s;
      b.scale(s / S, s / S);
      const t = cell * 0.78,
        r = cell * 0.16;
      for (let l = 0; l < L + 2; l++) {
        const cx = l * S + S / 2,
          cy = S / 2,
          x = cx - t / 2,
          y = cy - t / 2;
        if (l < L) {
          const q = (l + 1) / L,
            k = 0.2 + 0.8 * q;
          let g = b.createRadialGradient(cx, cy, 0, cx, cy, S / 2);
          g.addColorStop(0, `rgba(205,255,228,${(0.4 * q).toFixed(3)})`);
          g.addColorStop(0.42, `rgba(150,240,192,${(0.11 * q).toFixed(3)})`);
          g.addColorStop(1, "rgba(120,220,170,0)");
          b.fillStyle = g;
          b.fillRect(l * S, 0, S, S);
          g = b.createLinearGradient(0, y, 0, y + t);
          g.addColorStop(0, `rgba(250,255,251,${k.toFixed(3)})`);
          g.addColorStop(0.45, `rgba(214,255,233,${(k * 0.94).toFixed(3)})`);
          g.addColorStop(1, `rgba(140,226,180,${(k * 0.88).toFixed(3)})`);
          b.fillStyle = g;
          rr(b, x, y, t, t, r);
          b.fill();
        } else {
          const dead = l === L;
          b.fillStyle = dead ? "rgba(58,92,74,.62)" : "rgba(30,52,42,.62)";
          rr(b, x, y, t, t, r);
          b.fill();
          b.fillStyle = dead
            ? "rgba(170,215,192,.16)"
            : "rgba(150,200,175,.08)";
          b.fillRect(x + r, y + 0.4, t - r * 2, 0.8); // the glaze's top edge
        }
      }
      return { cv, S, s };
    },
    // the board's glass: slats between departure rows, the station's strip lights reflected, dark corners
    glass(gc, W, H) {
      const cell = W < 480 ? 7 : 9,
        TOP = 10,
        rows = Math.floor((H - TOP * 2) / cell);
      gc.fillStyle = "rgba(0,0,0,.45)";
      for (let y = 6; y < rows; y += 6)
        gc.fillRect(0, TOP + y * cell - 0.5, W, 1);
      let g = gc.createLinearGradient(0, 0, 0, H * 0.2);
      g.addColorStop(0, "rgba(236,255,245,.11)");
      g.addColorStop(1, "rgba(236,255,245,0)");
      gc.fillStyle = g;
      gc.fillRect(0, 0, W, H * 0.2);
      gc.save();
      gc.translate(W * 0.66, 0);
      gc.rotate(0.34);
      g = gc.createLinearGradient(-70, 0, 70, 0);
      g.addColorStop(0, "rgba(230,255,240,0)");
      g.addColorStop(0.5, "rgba(230,255,240,.05)");
      g.addColorStop(1, "rgba(230,255,240,0)");
      gc.fillStyle = g;
      gc.fillRect(-70, -H, 140, H * 3);
      gc.restore();
      const vg = gc.createRadialGradient(
        W / 2,
        H / 2,
        Math.min(W, H) * 0.4,
        W / 2,
        H / 2,
        Math.hypot(W, H) * 0.6,
      );
      vg.addColorStop(0, "rgba(0,0,0,0)");
      vg.addColorStop(1, "rgba(0,0,0,.5)");
      gc.fillStyle = vg;
      gc.fillRect(0, 0, W, H);
    },
    ink: {
      addr: "rgba(190,255,215,.42)",
      hi: "#F2FFF6",
      rule: "rgba(190,255,215,.12)",
      cross: "rgba(190,255,215,.05)",
      sweep: "214,255,228",
      line: "#F4FFF7",
    },
    labels: {
      refreshing: "tubes striking",
      leaking: "dimming",
      idle: "waiting for the train",
      ref: "REF row",
      wr: "WR row",
    },
    // a refresh is a row of tubes striking: the rows just behind the sweep stutter before they hold
    over(c, st) {
      if (!st.refreshing) return;
      const { gut, cell, cols, TOP, row } = st;
      c.fillStyle = "rgba(3,10,7,.86)";
      for (let y = Math.max(0, row - 6); y < row; y++)
        if (Math.random() < 0.6 * (1 - (row - y) / 7))
          c.fillRect(gut, TOP + y * cell, cols * cell, cell);
      if (Math.random() < 0.28)
        c.fillRect(gut - 7, TOP + row * cell - 1, cols * cell + 7, 3);
    },
  };

  /* ---------- latency: an arrivals board. p50 16.7 ms · ON TIME; slower trains are DELAYED; a spike CANCELLED ---------- */
  const status = (v) =>
    !v
      ? ["BOARDING", ""]
      : v <= 17.6
        ? ["ON TIME", "ok"]
        : v <= 34
          ? ["DELAYED", "late"]
          : ["CANCELLED", "off"];
  SKIN.gauges = {
    colors: ["#A4F7C8", "#EFE6B2", "#F4C49A", "#FF7D6E"],
    make(name, color) {
      const el = document.createElement("div");
      el.className = "gauge mb-arr";
      el.style.setProperty("--c", color);
      el.innerHTML = `<span class="pl">${esc(name)}</span><b>…</b><em>…</em>`;
      return el;
    },
    set(el, v, mx, text) {
      el.querySelector("b").textContent = text;
      const [w, k] = status(v),
        em = el.querySelector("em");
      if (em.textContent !== w) {
        em.textContent = w;
        el.dataset.st = k;
      }
    },
  };
  // under the board: the last 120 arrivals as ticks along a line; the dashed red line is the p95 timetable
  SKIN.spark = (sc, w, h, st) => {
    const { recent, mx } = st,
      pen = w - 10,
      bw = pen / 120,
      base = h - 7;
    sc.fillStyle = "rgba(190,255,215,.16)";
    for (let x = pen - ((st.total * bw) % 12); x > 0; x -= 12)
      sc.fillRect(x, base + 2, 1, 3);
    sc.fillStyle = "rgba(190,255,215,.3)";
    sc.fillRect(0, base + 1, w, 1);
    const yOf = (v) => base - Math.min(1, v / mx) * (base - 4);
    if (st.count) {
      sc.setLineDash([3, 3]);
      sc.strokeStyle = "rgba(255,112,96,.6)";
      sc.lineWidth = 1;
      sc.beginPath();
      sc.moveTo(0, yOf(st.p95) + 0.5);
      sc.lineTo(w, yOf(st.p95) + 0.5);
      sc.stroke();
      sc.setLineDash([]);
    }
    recent.forEach((v, i) => {
      const x = pen - (recent.length - 1 - i) * bw,
        y = yOf(v);
      sc.fillStyle =
        v >= st.p99 && v > 20
          ? "#FF6F5E"
          : v > 17.6
            ? "rgba(239,230,178,.8)"
            : "rgba(170,255,205,.72)";
      sc.fillRect(x, y, Math.max(1, bw - 0.7), base - y);
    });
    if (recent.length) {
      const y = yOf(recent[recent.length - 1]);
      sc.fillStyle = "#F4FFF7";
      sc.shadowColor = "rgba(190,255,220,.9)";
      sc.shadowBlur = 8;
      sc.fillRect(pen + 2, y - 1, 5, 2);
      sc.shadowBlur = 0;
    }
  };

  /* ---------- projects: adverts behind glass. The photos are printed in two inks, station green on paper ---------- */
  SKIN.photo = (img) => {
    try {
      if (img.dataset.mb) return;
      img.dataset.mb = "1";
      const k = Math.min(1, 900 / img.naturalWidth),
        w = Math.round(img.naturalWidth * k),
        h = Math.round(img.naturalHeight * k);
      const cv = document.createElement("canvas");
      cv.width = w;
      cv.height = h;
      const c = cv.getContext("2d", { willReadFrequently: true });
      c.drawImage(img, 0, 0, w, h);
      const d = c.getImageData(0, 0, w, h),
        p = d.data,
        ink = [16, 42, 31],
        paper = [222, 236, 224];
      for (let i = 0; i < p.length; i += 4) {
        let v = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / 255;
        v = Math.min(1, Math.max(0, (v - 0.5) * 1.25 + 0.52));
        v += (Math.random() - 0.5) * 0.05; // a little contrast, a little print grain
        p[i] = ink[0] + (paper[0] - ink[0]) * v;
        p[i + 1] = ink[1] + (paper[1] - ink[1]) * v;
        p[i + 2] = ink[2] + (paper[2] - ink[2]) * v;
      }
      c.putImageData(d, 0, 0);
      img.src = cv.toDataURL("image/jpeg", 0.84);
      img.classList.add("mb-duo");
    } catch {
      /* a photo that can't be read keeps its plain look */
    }
  };

  /* ---------- skills: the depth below the platform. Level 1 the platform's bays, level 2 the track bed's sidings,
     level 3 the dark alcoves under the lip (the cut ground around them hatched, like a section drawing) ---------- */
  SKIN.cisternBubbles = false;
  SKIN.levels = {
    l1: ["Platform", "level 1 · 5 bays × 4 seats"],
    l2: ["Track bed", "level 2 · two choices, the emptier siding"],
    l3: ["Under the lip", "level 3 · the dark alcoves · rare"],
  };
  SKIN.cistern = ({ L1, L3, chain, w1 }) => {
    const T = "themes/mobil/tex/";
    let pillars = "",
      bays = "",
      alcoves = "",
      sleepers = "",
      chains = "",
      lights = "";
    for (let k = 0; k <= L1.blocks.length; k++) {
      // a pillar at every bay boundary, the strip's light pooling between them
      const x = L1.x0 + k * w1;
      pillars += `<rect x="${(x - 6).toFixed(1)}" y="150" width="12" height="222" fill="url(#cpTile)"/><rect x="${(x - 6).toFixed(1)}" y="150" width="12" height="222" fill="url(#cpShade)"/>`;
      if (k < L1.blocks.length)
        lights += `<ellipse cx="${(x + w1 / 2).toFixed(1)}" cy="156" rx="${(w1 * 0.62).toFixed(1)}" ry="120" fill="url(#cpPool)"/>`;
    }
    for (let k = 0; k < L1.blocks.length; k++) {
      const x = L1.x0 + k * w1 + w1 / 2;
      bays += `<rect x="${(x - 22).toFixed(1)}" y="166" width="44" height="10" rx="1.5" fill="#F4F8F3" stroke="#0E1A14" stroke-width="1.2"/><text x="${x.toFixed(1)}" y="173.6" class="cp-sign">MOBIL AVE</text>`;
    }
    for (let x = 326; x < 686; x += 13)
      sleepers += `<rect x="${x}" y="486" width="7" height="12" fill="#2A332E"/>`;
    L3.xs.forEach((x) => {
      alcoves += `<path d="M${x - 26} 700V548Q${x - 26} 522 ${x} 522Q${x + 26} 522 ${x + 26} 548V700Z" fill="url(#cpAlcove)" stroke="#2E3A33" stroke-width="2"/>`;
    });
    // keys chained in the alcoves hang from their bucket on real chains
    L3.buckets.forEach((ch, b) => {
      if (!ch.length) return;
      const x = L3.xs[b];
      let y = L3.y + 13;
      ch.forEach((_, j) => {
        const ny = L3.chainY + j * L3.gap;
        chains += chain(x, y, ny - 11);
        y = ny + 11;
      });
      chains += chain(x, y, L3.chainY + ch.length * L3.gap - 16);
    });
    return `<svg viewBox="0 0 1000 720" preserveAspectRatio="none" aria-hidden="true"><defs>
      <pattern id="cpTile" patternUnits="userSpaceOnUse" width="128" height="128"><image href="${T}tile.webp" width="128" height="128"/></pattern>
      <pattern id="cpGrime" patternUnits="userSpaceOnUse" width="128" height="128"><image href="${T}tile-grime.webp" width="128" height="128"/></pattern>
      <pattern id="cpTunnel" patternUnits="userSpaceOnUse" width="260" height="260"><image href="${T}tunnel.webp" width="260" height="260"/></pattern>
      <pattern id="cpBallast" patternUnits="userSpaceOnUse" width="64" height="32" patternTransform="rotate(90)"><image href="${T}ballast.webp" width="64" height="128"/></pattern>
      <pattern id="cpHatch" patternUnits="userSpaceOnUse" width="14" height="14" patternTransform="rotate(45)"><rect width="14" height="14" fill="#16201B"/><rect width="1.4" height="14" fill="#2C3A32"/></pattern>
      <linearGradient id="cpShade" x1="0" x2="1"><stop offset="0" stop-color="#0E1A14" stop-opacity=".22"/><stop offset=".3" stop-color="#fff" stop-opacity=".18"/><stop offset=".7" stop-color="#0E1A14" stop-opacity="0"/><stop offset="1" stop-color="#0E1A14" stop-opacity=".3"/></linearGradient>
      <radialGradient id="cpPool" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#F6FFF9" stop-opacity=".5"/><stop offset=".55" stop-color="#E4FFEE" stop-opacity=".12"/><stop offset="1" stop-color="#E4FFEE" stop-opacity="0"/></radialGradient>
      <linearGradient id="cpFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1410" stop-opacity="0"/><stop offset="1" stop-color="#0B1410" stop-opacity=".3"/></linearGradient>
      <linearGradient id="cpBed" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050A07" stop-opacity=".55"/><stop offset="1" stop-color="#050A07" stop-opacity=".88"/></linearGradient>
      <radialGradient id="cpAlcove" cx=".5" cy=".25" r=".9"><stop offset="0" stop-color="#0A120E"/><stop offset=".6" stop-color="#030605"/><stop offset="1" stop-color="#000"/></radialGradient>
      <linearGradient id="cpRail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C9D6CE"/><stop offset=".4" stop-color="#6E7B73"/><stop offset="1" stop-color="#232B27"/></linearGradient>
    </defs>
    <rect width="1000" height="720" fill="url(#cpHatch)"/>
    <rect x="0" y="0" width="1000" height="150" fill="url(#cpTile)"/><rect x="0" y="0" width="1000" height="150" fill="url(#cpFloor)"/>
    <path d="M150 150H850V392H150Z" fill="url(#cpTile)"/><path d="M150 300H850V392H150Z" fill="url(#cpGrime)" opacity=".75"/>
    ${lights}${pillars}${bays}
    <rect x="0" y="0" width="1000" height="16" fill="#26302B"/><rect x="0" y="16" width="1000" height="7" fill="#F6FFF9"/>
    <rect x="0" y="16" width="1000" height="7" fill="none" stroke="rgba(200,255,225,.9)" stroke-width="1"/><rect x="0" y="23" width="1000" height="22" fill="url(#cpPool)" opacity=".7"/>
    <rect x="150" y="372" width="700" height="20" fill="#B9C6BC"/><rect x="150" y="372" width="700" height="3" fill="#E6EEE7"/><rect x="150" y="386" width="700" height="6" fill="#E9E6CF"/>
    <path d="M320 392H690V505H320Z" fill="url(#cpTunnel)"/><path d="M320 392H690V505H320Z" fill="url(#cpBed)"/>
    <rect x="320" y="482" width="370" height="23" fill="url(#cpBallast)"/>${sleepers}
    <rect x="320" y="478" width="370" height="5" fill="url(#cpRail)"/><rect x="320" y="491" width="370" height="4" fill="url(#cpRail)" opacity=".7"/>
    <path d="M410 505H600V700H410Z" fill="#020403"/>${alcoves}
    <path d="M150 150V392M850 150V392M320 392V505M690 392V505M410 505V700M600 505V700" stroke="#000" stroke-opacity=".55" stroke-width="3"/>
    <path d="M0 150.5H150M850 150.5H1000M150 392.5H320M690 392.5H850M320 505.5H410M600 505.5H690M410 699.5H600" stroke="#4E5F55" stroke-width="2"/>
    <g class="cp-chain">${chains}</g>
    <text x="24" y="136" class="cp-cap">platform: your lookup starts here</text>
  </svg>`;
  };

  /* ---------- experience: a train log. Stops for LSNs, departure times for years, "departed" once it's durable ---------- */
  SKIN.wal = {
    sync: "departed",
    lsn: (n) => "STOP " + String(n).padStart(4, "0"),
    ckpt: "END OF THE LINE",
    title: (n) => `${n} stops logged. The line runs on, on LinkedIn.`,
    d: "Three published papers ride with it:",
    more: "Read the rest of the log",
  };

  /* ---------- writing: a line map. Black lines, only 0, 45 and 90 degrees, rounded at the bends ---------- */
  function octo(a, b) {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      ax = Math.abs(dx),
      ay = Math.abs(dy),
      sx = Math.sign(dx) || 1,
      sy = Math.sign(dy) || 1,
      d = Math.min(ax, ay);
    let p1, p2;
    if (ax >= ay) {
      const s = (ax - d) / 2;
      p1 = [a.x + sx * s, a.y];
      p2 = [b.x - sx * s, b.y];
    } else {
      const s = (ay - d) / 2;
      p1 = [a.x, a.y + sy * s];
      p2 = [b.x, b.y - sy * s];
    }
    const pts = [[a.x, a.y], p1, p2, [b.x, b.y]],
      f = (v) => +v.toFixed(1);
    let path = `M${f(a.x)} ${f(a.y)}`;
    for (let i = 1; i < 3; i++) {
      // each bend rounded by up to 16 units
      const [px, py] = pts[i],
        [qx, qy] = pts[i - 1],
        [nx, ny] = pts[i + 1];
      const l1 = Math.hypot(px - qx, py - qy),
        l2 = Math.hypot(nx - px, ny - py),
        r = Math.min(16, l1 / 2, l2 / 2);
      if (r < 1) {
        path += `L${f(px)} ${f(py)}`;
        continue;
      }
      path += `L${f(px - ((px - qx) / l1) * r)} ${f(py - ((py - qy) / l1) * r)}Q${f(px)} ${f(py)} ${f(px + ((nx - px) / l2) * r)} ${f(py + ((ny - py) / l2) * r)}`;
    }
    return path + `L${f(b.x)} ${f(b.y)}`;
  }
  SKIN.ann = {
    curve: octo,
    backdrop: `<defs><pattern id="amGrid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#0E1A14" stroke-opacity=".05"/></pattern></defs>
    <rect width="1000" height="656" fill="#F3F7F1"/><rect width="1000" height="656" fill="url(#amGrid)"/>
    <path d="M-20 300C140 280 220 330 340 322S560 250 660 300S860 430 1020 410" fill="none" stroke="#D3E6DE" stroke-width="44"/>    <g class="am-key"><rect x="842" y="590" width="140" height="48" fill="#fff" stroke="#0E1A14" stroke-width="1.4"/><text x="854" y="609">LINE MAP</text><text x="854" y="627" class="s">writing · one hop, one read</text></g>`,
  };

  // the KV pool's shared prompt, as the booth says it
  SKIN.sysPrompt = [
    "<s>",
    "You",
    "are",
    "Shreyaan's",
    "information",
    "booth.",
    "Be",
    "brief.",
  ];

  /* ---------- contact: a wall-mounted station payphone, ringing ---------- */
  SKIN.phone = (btn) => {
    btn.innerHTML = `<svg viewBox="0 0 150 214" aria-hidden="true">
      <defs>
        <linearGradient id="ppSteel" x1="0" x2="1"><stop offset="0" stop-color="#8E9A93"/><stop offset=".18" stop-color="#E4ECE6"/><stop offset=".42" stop-color="#9AA69F"/><stop offset=".7" stop-color="#C7D1CB"/><stop offset="1" stop-color="#5D6862"/></linearGradient>
        <linearGradient id="ppFace" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B9C4BD"/><stop offset="1" stop-color="#7E8A83"/></linearGradient>
        <linearGradient id="ppSet" x1="0" x2="1"><stop offset="0" stop-color="#0B1410"/><stop offset=".45" stop-color="#26352D"/><stop offset="1" stop-color="#08100C"/></linearGradient>
        <pattern id="ppBrush" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="1" fill="#fff" opacity=".07"/></pattern>
      </defs>
      <rect x="22" y="4" width="122" height="206" rx="5" fill="#1A2420" stroke="#050806" stroke-width="2"/>
      <g fill="#59665F"><circle cx="30" cy="12" r="2.4"/><circle cx="136" cy="12" r="2.4"/><circle cx="30" cy="202" r="2.4"/><circle cx="136" cy="202" r="2.4"/></g>
      <path d="M44 22h82a8 8 0 0 1 8 8v158a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6V30a8 8 0 0 1 8-8z" fill="url(#ppSteel)"/>
      <path d="M44 22h82a8 8 0 0 1 8 8v158a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6V30a8 8 0 0 1 8-8z" fill="url(#ppBrush)"/>
      <rect x="54" y="34" width="70" height="20" rx="1.5" fill="#F3F6F1" stroke="#0E1A14" stroke-width="1"/>
      <text x="89" y="47.4" text-anchor="middle" font-family="'IBM Plex Sans',sans-serif" font-weight="600" font-size="7.4" letter-spacing="2.2" fill="#0E1A14">TELEPHONE</text>
      <rect x="104" y="62" width="16" height="4" rx="2" fill="#151C18"/><rect x="104" y="62" width="16" height="1.2" fill="#000"/>
      <circle class="ind" cx="62" cy="64" r="3.2"/>
      <rect x="58" y="74" width="62" height="78" rx="4" fill="url(#ppFace)" stroke="#525E57" stroke-width="1"/>
      <g fill="#E7EDE8" stroke="#56625B" stroke-width=".8">
        ${[0, 1, 2, 3].map((r) => [0, 1, 2].map((c) => `<rect x="${64 + c * 18}" y="${80 + r * 18}" width="14" height="12" rx="2.5"/>`).join("")).join("")}
      </g>
      <g font-family="'IBM Plex Mono',monospace" font-size="7" font-weight="600" fill="#1B2620" text-anchor="middle">
        ${["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"].map((k, i) => `<text x="${71 + (i % 3) * 18}" y="${89 + ((i / 3) | 0) * 18}">${k}</text>`).join("")}
      </g>
      <rect x="92" y="164" width="28" height="18" rx="3" fill="#121A16"/><rect x="92" y="164" width="28" height="5" rx="2" fill="#000"/>
      <rect x="40" y="62" width="10" height="16" rx="2" fill="#4D5953"/><rect x="40" y="142" width="10" height="12" rx="2" fill="#4D5953"/>
      <path class="cord-rest" d="M28 176c-6 4 6 6 0 10c-6 4 6 6 0 10c-5 4 3 9 14 2l6-10" fill="none" stroke="#7F8A84" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="1.6 1.4"/>
      <path class="cord-up" d="M40 150c-14 6 10 12-4 18c-13 6 9 12-3 17c-9 4 6 12 13-2" fill="none" stroke="#7F8A84" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="1.6 1.4"/>
      <g class="handset">
        <path d="M24 46h16a5 5 0 0 1 5 5v14a5 5 0 0 1-5 5h-5v62h5a5 5 0 0 1 5 5v14a5 5 0 0 1-5 5H24a7 7 0 0 1-7-7V53a7 7 0 0 1 7-7z" fill="url(#ppSet)"/>
        <path d="M21 56v100" stroke="rgba(220,255,235,.18)" stroke-width="2" stroke-linecap="round"/>
      </g>
      <g class="waves"><path d="M8 84q-7 14 0 28"/><path d="M3 76q-11 22 0 44"/><path d="M146 84q7 14 0 28"/><path d="M151 76q11 22 0 44"/></g>
    </svg>`;
  };

  /* ---------- after the page is built: the plaques, the timetable's platforms, the board's header row ---------- */
  SKIN.built = (SITE) => {
    try {
      SITE.sections.forEach((sec) => {
        const b = sec._chip && sec._chip.querySelector(".mark b"),
          sm = sec._chip && sec._chip.querySelector(".mark small");
        if (!b) return;
        b.innerHTML = '<span class="mb-name">MOBIL</span> AVE';
        sm.textContent = `${sec.dataset.chip} · ${sec.dataset.name}`;
      });
      const plat = () =>
        document.querySelectorAll("#ruler b").forEach((el) => {
          el.textContent = el.textContent.replace(/^lane (\d)/, "platform $1");
        });
      plat();
      if (SITE.simd && SITE.simd.load) {
        const load = SITE.simd.load;
        SITE.simd.load = (...a) => {
          load(...a);
          plat();
        };
      }
      document.querySelectorAll("#mBeam .slot small").forEach((el, j) => {
        el.textContent = "platform " + j;
      });
      const g = document.getElementById("gauges");
      if (g && !g.querySelector(".mb-arr-h"))
        g.insertAdjacentHTML(
          "afterbegin",
          '<div class="mb-arr-h" aria-hidden="true"><span>line</span><span>due</span><span>status</span></div>',
        );
    } catch (e) {
      console.error("mobil: built() failed", e);
    }
  };

  const railOn = () => document.documentElement.classList.contains("mb-rail");
  /* ---------- the Matrix here: limbo hides its code, so each intrusion is something a station would do ---------- */
  let fxm = null;
  const FX = () => import("./mobil/fx.js").then((m) => (fxm = m));
  const call = (name, ...a) => FX().then((m) => m[name](...a));
  SKIN.fx = {
    code: { head: "#F2FFF7", rgb: "150,236,190", glow: "#8FE3B8" },
    // the Loop line: the impossible triangle drawn as a line on the map, station green with white rails
    tribar: {
      faces: ["#1E5E44", "#2E7D5B", "#143F2F"],
      lane: "#E9F6EE",
      edge: "#06110C",
      loop: "#F2FFF6",
      glow: "rgba(150,255,200,.95)",
    },
    tribarExtra: ({ P, N }) =>
      [
        [1, 1],
        [N - 2, 1],
        [1, N - 2],
        [(N - 1) / 2, 1],
        [(N - 1) / 2, (N - 1) / 2 - 0.5],
        [1, (N - 1) / 2],
      ]
        .map(([a, b]) => {
          const [x, y] = P(a, b);
          return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="#fff" stroke="#06110C" stroke-width="3"/>`;
        })
        .join(""),
    glitch: (api) => call("glitch", api),
    impossible: (api) => call("impossible", api),
    crack: (api, first) => call("crack", api, first),
    arrival: (api) => import("./mobil/enter.js").then((m) => m.enter(api)), // a train through the screen
    // these are called in the middle of an effect, so they use the module once it's in (mount() preloads it)
    strip: (box, o) => {
      if (fxm) fxm.strip(box, o);
    },
    glimpse: (mask, o) => {
      if (fxm) fxm.glimpse(mask, o);
    },
    onSwap: (o) => {
      if (fxm) fxm.onSwap(o);
    },
    chooseSwap: (c) => (railOn() ? null : fxm ? fxm.chooseSwap(c) : null),
    // the wrong panel and the swaps model a page read top to bottom; walking the platform sideways they're off
    wrongPanel: (api) => (railOn() ? Promise.resolve() : api.base.wrongPanel()),
  };
  // the station's trolley runs on its own timetable (trolley.js schedule(): every 10 s), not in the Matrix's queue
  SKIN.events = [];

  /* ---------- mounting: the dressing, the train on the track, the tunnel loop ---------- */
  SKIN.mount = function mount() {
    if (window.top !== window) return; // the intro reads this page in a hidden frame
    FX().catch((e) => console.error("mobil: fx failed to load", e));
    document.documentElement.classList.add("mb-tiled"); // the tiled bay (mobil.css keys the look on it)
    // the platform you walk along: the station drawn behind the page, then its dressing, then (wide screens) the walk
    const scene = import("./mobil/scene.js")
      .then((m) => {
        try {
          m.mount();
        } catch (e) {
          console.error("mobil: scene failed", e);
        }
      })
      .catch((e) => console.error(e));
    scene
      .then(() => import("./mobil/station.js"))
      .then((m) => {
        try {
          m.dress();
        } catch (e) {
          console.error("mobil: station failed", e);
        }
      })
      .catch((e) => console.error(e));
    import("./mobil/train.js")
      .then((m) => {
        try {
          m.track();
        } catch (e) {
          console.error("mobil: train failed", e);
        }
      })
      .catch((e) => console.error(e));
    import("./mobil/trolley.js")
      .then((m) => m.schedule())
      .catch((e) => console.error(e)); // the timetable (to run one now from the console: MOBIL.fire.trolley())
    scene
      .then(() => import("./mobil/cork.js"))
      .then((m) => {
        try {
          m.cork();
        } catch (e) {
          console.error("mobil: cork failed", e);
        }
      })
      .catch((e) => console.error(e));
    import("./mobil/limbo.js")
      .then((m) => {
        try {
          m.arm();
        } catch (e) {
          console.error("mobil: limbo failed", e);
        }
      })
      .catch((e) => console.error(e));
    import("./mobil/loop.js")
      .then((m) => {
        try {
          m.loop();
        } catch (e) {
          console.error("mobil: loop failed", e);
        }
      })
      .catch((e) => console.error(e))
      .then(() =>
        scene
          .then(() => import("./mobil/rail.js"))
          .then((m) => {
            try {
              m.rail();
            } catch (e) {
              console.error("mobil: rail failed", e);
            }
          })
          .catch((e) => console.error(e)),
      );
  };
})();
