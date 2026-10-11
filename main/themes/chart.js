/* THE NAVIGATION CHART: where the visitor chooses where to go. A panel in the middle of the screen, like the
   operator's display on the ship, with a map of everywhere the worlds are:
     the Matrix (top: a green grid, code falling faintly)   Room 303, the White Room, the Source, and Agent Smith
     limbo (the line between)                               Mobil Ave
     the real world (bottom: rock and haze)                 the Fields' pod towers on the surface, the tunnels' arches
                                                            below, the Last City's dome deepest, 01's spires past the storm
   Every place is a badge with its own mark, in its world's colour; a locked one is dark, a "?" whose hint shows when
   you look at it. Choosing a place lights the route from where you are (and says how far it is), and Set course
   travels there. Above the map, the operator speaks: "Where to?", new coordinates when a world unlocks, or a warning.
   CHART.open({to, lines, auto}) opens it (to: a place to pre-select; lines: what the operator says; auto: closes by
   itself, with no choice to make); it resolves when the chart closes. THEMES (themes.js) owns the registry and
   the travelling. A transmission is heard breaking in (the radio's beep and its static: window.SFX, shared/sfx.js). */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
  const esc = (s) =>
    String(s).replace(
      /[<>&"]/g,
      (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c],
    );

  // where each place sits on the 1000 x 620 map
  // the real world is in layers: the Fields and 01 out on the surface, the tunnels under both, the Last City deepest
  const AT = {
    room303: [200, 122],
    white: [480, 78],
    source: [800, 136],
    smith: [380, 214],
    mobil: [640, 300],
    fields: [200, 378],
    city: [810, 378],
    depth: [455, 458],
    lastcity: [640, 548],
  };
  const ROUTES = [
    ["fields", "depth"],
    ["city", "depth"],
    ["depth", "lastcity"],
    ["lastcity", "city"],
    ["depth", "mobil"],
    ["mobil", "room303"],
    ["mobil", "white"],
    ["mobil", "source"],
    ["room303", "white"],
    ["white", "source"],
    ["smith", "room303"],
    ["smith", "mobil"],
    ["city", "source"],
  ];
  // what each place is like: where it is, what's dangerous there, how well the signal carries
  const META = {
    fields: {
      where: "surface · tower 07, ring 03",
      danger: "harvesters · Sentinels",
      signal: "strong",
    },
    depth: {
      where: "0.4 km down · the sewer lines",
      danger: "Sentinels patrol, but can’t see you",
      signal: "broadcast depth",
    },
    lastcity: {
      where: "2.1 km down · gate 3",
      danger: "quiet, for now",
      signal: "clear",
    },
    city: {
      where: "surface · past the storm wall",
      danger: "everything here is a machine",
      signal: "storm noise",
    },
    room303: {
      where: "the Matrix · heart of the city, floor 3",
      danger: "agents",
      signal: "code",
    },
    white: {
      where: "the Matrix · above everything",
      danger: "none. you are expected",
      signal: "perfect",
    },
    mobil: {
      where: "limbo · between the worlds",
      danger: "the train decides",
      signal: "none",
    },
    smith: {
      where: "the Matrix · everywhere, eventually",
      danger: "him",
      signal: "his",
    },
    source: {
      where: "the machines’ mainframe",
      danger: "none",
      signal: "gold",
    },
  };
  // each place's mark, drawn on a 24 px grid
  const MARK = {
    fields:
      '<path d="M12 3c3.2 0 5 3.6 5 9s-1.8 9-5 9-5-3.6-5-9 1.8-9 5-9z"/><circle cx="12" cy="9" r="1.6"/><path d="M12 11v5M10 13.5h4"/>',
    depth:
      '<path d="M4 21V11a8 8 0 0 1 16 0v10"/><path d="M8.5 21v-6.5M12 21v-8M15.5 21v-6.5M6 15h12"/>',
    lastcity:
      '<path d="M3 20h18M5 20a7 7 0 0 1 14 0"/><path d="M12 4v9M8.5 8.5h7M9 16v4M15 16v4"/>',
    room303:
      '<path d="M6 21V3h12v18"/><path d="M14.5 12.5h1"/><text x="12" y="9.4" font-size="4.6" text-anchor="middle" stroke="none" fill="currentColor" font-family="IBM Plex Mono">303</text>',
    white:
      '<rect x="3" y="4" width="8" height="6.5" rx="1"/><rect x="13" y="4" width="8" height="6.5" rx="1"/><rect x="3" y="13.5" width="8" height="6.5" rx="1"/><rect x="13" y="13.5" width="8" height="6.5" rx="1"/>',
    mobil:
      '<path d="M7 3h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3z"/><path d="M4 10h16M8 21l2-3M16 21l-2-3"/><circle cx="8" cy="14" r=".8"/><circle cx="16" cy="14" r=".8"/>',
    city: '<path d="M4 21l2-10 2 10M10 21l2-17 2 17M16 21l2-12 2 12"/><path d="M12 4V2"/>',
    smith:
      '<path d="M2.5 9h8l-.8 4.5a3 3 0 0 1-6 0zM13.5 9h8l-.8 4.5a3 3 0 0 1-6 0zM10.5 10h3"/>',
    source:
      '<circle cx="12" cy="12" r="3"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5M5 5l3.5 3.5M15.5 15.5L19 19M19 5l-3.5 3.5M8.5 15.5L5 19"/>',
  };
  // a route's bend: its control point is fixed by the route as stored, so it's the same curve whichever way you travel it
  const ctrl = (a, b) => {
    const [x1, y1] = AT[a],
      [x2, y2] = AT[b];
    return [(x1 + x2) / 2 + (y2 - y1) * 0.12, (y1 + y2) / 2 - (x2 - x1) * 0.12];
  };
  const bend = (a, b) =>
    ROUTES.some((r) => r[0] === a && r[1] === b) ? ctrl(a, b) : ctrl(b, a);
  const curve = (a, b) => {
    const [x1, y1] = AT[a],
      [x2, y2] = AT[b],
      [cx, cy] = bend(a, b);
    return `M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`;
  };
  // the shortest way from one place to another along the routes, as [from, to] legs
  function path(from, to) {
    const prev = { [from]: null },
      q = [from];
    while (q.length) {
      const n = q.shift();
      if (n === to) break;
      ROUTES.forEach(([a, b]) => {
        const m = a === n ? b : b === n ? a : null;
        if (m && !(m in prev)) {
          prev[m] = n;
          q.push(m);
        }
      });
    }
    if (!(to in prev)) return [];
    const out = [];
    for (let n = to; prev[n] !== null && n !== undefined; n = prev[n])
      out.unshift([prev[n], n]);
    return out;
  }

  /* ---------- the map ---------- */
  function mapSVG() {
    let strata = "";
    for (let k = 0; k < 7; k++) {
      const y = 432 + k * 28;
      strata += `<path d="M0 ${y}Q250 ${y + (k % 2 ? 10 : -8)} 500 ${y}T1000 ${y + 4}" class="nc-strata"/>`;
    }
    let code = "";
    for (let k = 0; k < 34; k++) {
      const x = 14 + k * 29.4,
        h = 3 + ((k * 7) % 6);
      for (let j = 0; j < h; j++)
        code += `<text x="${x.toFixed(0)}" y="${(24 + ((k * 61) % 150) + j * 15).toFixed(0)}" class="nc-glyph" style="opacity:${(1 - j / h).toFixed(2)}">${"ｱｶｻﾀﾅﾊﾏﾔﾗ0123"[(k * 3 + j) % 13]}</text>`;
    }
    let pods = "";
    for (let k = 0; k < 8; k++) {
      const x = 80 + k * 32,
        top = 338 - (k % 3) * 14;
      pods += `<path d="M${x} 410V${top}" class="nc-tower"/>`;
      for (let y = top + 8; y < 405; y += 12)
        pods += `<circle cx="${x + (y % 24 ? 4 : -4)}" cy="${y}" r="2.2" class="nc-pod"/>`;
    }
    let arches = "";
    for (let k = 0; k < 5; k++) {
      const x = 327 + k * 52;
      arches += `<path d="M${x} 505v-26a22 22 0 0 1 44 0v26" class="nc-arch"/>`;
    }
    let spires = "";
    [
      [722, 350],
      [752, 330],
      [782, 318],
      [846, 322],
      [876, 336],
      [908, 352],
      [936, 362],
    ].forEach(([x, top]) => {
      spires += `<path d="M${x - 8} 410L${x - 2} ${top + 30}L${x} ${top}L${x + 2} ${top + 30}L${x + 8} 410Z" class="nc-spire"/>`;
    });
    return `<svg class="nc-map" viewBox="0 0 1000 620" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><defs>
      <pattern id="ncGrid" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0V26" fill="none" stroke="rgba(69,224,127,.07)" stroke-width="1"/></pattern>
      <linearGradient id="ncSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#020604"/><stop offset="1" stop-color="#06120B"/></linearGradient>
      <linearGradient id="ncRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17110F"/><stop offset=".5" stop-color="#0C0908"/><stop offset="1" stop-color="#040303"/></linearGradient>
      <radialGradient id="ncStorm"><stop offset="0" stop-color="rgba(138,108,255,.32)"/><stop offset="1" stop-color="rgba(138,108,255,0)"/></radialGradient>
      <radialGradient id="ncWarm"><stop offset="0" stop-color="rgba(230,162,60,.3)"/><stop offset="1" stop-color="rgba(230,162,60,0)"/></radialGradient>
      <radialGradient id="ncRed"><stop offset="0" stop-color="rgba(224,50,42,.3)"/><stop offset="1" stop-color="rgba(224,50,42,0)"/></radialGradient>
      <radialGradient id="ncCold"><stop offset="0" stop-color="rgba(120,160,190,.16)"/><stop offset="1" stop-color="rgba(120,160,190,0)"/></radialGradient>
      <radialGradient id="ncStain"><stop offset="0" stop-color="rgba(0,0,0,.9)"/><stop offset=".55" stop-color="rgba(8,26,14,.65)"/><stop offset="1" stop-color="rgba(62,138,87,0)"/></radialGradient>
      <linearGradient id="ncLimbo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(159,227,193,0)"/><stop offset=".5" stop-color="rgba(159,227,193,.12)"/><stop offset="1" stop-color="rgba(159,227,193,0)"/></linearGradient></defs>
      <rect width="1000" height="300" fill="url(#ncSky)"/><rect width="1000" height="300" fill="url(#ncGrid)"/><g class="nc-code">${code}</g>
      <ellipse cx="380" cy="214" rx="130" ry="74" fill="url(#ncStain)" class="nc-stain"/>
      <rect y="300" width="1000" height="320" fill="url(#ncRock)"/>${strata}
      <ellipse cx="200" cy="380" rx="200" ry="56" fill="url(#ncRed)"/><ellipse cx="810" cy="360" rx="210" ry="80" fill="url(#ncStorm)"/>
      <ellipse cx="455" cy="470" rx="190" ry="44" fill="url(#ncCold)"/><ellipse cx="640" cy="572" rx="220" ry="56" fill="url(#ncWarm)"/>
      <path d="M0 410H1000" class="nc-ground"/><text x="500" y="402" class="nc-realm surface" text-anchor="middle">SURFACE</text>
      <g class="nc-art">${pods}${spires}${arches}<path d="M570 616a70 40 0 0 1 140 0" class="nc-dome"/></g>
      <rect y="284" width="1000" height="32" fill="url(#ncLimbo)"/><path d="M0 300H1000" class="nc-limbo"/>
      <text x="24" y="40" class="nc-realm">THE MATRIX</text><text x="24" y="291" class="nc-realm limbo">LIMBO</text><text x="24" y="552" class="nc-realm">THE REAL WORLD</text>
      ${detail()}
      <g class="nc-routes">${ROUTES.map(([a, b]) => `<path d="${curve(a, b)}" data-r="${a}-${b}"/>`).join("")}</g>
      <g class="nc-lit"></g></svg>`;
  }
  // the chart's finer detail: edge ticks with coordinates, a depth scale down the real world, a caption for each
  // region, ships running the tunnels, Sentinels patrolling near the Fields, lightning in the storm over 01
  function detail() {
    let ticks = "";
    for (let x = 50; x < 1000; x += 50)
      ticks +=
        `<path d="M${x} 0v${x % 200 ? 5 : 10}M${x} 620v-${x % 200 ? 5 : 10}" class="nc-tick"/>` +
        (x % 200
          ? ""
          : `<text x="${x + 3}" y="18" class="nc-coord">${(x / 10).toFixed(0)}°</text>`);
    for (let y = 50; y < 620; y += 50)
      ticks += `<path d="M0 ${y}h${y % 200 ? 5 : 10}M1000 ${y}h-${y % 200 ? 5 : 10}" class="nc-tick"/>`;
    const scale = [
      [410, "0 m"],
      [458, "0.4 km"],
      [548, "2.1 km"],
    ]
      .map(
        ([y, t]) =>
          `<path d="M958 ${y}h14" class="nc-scale"/><text x="954" y="${y + 3}" class="nc-depth" text-anchor="end">${t}</text>`,
      )
      .join("");
    const caps = [
      [200, 432, "the power plant"],
      [455, 512, "sewer lines"],
      [640, 604, "the dock"],
      [810, 296, "the storm wall"],
      [200, 168, "heart of the city"],
      [800, 182, "the mainframe"],
    ]
      .map(
        ([x, y, t]) =>
          `<text x="${x}" y="${y}" class="nc-cap" text-anchor="middle">${t}</text>`,
      )
      .join("");
    const tunnel =
      "M240 488C330 500 400 480 470 488S600 500 700 486S860 470 930 480";
    const ships = [0, 3.8]
      .map(
        (d) =>
          `<g class="nc-ship"><circle r="2.6"/><circle r="6" class="ring"/><animateMotion dur="7.5s" begin="-${d}s" repeatCount="indefinite" path="${tunnel}"/></g>`,
      )
      .join("");
    const patrol =
      "M120 330C180 300 260 300 300 340S260 420 190 410S90 370 120 330Z";
    const sentinels = [0, 2.6, 5.1]
      .map(
        (d) =>
          `<g class="nc-sent"><circle r="2.4"/><animateMotion dur="8s" begin="-${d}s" repeatCount="indefinite" rotate="auto" path="${patrol}"/></g>`,
      )
      .join("");
    return `<g class="nc-detail">${ticks}${scale}${caps}<path d="${tunnel}" class="nc-tunnel"/>${ships}${sentinels}
      <path d="M842 262l-14 22 10 2-16 28" class="nc-bolt"/><path d="M770 250l8 16-6 2 10 18" class="nc-bolt b2"/>
      <g class="nc-legend" transform="translate(24 572)"><circle cx="5" cy="-4" r="4" class="lg-here"/><text x="14" y="0">you are here</text><circle cx="104" cy="-4" r="4" class="lg-found"/><text x="113" y="0">found</text><circle cx="160" cy="-4" r="4" class="lg-unknown"/><text x="169" y="0">signal unknown</text></g></g>`;
  }
  const badge = (id, found) =>
    `<span class="nc-badge"><svg viewBox="0 0 24 24" aria-hidden="true">${found ? MARK[id] || "" : '<text x="12" y="17" text-anchor="middle" font-size="14" font-family="IBM Plex Mono" stroke="none" fill="currentColor">?</text>'}</svg></span>`;

  let dlg = null,
    sel = null,
    busy = false;
  function build() {
    dlg = document.createElement("dialog");
    dlg.className = "nav-chart";
    dlg.setAttribute("aria-labelledby", "ncTitle");
    dlg.innerHTML = `<div class="nc-frame">
      <header class="nc-head"><span class="nc-sig" aria-hidden="true"><i></i><i></i><i></i><i></i></span><div class="nc-title"><b id="ncTitle">Navigation</b><small>operator channel · open</small></div>
        <span class="nc-here"><i class="nc-dot"></i><span></span></span><button type="button" class="nc-x" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
      <div class="nc-op"><div class="nc-op-h"><i></i><span class="nc-op-t">operator</span><span class="nc-op-k">channel 01</span></div><div class="nc-say" role="status" aria-live="polite"></div></div>
      <div class="nc-board">${mapSVG()}<div class="nc-places"></div><div class="nc-count"></div></div>
      <div class="nc-foot"><div class="nc-dest"><span class="nc-tile"></span><div class="nc-txt"><small class="nc-kind">destination</small><b class="nc-name">Choose a place</b><span class="nc-desc">Every world you have found is on the map.</span><span class="nc-meta"></span></div></div>
        <div class="nc-act"><button type="button" class="nc-stay">Stay here</button><button type="button" class="nc-go" disabled><span>Set course</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6"/></svg></button></div></div></div>`;
    document.body.appendChild(dlg);
    dlg.querySelector(".nc-x").addEventListener("click", close);
    dlg.querySelector(".nc-stay").addEventListener("click", close);
    dlg.querySelector(".nc-go").addEventListener("click", setCourse);
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) close();
    }); // the backdrop
    dlg.addEventListener("cancel", (e) => {
      e.preventDefault();
      close();
    });
    dlg.querySelector(".nc-places").addEventListener("keydown", (e) => {
      const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
      if (!(e.key in keys)) return;
      e.preventDefault();
      const all = [...dlg.querySelectorAll(".nc-place")],
        i = all.indexOf(document.activeElement);
      all[(i + keys[e.key] + all.length) % all.length].focus();
    });
  }
  function places() {
    const T = window.THEMES,
      v = window.STATE.themes.load(),
      here = T.current,
      me = T.byId(here);
    // while Smith spreads, every world is his but limbo and the real world (and his own is always his)
    const sm = window.STATE.story.load().smith,
      spreading = typeof sm.act === "number" && sm.act >= 2;
    const infected = (id) =>
      (spreading && !["mobil", "lastcity", "city"].includes(id)) ||
      (id === "smith" && (spreading || sm.act === "done"));
    dlg.querySelector(".nc-places").innerHTML = T.list
      .map((t) => {
        const [x, y] = AT[t.id] || [500, 300],
          found = v.unlocked.includes(t.id);
        return `<button type="button" class="nc-place${found ? " open" : ""}${t.id === here ? " here" : ""}${found && infected(t.id) ? " infected" : ""}" data-id="${t.id}" style="left:${x / 10}%;top:${y / 6.2}%;--c:${t.color}"
        aria-label="${esc(found ? t.name + ", " + t.place : t.word + ", signal unknown")}${t.id === here ? ", you are here" : ""}">${badge(t.id, found)}<span class="nc-label">${found ? `<b>${esc(t.name)}</b><small>${t.id === here ? "you are here" : esc(t.word)}</small>` : `<b>signal unknown</b><small>${esc(t.word)}</small>`}</span></button>`;
      })
      .join("");
    dlg.querySelectorAll(".nc-place").forEach((b) => {
      b.addEventListener("click", () => choose(b.dataset.id));
      b.addEventListener("focus", () => choose(b.dataset.id, true));
    });
    const here_ = dlg.querySelector(".nc-here");
    here_.style.setProperty("--c", me.color);
    here_.querySelector("span").textContent = me.name;
    dlg.querySelector(".nc-count").textContent =
      `${v.unlocked.length} of ${T.list.length} worlds found`;
  }
  // look at a place: the destination card, the route there lit, and Set course in its colour
  function choose(id) {
    const T = window.THEMES,
      t = T.byId(id),
      found = window.STATE.themes.has(id),
      here = id === T.current;
    sel = found && !here ? id : null;
    dlg
      .querySelectorAll(".nc-place")
      .forEach((b) => b.classList.toggle("sel", b.dataset.id === id));
    const foot = dlg.querySelector(".nc-foot");
    foot.style.setProperty("--c", t.color);
    foot.classList.toggle("locked", !found);
    dlg.querySelector(".nc-tile").innerHTML = badge(id, found);
    const legs = sel ? path(T.current, id) : [];
    dlg.querySelector(".nc-kind").textContent = here
      ? "you are here"
      : !found
        ? "no signal"
        : `destination · ${legs.length} ${legs.length === 1 ? "jump" : "jumps"}${
            legs.length > 1
              ? " · via " +
                legs
                  .slice(0, -1)
                  .map(([, b]) => T.byId(b).name)
                  .join(", ")
              : ""
          }`;
    dlg.querySelector(".nc-name").textContent = found
      ? t.name
      : `${t.word[0].toUpperCase() + t.word.slice(1)} · signal unknown`;
    dlg.querySelector(".nc-desc").textContent = here
      ? `${t.place[0].toUpperCase() + t.place.slice(1)}.`
      : found
        ? `${t.place[0].toUpperCase() + t.place.slice(1)}.`
        : t.hint;
    const m = META[id] || {};
    dlg.querySelector(".nc-meta").innerHTML = found
      ? `<span><i>location</i>${esc(m.where || "")}</span><span><i>danger</i>${esc(m.danger || "")}</span><span><i>signal</i>${esc(m.signal || "")}</span>`
      : "";
    dlg.querySelector(".nc-go").disabled = !sel;
    light(sel);
  }
  // the route, drawn stop by stop: the first leg leaves where you are, reaches the next place (which flares), and the
  // next leg sets out from there, until it arrives. Each leg fades from the colour of the world it leaves into the
  // colour of the world it reaches. Then pulses keep running along the whole way, toward the destination.
  const LEG = 520;
  function light(id) {
    const g = dlg.querySelector(".nc-lit");
    g.innerHTML = "";
    clearTimeout(light.t);
    if (!id) return;
    const T = window.THEMES,
      legs = path(T.current, id);
    if (!legs.length) return;
    const NS = "http://www.w3.org/2000/svg",
      el = (tag, attrs) => {
        const e = document.createElementNS(NS, tag);
        Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
        return e;
      };
    const defs = el("defs", {});
    g.appendChild(defs);
    let whole = `M${AT[legs[0][0]].join(" ")}`;
    legs.forEach(([a, b], k) => {
      const [x1, y1] = AT[a],
        [x2, y2] = AT[b],
        [cx, cy] = bend(a, b),
        d = `M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}`,
        gid = `ncLeg${k}`;
      whole += `Q${cx} ${cy} ${x2} ${y2}`;
      const grad = el("linearGradient", {
        id: gid,
        gradientUnits: "userSpaceOnUse",
        x1,
        y1,
        x2,
        y2,
      });
      grad.append(
        el("stop", { offset: "0", "stop-color": T.byId(a).color }),
        el("stop", { offset: "1", "stop-color": T.byId(b).color }),
      );
      defs.appendChild(grad);
      const delay = k * LEG + "ms";
      ["glow", "line", "head"].forEach((cls) => {
        const p = el("path", { d, pathLength: "1", class: cls });
        p.style.stroke = cls === "head" ? "" : `url(#${gid})`;
        p.style.animationDelay = delay;
        p.style.setProperty("--trace", LEG + "ms");
        g.appendChild(p);
      });
      const f = el("circle", {
        cx: x2,
        cy: y2,
        r: "12",
        class: k === legs.length - 1 ? "flare last" : "flare",
      });
      f.style.stroke = T.byId(b).color;
      f.style.animationDelay = (k + 1) * LEG - 60 + "ms";
      g.appendChild(f);
    });
    const flow = el("path", { d: whole, pathLength: "1", class: "flow" });
    flow.style.animationDelay = legs.length * LEG + "ms";
    g.appendChild(flow);
  }
  async function say(lines) {
    const box = dlg.querySelector(".nc-say"),
      op = dlg.querySelector(".nc-op");
    box.innerHTML = "";
    // the operator talking is the loudest thing on the chart: the panel lights up with each line and the map dims
    // behind it until they've finished
    dlg.classList.add("speaking");
    for (const line of lines) {
      const d = document.createElement("div");
      box.appendChild(d);
      op.classList.remove("nc-ping");
      void op.offsetWidth;
      op.classList.add("nc-ping");
      if (reduce) {
        d.textContent = line;
        continue;
      }
      for (let i = 1; i <= line.length; i++) {
        d.textContent = line.slice(0, i);
        await wait(16);
      }
      await wait(380);
    }
    dlg.classList.remove("speaking");
  }
  async function setCourse() {
    if (!sel || busy) return;
    busy = true;
    const id = sel;
    dlg.classList.add("going");
    await say([
      `course set: ${window.THEMES.byId(id).name.toLowerCase()}. hold on.`,
    ]);
    await wait(500);
    dlg.close();
    dlg.classList.remove("going");
    busy = false;
    window.THEMES.go(id);
  }
  function close() {
    if (!dlg || busy) return;
    dlg.classList.add("closing");
    setTimeout(
      () => {
        dlg.classList.remove("closing");
        if (dlg.open) dlg.close();
      },
      reduce ? 0 : 220,
    );
  }

  // open({to, lines, auto}): show the chart; pre-select a place; the operator says the lines. Resolves when it closes.
  function open(opts = {}) {
    if (!dlg) build();
    const closed = new Promise((res) =>
      dlg.addEventListener("close", res, { once: true }),
    );
    show(opts);
    return closed;
  }
  async function show({
    to = null,
    lines = ["Where to?"],
    auto = false,
    urgent = false,
  }) {
    places();
    if (!dlg.open) dlg.showModal();
    dlg.classList.toggle("auto", auto);
    // a message (new coordinates, a warning) comes in as a transmission; opening the chart yourself is just the prompt
    const msg = lines.length > 1 || lines[0] !== "Where to?";
    dlg.classList.toggle("msg", msg);
    dlg.classList.toggle("urgent", urgent);
    dlg.querySelector(".nc-op-t").textContent = urgent
      ? "urgent · all ships"
      : msg
        ? "incoming transmission"
        : "operator";
    if (window.SFX && msg) {
      window.SFX.play("transmit", { vol: 0.6 });
      window.SFX.play("static", { vol: urgent ? 0.7 : 0.4, delay: 0.15 });
    }
    choose(to || window.THEMES.current);
    const focusOn = dlg.querySelector(
      `.nc-place[data-id="${to || window.THEMES.current}"]`,
    );
    if (focusOn) focusOn.focus({ preventScroll: true });
    await say(lines);
    if (to)
      dlg
        .querySelector(auto ? ".nc-stay" : ".nc-go")
        .focus({ preventScroll: true });
    if (auto) {
      await wait(3800);
      close();
    }
  }
  window.CHART = { open, close, path, mark: (id) => MARK[id] || "" };
})();
