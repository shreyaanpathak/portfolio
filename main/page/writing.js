/* DISKANN (an illustration). The graph and full vectors live on the SSD, one sector per node;
   compressed (PQ) vectors for every node stay in RAM. Each hop reads one node, its neighbours are compared (they
   light up), and the search moves to the closest; the best it saw are the matches.
   Frame: 1000 x 656.
   init() receives the page's shared context from page/main.js. */
export default function init({ $, reduce, once, esc, C, SKIN, SITE }) {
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
    el.innerHTML = `<i></i><span>${esc(n.t)}</span>`;
    graph.appendChild(el);
    n.el = el;
  });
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
    N.forEach((n) => n.el.classList.remove("visited", "seen", "result"));
    gsvg.querySelectorAll(".edge").forEach((e) => e.classList.remove("hot"));
    $("#hopLayer").innerHTML = "";
    $("#hits").innerHTML = "";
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
    const STEP = 1500;
    path.forEach((p, k) => {
      const t0 = 400 + k * STEP;
      T(t0 + 650, () => {
        N[p].el.classList.add("visited");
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
      });
      T(t0 + 1050, () => nbr[p].forEach((j) => N[j].el.classList.add("seen"))); // (its neighbours, compared)
    });
    T(400 + path.length * STEP, () => {
      const best = (SITE.writing || {}).oneHop
        ? [ENTRY]
        : [...seen]
            .filter((i) => score(qw, i) > 0)
            .sort((a, b) => score(qw, b) - score(qw, a))
            .slice(0, 3);
      best.forEach((i) => N[i].el.classList.add("result"));
      $("#hits").innerHTML = best.length
        ? best
            .map((i) => `<li><div class="t">${esc(N[i].t)}</div></li>`)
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
      });
    },
  };
}
