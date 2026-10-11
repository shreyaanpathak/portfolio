/* ICEBERG HASHING (an illustration), drawn as a flooded cistern. Level 1: front-yard blocks of 4 slots,
   one hash each, as cages hung just under the waterline.
   Level 2: backyard bins of 2 slots, as overflow channels; a key gets two choices and goes to the emptier one.
   Level 3: a small chained hash table for the rare keys whose two bins were both full: drain grates in the
   sump with the chained keys hanging from them on real chains.
   Frame: 1000 x 720.
   init() receives the page's shared context from page/main.js. */
export default function init({
  $,
  reduce,
  once,
  sleep,
  esc,
  fnv,
  C,
  SKIN,
  SITE,
}) {
  const SKILLS = C.skills,
    CI = C.cistern,
    LV = Object.assign(
      {
        l1: ["Level 1", "front yard · 5 blocks × 4 slots"],
        l2: ["Level 2", "backyard · two choices, emptier bin"],
        l3: ["Level 3", "chained buckets · rare"],
      },
      SKIN.levels || {},
    );
  const L1 = {
    name: LV.l1[0],
    sub: LV.l1[1],
    x0: 250,
    x1: 756,
    y0: 196,
    y1: 372,
    cap: 4,
    blocks: CI.l1,
  };
  const L2 = {
    name: LV.l2[0],
    sub: LV.l2[1],
    x0: 360,
    x1: 650,
    y0: 414,
    y1: 484,
    cap: 2,
    blocks: CI.l2,
  };
  const L3 = {
    name: LV.l3[0],
    sub: LV.l3[1],
    xs: [445, 505, 565],
    y: 540,
    chainY: 592,
    gap: 48,
    buckets: CI.l3,
  };
  // where each overflowed key first hashed (a full level 1 block) and its two level 2 choices
  const HOME = CI.home,
    CHOICE = CI.choice;

  const ice = $("#ice");
  const px = (x) => x / 10 + "%",
    py = (y) => y / 7.2 + "%";
  // a chain: links alternately face-on (a ring) and edge-on (a bar), from y0 down to y1
  const chain = (x, y0, y1) => {
    let c = "";
    for (let y = y0, k = 0; y < y1 - 5; y += 7.5, k++)
      c +=
        k % 2
          ? `<rect class="link" x="${x - 1}" y="${(y + 0.5).toFixed(1)}" width="2" height="9" rx="1"/>`
          : `<ellipse class="link" cx="${x}" cy="${(y + 5).toFixed(1)}" rx="3.4" ry="5.2"/>`;
    return c;
  };
  const chainLines = L3.buckets
    .map((ch, b) => {
      const x = L3.xs[b];
      let c = "";
      if (!ch.length) return "";
      let y = L3.y + 13;
      ch.forEach((_, j) => {
        const ny = L3.chainY + j * L3.gap;
        c += chain(x, y, ny - 11);
        y = ny + 11;
      });
      return c + chain(x, y, L3.chainY + ch.length * L3.gap - 16);
    })
    .join("");
  // the level 1 cages hang from a beam above the water, two chains each
  const w1 = (L1.x1 - L1.x0) / L1.blocks.length;
  const hangers = L1.blocks
    .map((_, b) =>
      [0.28, 0.72]
        .map((f) => chain(+(L1.x0 + b * w1 + w1 * f).toFixed(1), 80, L1.y0))
        .join(""),
    )
    .join("");
  // the basin steps in at each level: wide under the waterline, narrower for level 2, a narrow sump for level 3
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
  const basin = BASIN.map((p) => p.join(",")).join(" "),
    basinD = "M" + BASIN.map((p) => p.join(" ")).join("L") + "Z";
  let wave = "M150 150";
  for (let x = 150; x < 850; x += 35)
    wave += `Q${x + 17.5} ${x % 70 ? 153 : 147} ${x + 35} 150`;
  const SILT = [
    [160, 160, 840, 385, 30],
    [330, 398, 680, 498, 12],
    [420, 512, 590, 690, 10],
  ];
  const silt = SILT.map(([x0, y0, x1, y1, n]) =>
    Array.from(
      { length: n },
      () =>
        `<circle cx="${(x0 + Math.random() * (x1 - x0)).toFixed(0)}" cy="${(y0 + Math.random() * (y1 - y0)).toFixed(0)}" r="${(0.6 + Math.random() * 1.2).toFixed(1)}" fill="rgba(190,220,245,${(0.08 + Math.random() * 0.18).toFixed(2)})"/>`,
    ).join(""),
  ).join("");
  let grate = "";
  for (let x = 430; x < 580; x += 12)
    grate += `<rect x="${x}" y="0" width="6" height="20" fill="#26313A"/>`;
  let rivets = "";
  for (let x = 20; x < 1000; x += 40)
    rivets += `<circle cx="${x}" cy="72" r="2" fill="#11181D"/><circle cx="${x - 0.6}" cy="71.4" r=".8" fill="rgba(220,235,250,.35)"/>`;
  const flooded =
    () => `<svg viewBox="0 0 1000 720" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <pattern id="cWall" patternUnits="userSpaceOnUse" width="300" height="300"><image href="textures/castle_brick_01.jpg" width="300" height="300" preserveAspectRatio="none" filter="url(#cCold)"/></pattern>
      <pattern id="cSteel" patternUnits="userSpaceOnUse" width="300" height="300"><image href="textures/blue_metal_plate.jpg" width="300" height="300" preserveAspectRatio="none"/></pattern>
      <linearGradient id="cWater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1C4A66" stop-opacity=".74"/><stop offset=".3" stop-color="#0B2738" stop-opacity=".84"/><stop offset="1" stop-color="#020508" stop-opacity=".96"/></linearGradient>
      <linearGradient id="cShaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E4F2FF" stop-opacity=".32"/><stop offset=".45" stop-color="#BFDDF5" stop-opacity=".1"/><stop offset="1" stop-color="#9CC4E8" stop-opacity="0"/></linearGradient>
      <radialGradient id="cGlow"><stop offset="0" stop-color="#DDF0FF" stop-opacity=".6"/><stop offset="1" stop-color="#9CC8F0" stop-opacity="0"/></radialGradient>
      <filter id="cSoft" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation="9"/></filter>
      <filter id="cCold"><feColorMatrix values=".21 .42 .08 0 0  .24 .47 .09 0 .005  .28 .55 .11 0 .02  0 0 0 1 0"/></filter>
    </defs>
    <rect width="1000" height="720" fill="#080C10"/><rect width="1000" height="720" fill="url(#cWall)"/><rect width="1000" height="720" fill="#03070B" opacity=".86"/>
    <polygon points="${basin}" fill="url(#cWater)"/>${silt}
    <polygon class="shaft" points="434,20 576,20 700,720 310,720" fill="url(#cShaft)" filter="url(#cSoft)"/>
    <polygon class="shaft s2" points="474,20 536,20 600,720 420,720" fill="url(#cShaft)" filter="url(#cSoft)"/>
    <path d="M0 150H1000V720H0Z${basinD}" fill-rule="evenodd" fill="url(#cWall)"/>
    <path d="M0 150H1000V720H0Z${basinD}" fill-rule="evenodd" fill="#05090D" opacity=".7"/>
    <path d="M150 150V392M320 392V505M410 505V700M850 150V392M690 392V505M600 505V700" stroke="rgba(0,0,0,.65)" stroke-width="4"/>
    <path d="M0 150.8H150M850 150.8H1000M150 392.8H320M690 392.8H850M320 505.8H410M600 505.8H690M410 699H600" stroke="rgba(190,220,245,.22)" stroke-width="1.6"/>
    <path d="${wave}" fill="none" stroke="rgba(190,225,250,.55)" stroke-width="1.4"/>
    <path d="M150 156H850" stroke="rgba(150,200,240,.08)" stroke-width="10"/>
    <ellipse cx="505" cy="12" rx="120" ry="40" fill="url(#cGlow)"/>
    <rect x="424" y="0" width="162" height="20" fill="#050606"/>${grate}
    <rect x="0" y="64" width="1000" height="16" fill="url(#cSteel)"/><rect x="0" y="64" width="1000" height="16" fill="#060A0E" opacity=".62"/>
    <path d="M0 64.6H1000M0 79.4H1000" stroke="rgba(0,0,0,.7)" stroke-width="1.2"/><path d="M0 65.8H1000" stroke="rgba(210,230,250,.18)"/>${rivets}
    <g>${hangers}</g><g>${chainLines}</g>
    <text x="24" y="136" font-family="IBM Plex Mono, monospace" font-size="12" fill="rgba(205,225,240,.55)">surface: your lookup starts here</text>
  </svg>`;
  // the backdrop is the theme's (SKIN.cistern draws its own 1000 x 720 frame around the same levels); the keys, cages,
  // bins and chains on top of it are the page's
  ice.innerHTML = SKIN.cistern
    ? SKIN.cistern({ L1, L2, L3, chain, w1 })
    : flooded();
  if (SKIN.cisternBubbles !== false)
    for (let b = 0; b < 10; b++) {
      const s = document.createElement("i");
      s.className = "bubble";
      s.style.left = 42 + b * 1.6 + Math.random() * 1.5 + "%";
      s.style.animationDuration = 7 + Math.random() * 6 + "s";
      s.style.animationDelay = -(Math.random() * 10) + "s";
      ice.appendChild(s);
    }
  const add = (cls, x, y, html, tag = "div") => {
    const el = document.createElement(tag);
    el.className = cls;
    el.style.left = px(x);
    el.style.top = py(y);
    el.innerHTML = html;
    ice.appendChild(el);
    return el;
  };
  const where = {},
    blk1 = [],
    blk2 = [],
    bkts = [],
    nulls = [];
  const center = { l1: [], l2: [], b: [] };
  [
    [L1, blk1, "l1"],
    [L2, blk2, "l2"],
  ].forEach(([lv, store, key], li) => {
    const w = (lv.x1 - lv.x0) / lv.blocks.length;
    add(
      "ice-lvl",
      0,
      (lv.y0 + lv.y1) / 2 - 14,
      `<b>${lv.name}</b>${lv.sub}`,
    ).style.left = "auto";
    lv.blocks.forEach((keys, bi) => {
      const bx = lv.x0 + bi * w;
      const b = add(
        "ice-blk " + (li ? "bin" : "cage"),
        bx + 5,
        lv.y0,
        `<span class="ice-cap">${li ? "bin" : "block"} ${bi} · ${keys.length}/${lv.cap}</span>`,
      );
      b.style.width = px(w - 10);
      b.style.height = py(lv.y1 - lv.y0);
      store.push(b);
      center[key].push([bx + w / 2, (lv.y0 + lv.y1) / 2]);
      const step = (lv.y1 - lv.y0 - 8) / lv.cap;
      for (let s = 0; s < lv.cap; s++) {
        const y = lv.y0 + 10 + step * (s + 0.5),
          k = keys[s];
        if (!k) {
          add("ice-slot", bx + w / 2, y, "empty");
          continue;
        }
        const ch = add("ice-chip", bx + w / 2, y, k, "button");
        ch.type = "button";
        ch.dataset.k = k;
        where[k] = li ? { level: 2, bin: bi } : { level: 1, block: bi };
      }
    });
  });
  add("ice-lvl", 0, L3.chainY - 14, `<b>${L3.name}</b>${L3.sub}`).style.left =
    "auto";
  L3.buckets.forEach((keys, b) => {
    const x = L3.xs[b];
    bkts.push(add("ice-bkt", x, L3.y, keys.length ? `b${b}` : `b${b} ∅`));
    center.b.push([x, L3.y]);
    keys.forEach((k, j) => {
      const ch = add("ice-chip", x, L3.chainY + j * L3.gap, k, "button");
      ch.type = "button";
      ch.dataset.k = k;
      where[k] = { level: 3, bucket: b, pos: j };
    });
    nulls.push(
      keys.length
        ? add("ice-null", x, L3.chainY + keys.length * L3.gap - 8, "∅")
        : bkts[b],
    );
  });
  const ping = add("ping", 505, 110, "", "i");
  $("#iceList").innerHTML =
    [L1, L2]
      .map(
        (lv) =>
          `<div><h4>${lv.name}, ${lv.sub}</h4><div class="row">${lv.blocks
            .flat()
            .map(
              (k) =>
                `<button type="button" class="ice-chip" data-k="${k}">${k}</button>`,
            )
            .join("")}</div></div>`,
      )
      .join("") +
    `<div><h4>${L3.name}, ${L3.sub}</h4>${L3.buckets.map((ch, b) => `<div class="row" style="margin-top:6px">b${b} → ${ch.map((k) => `<button type="button" class="ice-chip" data-k="${k}">${k}</button> →`).join(" ")} ∅</div>`).join("")}</div>`;
  $("#iceChips").innerHTML = CI.try
    .map((k) => `<button type="button" data-k="${k}">${k}</button>`)
    .join("");

  let pingAt = [505, 110],
    lookId = 0;
  function moveTo(to) {
    const from = pingAt;
    pingAt = to;
    ping.style.opacity = 1;
    if (reduce || !ping.animate) {
      ping.style.left = px(to[0]);
      ping.style.top = py(to[1]);
      return Promise.resolve();
    }
    const a = ping.animate(
      [
        { left: px(from[0]), top: py(from[1]) },
        { left: px(to[0]), top: py(to[1]) },
      ],
      { duration: 420, easing: "cubic-bezier(.16,1,.3,1)", fill: "forwards" },
    );
    // a timer backs up the animation's promise, which never settles while a tab is not painting
    return Promise.race([
      a.finished.catch(() => {}),
      new Promise((r) => setTimeout(r, 480)),
    ]).then(() => {
      a.cancel();
      ping.style.left = px(to[0]);
      ping.style.top = py(to[1]);
    });
  }
  async function iceLookup(raw) {
    const id = ++lookId,
      k = raw.trim().toLowerCase(),
      res = $("#iceRes");
    document
      .querySelectorAll(
        "#ice .checked, #ice .probe, #ice .walk, .ice-chip.found",
      )
      .forEach((e) => e.classList.remove("checked", "probe", "walk", "found"));
    if (!k) return;
    const w = where[k],
      h = fnv(k),
      lvl = w ? w.level : 4;
    const home = w && lvl === 1 ? w.block : (HOME[k] ?? [0, 1, 3][h % 3]);
    const [c1, c2] = CHOICE[k] || [h % 3, ((h % 3) + 1 + ((h >>> 5) % 2)) % 3];
    const steps = []; // [where the ping goes, element, class, path label, label style]
    steps.push([
      center.l1[home],
      blk1[home],
      lvl === 1 ? "probe" : "checked",
      `block ${home}`,
      lvl === 1 ? "ok" : "x",
    ]);
    if (lvl >= 2) {
      steps.push([
        center.l2[c1],
        blk2[c1],
        "checked",
        `bin ${c1}`,
        lvl === 2 && w.bin === c1 ? "" : "x",
      ]);
      steps.push([
        center.l2[c2],
        blk2[c2],
        "checked",
        `bin ${c2}`,
        lvl === 2 && w.bin === c2 ? "" : "x",
      ]);
      if (lvl === 2)
        steps.push([
          center.l2[w.bin],
          blk2[w.bin],
          "probe",
          `bin ${w.bin}`,
          "ok",
        ]);
    }
    if (lvl >= 3) {
      const b = w ? w.bucket : h % 3,
        keys = L3.buckets[b];
      steps.push([center.b[b], bkts[b], "probe", `b${b}`, ""]);
      for (let j = 0; j < keys.length; j++) {
        const el = ice.querySelector(`.ice-chip[data-k="${keys[j]}"]`),
          hit = keys[j] === k;
        steps.push([
          [L3.xs[b], L3.chainY + j * L3.gap],
          el,
          "walk",
          keys[j],
          hit ? "ok" : "x",
        ]);
        if (hit) break;
      }
      if (!w)
        steps.push([
          [L3.xs[b], keys.length ? L3.chainY + keys.length * L3.gap - 8 : L3.y],
          nulls[b],
          "probe",
          "∅",
          "x",
        ]);
    }
    const know = w
      ? `<div class="know hit">I know ${esc(k)}.</div>`
      : `<div class="know">Not in the cistern yet.</div>`;
    const why = [
      "",
      "One hash, one block, one look.",
      `Block ${home} was full, so it took the emptier of bins ${c1} and ${c2}.`,
      `Block ${home} and bins ${c1} and ${c2} were all full, so it was chained into level 3. Rare by design.`,
      "Checked its block, both bins and the whole chain.",
    ][lvl];
    const path = [];
    const drawRes = (done) =>
      (res.innerHTML =
        `<div class="path">surface ${path.map(([t, c]) => `→ <b class="${c}">${esc(t)}</b>`).join(" ")}</div>` +
        (done
          ? know +
            `<p>${w ? esc(SKILLS[k] || "") + " " : `“${esc(k)}” isn't stored. `}<span style="color:var(--muted)">${why}</span></p>`
          : `<div class="know">Sinking…</div><p>&nbsp;</p>`));
    pingAt = [505, 110];
    drawRes(false);
    for (const [at, el, cls, label, style] of steps) {
      await moveTo(at);
      if (id !== lookId) return;
      if (el) el.classList.add(cls);
      path.push([label, style]);
      drawRes(false);
      await sleep(lvl === 1 ? 60 : 220);
      if (id !== lookId) return;
    }
    drawRes(true);
    ping.style.opacity = 0;
    if (w)
      document
        .querySelectorAll(`.ice-chip[data-k="${CSS.escape(k)}"]`)
        .forEach((c) => c.classList.add("found"));
  }
  $("#iceForm").addEventListener("submit", (e) => {
    e.preventDefault();
    iceLookup($("#iceKey").value);
  });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("#iceChips button, .ice-chip");
    if (!b) return;
    $("#iceKey").value = b.dataset.k;
    iceLookup(b.dataset.k);
  });
  once(
    $("#iceRes"),
    () =>
      setTimeout(() => {
        $("#iceKey").value = CI.try[1];
        iceLookup(CI.try[1]);
      }, 500),
    0.6,
  );
  SITE.cistern = { lookup: iceLookup, where, SKILLS };
}
