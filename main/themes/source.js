/* THE SOURCE: the machines' mainframe, as the blinded Neo sees it. No walls, only light: filaments, streaks and
   pinpoint lights, molten gold burning to white where it's hottest, dark umber in the gaps. Things are dark at the
   core and outlined in light. This world is the reward for letting Smith in; it is applied the moment he's gone.
   source.css is its look. This script sets the hooks the page is built with (window.SKIN, see
   docs/superpowers/specs/theme-contract.md): the DRAM bank as gold code that cools to embers, the latency panel as
   four light columns, the photos burned into gold, the cistern as a tower of light, the WAL, DiskANN and the phone.
   What runs after the page is built lives in source/: the Machine City behind the page (city*.js), the bus as a
   braid of light and the lanes as nerves (lanes.js), the ambient life of the page (glow.js) and the Matrix effects
   seen in gold (fx.js). Colour: #060302 and umber, molten gold #FFC24A, white-hot #FFF6DD only for things carrying
   power, ember #FF8A2A for heat, Smith's burning red-black for danger, green only where the Matrix itself intrudes. */
(() => {
  const SKIN = (window.SKIN = window.SKIN || {});
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const GOLD = "#FFC24A",
    HOT = "#FFF6DD",
    EMBER = "#FF8A2A",
    RED = "#D8361C";
  const GL = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789Z:.=*+-<>";
  // seeded randomness, so the tower and the backdrops are the same on every visit
  const seeded = (s) => () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const f1 = (v) => v.toFixed(1);

  SKIN.id = "source";
  SKIN.sound = { bed: "amb_source", vol: 0.4, music: "morpheus_moment" }; // (the cured world: a warm choir; the score's A Morpheus Moment: page/sound.js)
  SKIN.copy = {
    "#skills h2": "Skills, stored in a <em>tower of light.</em>",
    "#skills .lede":
      "Every key hashes to one block in the broad base of the tower. If that block is full it gets two choices higher up and takes the emptier bin. Only when both are full does it climb to the chained lists at the tip of the spire.",
    "#iceRes p":
      "Every lookup starts at the base and climbs only as high as it has to.",
  };

  /* ---------- DRAM: the name in gold code, cooling from gold to ember to dark; the refresh is a white-hot sweep ---------- */
  // heat, hottest first: white-hot, the golds, ember, red ember, and a cinder for a cell whose charge is gone
  const RAMP = [
    [255, 250, 236, 1],
    [255, 232, 168, 1],
    [255, 212, 110, 1],
    [255, 194, 74, 0.95],
    [246, 166, 56, 0.9],
    [255, 138, 42, 0.85],
    [224, 100, 30, 0.75],
    [180, 66, 24, 0.62],
    [130, 44, 20, 0.5],
    [92, 34, 16, 0.34],
  ];
  const heat = (q) =>
    q > 0.985 ? 0 : Math.min(8, 1 + Math.round(((0.985 - q) / 0.685) * 7));
  // under each lit glyph, a faint warm halo (the page draws these additively, so clusters of cells read as molten)
  function halo(cell, dpr, L) {
    const S = cell * 2,
      s = Math.round(S * dpr),
      cv = document.createElement("canvas"),
      b = cv.getContext("2d");
    cv.width = s * (L + 2);
    cv.height = s;
    b.scale(s / S, s / S);
    for (let l = 0; l < L; l++) {
      const q = 0.3 + (0.7 * (l + 0.5)) / L,
        [r, g, bl] = RAMP[heat(q)],
        x = l * S + S / 2,
        gr = b.createRadialGradient(x, S / 2, 0, x, S / 2, S / 2);
      gr.addColorStop(
        0,
        `rgba(${r},${g},${bl},${(0.05 + 0.13 * q).toFixed(3)})`,
      );
      gr.addColorStop(1, `rgba(${r},${g},${bl},0)`);
      b.fillStyle = gr;
      b.fillRect(l * S, 0, S, S);
    }
    // frame L: a dead cell (its cinder glyph is drawn on top); L + 1: an empty socket, one dim point of the carpet
    b.fillStyle = "rgba(168,112,52,.2)";
    b.fillRect((L + 1) * S + S / 2 - 0.5, S / 2 - 0.5, 1, 1);
    return { cv, S, s };
  }
  let sheet = null;
  if (document.fonts)
    document.fonts.ready.then(() => {
      sheet = null;
    });
  function glyphs(cell, dpr) {
    const key = cell + "|" + dpr;
    if (sheet && sheet.key === key) return sheet;
    const s = Math.round(cell * dpr),
      cv = document.createElement("canvas"),
      x = cv.getContext("2d");
    cv.width = GL.length * s;
    cv.height = RAMP.length * s;
    x.font = `600 ${Math.round(s * 0.95)}px "IBM Plex Mono", ui-monospace, monospace`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    RAMP.forEach(([r, g, b, a], k) => {
      x.shadowBlur = k < 2 ? s * 0.6 : 0;
      x.shadowColor = "rgba(255,214,140,.9)";
      x.fillStyle = `rgba(${r},${g},${b},${a})`;
      for (let i = 0; i < GL.length; i++)
        x.fillText(GL[i], i * s + s / 2, k * s + s * 0.54);
    });
    return (sheet = { key, cv, s });
  }
  let G = null; // which glyph each cell shows; a few change every frame
  function goldCode(c, st) {
    const { cols, rows, cell, gut, TOP, bits, drawn, charge, refreshing, row } =
        st,
      n = cols * rows,
      dpr = c.getTransform().a,
      sh = glyphs(cell, dpr);
    if (!G || G.length !== n)
      G = new Uint8Array(n).map(() => (Math.random() * GL.length) | 0);
    if (!reduce)
      for (let m = (n * 0.006) | 0; m > 0; m--)
        G[(Math.random() * n) | 0] = (Math.random() * GL.length) | 0;
    c.globalCompositeOperation = "lighter";
    for (let y = 0; y < rows; y++) {
      const swept = refreshing && !reduce && y <= row && y > row - 2;
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        if (!bits[i] && !drawn[i]) continue; // (the picture's code, and what you wrote: the same gold)
        const q = charge[i],
          k = swept && bits[i] ? 0 : q <= 0.3 ? 9 : heat(q); // (only the picture's rows are refreshed)
        c.drawImage(
          sh.cv,
          G[i] * sh.s,
          k * sh.s,
          sh.s,
          sh.s,
          gut + x * cell,
          TOP + y * cell,
          cell,
          cell,
        );
      }
    }
    if (refreshing && !reduce) {
      // the sweep itself: a white-hot line with a short bloom
      const sy = TOP + row * cell + cell,
        g = c.createLinearGradient(0, sy - 6, 0, sy + 6);
      g.addColorStop(0, "rgba(255,246,221,0)");
      g.addColorStop(0.5, "rgba(255,246,221,.42)");
      g.addColorStop(1, "rgba(255,246,221,0)");
      c.fillStyle = g;
      c.fillRect(gut - 7, sy - 6, cols * cell + 7, 12);
    }
    c.globalCompositeOperation = "source-over";
  }
  function dramGlass(gc, W, H) {
    const vg = gc.createRadialGradient(
      W / 2,
      H / 2,
      Math.min(W, H) * 0.3,
      W / 2,
      H / 2,
      Math.hypot(W, H) * 0.6,
    );
    vg.addColorStop(0, "rgba(6,3,2,0)");
    vg.addColorStop(1, "rgba(6,3,2,.72)");
    gc.fillStyle = vg;
    gc.fillRect(0, 0, W, H);
  }
  SKIN.dram = {
    cells: halo,
    glass: dramGlass,
    over: goldCode,
    blend: "lighter",
    levels: 12,
    fps: 30,
    ink: {
      addr: "rgba(168,140,94,.62)",
      hi: HOT,
      rule: "rgba(255,194,74,.2)",
      cross: "rgba(255,194,74,.06)",
      sweep: "255,246,221",
      line: HOT,
    },
    labels: {
      refreshing: "refreshing",
      leaking: "cooling",
      idle: "waiting for the bus",
      ref: "REF row",
      wr: "WR row",
    },
  };

  /* ---------- latency: four columns of light, each a flare as high as its value ---------- */
  SKIN.gauges = {
    colors: [HOT, GOLD, EMBER, RED],
    make(name, color) {
      const el = document.createElement("div");
      el.className = "gauge sx-flare";
      el.style.setProperty("--c", color);
      el.innerHTML = `<div class="col"><i class="beam"></i><i class="star"></i></div><span>${name}</span><b>…</b>`;
      return el;
    },
    set(el, v, mx, text) {
      el.style.setProperty(
        "--f",
        Math.max(0.04, Math.min(1, v / mx)).toFixed(3),
      );
      el.querySelector("b").textContent = text;
    },
  };
  // the strip under them: frame times as a filament of light; p95 an ember line, p99 spikes flare white
  SKIN.spark = (sc, w, h, st) => {
    const { recent, p95, p99, mx, total } = st,
      pen = w - 8,
      bw = pen / 120;
    sc.strokeStyle = "rgba(255,194,74,.08)";
    sc.lineWidth = 1;
    sc.beginPath();
    for (let x = pen - ((total * bw) % 12); x > 0; x -= 12) {
      sc.moveTo(Math.round(x) + 0.5, 0);
      sc.lineTo(Math.round(x) + 0.5, h);
    }
    sc.stroke();
    const yOf = (v) => h - 4 - Math.min(1, v / mx) * (h - 8);
    if (st.count) {
      sc.setLineDash([2, 4]);
      sc.strokeStyle = "rgba(255,138,42,.55)";
      sc.beginPath();
      sc.moveTo(0, Math.round(yOf(p95)) + 0.5);
      sc.lineTo(w, Math.round(yOf(p95)) + 0.5);
      sc.stroke();
      sc.setLineDash([]);
    }
    if (!recent.length) return;
    const xOf = (i) => pen - (recent.length - 1 - i) * bw;
    sc.lineJoin = "round";
    sc.beginPath();
    recent.forEach((v, i) =>
      i ? sc.lineTo(xOf(i), yOf(v)) : sc.moveTo(xOf(i), yOf(v)),
    );
    sc.strokeStyle = "rgba(255,170,60,.22)";
    sc.lineWidth = 4;
    sc.stroke();
    sc.strokeStyle = GOLD;
    sc.lineWidth = 1.2;
    sc.stroke();
    recent.forEach((v, i) => {
      if (v < p99) return;
      const x = xOf(i),
        y = yOf(v);
      sc.fillStyle = "rgba(255,246,221,.35)";
      sc.fillRect(x - 4, y - 0.5, 8, 1);
      sc.fillRect(x - 0.5, y - 4, 1, 8);
      sc.fillStyle = HOT;
      sc.fillRect(x - 1, y - 1, 2, 2);
    });
    const py = yOf(recent[recent.length - 1]);
    sc.shadowColor = GOLD;
    sc.shadowBlur = 8;
    sc.fillStyle = HOT;
    sc.beginPath();
    sc.arc(pen, py, 2, 0, Math.PI * 2);
    sc.fill();
    sc.shadowBlur = 0;
  };

  /* ---------- photos: burned into gold. Black, umber, gold and white, with the edges burning brightest ---------- */
  const TONE = [
    [0, 6, 3, 1],
    [0.2, 38, 18, 6],
    [0.42, 112, 58, 16],
    [0.62, 236, 160, 52],
    [0.8, 255, 210, 120],
    [1, 255, 250, 236],
  ];
  const LUT = (() => {
    const t = new Uint8Array(256 * 3);
    for (let i = 0; i < 256; i++) {
      const v = i / 255,
        k = TONE.findIndex((s) => s[0] >= v),
        a = TONE[Math.max(0, k - 1)],
        b = TONE[Math.max(0, k)],
        f = b[0] > a[0] ? (v - a[0]) / (b[0] - a[0]) : 0;
      for (let c = 0; c < 3; c++)
        t[i * 3 + c] = Math.round(a[c + 1] + (b[c + 1] - a[c + 1]) * f);
    }
    return t;
  })();
  SKIN.photo = (img) => {
    if (img.dataset.sx) return;
    img.dataset.sx = "1";
    try {
      const w = Math.min(900, img.naturalWidth),
        h = Math.round((img.naturalHeight * w) / img.naturalWidth);
      const cv = document.createElement("canvas");
      cv.width = w;
      cv.height = h;
      const c = cv.getContext("2d", { willReadFrequently: true });
      c.drawImage(img, 0, 0, w, h);
      const id = c.getImageData(0, 0, w, h),
        d = id.data,
        L = new Float32Array(w * h);
      for (let i = 0; i < w * h; i++)
        L[i] =
          (d[i * 4] * 0.2126 + d[i * 4 + 1] * 0.7152 + d[i * 4 + 2] * 0.0722) /
          255;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x,
            l = L[i];
          const gx = x > 0 && x < w - 1 ? L[i + 1] - L[i - 1] : 0,
            gy = y > 0 && y < h - 1 ? L[i + w] - L[i - w] : 0;
          const tone = Math.pow(
              Math.max(0, Math.min(1, (l - 0.08) / 0.86)),
              1.6,
            ),
            edge = Math.min(1, Math.hypot(gx, gy) * 2.4);
          const v =
            Math.min(255, Math.round((tone * 0.78 + edge * 0.9) * 255)) * 3;
          d[i * 4] = LUT[v];
          d[i * 4 + 1] = LUT[v + 1];
          d[i * 4 + 2] = LUT[v + 2];
        }
      c.putImageData(id, 0, 0);
      cv.toBlob(
        (b) => {
          if (!b) return img.classList.add("sx-tone", "sx-raw");
          img.src = URL.createObjectURL(b);
          img.classList.add("sx-tone");
        },
        "image/jpeg",
        0.9,
      );
    } catch {
      img.classList.add("sx-tone", "sx-raw");
    } // a photo the canvas can't read is tinted gold instead
  };

  /* ---------- skills: the cistern becomes a tower of light ----------
     The page lays the levels out top to bottom (wide level 1 at the top, the chains hanging at the bottom). The stage
     is drawn upside down (source.css flips it, and flips its labels back), so level 1 is the broad base on the
     ground, level 2 the narrower middle, and level 3's chains run up the spire. This backdrop is drawn the right way
     up inside a group that undoes the flip; V(y) turns a page y into the tower's. */
  const V = (y) => 720 - y;
  function towerArt({ L1, L2, L3 }) {
    SKIN._ice = { L1, L2, L3 };
    const R = seeded(303),
      pts = (a) => a.map((p) => p.map(f1).join(",")).join(" ");
    const ground = 578,
      gate = [505, V(110)];
    const T1 = [
        [212, ground],
        [794, ground],
        [778, 334],
        [228, 334],
      ],
      T2 = [
        [332, 334],
        [678, 334],
        [666, 214],
        [344, 214],
      ];
    const side = [
      [404, 214],
      [413, 166],
      [426, 118],
      [444, 74],
      [468, 38],
      [490, 14],
      [505, 2],
    ];
    const T3 = [
      ...side,
      ...side
        .slice(0, -1)
        .reverse()
        .map(([x, y]) => [1010 - x, y]),
    ];
    // the carpet of points the tower rises from, thicker toward the horizon
    let carpet = "";
    for (let k = 0; k < 340; k++) {
      const t = R() ** 1.7,
        y = ground + 4 + t * (716 - ground),
        x = R() * 1000,
        r = 0.35 + t * 1.5,
        c = R();
      carpet += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r.toFixed(2)}" fill="${c < 0.7 ? GOLD : c < 0.88 ? HOT : EMBER}" opacity="${(0.2 + R() * 0.7).toFixed(2)}"/>`;
    }
    let streets = "";
    for (let k = -6; k <= 6; k++)
      if (k) streets += `M505 ${ground}L${505 + k * 150} 720`;
    // far spires on both sides, hazy
    let far = "";
    [
      [46, 210],
      [92, 300],
      [148, 170],
      [178, 250],
      [826, 240],
      [868, 330],
      [918, 190],
      [962, 270],
    ].forEach(([x, hgt]) => {
      const w = 10 + hgt * 0.08;
      let d = "";
      for (let j = -2; j <= 2; j++)
        d += `M${f1(x + (j * w) / 5)} ${ground}L${f1(x + j * 1.2)} ${f1(ground - hgt * (0.86 + R() * 0.14))}`;
      far += `<path d="${d}" stroke="${GOLD}" stroke-width=".8" opacity="${(0.14 + R() * 0.14).toFixed(2)}"/><circle cx="${x}" cy="${f1(ground - hgt)}" r="1.6" fill="${HOT}" opacity=".7"/>`;
    });
    // inside each tier: vertical streaks (some brighter, like light flowing up), crossed by a faint diagonal weave
    const lattice = (poly, id) => {
      const xs = poly.map((p) => p[0]),
        ys = poly.map((p) => p[1]),
        x0 = Math.min(...xs),
        x1 = Math.max(...xs),
        y0 = Math.min(...ys),
        y1 = Math.max(...ys);
      let v = "",
        hi = "",
        w = "";
      for (let x = x0 + 9; x < x1; x += 17) {
        const bright = R() < 0.22,
          top = y0 + (bright ? R() * (y1 - y0) * 0.5 : 0);
        if (bright) hi += `M${f1(x)} ${y1}V${f1(top)}`;
        else v += `M${f1(x)} ${y1}V${y0}`;
      }
      for (let x = x0 - (y1 - y0); x < x1; x += 34) {
        w += `M${f1(x)} ${y1}L${f1(x + (y1 - y0) * 0.58)} ${y0}M${f1(x + (y1 - y0) * 0.58)} ${y1}L${f1(x)} ${y0}`;
      }
      return `<clipPath id="sxT${id}"><polygon points="${pts(poly)}"/></clipPath><g clip-path="url(#sxT${id})" fill="none">
        <path d="${w}" stroke="${GOLD}" stroke-width=".6" opacity=".06"/><path d="${v}" stroke="${GOLD}" stroke-width=".8" opacity=".13"/>
        <path d="${hi}" stroke="url(#sxStreak)" stroke-width="1.3"/></g>`;
    };
    // the routes a lookup can take: from the gate to every block, from the base to every bin, from the bins to every bucket
    const w2 = (L2.x1 - L2.x0) / L2.blocks.length,
      c1 = L1.blocks.map(
        (_, b) => L1.x0 + ((b + 0.5) * (L1.x1 - L1.x0)) / L1.blocks.length,
      ),
      c2 = L2.blocks.map((_, b) => L2.x0 + (b + 0.5) * w2);
    // (level 1's blocks run from V(L1.y0) at their foot up to V(L1.y1); the same for level 2)
    let routes = c1
      .map(
        (x) =>
          `M${gate[0]} ${f1(gate[1])}C${gate[0]} ${ground - 6} ${f1(x)} ${ground + 30} ${f1(x)} ${V(L1.y0) + 2}`,
      )
      .join("");
    routes +=
      c2
        .map((x) => `M${f1(x)} ${V(L1.y1) - 2}L${f1(x)} ${V(L2.y0) + 2}`)
        .join("") +
      L3.xs
        .map((x) => `M${f1(x)} ${V(L2.y1) - 2}L${x} ${V(L3.y) + 13}`)
        .join("");
    // the chains of light up the spire, from each bucket through its keys
    let chains = "",
      knots = "";
    L3.buckets.forEach((ch, b) => {
      if (!ch.length) return;
      const x = L3.xs[b],
        top = V(L3.chainY + ch.length * L3.gap - 8);
      chains += `M${x} ${V(L3.y) - 12}V${f1(top)}`;
      ch.forEach((_, j) => {
        knots += `<circle cx="${x}" cy="${V(L3.chainY + j * L3.gap)}" r="15" fill="url(#sxKnot)"/>`;
      });
    });
    const outline = [T1, T2, T3]
      .map((p) => `<polygon points="${pts(p)}"/>`)
      .join("");
    const corners = [
      ...T1,
      ...T2,
      ...side.slice(0, 3),
      ...side.slice(0, 3).map(([x, y]) => [1010 - x, y]),
    ]
      .map(([x, y]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="1.7"/>`)
      .join("");
    return `<svg viewBox="0 0 1000 720" preserveAspectRatio="none" aria-hidden="true"><defs>
      <radialGradient id="sxAura" cx=".5" cy=".55" r=".55"><stop offset="0" stop-color="#FF9A36" stop-opacity=".16"/><stop offset=".55" stop-color="#7A3A10" stop-opacity=".07"/><stop offset="1" stop-color="#060302" stop-opacity="0"/></radialGradient>
      <radialGradient id="sxHorizon" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${GOLD}" stop-opacity=".3"/><stop offset=".4" stop-color="${EMBER}" stop-opacity=".1"/><stop offset="1" stop-color="${EMBER}" stop-opacity="0"/></radialGradient>
      <radialGradient id="sxKnot"><stop offset="0" stop-color="${HOT}" stop-opacity=".55"/><stop offset=".3" stop-color="${GOLD}" stop-opacity=".22"/><stop offset="1" stop-color="${GOLD}" stop-opacity="0"/></radialGradient>
      <radialGradient id="sxTip"><stop offset="0" stop-color="${HOT}"/><stop offset=".25" stop-color="${GOLD}" stop-opacity=".5"/><stop offset="1" stop-color="${GOLD}" stop-opacity="0"/></radialGradient>
      <linearGradient id="sxStreak" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${GOLD}" stop-opacity=".1"/><stop offset=".7" stop-color="${GOLD}" stop-opacity=".55"/><stop offset="1" stop-color="${HOT}" stop-opacity=".9"/></linearGradient>
      <linearGradient id="sxCore" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0E0703"/><stop offset="1" stop-color="#070302"/></linearGradient>
      <filter id="sxBloom" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="4"/></filter>
      <filter id="sxHaze"><feGaussianBlur stdDeviation="1.1"/></filter>
    </defs><g transform="matrix(1 0 0 -1 0 720)">
      <rect width="1000" height="720" fill="#050201"/><ellipse cx="505" cy="380" rx="470" ry="420" fill="url(#sxAura)"/>
      <ellipse cx="505" cy="${ground}" rx="600" ry="54" fill="url(#sxHorizon)"/>
      <g fill="none" filter="url(#sxHaze)">${far}</g>
      <path d="${streets}" stroke="${GOLD}" stroke-width=".6" opacity=".09" fill="none"/>${carpet}
      <g fill="url(#sxCore)" opacity=".94">${outline}</g>
      ${lattice(T1, 1)}${lattice(T2, 2)}${lattice(T3, 3)}
      <path d="${routes}" fill="none" stroke="${GOLD}" stroke-width=".9" opacity=".2"/>
      <g fill="none" stroke="${GOLD}" stroke-width="7" opacity=".26" filter="url(#sxBloom)">${outline}</g>
      <g fill="none" stroke="${GOLD}" stroke-width="1.3" stroke-linejoin="round" opacity=".85">${outline}</g>
      <path d="M200 ${ground}H806M216 334H790M332 214H678" stroke="${HOT}" stroke-width="1" opacity=".7"/>
      <g fill="${HOT}">${corners}</g>
      <path d="${chains}" stroke="${GOLD}" stroke-width="6" opacity=".25" filter="url(#sxBloom)"/><path d="${chains}" stroke="${GOLD}" stroke-width="1.6"/>${knots}
      <circle cx="505" cy="4" r="26" fill="url(#sxTip)"/><path d="M505 -26V34M475 4H535" stroke="${HOT}" stroke-width=".9" opacity=".8"/>
      <circle cx="${gate[0]}" cy="${f1(gate[1])}" r="20" fill="url(#sxKnot)"/><circle cx="${gate[0]}" cy="${f1(gate[1])}" r="2.6" fill="${HOT}"/>
      <text x="24" y="704" font-family="IBM Plex Mono, monospace" font-size="12" fill="rgba(168,140,94,.8)">ground: every lookup starts at the gate</text>
    </g></svg>`;
  }
  SKIN.cistern = towerArt;
  SKIN.cisternBubbles = false;
  SKIN.levels = {
    l1: ["Level 1", "the base · 5 blocks × 4 slots"],
    l2: ["Level 2", "the middle · two choices, emptier bin"],
    l3: ["Level 3", "the spire · chained keys, rare"],
  };

  /* ---------- the WAL: nodes lighting up along a filament ---------- */
  SKIN.wal = {
    sync: "fsync · burned in",
    title: (n) =>
      `${n} records burned in. The rest of the log lives on LinkedIn.`,
  };

  /* ---------- DiskANN: a web of gold filaments, gently curved like living tendrils ---------- */
  SKIN.ann = {
    curve(a, b) {
      const dx = b.x - a.x,
        dy = b.y - a.y,
        s = (a.x + b.y) % 2 ? 1 : -1;
      return `M${a.x} ${a.y}C${f1(a.x + dx * 0.3 - dy * 0.2 * s)} ${f1(a.y + dy * 0.3 + dx * 0.2 * s)} ${f1(a.x + dx * 0.72 - dy * 0.05 * s)} ${f1(a.y + dy * 0.72 + dx * 0.05 * s)} ${b.x} ${b.y}`;
    },
    backdrop: (() => {
      const R = seeded(11);
      let pts = "";
      for (let k = 0; k < 150; k++)
        pts += `<circle cx="${f1(R() * 1000)}" cy="${f1(R() * 656)}" r="${(0.4 + R() * 0.9).toFixed(2)}" fill="${R() < 0.8 ? GOLD : HOT}" opacity="${(0.08 + R() * 0.3).toFixed(2)}"/>`;
      return `<defs><radialGradient id="sxWeb" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="${GOLD}" stop-opacity=".07"/><stop offset="1" stop-color="${GOLD}" stop-opacity="0"/></radialGradient></defs><rect width="1000" height="656" fill="url(#sxWeb)"/>${pts}`;
    })(),
  };

  /* ---------- contact: the connection itself, a node of light; answering bursts like Neo's cross ---------- */
  SKIN.phone = (btn) => {
    let rays = "";
    const R = seeded(9);
    for (let k = 0; k < 28; k++) {
      const a = (k / 28) * Math.PI * 2 + R() * 0.1,
        r0 = 66 + R() * 4,
        r1 = r0 + 6 + R() * 16;
      rays += `M${f1(80 + Math.cos(a) * r0)} ${f1(80 + Math.sin(a) * r0)}L${f1(80 + Math.cos(a) * r1)} ${f1(80 + Math.sin(a) * r1)}`;
    }
    btn.innerHTML = `<svg viewBox="0 0 160 160" aria-hidden="true"><defs>
        <radialGradient id="sxPhAura"><stop offset=".45" stop-color="${GOLD}" stop-opacity=".22"/><stop offset="1" stop-color="${GOLD}" stop-opacity="0"/></radialGradient>
        <radialGradient id="sxPhCore" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#2A1606"/><stop offset=".7" stop-color="#0C0603"/><stop offset="1" stop-color="#050201"/></radialGradient>
        <linearGradient id="sxRayH"><stop offset="0" stop-color="${HOT}" stop-opacity="0"/><stop offset=".5" stop-color="${HOT}"/><stop offset="1" stop-color="${HOT}" stop-opacity="0"/></linearGradient>
        <linearGradient id="sxRayV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${HOT}" stop-opacity="0"/><stop offset=".5" stop-color="${HOT}"/><stop offset="1" stop-color="${HOT}" stop-opacity="0"/></linearGradient></defs>
      <circle class="aura" cx="80" cy="80" r="80" fill="url(#sxPhAura)"/>
      <path class="rays" d="${rays}" stroke="${GOLD}" stroke-width=".9" stroke-linecap="round" fill="none"/>
      <circle cx="80" cy="80" r="60" fill="none" stroke="${GOLD}" stroke-width=".7" stroke-dasharray="2 5" opacity=".6"/>
      <circle class="core" cx="80" cy="80" r="46" fill="url(#sxPhCore)" stroke="${GOLD}" stroke-width="1.4"/>
      <g class="waves" fill="none" stroke="${GOLD}" stroke-linecap="round"><path d="M138 66q6 14 0 28"/><path d="M146 58q10 22 0 44"/><path d="M22 66q-6 14 0 28"/><path d="M14 58q-10 22 0 44"/></g>
      <g class="handset"><path d="M57 63c4-6 11-7 15-3l5 5c2 2 2 5 0 7l-4 3c2 5 7 10 12 12l3-4c2-2 5-2 7 0l5 5c4 4 3 11-3 15c-10 6-33-4-43-14c-10-10-20-33-13-43z" fill="#0A0502" stroke="${GOLD}" stroke-width="1.6" stroke-linejoin="round"/></g>
      <g class="burst"><rect x="-120" y="78.6" width="400" height="2.8" fill="url(#sxRayH)"/><rect x="78.6" y="-120" width="2.8" height="400" fill="url(#sxRayV)"/>
        <path d="M80 80C64 70 40 46 2 44M80 80C62 76 34 72 0 84M80 80C64 90 42 108 6 120M80 80C96 70 120 46 158 44M80 80C98 76 126 72 160 84M80 80C96 90 118 108 154 120" fill="none" stroke="${GOLD}" stroke-width="1.1" stroke-linecap="round"/>
        <circle cx="80" cy="80" r="9" fill="${HOT}"/></g>
    </svg>`;
  };

  /* ---------- the Matrix, seen in gold. The effects themselves load with fx.js; the code's colour is needed at once ---------- */
  SKIN.fx = {
    arrival: (api) => import("./source/enter.js").then((m) => m.enter(api)), // a gold door opening
    code: { head: HOT, rgb: "255,194,74", glow: "#FFE3A2" },
    tribar: {
      faces: ["#1C0F05", "#2A1707", "#110904"],
      lane: GOLD,
      edge: GOLD,
      loop: HOT,
      glow: "rgba(255,194,74,.95)",
    },
  };

  /* ---------- after the page is built: the chips' cross-burst, the panels' rims, the chains' light ---------- */
  const RIMS =
    "main .panel, main .lat, main .card, main .rec.ckpt, main .qa, main .ice-stage";
  const XB =
    '<i class="sx-xb" aria-hidden="true"><svg viewBox="-60 -40 120 80"><path d="M0 0C-12 -6 -26 -18 -52 -20M0 0C-14 -1 -32 2 -56 -4M0 0C-12 6 -28 16 -50 24M0 0C12 -6 26 -18 52 -20M0 0C14 -1 32 2 56 -4M0 0C12 6 28 16 50 24"/></svg></i>';
  // each rim's spark starts somewhere different on its way round
  SKIN._rim = () =>
    document.querySelectorAll(RIMS).forEach((el) => {
      if (!el.querySelector(":scope > .sx-rim"))
        el.insertAdjacentHTML(
          "beforeend",
          `<i class="sx-rim" aria-hidden="true" style="--d:-${(Math.random() * 18).toFixed(1)}s"></i>`,
        );
    });
  SKIN.built = (SITE) => {
    (SITE.sections || []).forEach((sec) => {
      const chip = sec.querySelector(":scope > .chip");
      if (chip && !chip.querySelector(".sx-xb"))
        chip.insertAdjacentHTML("beforeend", XB);
    });
    SKIN._rim();
    const ice = document.getElementById("ice"),
      I = SKIN._ice;
    if (ice && I)
      I.L3.buckets.forEach((ch, b) => {
        if (!ch.length) return;
        const y0 = I.L3.y + 13,
          y1 = I.L3.chainY + ch.length * I.L3.gap - 8,
          el = document.createElement("i");
        el.className = "sx-chain";
        el.setAttribute("aria-hidden", "true");
        Object.assign(el.style, {
          left: I.L3.xs[b] / 10 + "%",
          top: y0 / 7.2 + "%",
          height: (y1 - y0) / 7.2 + "%",
          animationDelay: -b * 1.3 + "s",
        });
        ice.appendChild(el);
      });
  };

  /* ---------- once everything is up: the city, the braid and the nerves, the page's life, the effects ---------- */
  SKIN.mount = function mount() {
    if (window.top !== window) return; // the intro reads this page in a hidden frame
    window.SOURCE = window.SOURCE || { fire: {} };
    const load = (name, use) =>
      import(`./source/${name}.js`)
        .then((m) => {
          try {
            use(m);
          } catch (e) {
            console.error("source: " + name, e);
          }
        })
        .catch((e) => console.error("source: " + name + " failed to load", e));
    load("lanes", (m) => m.default(SKIN));
    load("city", (m) => m.default(SKIN));
    load("glow", (m) => m.default(SKIN));
    load("fx", (m) => Object.assign(SKIN.fx, m.default(SKIN)));
  };
  // the world's own event, one at a time with the Matrix layer's: a surge runs down the bus
  SKIN.events = [
    {
      name: "surge",
      every: [40, 80],
      run: () =>
        window.SOURCE && window.SOURCE.fire.surge
          ? window.SOURCE.fire.surge()
          : null,
    },
  ];
})();
