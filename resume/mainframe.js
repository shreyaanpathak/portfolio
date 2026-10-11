/* THE MAINFRAME (Act 6): the résumé during Smith's takeover. It's the one program he can't copy: gold, glowing.
   It's also the way through to the machines.
     Click the gold name: the card tears apart down a jagged line and parts like a pair of doors, the port in the
     light behind it (tear.js; the port drawn in gold code: port.js).
       before the siege is won   the port is dark: the machines are out of reach.
       after                     press and hold it (about 4 s) while black drops fall; letting go drains it.
                                 Then type your anomaly tag, spelled out in the port by the gold flicker.
     The Deus Ex Machina (deus.js) pours together out of the dark and asks what you want. There's one answer:
     hire me. It leans in and reads you, every line of the résumé breaking into glyphs that stream into its eyes, then
     collapses into a beam of gold: "…accepted. we cannot reach him. you can. go back. let him take you."
     "go back" takes you to the Agent Smith world, for the fight (Act 7).
   The story: STATE.story.mainframe = 'done' once connected (Smith's act goes to 6: he stops spreading).
   Heard (with sound on: main/shared/sfx.js): the gold humming, the card parting, the charge rising as you hold, his
   drops, the tag taken or refused, the swarm pouring together, its many voices, the reading, the beam's choir; and
   from the mainframe on, the score's Bow Whisk Orchestra.
   Before the takeover, and after he's beaten, the résumé is only the résumé. */
import { sfx } from "../main/shared/sfx.js";
import { split } from "./tear.js";
import { drawPort } from "./port.js";

const S = window.STATE,
  html = document.documentElement;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const $ = (s) => document.querySelector(s);
const story = () => S.story.load();
const takeover = () => {
  const a = story().smith.act;
  return typeof a === "number" && a >= 2;
};
const el = (name, cls, inner = "") => {
  const e = document.createElement(name);
  if (cls) e.className = cls;
  e.innerHTML = inner;
  return e;
};
let busy = false;

/* ---------- the card torn apart, and put back (tear.js) ---------- */
let cut = null;
function part(opening) {
  sfx.play("part", { vol: 0.8, rate: opening ? 1 : 0.85 });
  if (opening) {
    if (!cut) cut = split($(".sheet"), { reduce });
  } else if (cut) {
    cut.mend();
    cut = null;
  }
}

/* ---------- the port, in the gap (drawn in gold code: port.js) ---------- */
const SOCK = 210; // (px across)
function port() {
  const p = el(
    "div",
    "mf-port",
    `<div class="sock" role="button" tabindex="0" aria-label="the port: press and hold to connect">
      <canvas aria-hidden="true"></canvas><div class="well" aria-hidden="true"></div></div><b>MAINFRAME</b><p class="msg" role="status" aria-live="polite"></p>`,
  );
  p.dataset.p = "0";
  if (cut) p.style.left = cut.x + "px";
  document.body.appendChild(p);
  drawPort(p.querySelector("canvas"), p, SOCK);
  requestAnimationFrame(() =>
    requestAnimationFrame(() => p.classList.add("on")),
  );
  return p;
}
function closePort(p) {
  p.classList.remove("on");
  part(false);
  setTimeout(
    () => {
      p.remove();
      busy = false;
    },
    reduce ? 0 : 700,
  );
}

async function open() {
  if (busy) return;
  busy = true;
  sfx.music("bow_whisk_orchestra"); // (the score's Bow Whisk Orchestra, from the mainframe on)
  const st = story(),
    p = (part(true), port()),
    msg = p.querySelector(".msg"),
    well = p.querySelector(".well");
  if (st.mainframe === "done") {
    // connected already
    p.classList.add("lit");
    well.textContent = "01";
    msg.innerHTML = "connected.<small>go back. let him take you.</small>";
    const go = el("button", "go", "go back");
    go.type = "button";
    go.addEventListener("click", back);
    p.appendChild(go);
    return;
  }
  if (st.siege !== "won") {
    // the machines can't hear you from here
    p.classList.add("out");
    well.textContent = "··";
    sfx.play("refuse", { vol: 0.5 });
    msg.innerHTML =
      "the machines are out of reach.<small>not from here. not yet.</small>";
    await wait(3600);
    closePort(p);
    return;
  }
  msg.textContent = "press and hold";
  await hold(p, msg);
  await tag(p, msg, well);
  p.classList.add("lit");
  msg.textContent = "connecting…";
  await wait(reduce ? 200 : 900);
  if (cut) cut.through(); // (the gap floods with its light: the Deus comes out of it)
  await wait(reduce ? 0 : 500);
  deus(p);
}

// press and hold: about 4 s while his drops fall; letting go drains it
function hold(p, msg) {
  const sock = p.querySelector(".sock"),
    drops = reduce ? null : rainDrops();
  const NEED = reduce ? 2.5 : 4;
  const charge = sfx.loop("charge", { vol: 0, rate: 0.6 }); // (rising with the ring, silent while you're not holding)
  let v = 0,
    on = false,
    last = performance.now();
  const down = (e) => {
    on = true;
    e.preventDefault();
    try {
      sock.setPointerCapture(e.pointerId);
    } catch {
      /* the pointer's already gone: nothing to hold */
    }
  };
  const up = () => {
    on = false;
  };
  sock.addEventListener("pointerdown", down);
  sock.addEventListener("pointerup", up);
  sock.addEventListener("pointercancel", up);
  sock.addEventListener("lostpointercapture", up);
  const kd = (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        on = true;
      }
    },
    ku = (e) => {
      if (e.key === " " || e.key === "Enter") on = false;
    };
  sock.addEventListener("keydown", kd);
  sock.addEventListener("keyup", ku);
  sock.focus({ preventScroll: true });
  return new Promise((res) =>
    (function f(now) {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      v = Math.max(0, Math.min(1, v + (on ? dt / NEED : -dt / 1.6)));
      p.dataset.p = v.toFixed(3); // (the port's ring lights with it: port.js)
      msg.textContent =
        v >= 1
          ? "held."
          : on
            ? "hold on… the machines are listening"
            : v > 0
              ? "don’t let go"
              : "press and hold";
      if (drops) drops.rate = on ? 1 : 0;
      charge.set({ vol: on ? 0.5 : 0, rate: 0.6 + v * 0.9 });
      if (v >= 1) {
        sock.removeEventListener("pointerdown", down);
        sock.removeEventListener("keydown", kd);
        if (drops) drops.stop();
        charge.stop(0.5);
        res();
        return;
      }
      requestAnimationFrame(f);
    })(last),
  );
}
// his black drops, falling past while you hold
function rainDrops() {
  const cv = el("canvas", "mf-drops");
  cv.setAttribute("aria-hidden", "true");
  document.body.appendChild(cv);
  const dpr = Math.min(devicePixelRatio || 1, 2),
    c = cv.getContext("2d");
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  c.scale(dpr, dpr);
  let alive = true,
    last = performance.now(),
    acc = 0;
  const D = [],
    api = {
      rate: 0,
      stop() {
        alive = false;
        setTimeout(() => cv.remove(), 1400);
      },
    };
  (function f(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    acc += dt * api.rate * 9;
    while (acc > 1 && alive) {
      acc--;
      D.push({
        x: Math.random() * innerWidth,
        y: -30,
        v: 120 + Math.random() * 200,
        r: 3 + Math.random() * 5,
      });
    }
    c.clearRect(0, 0, innerWidth, innerHeight);
    for (let i = D.length - 1; i >= 0; i--) {
      const d = D[i];
      d.v += 900 * dt;
      d.y += d.v * dt;
      if (d.y > innerHeight + 40) {
        D.splice(i, 1);
        if (Math.random() < 0.35)
          sfx.play("drop", { vol: 0.25, rate: 0.8 + Math.random() * 0.4 });
        continue;
      }
      const len = d.r * (2.2 + Math.min(4, d.v / 300));
      c.beginPath();
      c.moveTo(d.x, d.y - len);
      c.quadraticCurveTo(d.x + d.r, d.y - d.r * 0.6, d.x + d.r, d.y);
      c.arc(d.x, d.y, d.r, 0, Math.PI);
      c.quadraticCurveTo(d.x - d.r, d.y - d.r * 0.6, d.x, d.y - len);
      c.fillStyle = "#020403";
      c.fill();
      c.strokeStyle = "rgba(120,220,160,.35)";
      c.lineWidth = 1;
      c.stroke();
      c.fillStyle = "rgba(200,255,220,.5)";
      c.fillRect(d.x - d.r * 0.45, d.y - d.r * 0.3, 1.4, 1.4);
    }
    if (alive || D.length) requestAnimationFrame(f);
  })(last);
  return api;
}

// the anomaly tag: the gold flicker in the port spells it, one character at a time; type it to go through
function tag(p, msg, well) {
  const v = S.visitor(),
    t = S.tag(v),
    want = t.replace(/^0x/i, "").toUpperCase();
  msg.textContent = "identify yourself";
  const box = el(
    "label",
    "mf-tag",
    `anomaly tag<input type="text" inputmode="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="6" placeholder="0x····" aria-label="your anomaly tag">`,
  );
  p.appendChild(box);
  const input = box.querySelector("input");
  setTimeout(() => input.focus({ preventScroll: true }), 60);
  // the flicker: noise, then each character of the tag shows through in bright gold
  const GL = "ｱｲｳｴｵｶｷｸｹｺ0123456789ABCDEF";
  let alive = true,
    i = 0;
  (async () => {
    while (alive) {
      const ch = t[i % t.length];
      if (!reduce)
        for (let k = 0; k < 5 && alive; k++) {
          well.textContent = GL[(Math.random() * GL.length) | 0];
          well.style.opacity = 0.45;
          await wait(55);
        }
      well.textContent = ch;
      well.style.opacity = 1;
      await wait(reduce ? 900 : 620);
      i++;
      if (i % t.length === 0) {
        well.textContent = "";
        await wait(700);
      }
    }
  })();
  return new Promise((res) => {
    const norm = (s) => s.trim().toUpperCase().replace(/^0X/, "");
    const go = () => {
      if (norm(input.value) === want) {
        alive = false;
        well.textContent = t.slice(-2);
        well.style.opacity = 1;
        box.remove();
        sfx.play("accept", { vol: 0.6 });
        res();
        return true;
      }
      return false;
    };
    input.addEventListener("input", go);
    input.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      if (!go()) {
        box.classList.remove("no");
        void box.offsetWidth;
        box.classList.add("no");
        msg.textContent = "no. look again.";
        input.select();
        sfx.play("refuse", { vol: 0.5 });
      }
    });
  });
}

/* ---------- the Deus Ex Machina ---------- */
async function deus(p) {
  const ov = el(
    "div",
    "mf-deus",
    `<canvas class="gl" aria-hidden="true"></canvas><canvas class="st" aria-hidden="true"></canvas>
    <div class="mf-cap"><div class="mf-say" role="status" aria-live="polite"></div></div>`,
  );
  ov.setAttribute("role", "dialog");
  ov.setAttribute("aria-label", "Deus Ex Machina");
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add("on"));
  const cap = ov.querySelector(".mf-cap"),
    line = ov.querySelector(".mf-say");
  let D = null;
  try {
    const m = await import("./deus.js");
    D = await m.createDeus(ov.querySelector(".gl"), { reduce });
  } catch (e) {
    console.warn(
      "mainframe: no face (",
      e && e.message,
      "): it speaks without one",
    );
    ov.appendChild(el("div", "mf-nogl"));
  }
  const eyes = () =>
    D
      ? D.eyes()
      : [
          { x: innerWidth * 0.46, y: innerHeight * 0.36 },
          { x: innerWidth * 0.54, y: innerHeight * 0.36 },
        ];
  // it speaks: the words type out under it while its jaw moves
  const say = async (text, you = false) => {
    line.classList.toggle("you", you);
    line.textContent = "";
    if (D && !you) D.say(text.length * 42 + 200);
    if (reduce) line.textContent = text;
    else
      for (let i = 1; i <= text.length; i++) {
        line.textContent = text.slice(0, i);
        await wait(42);
      }
    await wait(reduce ? 500 : 1100);
  };
  await wait(reduce ? 150 : 900);
  const swarm = sfx.loop("swarm", { vol: 0.45 }); // (the swarm pouring together)
  if (D) await D.form(reduce ? 0 : 3400);
  swarm.stop(1.2);
  const voice = sfx.loop("amb_deus", { vol: 0.3 }); // (many voices at once, under its words)
  await say("what do you want?");
  // the one answer
  const ask = el("div", "mf-ask", '<button type="button">hire me</button>');
  cap.appendChild(ask);
  const btn = ask.querySelector("button");
  btn.focus({ preventScroll: true });
  await new Promise((r) => btn.addEventListener("click", r, { once: true }));
  ask.remove();
  await say("hire me", true);
  if (D) D.lean(true, reduce ? 0 : 1800);
  line.classList.remove("you");
  line.textContent = "…";
  const reading = sfx.loop("reading", { vol: 0.4 });
  await read(ov.querySelector(".st"), eyes, cap);
  reading.stop(0.8);
  if (D) {
    D.lean(false, reduce ? 0 : 900);
    D.beam(reduce ? 0 : 2400);
  }
  sfx.play("beam", { vol: 0.8 }); // (a choir shimmer as it becomes the beam)
  p.querySelector(".msg").textContent = "connected.";
  S.story.patch((v) => {
    v.mainframe = "done";
    if (typeof v.smith.act === "number" && v.smith.act < 6) v.smith.act = 6;
  });
  await say("…accepted.");
  await say("we cannot reach him. you can.");
  await say("go back. let him take you.");
  voice.stop(1.5);
  const go = el("button", "mf-back", "go back");
  go.type = "button";
  go.addEventListener("click", back);
  cap.appendChild(go);
  go.focus({ preventScroll: true });
}

// it reads you: each line of the résumé comes up under it and breaks into glyphs that pour into its eyes
async function read(cv, eyes, cap) {
  const lines = [...document.querySelectorAll("#doc .ln")];
  const count = el("div", "mf-count", `read 0 / ${lines.length}`);
  cap.appendChild(count);
  if (reduce) {
    for (let i = 0; i < lines.length; i++) {
      lines[i].classList.add("mf-read");
      count.textContent = `read ${i + 1} / ${lines.length}`;
      await wait(40);
    }
    await wait(400);
    count.remove();
    return;
  }
  const dpr = Math.min(devicePixelRatio || 1, 2),
    c = cv.getContext("2d");
  const fit = () => {
    cv.width = innerWidth * dpr;
    cv.height = innerHeight * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  fit();
  addEventListener("resize", fit);
  const GL = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄ0123456789";
  const small = innerWidth < 700,
    fs = small ? 12 : 15,
    gap = small ? 210 : 260;
  const P = [],
    shown = []; // glyphs in flight; lines on show before they break
  const t0 = performance.now();
  let last = t0,
    n = 0;
  return new Promise((res) =>
    (function f(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const e = eyes(),
        sy = innerHeight - (small ? 170 : 210);
      // the next line comes up
      if (n < lines.length && now - t0 > n * gap) {
        const ln = lines[n],
          text = ln.dataset.t || ln.textContent,
          cw = fs * 0.6,
          w = Math.min(text.length * cw, innerWidth - 40),
          k = w / (text.length * cw);
        shown.push({
          text,
          x: innerWidth / 2 - w / 2,
          y: sy,
          cw: cw * k,
          a: 0,
          born: now,
          broke: false,
        });
        ln.classList.add("mf-read");
        n++;
        count.textContent = `read ${n} / ${lines.length}`;
      }
      c.globalCompositeOperation = "destination-out";
      c.fillStyle = "rgba(0,0,0,.28)";
      c.fillRect(0, 0, innerWidth, innerHeight); // trails
      c.globalCompositeOperation = "lighter";
      c.textBaseline = "middle";
      for (let i = shown.length - 1; i >= 0; i--) {
        const s = shown[i],
          age = (now - s.born) / 1000;
        s.a = Math.min(1, age / 0.18);
        if (age > 0.38 && !s.broke) {
          s.broke = true;
          [...s.text].forEach((ch, j) => {
            if (ch === " ") return;
            const x = s.x + j * s.cw,
              eye = e[x < innerWidth / 2 ? 0 : 1];
            P.push({
              ch,
              x0: x,
              y0: s.y,
              cx: (x + eye.x) / 2 + (Math.random() - 0.5) * 160,
              cy: Math.min(s.y, eye.y) - 60 - Math.random() * 160,
              eye: x < innerWidth / 2 ? 0 : 1,
              t: -Math.random() * 0.25,
              dur: 0.9 + Math.random() * 0.5,
            });
          });
          shown.splice(i, 1);
          continue;
        }
        c.font = `600 ${fs}px "IBM Plex Mono", ui-monospace, monospace`;
        c.fillStyle = `rgba(255,214,120,${s.a})`;
        c.shadowColor = "#FFC94A";
        c.shadowBlur = 10;
        c.fillText(s.text, s.x, s.y);
        c.shadowBlur = 0;
      }
      for (let i = P.length - 1; i >= 0; i--) {
        const g = P[i];
        g.t += dt / g.dur;
        if (g.t >= 1) {
          P.splice(i, 1);
          continue;
        }
        const u = Math.max(0, g.t),
          q = u * u * (3 - 2 * u),
          ex = e[g.eye].x,
          ey = e[g.eye].y;
        const x =
            (1 - q) * (1 - q) * g.x0 + 2 * (1 - q) * q * g.cx + q * q * ex,
          y = (1 - q) * (1 - q) * g.y0 + 2 * (1 - q) * q * g.cy + q * q * ey;
        const size = fs * (1 - 0.75 * q),
          glyph =
            u > 0.15 && Math.random() < 0.3
              ? GL[(Math.random() * GL.length) | 0]
              : u > 0.15
                ? g.g || (g.g = GL[(Math.random() * GL.length) | 0])
                : g.ch;
        c.font = `600 ${size.toFixed(1)}px "IBM Plex Mono", ui-monospace, monospace`;
        c.fillStyle =
          q > 0.7
            ? `rgba(255,240,200,${(1 - q) * 3})`
            : `rgba(255,${(190 + 40 * q) | 0},${(90 + 60 * q) | 0},.95)`;
        c.fillText(glyph, x, y);
      }
      if (n >= lines.length && !shown.length && !P.length) {
        removeEventListener("resize", fit);
        setTimeout(() => {
          c.clearRect(0, 0, innerWidth, innerHeight);
          count.remove();
          res();
        }, 300);
        return;
      }
      requestAnimationFrame(f);
    })(t0),
  );
}

/* ---------- go back: to the Agent Smith world, where he's waiting ---------- */
function back() {
  S.story.patch((v) => {
    v.mainframe = "done";
    if (typeof v.smith.act === "number" && v.smith.act < 6) v.smith.act = 6;
  });
  S.themes.unlock("smith");
  S.themes.set("smith");
  try {
    sessionStorage.setItem("travel", "smith");
  } catch {
    /* storage is blocked (a private window): go on without it */
  }
  location.href = "../main/";
}

/* ---------- start ---------- */
function init() {
  if (!S || !takeover()) return;
  html.classList.add("mf-on");
  sfx.bed("amb_gold", { vol: 0.35 }); // (the gold he can't copy, humming)
  const h1 = $("#doc h1");
  if (!h1) return;
  h1.setAttribute("role", "button");
  h1.tabIndex = 0;
  h1.title = "the mainframe";
  h1.addEventListener("click", open);
  h1.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      open();
    }
  });
}
init();
