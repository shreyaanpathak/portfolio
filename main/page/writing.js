/* DISKANN (an illustration). The graph and full vectors live on the SSD, one sector per node;
   compressed (PQ) vectors for every node stay in RAM. Each hop reads one sector into the search
   buffer, the CPU compares the node's neighbours using their PQ codes, and the search moves to
   the closest. At the end, the best candidates are re-ranked with the full vectors already read.
   Frame: 1000 x 656.
   init() receives the page's shared context from page/main.js. */
export default function init({ $, reduce, once, esc, hx, C, SKIN, SITE }) {
  const WR = C.writing,
    N = WR.nodes.map((n) => Object.assign({}, n));
  const ENTRY = WR.entry; // the medoid: every search starts here
  const EDGES = WR.edges;
  const nbr = N.map((_, i) =>
    EDGES.filter((e) => e.includes(i)).map((e) => (e[0] === i ? e[1] : e[0])),
  );
  const gsvg = $("#gsvg"),
    graph = $("#graph");
  const curve =
    (SKIN.ann && SKIN.ann.curve) ||
    ((a, b) => {
      const mx = (a.x + b.x) / 2,
        my = (a.y + b.y) / 2,
        dx = b.x - a.x,
        dy = b.y - a.y;
      return `M${a.x} ${a.y}Q${mx - dy * 0.12} ${my + dx * 0.12} ${b.x} ${b.y}`;
    });
  gsvg.innerHTML =
    ((SKIN.ann && SKIN.ann.backdrop) || "") +
    WR.clusters
      .map(
        ([t, x, y]) =>
          `<text class="cl-label" x="${x}" y="${y}">${esc(t)}</text>`,
      )
      .join("") +
    EDGES.map(([a, b]) => `<path class="tun" d="${curve(N[a], N[b])}"/>`).join(
      "",
    ) + // each edge is a tunnel: walls, then its floor
    EDGES.map(
      ([a, b]) =>
        `<path class="edge" data-e="${a}-${b}" d="${curve(N[a], N[b])}"/>`,
    ).join("") +
    '<g id="hopLayer"></g>';
  N.forEach((n, i) => {
    const el = document.createElement("div");
    el.className = "gn" + (i === ENTRY ? " entry" : "");
    el.style.left = n.x / 10 + "%";
    el.style.top = n.y / 6.56 + "%";
    el.innerHTML = `<em class="read"></em><i></i><span>${esc(n.t)}</span>`;
    graph.appendChild(el);
    n.el = el;
  });
  // memory hierarchy panel
  const BEAM = 4;
  $("#mSsd").innerHTML = N.map(
    (n, i) =>
      `<div class="sec-b" data-n="${i}"><b>#${hx(i, 2)}</b><span>${n.t}</span></div>`,
  ).join("");
  $("#mPq").insertAdjacentHTML(
    "beforeend",
    N.map((n, i) => `<i data-n="${i}" title="${n.t}"></i>`).join(""),
  );
  $("#mBeam").innerHTML = Array.from(
    { length: BEAM },
    (_, j) =>
      `<div class="slot"><small>buffer ${j}</small><span>empty</span></div>`,
  ).join("");
  const sector = (i) => $(`#mSsd [data-n="${i}"]`),
    pqEl = (i) => $(`#mPq [data-n="${i}"]`),
    slots = [...document.querySelectorAll("#mBeam .slot")];
  const pkt = $("#pkt"),
    memEl = $("#mem");
  function fly(fromEl, toEl, ms) {
    const m = memEl.getBoundingClientRect(),
      a = fromEl.getBoundingClientRect(),
      b = toEl.getBoundingClientRect();
    const p0 = [a.left + a.width / 2 - m.left, a.top + a.height / 2 - m.top],
      p1 = [b.left + b.width / 2 - m.left, b.top + b.height / 2 - m.top];
    if (reduce || !pkt.animate) return;
    pkt.animate(
      [
        { transform: `translate(${p0[0]}px,${p0[1]}px)`, opacity: 1 },
        {
          transform: `translate(${p1[0]}px,${p1[1]}px)`,
          opacity: 1,
          offset: 0.9,
        },
        { transform: `translate(${p1[0]}px,${p1[1]}px)`, opacity: 0 },
      ],
      { duration: ms, easing: "cubic-bezier(.5,0,.2,1)" },
    );
  }

  const syn = {
    survive: ["durability", "crash", "recovery"],
    crashes: ["crash", "recovery"],
    databases: ["database"],
    caches: ["cache"],
    caching: ["cache", "caching"],
    slow: ["slow", "performance", "latency"],
    semantic: ["semantic", "embeddings"],
    search: ["search", "retrieval"],
    gpus: ["gpu"],
    papers: ["paper"],
    llms: ["llm"],
  };
  const words = (q) =>
    new Set(
      q
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length > 1)
        .flatMap((w) => [w, ...(syn[w] || []), w.replace(/s$/, "")]),
    );
  const score = (q, i) => {
    const ws = N[i].w.split(" ");
    let s = 0;
    q.forEach((w) => {
      if (ws.includes(w)) s++;
    });
    return s / Math.sqrt(ws.length);
  };
  // how promising a neighbour is: its own score, or its best neighbour's, so a walk can cross a node that matches
  // nothing on its way to one that does
  const ahead = (q, j) =>
    Math.max(score(q, j), ...nbr[j].map((x) => score(q, x)));
  $("#annChips").innerHTML = WR.try
    .map((q) => `<button type="button" data-q="${q}">${q}</button>`)
    .join("");
  let annT = [];
  function annSearch(q) {
    annT.forEach(clearTimeout);
    annT = [];
    const T = (ms, fn) => annT.push(setTimeout(fn, reduce ? 0 : ms));
    N.forEach((n, i) => {
      n.el.classList.remove("visited", "seen", "result");
      n.el.querySelector(".read").textContent = "";
      sector(i).classList.remove("reading", "done");
      pqEl(i).classList.remove("cmp");
    });
    slots.forEach((s) => {
      s.classList.remove("full");
      s.querySelector("span").textContent = "empty";
    });
    gsvg.querySelectorAll(".edge").forEach((e) => e.classList.remove("hot"));
    $("#hopLayer").innerHTML = "";
    $("#hits").innerHTML = "";
    $("#aHops").textContent = 0;
    $("#aCmp").textContent = 0;
    $("#aLat").textContent = "0 µs";
    const qw = words(q);
    if (!qw.size) return;
    // greedy walk: hop to the best neighbour until nothing nearby is closer to the query (SITE.writing.oneHop: whatever
    // you ask, the answer is the entry point)
    let cur = ENTRY;
    const path = [ENTRY],
      seen = new Set([ENTRY, ...nbr[ENTRY]]);
    for (let guard = 0; guard < 8 && !(SITE.writing || {}).oneHop; guard++) {
      const best = nbr[cur]
        .filter((j) => !path.includes(j))
        .sort((a, b) => ahead(qw, b) - ahead(qw, a))[0];
      if (best === undefined || ahead(qw, best) <= score(qw, cur)) break;
      cur = best;
      path.push(cur);
      nbr[cur].forEach((j) => seen.add(j));
    }
    const top = Math.max(0.001, ...N.map((_, i) => score(qw, i)));
    const dist = (i) => (1 - (0.85 * score(qw, i)) / top).toFixed(2);
    const STEP = 1500;
    let cmp = 0,
      us = 0;
    $("#mCpu").innerHTML =
      `embed the query, start at the entry point <b>${N[ENTRY].t}</b>`;
    $("#mStep").textContent = "start";
    path.forEach((p, k) => {
      const t0 = 400 + k * STEP;
      T(t0, () => {
        sector(p).classList.add("reading");
        $("#mStep").textContent = `hop ${k + 1}`;
        $("#mCpu").innerHTML =
          `read sector <b>#${hx(p, 2)}</b> from SSD: full vector + ${nbr[p].length} neighbour ids for <b>${N[p].t}</b>`;
        us += 100;
        $("#aLat").textContent = `${us.toFixed(1)} µs`;
        fly(sector(p), slots[k % BEAM], 650);
      });
      T(t0 + 650, () => {
        sector(p).classList.replace("reading", "done");
        const s = slots[k % BEAM];
        s.classList.add("full");
        s.querySelector("span").textContent = N[p].t;
        N[p].el.classList.add("visited");
        N[p].el.querySelector(".read").textContent = `read ${k + 1}`;
        if (k) {
          const a = N[path[k - 1]],
            b = N[p],
            key = [path[k - 1], p].sort((x, y) => x - y).join("-");
          const e = gsvg.querySelector(`[data-e="${key}"]`);
          if (e) e.classList.add("hot");
          const hp = document.createElementNS(
            "http://www.w3.org/2000/svg",
            "path",
          );
          hp.setAttribute("class", "hop");
          hp.setAttribute("d", curve(a, b));
          hp.setAttribute("pathLength", "1");
          hp.style.strokeDasharray = "1";
          hp.style.strokeDashoffset = reduce ? "0" : "1";
          $("#hopLayer").appendChild(hp);
          if (!reduce) {
            hp.getBoundingClientRect();
            hp.style.transition = "stroke-dashoffset .6s ease-out";
            hp.style.strokeDashoffset = "0";
          }
        }
        $("#aHops").textContent = k + 1;
      });
      T(t0 + 1050, () => {
        document
          .querySelectorAll("#mPq i.cmp")
          .forEach((e) => e.classList.remove("cmp"));
        nbr[p].forEach((j) => {
          N[j].el.classList.add("seen");
          pqEl(j).classList.add("cmp");
        });
        cmp += nbr[p].length;
        us += nbr[p].length * 0.1;
        $("#aCmp").textContent = cmp;
        $("#aLat").textContent = `${us.toFixed(1)} µs`;
        const ds = nbr[p].map((j) => [j, dist(j)]).sort((a, b) => a[1] - b[1]);
        const next = path[k + 1];
        $("#mCpu").innerHTML =
          `PQ distances in RAM: ${ds
            .slice(0, 3)
            .map(([j, d]) => `${N[j].t} <b>${d}</b>`)
            .join(" · ")} → ` +
          (next !== undefined
            ? `hop to <b>${N[next].t}</b>`
            : "no neighbour is closer, stop");
      });
    });
    T(400 + path.length * STEP, () => {
      document
        .querySelectorAll("#mPq i.cmp")
        .forEach((e) => e.classList.remove("cmp"));
      const best = (SITE.writing || {}).oneHop
        ? [ENTRY]
        : [...seen]
            .filter((i) => score(qw, i) > 0)
            .sort((a, b) => score(qw, b) - score(qw, a))
            .slice(0, 3);
      $("#mStep").textContent = "done";
      $("#mCpu").innerHTML =
        `re-rank the best ${best.length} with exact distances: <b>${path.length} SSD reads</b>, ${cmp} PQ distances, ≈ ${us.toFixed(1)} µs`;
      best.forEach((i) => N[i].el.classList.add("result"));
      $("#hits").innerHTML = best.length
        ? best
            .map(
              (i) =>
                `<li><div class="k">${esc(N[i].k)} · ${dist(i)}</div><div class="t">${esc(N[i].t)}</div></li>`,
            )
            .join("")
        : '<li><div class="t">Nothing close yet.</div><div class="k">try "caching" or "gpu memory"</div></li>';
      $("#hits")
        .querySelectorAll("li")
        .forEach((li, i) =>
          setTimeout(() => li.classList.add("in"), reduce ? 0 : i * 120),
        );
    });
  }
  $("#annForm").addEventListener("submit", (e) => {
    e.preventDefault();
    annSearch($("#annQ").value);
  });
  $("#annChips").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) {
      $("#annQ").value = b.dataset.q;
      annSearch(b.dataset.q);
    }
  });
  once(
    graph,
    () => {
      const q = WR.try[0];
      $("#annQ").value = q;
      annSearch(q);
    },
    0.35,
  );
  // a takeover can rename every node (SITE.writing.rename(fn)) and search on its own terms
  SITE.writing = {
    search: annSearch,
    nodes: N,
    rename(fn) {
      N.forEach((n, i) => {
        n.t = fn(n, i);
        n.el.querySelector("span").textContent = n.t;
        const sb = sector(i);
        if (sb) sb.querySelector("span").textContent = n.t;
      });
    },
  };
}
