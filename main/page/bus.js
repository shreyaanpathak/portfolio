/* SYSTEM BUS: one trace runs down the page and every section hangs off its own chip
   (DRAM, CPU, PCH, DPU, SSD, NAND, GPU, NIC). The glowing packet is your scroll position;
   the chip it is passing powers on and drives signals into its section's traces.
   Narrow screens get the same bus across the top, under the nav.
   init() receives the page's shared context from page/main.js. */
export default function init({ $, reduce, hx, fnv, SITE }) {
  const railMQ = matchMedia("(min-width: 1200px)"),
    busPkt = $("#busPkt");
  const secs = [...document.querySelectorAll("main > section[data-chip]")];
  // Wiring inside a die (52 x 48): bond pads around the edge, a few functional blocks (one drawn as a
  // memory array), and orthogonal routing from pads to blocks. Seeded by the chip's name, so every chip differs.
  function dieMetal(name) {
    let h = fnv(name);
    const rnd = () => {
      h ^= h << 13;
      h ^= h >>> 17;
      h ^= h << 5;
      return (h >>> 0) / 4294967296;
    };
    const W = 52,
      H = 48,
      blocks = [],
      wires = [];
    let out = "";
    for (let x = 4; x < W - 2; x += 4) {
      out += `<rect class="bp" x="${x}" y="1" width="1.6" height="1.6"/><rect class="bp" x="${x}" y="${H - 2.6}" width="1.6" height="1.6"/>`;
    }
    for (let y = 5; y < H - 3; y += 4) {
      out += `<rect class="bp" x="1" y="${y}" width="1.6" height="1.6"/><rect class="bp" x="${W - 2.6}" y="${y}" width="1.6" height="1.6"/>`;
    }
    [
      [5, 5],
      [W / 2 + 2, 5],
      [5, H / 2 + 2],
      [W / 2 + 2, H / 2 + 2],
    ].forEach(([x, y], i) => {
      const w = 12 + rnd() * 8,
        hh = 10 + rnd() * 7,
        b = { x: x + rnd() * 3, y: y + rnd() * 3, w, h: hh };
      blocks.push(b);
      out += `<rect class="blk" x="${b.x.toFixed(1)}" y="${b.y.toFixed(1)}" width="${w.toFixed(1)}" height="${hh.toFixed(1)}"/>`;
      if (i === (h & 3))
        for (let k = 1; k < 5; k++)
          out += `<line class="cell" x1="${b.x.toFixed(1)}" y1="${(b.y + (k * hh) / 5).toFixed(1)}" x2="${(b.x + w).toFixed(1)}" y2="${(b.y + (k * hh) / 5).toFixed(1)}"/>`;
    });
    for (let k = 0; k < 12; k++) {
      const side = k % 4,
        b = blocks[(k + ((rnd() * 4) | 0)) % 4];
      const tx = (b.x + 2 + rnd() * (b.w - 4)).toFixed(1),
        ty = (b.y + 2 + rnd() * (b.h - 4)).toFixed(1);
      let d;
      if (side === 0) {
        const x = (4.8 + ((rnd() * 11) | 0) * 4).toFixed(1);
        d = `M${x} 2.6V${ty}H${tx}`;
      } else if (side === 1) {
        const x = (4.8 + ((rnd() * 11) | 0) * 4).toFixed(1);
        d = `M${x} ${H - 2.6}V${ty}H${tx}`;
      } else if (side === 2) {
        const y = (5.8 + ((rnd() * 10) | 0) * 4).toFixed(1);
        d = `M2.6 ${y}H${tx}V${ty}`;
      } else {
        const y = (5.8 + ((rnd() * 10) | 0) * 4).toFixed(1);
        d = `M${W - 2.6} ${y}H${tx}V${ty}`;
      }
      wires.push(d);
    }
    out +=
      wires.map((d) => `<path class="w" d="${d}"/>`).join("") +
      wires
        .map(
          (d, k) =>
            `<path class="cur" d="${d}" pathLength="50" style="animation-delay:-${(k * 0.13).toFixed(2)}s"/>`,
        )
        .join("");
    return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${out}</svg>`;
  }
  // what each chip drives: its section's main component
  const TARGET = {
    hero: ".bank",
    now: "#simd",
    projects: ".card.a",
    skills: "#ice",
    experience: ".wal-wrap .intro h2",
    writing: ".ann",
    faq: ".pool",
    contact: "#mail",
  };
  const mbus = $("#mbus"),
    mtrack = mbus.querySelector(".mtrack"),
    mlbl = $("#mbusLbl");
  secs.forEach((sec) => {
    sec.insertAdjacentHTML(
      "afterbegin",
      `<svg class="traces" aria-hidden="true"></svg><button type="button" class="chip" title="${sec.dataset.name}" aria-label="Jump to ${sec.dataset.name}"><span class="pkg"><i class="led"></i><span class="die">${dieMetal(sec.dataset.chip)}<span class="mark"><b>${sec.dataset.chip}</b><small>${sec.dataset.sub}</small></span></span></span></button>`,
    );
    sec._chip = sec.querySelector(":scope > .chip");
    sec._chip.addEventListener("click", () =>
      sec.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }),
    );
    // the first lane finishing a cycle means the burst's lead signal has reached the component;
    // the glow holds while the other three lanes land (0.27 s behind it)
    const svg = sec.querySelector(":scope > .traces");
    svg.addEventListener("animationiteration", (e) => {
      if (e.target.dataset.k !== "0") return;
      glow(sec.querySelector(TARGET[sec.id]), sec);
      sec.dispatchEvent(new CustomEvent("bus:arrive"));
    });
    const t = document.createElement("i");
    t.className = "mtick";
    mtrack.appendChild(t);
    sec._tick = t;
  });
  // the burst lands: the component lights, and only it. A component with a box gets a ring drawn exactly round it (its
  // own element, so no world's styling of the component can clip or restyle it); one without (a heading) glows itself
  const boxed = (el) => {
    const c = getComputedStyle(el),
      bw = parseFloat(c.borderTopWidth) + parseFloat(c.borderLeftWidth);
    return (
      bw > 0 ||
      (c.backgroundColor !== "rgba(0, 0, 0, 0)" &&
        c.backgroundColor !== "transparent") ||
      c.backgroundImage !== "none" ||
      c.boxShadow !== "none" ||
      el.tagName === "CANVAS"
    );
  };
  function glow(el, sec) {
    if (!el) return;
    if (!boxed(el) || /^H[1-6]$/.test(el.tagName)) {
      el = /^H[1-6]$/.test(el.tagName) ? el : sec.querySelector("h2") || el; // no box: its section's heading lights
      el.classList.add("rx-text");
      clearTimeout(el._rx);
      el._rx = setTimeout(() => el.classList.remove("rx-text"), 700);
      return;
    }
    let ring = sec._ring;
    if (!ring || !ring.isConnected) {
      ring = sec._ring = document.createElement("i");
      ring.className = "rx-ring";
      ring.setAttribute("aria-hidden", "true");
    }
    const r = el.getBoundingClientRect(),
      s = sec.getBoundingClientRect();
    Object.assign(ring.style, {
      left: r.left - s.left + "px",
      top: r.top - s.top + sec.scrollTop + "px",
      width: r.width + "px",
      height: r.height + "px",
      borderRadius: getComputedStyle(el).borderRadius,
    });
    ring.remove();
    void ring.offsetWidth;
    sec.appendChild(ring); // a fresh element each burst, so the glow replays
    clearTimeout(ring._t);
    ring._t = setTimeout(() => ring.remove(), 900);
  }
  // offset of el inside root (offsets ignore the reveal transforms)
  const within = (el, root) => {
    let x = 0,
      y = 0;
    for (let n = el; n && n !== root; n = n.offsetParent) {
      x += n.offsetLeft;
      y += n.offsetTop;
    }
    return { x, y };
  };
  const PINS = [29, 35, 41, 47],
    SP = 6,
    CH = 8; // lane pins on the chip's right side, lane pitch, 45 degree chamfer
  function wire(sec, bx) {
    const svg = sec.querySelector(":scope > .traces"),
      W = sec.clientWidth,
      H = sec.clientHeight;
    svg.innerHTML = "";
    svg.removeAttribute("style");
    const target = sec.querySelector(TARGET[sec.id]);
    if (!target) return;
    target.classList.add("rx-able");
    if (!railMQ.matches || !W || !H) return;
    const t = within(target, sec),
      top = sec._chipY - 8;
    const sx = bx + 42,
      gx = sx + 10,
      tx = t.x - 4,
      py = (k) => top + PINS[k];
    let ty = t.y + 22;
    // the hero's cables climb over the headline, run along the top of the chamber and drop into the side of
    // the DRAM panel, so they never cross the text
    const h1y = sec.id === "hero" ? within(sec.querySelector("h1"), sec).y : 0,
      yh = Math.max(12, h1y - 26 - 3 * SP),
      xb = tx - 36;
    const over =
      sec.id === "hero" &&
      t.y + 18 > yh + 3 * SP + 2 * CH + 8 &&
      xb > gx + 3 * SP + 2 * CH;
    if (over) ty = t.y + 18;
    const dir = Math.abs(ty - py(0)) < 2 * CH + 4 ? 0 : Math.sign(ty - py(0));
    // one cable's route (k = 1.5 runs down the middle of the bundle, where the zip ties go)
    const route = (k) => {
      const y0 = top + PINS[0] + k * SP;
      if (over) {
        // up, along, down, in: the cables swap sides of the bundle at every turn, so they stay parallel
        const x1 = gx + k * SP,
          y2 = yh + k * SP,
          x2 = xb + (3 - k) * SP,
          y1 = ty + k * SP;
        return {
          y1,
          pts: [
            [sx, y0],
            [x1 - CH, y0],
            [x1, y0 - CH],
            [x1, y2 + CH],
            [x1 + CH, y2],
            [x2 - CH, y2],
            [x2, y2 + CH],
            [x2, y1 - CH],
            [x2 + CH, y1],
            [tx, y1],
          ],
        };
      }
      if (!dir)
        return {
          y1: y0,
          pts: [
            [sx, y0],
            [tx, y0],
          ],
        };
      // cables stay parallel through both bends: the outer cable of each turn takes the wider corner
      const x = gx + (dir > 0 ? 3 - k : k) * SP,
        y1 = ty + k * SP;
      return {
        y1,
        pts: [
          [sx, y0],
          [x - CH, y0],
          [x, y0 + dir * CH],
          [x, y1 - dir * CH],
          [x + CH, y1],
          [tx, y1],
        ],
      };
    };
    const path = (pts) =>
      "M" +
      pts.map((q) => q.map((v) => Math.round(v * 2) / 2).join(" ")).join("L");
    let cables = "",
      sigs = "",
      pads = "",
      x0 = Infinity,
      y0 = Infinity,
      x1 = -Infinity,
      y1max = -Infinity;
    for (let k = 0; k < 4; k++) {
      const { y1, pts } = route(k),
        d = path(pts);
      pts.forEach(([x, y]) => {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1max = Math.max(y1max, y);
      });
      cables += `<path class="tr" d="${d}"/><path class="tr2" d="${d}"/>`;
      pads += `<rect class="pad" x="${tx - 3}" y="${y1 - 2.5}" width="8" height="5" rx="1"/>`;
      sigs += `<path class="sig" data-k="${k}" d="${d}" pathLength="300" style="animation-delay:${(k * 0.09 - 4.6).toFixed(2)}s"/>`; // the first burst arrives about 3.4 s in
    }
    // the four cables are zip-tied into one bundle about every 70 px, stopping short of the component
    const mid = route(1.5).pts;
    mid[mid.length - 1] = [tx - 14, mid[mid.length - 1][1]];
    const out =
      cables +
      sigs +
      `<path class="zip" d="${path(mid)}"/><path class="zip2" d="${path(mid)}"/>` +
      pads;
    const P = 16,
      bx0 = Math.floor(x0 - P),
      by0 = Math.floor(y0 - P),
      bw = Math.ceil(x1 - x0 + P * 2 + 8),
      bh = Math.ceil(y1max - y0 + P * 2);
    svg.setAttribute("viewBox", `${bx0} ${by0} ${bw} ${bh}`);
    Object.assign(svg.style, {
      left: bx0 + "px",
      top: by0 + "px",
      width: bw + "px",
      height: bh + "px",
    });
    svg.innerHTML = out;
  }
  function placeBus() {
    // below 1600px the content steps right (padding-left 124px) to give the bus its own gutter
    const vw = document.documentElement.clientWidth,
      m = Math.max(0, (vw - 1240) / 2),
      bx = vw >= 1600 ? m - 46 : Math.max(44, m + 36);
    document.documentElement.style.setProperty("--busx", bx + "px");
    // its label sits left of the bus: hidden when the gutter is too narrow for it (its width plus the gap to the packet)
    const label = busPkt.querySelector("span");
    busPkt.classList.toggle("tight", !label || bx < label.offsetWidth + 24);
    const max = Math.max(
      1,
      document.documentElement.scrollHeight - innerHeight,
    );
    secs.forEach((sec) => {
      // the chip lines up with the section's title (the hero's is vertically centred)
      sec._chipY =
        sec.id === "hero"
          ? within(sec.querySelector("h1"), sec).y
          : sec.querySelector(":scope > .wrap").offsetTop;
      sec.querySelector(":scope > .chip").style.top = sec._chipY - 8 + "px";
      wire(sec, bx);
      const abs = sec.getBoundingClientRect().top + scrollY;
      sec._tick.style.left =
        Math.min(
          100,
          Math.max(0, ((abs + sec._chipY - innerHeight * 0.45) / max) * 100),
        ) + "%";
    });
    moveMini();
  }
  // which chip the packet is passing: the section crossing the 45% line
  let depthNow = "";
  const busIO = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        secs.forEach((sec) => {
          sec.classList.toggle("on", sec === e.target);
          sec._tick.classList.toggle("on", sec === e.target);
        });
        mlbl.textContent =
          "→ " +
          e.target.dataset.chip +
          (e.target.dataset.depth
            ? " · " + e.target.dataset.depth.toUpperCase()
            : "");
        depthNow = (e.target.dataset.depth || "").toUpperCase();
        moveMini();
      }),
    { rootMargin: "-45% 0px -54% 0px" },
  );
  secs.forEach((sec) => busIO.observe(sec));
  // the top bus on narrow screens follows scroll progress
  let mini = 0;
  const pktAddr = $("#pktAddr");
  function moveMini() {
    mini = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    mbus.style.setProperty(
      "--p",
      (max > 0 ? Math.min(1, scrollY / max) * 100 : 0).toFixed(2) + "%",
    );
    pktAddr.textContent =
      (depthNow ? depthNow + " · " : "") + "0x" + hx(Math.round(scrollY), 5); // how deep you are, and the scroll offset as a byte address
    // the packet sits at 45% of the viewport; any chip over it lights up and hides it
    const y = innerHeight * 0.45;
    let under = false;
    secs.forEach((sec) => {
      const r = sec._chip.getBoundingClientRect(),
        hit = railMQ.matches && y > r.top - 6 && y < r.bottom + 6;
      sec._chip.classList.toggle("hit", hit);
      under = under || hit;
    });
    busPkt.classList.toggle("under", under);
  }
  addEventListener(
    "scroll",
    () => {
      if (!mini) mini = requestAnimationFrame(moveMini);
    },
    { passive: true },
  );
  let busT = 0;
  const rebus = () => {
    clearTimeout(busT);
    busT = setTimeout(placeBus, 120);
  };
  new ResizeObserver(rebus).observe(document.body);
  railMQ.addEventListener("change", placeBus);
  document.fonts.ready.then(placeBus);
  placeBus();
  // what the Matrix layer needs from the page
  Object.assign(SITE, { placeBus, sections: secs });
}
