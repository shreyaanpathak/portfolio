/* THE FIGHT, the vitals: your body in the chair, as the crew would watch it (the films' operators keep an eye on the
   heart monitor of whoever is jacked in). Readouts with no panel behind them, outside the visor: the brain over the
   heart in the bottom left corner, the blood in the bottom right.
   - The brain: its EEG, which is also your focus's meter: sharper and brighter as focus fills, gold near full (when
     it's full, bullet time comes: film.js); its band and your focus in words under it.
   - The heart: a dial with its rate, and its EKG; the blood: its pressure and oxygen.
   Each trace sweeps across as a monitor's does. Each follows the fight: blows you take raise the rate and the pressure
   (a jolt through every reading at once, the traces and the numbers flashing red); your strikes quicken the heart;
   your focus and slow motion sharpen the brain's waves and race the heart; your health running out lifts it all and
   lowers the oxygen.
     makeVitals(root) -> {el, show(on), update(dt, body), hurt(k), strike()}
       body: {hp, focus, slow}, each 0..1 (slow: how far the fight is slowed); dt: real seconds, each frame
       hurt(k): a blow landed on you (k: how hard, about 1): a jolt (the heart's rate and its EKG spike, the brain's
       waves burst, the pressure jumps, the oxygen dips); the traces, the numbers and the parts flash red, never the
       labels. strike(): you threw one (the heart quickens a little) */

// the body (rates a minute, pressures in mmHg, oxygen in %): at rest, how far each thing moves it, and how long it
// takes to settle (s). low: the rise (or fall) as your health runs out; slow: in full slow motion
export const VITALS = {
  heart: {
    rest: 72,
    max: 188,
    hurt: 22,
    strike: 2,
    slow: 34,
    low: 46,
    settle: 1.6,
    calm: 9,
  },
  brain: { hz: [9, 38], wave: [2.5, 10] }, // (the readout, alpha to gamma waves; the drawn wave's own rate, a second)
  pressure: {
    sys: 116,
    dia: 76,
    low: [34, 12],
    stress: [0.5, 0.25],
    range: [90, 180],
  }, // (range: the systolic bar's ends)
  oxygen: { rest: 98, low: 8, below: 0.4, warn: 94 }, // (it falls only once your health is under `below`; red under `warn`)
  dial: [40, 200, 140, 170], // (the dial's scale, bpm: its ends, and where its amber and red zones begin)
  flash: { s: 0.75, hold: 0.35 }, // (a blow's red flash: s, and the share of it held full red before it fades; fight.css's fx-v-hit keyframes hold the same)
  // a blow's jolt, at its height (fading over `s` seconds): bpm and mmHg added, oxygen % taken, the brain's waves and
  // the EKG's beat made this many times taller (an early beat, the heart startled)
  jolt: { s: 0.7, hr: 16, sys: 24, dia: 10, spo2: 3, brain: 2.4, ekg: 0.9 },
};
// what each readout says of its reading, from these values up (bpm; Hz, the brain's bands)
const WORDS = {
  heart: [
    [150, "Pounding"],
    [100, "Racing"],
    [0, "Steady"],
  ],
  brain: [
    [30, "Gamma waves"],
    [13, "Beta waves"],
    [0, "Alpha waves"],
  ],
};
const wordFor = (name, v) => WORDS[name].find(([from]) => v >= from)[1];
// one beat of the EKG: [s after the beat starts, width s, height] for its P wave, Q, R, S and T, at a resting rate
// (squeezed together as the rate climbs, as a real one is)
const EKG = [
  [0.08, 0.022, 0.12],
  [0.165, 0.01, -0.14],
  [0.185, 0.011, 1],
  [0.205, 0.011, -0.3],
  [0.38, 0.045, 0.26],
];
const SWEEP = 64,
  GAP = 10,
  GRID = [8, 40]; // (the traces' sweep, px a second; the erased gap ahead of the write head, px; the grid's fine and bold spacing, px)
const GREEN = [156, 255, 192],
  RED = [255, 58, 42],
  CYAN = [143, 240, 255],
  GOLD = [255, 211, 107]; // (the traces' colours: the heart's, a blow's, the brain's, focus near full)
const clamp = (v) => Math.max(0, Math.min(1, v));
// your focus on the brain's wave: gold from FOCUS_GOLD of the way full (bullet time comes when it's full: film.js)
const FOCUS_GOLD = 0.6;
const focusGold = (f) => clamp((f - FOCUS_GOLD) / (1 - FOCUS_GOLD));
const mix3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k); // (a colour between two, as [r, g, b])
const mix = (a, b, k) => `rgb(${mix3(a, b, k).map(Math.round).join(",")})`;
const SHOW_EVERY = 0.25; // (the numbers' refresh, s: steady enough to read)
const DIAL = { sweep: 270, from: 135, r: 40 }; // (the dial's arc: degrees round, its start, clockwise from 3 o'clock; radius in its 100 x 100 view)

const settle = (dt, s) => 1 - Math.exp(-dt / s);
// the EKG's height s seconds into a beat lasting `interval` s
const ekgAt = (s, interval) => {
  const k = Math.min(1, interval / 0.8),
    w = Math.max(k, 0.6);
  return EKG.reduce(
    (v, [at, wd, h]) => v + h * Math.exp(-(((s - at * k) / (wd * w)) ** 2)),
    0,
  );
};
// the EKG over one column of the trace (its sharpest point: the R spike is narrower than a column)
const ekgColumn = (s, interval) => {
  let best = 0;
  for (let j = 0; j < 4; j++) {
    const v = ekgAt(s - j / (4 * SWEEP), interval);
    if (Math.abs(v) > Math.abs(best)) best = v;
  }
  return best;
};
const dialPoint = (v, r) => {
  const [lo, hi] = VITALS.dial,
    a = ((DIAL.from + ((v - lo) / (hi - lo)) * DIAL.sweep) * Math.PI) / 180;
  return [50 + r * Math.cos(a), 50 + r * Math.sin(a)];
};
const dialShare = (v) => {
  const [lo, hi] = VITALS.dial;
  return (DIAL.sweep / 360) * 100 * clamp((v - lo) / (hi - lo));
}; // (of the circle's pathLength 100)

// the dial's face: its ticks every 10 bpm (longer every 20), its scale's numbers, its amber and red zones
function dialFace() {
  const [lo, hi, amber, red] = VITALS.dial,
    ticks = [],
    labels = [];
  for (let v = lo; v <= hi; v += 10) {
    const major = (v - lo) % 20 === 0,
      [x1, y1] = dialPoint(v, major ? 31 : 33.5),
      [x2, y2] = dialPoint(v, 36.5);
    ticks.push(
      `<line class="${major ? "mj" : ""}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`,
    );
  }
  for (const v of [lo, (lo + hi) / 2, hi]) {
    const [x, y] = dialPoint(v, 23);
    labels.push(
      `<text x="${x.toFixed(1)}" y="${(y + 2.5).toFixed(1)}">${v}</text>`,
    );
  }
  const zone = (cls, a, b) =>
    `<circle class="zone ${cls}" cx="50" cy="50" r="45" pathLength="100" stroke-dasharray="0 ${dialShare(a).toFixed(2)} ${(dialShare(b) - dialShare(a)).toFixed(2)} 100" transform="rotate(${DIAL.from} 50 50)"/>`;
  return (
    `<svg viewBox="0 0 100 100"><circle class="track" cx="50" cy="50" r="${DIAL.r}" pathLength="100" stroke-dasharray="${DIAL.sweep / 3.6} 100" transform="rotate(${DIAL.from} 50 50)"/>` +
    zone("amber", amber, red) +
    zone("red", red, hi) +
    `<g class="ticks">${ticks.join("")}</g><g class="scale">${labels.join("")}</g>` +
    `<circle class="val" cx="50" cy="50" r="${DIAL.r}" pathLength="100" stroke-dasharray="0 100" transform="rotate(${DIAL.from} 50 50)"/>` +
    `<g class="needle"><line x1="${50 + 30}" y1="50" x2="${50 + 46}" y2="50"/></g>` +
    '<path class="heart" d="M 50 93 L 45.6 88.6 A 2.6 2.6 0 1 1 50 85 A 2.6 2.6 0 1 1 54.4 88.6 Z"/></svg>'
  );
}
// a group of readouts: its name, its title, what its header says on the right, what's in it
const panel = (name, title, aside, body) =>
  `<section class="fx-v-panel ${name}"><header><b>${title}</b>${aside}</header>${body}</section>`;
const trace = (name) => `<canvas class="fx-v-trace ${name}"></canvas>`;
const footer =
  '<footer><small class="word"></small><small class="more"></small></footer>'; // (what the reading means; a detail of it)
const MARKUP =
  '<div class="fx-v-stack">' +
  panel("brain", "Brain", '<b class="val"></b>', trace("brain") + footer) +
  panel(
    "heart",
    "Heart",
    "<span><i></i><time>00:00</time></span>",
    `<div class="fx-v-row"><div class="fx-v-dial">${dialFace()}<em>72</em><small>bpm</small></div>${trace("heart")}</div>${footer}`,
  ) +
  "</div>" +
  panel(
    "blood",
    "Blood",
    "",
    '<div class="fx-v-cells"><div class="pressure"><span>Pressure</span><b>116/76</b><small>mmHg</small><i><u></u></i></div>' +
      '<div class="oxygen"><span>Oxygen</span><b>98</b><small>%</small><i><u></u></i></div></div>',
  );

// a monitor trace on its canvas: values written at a head that sweeps left to right and wraps, erasing a gap ahead
// of it; drawn over a faint grid, a thin line, the head a bright dot. draw(color): its line's colour this frame
function makeTrace(canvas, { gain }) {
  const c = canvas.getContext("2d");
  let w = 0,
    h = 0,
    vals = new Float32Array(0),
    head = 0;
  function fit() {
    const cw = canvas.clientWidth,
      ch = canvas.clientHeight;
    if (cw === w && ch === h) return;
    w = cw;
    h = ch;
    const r = Math.min(2, devicePixelRatio || 1);
    canvas.width = w * r;
    canvas.height = h * r;
    c.setTransform(r, 0, 0, r, 0, 0);
    vals = new Float32Array(w).fill(NaN);
    head = 0;
  }
  function grid() {
    for (const [step, a] of [
      [GRID[0], 0.05],
      [GRID[1], 0.11],
    ]) {
      c.strokeStyle = `rgba(150,255,190,${a})`;
      c.lineWidth = 1;
      c.beginPath();
      for (let x = 0.5; x < w; x += step) {
        c.moveTo(x, 0);
        c.lineTo(x, h);
      }
      for (let y = ((h / 2) % step) + 0.5; y < h; y += step) {
        c.moveTo(0, y);
        c.lineTo(w, y);
      }
      c.stroke();
    }
  }
  return {
    push(v) {
      if (!w) return;
      vals[head] = v;
      head = (head + 1) % w;
      for (let i = 0; i < GAP; i++) vals[(head + i) % w] = NaN;
    },
    draw(color) {
      fit();
      if (!w) return;
      c.clearRect(0, 0, w, h);
      grid();
      const y = (i) => h / 2 - (vals[i] * gain * h) / 2;
      c.beginPath();
      let pen = false;
      for (let i = 0; i < w; i++) {
        if (Number.isNaN(vals[i])) {
          pen = false;
          continue;
        }
        if (pen) c.lineTo(i, y(i));
        else c.moveTo(i, y(i));
        pen = true;
      }
      c.strokeStyle = color;
      c.lineWidth = 1;
      c.lineJoin = "round";
      c.shadowBlur = 3;
      c.shadowColor = color;
      c.stroke();
      c.shadowBlur = 0;
      const at = (head - 1 + w) % w;
      if (!Number.isNaN(vals[at])) {
        c.fillStyle = "#eafff0";
        c.beginPath();
        c.arc(at, y(at), 1.6, 0, Math.PI * 2);
        c.fill();
      } // (the write head)
    },
  };
}

export function makeVitals(root) {
  const el = document.createElement("div");
  el.className = "fx-vitals";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = MARKUP;
  root.appendChild(el);
  const $ = (s) => el.querySelector(s);
  const traces = {
    heart: makeTrace($("canvas.heart"), { gain: 0.78 }),
    brain: makeTrace($("canvas.brain"), { gain: 0.9 }),
  };
  el.style.setProperty("--v-flash", VITALS.flash.s + "s"); // (the CSS's flash, as long as the traces')
  const part = (name, s) => $(`.fx-v-panel.${name} ${s}`);
  const out = {
    bpm: $(".fx-v-dial em"),
    dial: $(".fx-v-dial"),
    val: $(".fx-v-dial .val"),
    needle: $(".fx-v-dial .needle"),
    time: $("header time"),
    heart: { word: part("heart", ".word"), more: part("heart", ".more") },
    brain: {
      panel: $(".fx-v-panel.brain"),
      val: part("brain", ".val"),
      word: part("brain", ".word"),
      more: part("brain", ".more"),
    },
    hit: [$(".fx-v-panel.heart"), $(".fx-v-panel.blood")],
    pressure: $(".pressure"),
    sys: $(".pressure b"),
    sysBar: $(".pressure u"),
    oxygen: $(".oxygen"),
    spo2: $(".oxygen b"),
    pleth: $(".oxygen u"),
  };
  // the body's state: its heart rate (bpm) and the time into the current beat (s); the stress of blows taken and
  // strikes thrown (added bpm, fading); the brain's wave phase and noise; the clock since it showed (s); the columns
  // still to sweep; when the numbers last refreshed; when the last blow landed (s, on the clock); its jolt now (0..1+,
  // fading) and the current beat's (its height, kept for the whole beat)
  const st = {
    hr: VITALS.heart.rest,
    since: 0,
    stress: 0,
    brainPh: 0,
    noise: 0,
    clock: 0,
    cols: 0,
    shown: 0,
    hitAt: -Infinity,
    jolt: 0,
    beatJolt: 0,
    on: false,
  };
  let now = {
    focus: 0,
    hr: st.hr,
    hz: VITALS.brain.hz[0],
    sys: VITALS.pressure.sys,
    dia: VITALS.pressure.dia,
    spo2: VITALS.oxygen.rest,
    wave: VITALS.brain.wave[0],
    amp: 0.35,
  };

  function beat() {
    out.dial.classList.remove("beat");
    void out.dial.offsetWidth;
    out.dial.classList.add("beat");
  } // (void: restarts its pulse)
  // the body this frame, from the fight (rates, pressures and oxygen, eased toward where the fight puts them)
  function body(dt, { hp, focus, slow }) {
    const H = VITALS.heart,
      P = VITALS.pressure,
      O = VITALS.oxygen,
      low = 1 - clamp(hp),
      sharp = clamp(0.75 * focus + 0.5 * slow);
    st.stress *= Math.exp(-dt / H.calm);
    st.hr +=
      (Math.min(H.max, H.rest + low * H.low + st.stress + slow * H.slow) -
        st.hr) *
      settle(dt, H.settle);
    const J = VITALS.jolt,
      j = (st.jolt *= Math.exp(-dt / J.s));
    now = {
      focus,
      hr: Math.min(H.max, st.hr + j * J.hr),
      hz:
        VITALS.brain.hz[0] + (VITALS.brain.hz[1] - VITALS.brain.hz[0]) * sharp,
      wave:
        VITALS.brain.wave[0] +
        (VITALS.brain.wave[1] - VITALS.brain.wave[0]) * clamp(sharp + j),
      amp: (0.35 + 0.5 * sharp) * (1 + j * J.brain),
      sys: P.sys + low * P.low[0] + st.stress * P.stress[0] + j * J.sys,
      dia: P.dia + low * P.low[1] + st.stress * P.stress[1] + j * J.dia,
      spo2:
        O.rest -
        Math.max(0, (O.below - clamp(hp)) / O.below) * O.low -
        j * J.spo2,
    };
  }
  // one column of each trace (1 / SWEEP s of the body)
  function column() {
    const c = 1 / SWEEP,
      interval = 60 / now.hr;
    st.since += c;
    if (st.since >= interval) {
      st.since -= interval;
      st.beatJolt = 0;
      beat();
    }
    st.brainPh += 2 * Math.PI * now.wave * c;
    st.noise += (Math.random() - 0.5 - st.noise) * 0.35;
    traces.heart.push(
      ekgColumn(st.since, interval) * (1 + st.beatJolt * VITALS.jolt.ekg) +
        (Math.random() - 0.5) * 0.03,
    );
    traces.brain.push(
      now.amp *
        (0.55 * Math.sin(st.brainPh) +
          0.3 * Math.sin(2.7 * st.brainPh + 1.3) +
          0.7 * st.noise),
    );
  }
  // the numbers, the dial, the bars
  function readouts() {
    const [lo, hi, amber, red] = VITALS.dial,
      hr = Math.round(now.hr),
      P = VITALS.pressure,
      s = Math.floor(st.clock);
    out.bpm.textContent = hr;
    out.val.setAttribute("stroke-dasharray", `${dialShare(hr).toFixed(2)} 100`);
    out.needle.setAttribute(
      "transform",
      `rotate(${(DIAL.from + clamp((hr - lo) / (hi - lo)) * DIAL.sweep).toFixed(1)} 50 50)`,
    );
    out.dial.classList.toggle("amber", hr >= amber && hr < red);
    out.dial.classList.toggle("red", hr >= red);
    out.heart.word.textContent = wordFor("heart", hr);
    out.heart.more.textContent =
      "a beat every " + (60 / now.hr).toFixed(2) + " s";
    const hz = Math.round(now.hz);
    out.brain.val.textContent = hz + " Hz";
    out.brain.word.textContent = wordFor("brain", hz);
    out.brain.more.textContent =
      "focus " + Math.round(clamp(now.focus) * 100) + "%";
    out.brain.panel.classList.toggle("gold", now.focus >= FOCUS_GOLD);
    out.sys.textContent = Math.round(now.sys) + "/" + Math.round(now.dia);
    out.sysBar.style.width =
      clamp((now.sys - P.range[0]) / (P.range[1] - P.range[0])) * 100 + "%";
    const o = Math.round(now.spo2);
    out.spo2.textContent = o;
    out.oxygen.classList.toggle("low", o < VITALS.oxygen.warn);
    out.time.textContent =
      String(Math.floor(s / 60)).padStart(2, "0") +
      ":" +
      String(s % 60).padStart(2, "0");
  }

  return {
    el,
    show(on) {
      if (on === st.on) return;
      st.on = on;
      el.classList.toggle("on", on);
    },
    update(dt, fight) {
      if (!st.on) return;
      st.clock += dt;
      body(dt, fight);
      st.cols = Math.min(st.cols + dt * SWEEP, 400);
      while (st.cols >= 1) {
        st.cols--;
        column();
      } // (a long frame: at most a sweep's worth)
      const red = clamp(
        (1 - (st.clock - st.hitAt) / VITALS.flash.s) / (1 - VITALS.flash.hold),
      );
      traces.heart.draw(mix(GREEN, RED, red));
      traces.brain.draw(
        mix(mix3(CYAN, GOLD, focusGold(fight.focus)), RED, red),
      );
      out.pleth.style.width =
        (18 + 82 * Math.exp(-(((st.since - 0.22) / 0.12) ** 2))).toFixed(0) +
        "%"; // (the pulse reaching the finger, each beat)
      if (st.clock - st.shown >= SHOW_EVERY) {
        st.shown = st.clock;
        readouts();
      }
    },
    hurt(k = 1) {
      st.stress += VITALS.heart.hurt * k;
      st.hitAt = st.clock;
      st.jolt = Math.max(st.jolt, k);
      st.since = 0;
      st.beatJolt = k;
      beat(); // (the jolt: an early, taller beat, now)
      out.hit.forEach((p) => {
        p.classList.remove("hit");
        void p.offsetWidth;
        p.classList.add("hit");
      }); // (void: restarts the flash)
      st.shown = st.clock;
      readouts(); // (the numbers jump at once)
    },
    strike() {
      st.stress += VITALS.heart.strike;
    },
  };
}
