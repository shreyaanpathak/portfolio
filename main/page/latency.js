/* LATENCY DASHBOARD: real frame-time percentiles from this tab, plus request timings. By default four pressure
   gauges and an oscilloscope; a theme can draw its own (SKIN.gauges.make/set, SKIN.spark).
   init() receives the page's shared context from page/main.js. */
export default function init({ $, SKIN, SITE }) {
  const frames = [];
  let lastF = 0,
    fTotal = 0;
  (function loop(t) {
    const d = t - lastF;
    if (lastF && d < 500) {
      frames.push(d);
      fTotal++;
      if (frames.length > 600) frames.shift();
    }
    lastF = t;
    requestAnimationFrame(loop);
  })(performance.now()); // gaps over 500 ms are a paused or throttled tab, not a slow frame
  const pct = (s, p) =>
    s.length
      ? s[Math.min(s.length - 1, Math.max(0, Math.ceil(p * s.length) - 1))]
      : 0;
  const ROWS = [
    ["p50", 0.5, "#34D399"],
    ["p95", 0.95, "#FBBF24"],
    ["p99", 0.99, "#FB923C"],
    ["max", 1, "#F87171"],
  ];
  ((SKIN.gauges && SKIN.gauges.colors) || []).forEach((col, i) => {
    if (ROWS[i]) ROWS[i][2] = col;
  });
  const polar = (a, r) => [
    (50 + r * Math.sin((a * Math.PI) / 180)).toFixed(2),
    (50 - r * Math.cos((a * Math.PI) / 180)).toFixed(2),
  ];
  // An analogue pressure gauge: steel bezel, aged face, a 240 degree scale with the gauge's colour on its last
  // third, and a needle that reads v / max (it swings with a little overshoot, like a real one).
  function gauge(name, col) {
    let ticks = "";
    for (let k = 0; k <= 20; k++) {
      const a = -120 + k * 12,
        major = k % 5 === 0,
        [x1, y1] = polar(a, major ? 32 : 35.5),
        [x2, y2] = polar(a, 39.5);
      ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1B242A" stroke-width="${major ? 1.7 : 0.8}"/>`;
    }
    const [ax, ay] = polar(40, 37.5),
      [bx, by] = polar(120, 37.5);
    const el = document.createElement("div");
    el.className = "gauge";
    el.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="49" fill="url(#gzBezel)"/><circle cx="50" cy="50" r="44.5" fill="#0B0D0E"/><circle cx="50" cy="50" r="43" fill="url(#gzFace)"/>
      <path d="M${ax} ${ay}A37.5 37.5 0 0 1 ${bx} ${by}" fill="none" stroke="${col}" stroke-width="4.5"/>${ticks}
      <text class="gu" x="50" y="34">MS</text><text class="gl" x="50" y="73" fill="#1B242A">${name}</text>
      <g class="needle" style="transform:rotate(-120deg)"><path d="M50 57L48.4 50L50 13L51.6 50Z" fill="#0E1418"/><path d="M50 13L51.2 23L48.8 23Z" fill="${col}"/></g>
      <circle cx="50" cy="50" r="4.6" fill="#222B31"/><circle cx="50" cy="50" r="1.6" fill="#8D99A0"/>
      <path d="M16 40A35 35 0 0 1 66 15A39 39 0 0 0 16 40Z" fill="#fff" opacity=".24"/>
    </svg><b>…</b>`;
    return el;
  }
  const gaugeSet = (el, v, mx, text) => {
    el.querySelector("b").textContent = text;
    el.querySelector(".needle").style.transform =
      `rotate(${(-120 + 240 * Math.min(1, v / mx)).toFixed(1)}deg)`;
  };
  const GZ = Object.assign({ make: gauge, set: gaugeSet }, SKIN.gauges || {});
  const gaugeEls = ROWS.map(([n, , col], i) => GZ.make(n, col, i));
  $("#gauges").innerHTML =
    `<svg class="gz-defs" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute"><defs>
    <linearGradient id="gzBezel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BCC4C7"/><stop offset=".45" stop-color="#5D676C"/><stop offset="1" stop-color="#1B2124"/></linearGradient>
    <radialGradient id="gzFace" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#E6ECEE"/><stop offset=".75" stop-color="#B4BEC3"/><stop offset="1" stop-color="#7F8A90"/></radialGradient></defs></svg>`;
  $("#gauges").append(...gaugeEls);
  // the oscilloscope: a green trace that moves on as frames come in, a red dashed line at p95, red dots on p99 spikes
  function scope(sc, w, h, st) {
    const { recent, p95, mx, total } = st,
      pen = w - 8,
      bw = pen / 120;
    sc.strokeStyle = "rgba(114,242,166,.14)";
    sc.lineWidth = 0.6;
    sc.beginPath();
    for (let x = pen - ((total * bw) % 12); x > 0; x -= 12) {
      sc.moveTo(x, 0);
      sc.lineTo(x, h);
    }
    for (let k = 1; k < 4; k++) {
      sc.moveTo(0, (k * h) / 4);
      sc.lineTo(w, (k * h) / 4);
    }
    sc.stroke();
    const yOf = (v) => h - 3 - Math.min(1, v / mx) * (h - 6);
    if (st.count) {
      sc.setLineDash([3, 3]);
      sc.strokeStyle = "rgba(255,90,80,.6)";
      sc.lineWidth = 1;
      sc.beginPath();
      sc.moveTo(0, yOf(p95));
      sc.lineTo(w, yOf(p95));
      sc.stroke();
      sc.setLineDash([]);
    }
    if (!recent.length) return;
    const xOf = (i) => pen - (recent.length - 1 - i) * bw;
    sc.strokeStyle = "#8CFFBA";
    sc.lineWidth = 1.2;
    sc.lineJoin = "round";
    sc.shadowColor = "rgba(80,255,150,.8)";
    sc.shadowBlur = 5;
    sc.beginPath();
    recent.forEach((v, i) =>
      i ? sc.lineTo(xOf(i), yOf(v)) : sc.moveTo(xOf(i), yOf(v)),
    );
    sc.stroke();
    sc.shadowBlur = 0;
    sc.fillStyle = "#FF6A5C";
    recent.forEach((v, i) => {
      if (v >= st.p99) {
        sc.beginPath();
        sc.arc(xOf(i), yOf(v), 1.6, 0, Math.PI * 2);
        sc.fill();
      }
    });
    const py0 = yOf(recent[recent.length - 1]); // the beam
    sc.fillStyle = "#F0FFF5";
    sc.shadowColor = "#8CFFBA";
    sc.shadowBlur = 8;
    sc.beginPath();
    sc.arc(pen, py0, 1.8, 0, Math.PI * 2);
    sc.fill();
    sc.shadowBlur = 0;
  }
  const SPARK = SKIN.spark || scope;
  // what each reading says (a theme or a takeover can change the words: SITE.lat.label = (name, ms) => text)
  SITE.lat = {
    label: (name, v, n) => (n ? v.toFixed(1) + " ms" : "…"),
    els: gaugeEls,
  };
  const spark = $("#spark"),
    sc = spark.getContext("2d");
  function dash() {
    const s = [...frames].sort((a, b) => a - b),
      mx = Math.max(33, pct(s, 1));
    gaugeEls.forEach((g, i) => {
      const v = pct(s, ROWS[i][1]);
      GZ.set(g, v, mx, SITE.lat.label(ROWS[i][0], v, s.length), i);
    });
    $("#fN").textContent = `${s.length} frames`;
    const res = performance
      .getEntriesByType("resource")
      .map((e) => e.duration)
      .filter((d) => d > 0)
      .sort((a, b) => a - b);
    if (res.length)
      $("#reqLine").textContent =
        `requests p95 ${pct(res, 0.95).toFixed(0)} ms`;
    const r = spark.getBoundingClientRect(),
      dpr = Math.min(devicePixelRatio || 1, 2);
    if (!r.width) return;
    if (spark.width !== Math.round(r.width * dpr)) {
      spark.width = Math.round(r.width * dpr);
      spark.height = Math.round(r.height * dpr);
    }
    sc.setTransform(dpr, 0, 0, dpr, 0, 0);
    sc.clearRect(0, 0, r.width, r.height);
    (SITE.spark || SPARK)(sc, r.width, r.height, {
      recent: frames.slice(-120),
      p50: pct(s, 0.5),
      p95: pct(s, 0.95),
      p99: pct(s, 0.99),
      mx,
      total: fTotal,
      count: s.length,
    });
  }
  setInterval(dash, 600);
}
