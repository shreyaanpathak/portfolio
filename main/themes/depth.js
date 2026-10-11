/* BROADCAST DEPTH, the default world: the descent's dressing and ambience for main/ (depth.css is its look). Nothing here changes what the page says or does.
   Each section is dressed for its depth (data-depth, see depth.css):
     deck   cable masses and two fluorescent tubes overhead, a diamond-plate deck strip
     hold   cables and one failing tube, a grated floor over water; the hold ends at the hatch going down
     sewer  overhead grates with searchlight beams falling through, wet plaster at the waterline, a channel of
            water, haze; the ladder from the hatch comes down at the top of the first sewer section
     deep   one dim grate, the water higher, dark drain mouths; water spills in from the sewers above
   and gets its sector number stencilled on the wall. The ambience follows the depth you're at: drips more often
   the deeper you go (landing in the water and rippling it), steam from the conduit only aboard the ship, tubes
   that stutter, a searchlight sweeping the sewers. It all waits while the tab is hidden, while the Architect's
   room is open, or while something holds the ship; the Matrix layer uses SEWERS.hold and SEWERS.lamps when a
   Sentinel passes or an EMP goes off. Reduced motion: the dressing only, nothing moves. */
(() => {
  const SKIN = (window.SKIN = window.SKIN || {});
  // the entrance (the searchlight): every load of this world plays it (matrix/grid.js)
  SKIN.fx = Object.assign(SKIN.fx || {}, {
    arrival: (api) => import("./depth/enter.js").then((m) => m.enter(api)),
  });
  SKIN.id = "depth";
  SKIN.sound = { bed: "amb_depth", vol: 0.55, enter: "hatch" }; // (the tunnels dripping under the Matrix's ambience; arriving, a hatch: page/sound.js)
  SKIN.sentinelsSearch = true; // down here they hunt, but they can't find you
  SKIN.mount = function mount() {
    if (window.top !== window) return; // the intro reads this page in a hidden frame
    const $ = (s) => document.querySelector(s),
      root = document.documentElement;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rand = (a, b) => a + Math.random() * (b - a);
    const pick = (a) => a[(Math.random() * a.length) | 0];
    const secs = [...document.querySelectorAll("main > section[data-chip]")];
    const depth = (s) => (s && s.dataset.depth) || "deck";
    const ship = (s) => depth(s) === "deck" || depth(s) === "hold";

    /* ---------- aboard: the ceiling of cables and tubes, drawn for the section's width ---------- */
    const LX = [80, 74, 84, 70, 82, 76, 78, 72]; // where each section's main tube hangs, % across
    function ceiling(sec, i) {
      const W = sec.clientWidth;
      if (!W || sec._cw === W) return;
      sec._cw = W;
      sec
        .querySelectorAll(":scope > .ceiling, :scope > .tube")
        .forEach((e) => e.remove());
      let s = 977 + i * 7919;
      const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; // the same ceiling every visit
      const hero = sec.id === "hero",
        inHold = depth(sec) === "hold",
        deep = hero ? 44 : 100; // how far down the cables may hang
      const wr = sec.querySelector(":scope > .wrap"),
        ws = wr && getComputedStyle(wr); // the text column: only cables outside it hang long
      const cl = wr ? wr.offsetLeft + parseFloat(ws.paddingLeft) : 0,
        cr = wr
          ? wr.offsetLeft + wr.offsetWidth - parseFloat(ws.paddingRight)
          : W;
      const tubes = [(W * LX[i % LX.length]) / 100];
      if (W > 900 && !hero && !inHold)
        tubes.push(W * (LX[i % LX.length] > 76 ? 0.42 : 0.58));
      const lit = (x) =>
        tubes.reduce(
          (m, t) => Math.max(m, Math.exp(-(((x - t) / 230) ** 2))),
          0,
        ) * (inHold ? 0.5 : 1);
      let back = "",
        front = "",
        glint = "",
        loose = "";
      for (let k = 0, n = Math.round(W / (inHold ? 15 : 18)); k < n; k++) {
        const x1 = rnd() * W,
          span = 50 + rnd() ** 1.4 * 420,
          x2 = x1 + (rnd() < 0.5 ? -span : span);
        const y1 = 22 + rnd() * 10,
          y2 = 22 + rnd() * 10,
          sag = Math.min(deep, 10 + rnd() ** 1.5 * (deep + 24));
        const cy = (y1 + y2) / 2 + sag * 2,
          w = 1.1 + rnd() ** 2.2 * 5.5,
          t = rnd();
        const col =
          t < 0.72
            ? `rgb(${5 + (k % 6)},${8 + (k % 7)},${11 + (k % 8)})`
            : t < 0.87
              ? "#1A2228"
              : t < 0.95
                ? "#56636B"
                : "#1C3546";
        const d = `M${x1.toFixed(0)} ${y1.toFixed(0)}Q${((x1 + x2) / 2).toFixed(0)} ${cy.toFixed(0)} ${x2.toFixed(0)} ${y2.toFixed(0)}`;
        const path = `<path d="${d}" stroke="${col}" stroke-width="${w.toFixed(1)}"/>`;
        if (w < 2.4) back += path;
        else front += path;
        const a = 0.03 + 0.34 * lit((x1 + x2) / 2); // cables near a tube catch its light
        if (a > 0.06)
          glint += `<path d="${d}" stroke="rgba(215,235,250,${a.toFixed(2)})" stroke-width="${Math.max(0.6, w * 0.3).toFixed(1)}" transform="translate(0 ${(-w * 0.3).toFixed(1)})"/>`;
      }
      for (let k = 0, n = Math.round(W / 130); k < n; k++) {
        // loose ends, with their plugs
        const x = rnd() * W,
          out = x < cl - 16 || x > cr + 16,
          len =
            (out ? 80 + rnd() * 120 : 40 + rnd() * (deep - 20)) *
            (hero ? 0.7 : 1);
        const b = (rnd() - 0.5) * 30,
          w = 1.4 + rnd() * 2.5,
          ex = x + b * 0.3;
        loose +=
          `<path d="M${x.toFixed(0)} 28C${(x + b).toFixed(0)} ${(len * 0.45).toFixed(0)} ${(x - b * 0.6).toFixed(0)} ${(len * 0.78).toFixed(0)} ${ex.toFixed(0)} ${len.toFixed(0)}" stroke="#0A0F12" stroke-width="${w.toFixed(1)}"/>` +
          `<rect x="${(ex - 2.5).toFixed(1)}" y="${len.toFixed(0)}" width="5" height="9" rx="1" fill="#28323A"/><rect x="${(ex - 2.5).toFixed(1)}" y="${len.toFixed(0)}" width="1.4" height="9" fill="rgba(220,235,245,${(0.08 + 0.3 * lit(x)).toFixed(2)})"/>`;
      }
      const svg = `<svg class="ceiling" viewBox="0 0 ${W} 190" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke-linecap="round">${back}${front}${glint}${loose}</g></svg>`;
      const tubeHtml = tubes
        .map((x) => {
          const y = (hero ? 34 : 56) + rnd() * 16;
          return `<div class="tube${inHold ? " failing" : ""}" aria-hidden="true" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--hang:${(y - 28).toFixed(0)}px"><i></i><b></b><em></em><i></i></div>`;
        })
        .join("");
      sec.insertAdjacentHTML("afterbegin", svg + tubeHtml);
    }

    /* ---------- the way down, drawn once ---------- */
    // an open floor hatch: the round lid thrown back on its hinge, a ladder going down into the dark
    const HATCH = `<svg class="hatch" viewBox="0 0 230 176" aria-hidden="true"><defs>
        <radialGradient id="htLid" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#3B474F"/><stop offset=".7" stop-color="#1A2228"/><stop offset="1" stop-color="#0A0E11"/></radialGradient>
        <linearGradient id="htShaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#0A1A26"/></linearGradient>
        <linearGradient id="htRail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0A0E11"/><stop offset=".45" stop-color="#5A6872"/><stop offset="1" stop-color="#151C21"/></linearGradient></defs>
      <g transform="rotate(-9 128 126)"><ellipse cx="128" cy="70" rx="58" ry="62" fill="url(#htLid)" stroke="#05080A" stroke-width="3"/>
        <ellipse cx="128" cy="70" rx="49" ry="53" fill="none" stroke="rgba(190,215,235,.16)" stroke-width="1.5"/>
        <circle cx="128" cy="70" r="20" fill="none" stroke="#0A0E11" stroke-width="5"/><circle cx="128" cy="70" r="20" fill="none" stroke="rgba(190,215,235,.22)" stroke-width="1"/>
        <path d="M128 50V90M108 70H148M114 56L142 84M142 56L114 84" stroke="#0A0E11" stroke-width="3"/><circle cx="128" cy="70" r="5" fill="#2A343B"/>
        <path d="M82 40A58 62 0 0 1 150 12" fill="none" stroke="rgba(205,228,248,.3)" stroke-width="1.6"/>
        <rect x="112" y="124" width="32" height="12" rx="3" fill="#1A2228" stroke="#05080A" stroke-width="2"/></g>
      <rect x="58" y="128" width="140" height="48" fill="url(#htShaft)"/>
      <ellipse cx="128" cy="130" rx="74" ry="9" fill="#000" stroke="#2A343B" stroke-width="3"/>
      <path d="M58 130Q128 124 198 130" fill="none" stroke="rgba(205,228,248,.25)" stroke-width="1.2"/>
      <rect x="98" y="104" width="6" height="72" fill="url(#htRail)"/><rect x="152" y="104" width="6" height="72" fill="url(#htRail)"/>
      <path d="M98 104Q101 96 104 104M152 104Q155 96 158 104" fill="none" stroke="#5A6872" stroke-width="2"/>
      <g fill="#39444C"><rect x="104" y="116" width="48" height="3"/><rect x="104" y="140" width="48" height="3"/><rect x="104" y="162" width="48" height="3"/></g>
    </svg>`;
    function dress(sec, i) {
      const d = depth(sec),
        at = (x) => `left:${x}%`;
      let html = `<div class="sector" aria-hidden="true">Sector ${String(i + 1).padStart(2, "0")} · ${sec.dataset.chip}</div>`;
      if (d === "sewer" || d === "deep") {
        const vents =
          d === "deep" ? [62] : sec.id === "skills" ? [28, 52] : [30, 70];
        html += vents
          .map(
            (x, k) =>
              `<div class="vent" aria-hidden="true" style="${at(x)}"></div><div class="beam" aria-hidden="true" style="${at(x)};transform:rotate(${(k ? 9 : -11) + (i % 3) * 2}deg)"></div>`,
          )
          .join("");
        html +=
          '<div class="wallfoot" aria-hidden="true"></div><div class="haze" aria-hidden="true"></div>';
        html += `<div class="floor water${d === "deep" ? " deep" : ""}" aria-hidden="true">${vents.map((x) => `<i class="glint" style="${at(x + 4)}"></i>`).join("")}</div>`;
      } else {
        // the ship's floor, with puddles on it; the one under a tube shines
        const tubeAt = LX[i % LX.length],
          puds = [
            [tubeAt - 4, 230],
            [tubeAt - 46, 150],
            [tubeAt - 26, 110],
          ].filter(([x]) => x > 6 && x < 94);
        html += `<div class="floor ${d === "hold" ? "grate" : "plate"}" aria-hidden="true">${puds.map(([x, w], k) => `<i class="pud" style="left:${x}%;width:${w}px;margin-left:-${w / 2}px;--shine:${k ? 0.05 : 0.2};--lx:${k ? 50 : 45}%"></i>`).join("")}</div>`;
      }
      if (sec.id === "projects")
        html += HATCH.replace(
          '<svg class="hatch"',
          '<svg class="hatch" style="left:74%"',
        );
      if (sec.id === "skills")
        html += `<div class="ladder" aria-hidden="true" style="${at(74)}"></div>`;
      if (sec.id === "writing")
        html += `<div class="weir" aria-hidden="true" style="${at(86)}"><span class="sheet"></span></div>`;
      if (sec.id === "faq")
        html += `<div class="fall" aria-hidden="true" style="${at(86)}"><span class="sheet"></span></div>`;
      if (d === "deep" || d === "sewer") {
        // a dark drain mouth or two (Sentinels show up only when one hunts you)
        const spots =
          d === "sewer"
            ? [[92, 92]]
            : sec.id === "faq"
              ? [[78, 150]]
              : [
                  [80, 140],
                  [58, 150],
                ];
        html += spots
          .map(
            ([x, b], k) =>
              `<div class="lair${k ? " extra" : ""}" aria-hidden="true" style="${at(x)};bottom:${b}px"></div>`,
          )
          .join("");
      }
      sec.insertAdjacentHTML("afterbegin", html);
      if (ship(sec)) ceiling(sec, i);
    }
    secs.forEach(dress);
    let reT = 0;
    new ResizeObserver(() => {
      clearTimeout(reT);
      reT = setTimeout(
        () =>
          secs.forEach((s, i) => {
            if (ship(s)) ceiling(s, i);
          }),
        150,
      );
    }).observe(document.body);
    // which sections are on screen (haze drifts there, tubes stutter there, drips fall there)
    const seen = new IntersectionObserver((es) =>
      es.forEach((e) => e.target.classList.toggle("sw-on", e.isIntersecting)),
    );
    secs.forEach((s) => seen.observe(s));
    const here = () => $("main > section.on") || secs[0]; // the section crossing the middle of the screen (the bus marks it)

    /* ---------- holding still, and the lights ---------- */
    let held = false,
      cutT = 0,
      backT = 0;
    const room = $("#architect");
    const quiet = () => held || document.hidden || (room && !room.hidden);
    const drips = new Set(),
      steams = new Set(),
      MAX_DRIPS = 6,
      MAX_STEAM = 3;
    function hold(on) {
      held = !!on;
      root.classList.toggle("sw-hold", held);
      drips.forEach((a) => (held ? a.pause() : a.play()));
    }
    // the darkness when the lights drop: one overlay, there only while it's needed
    let dark = null,
      darkT = 0;
    function darkness() {
      const need =
        root.classList.contains("sw-dim") ||
        root.classList.contains("sw-out") ||
        root.classList.contains("sw-back");
      clearTimeout(darkT);
      if (need && !dark) {
        dark = document.createElement("div");
        dark.className = "sw-dark";
        dark.setAttribute("aria-hidden", "true");
        document.body.appendChild(dark);
      }
      if (!need && dark)
        darkT = setTimeout(() => {
          if (dark) {
            dark.remove();
            dark = null;
          }
        }, 1200);
    }
    const lamps = {
      dim(on) {
        root.classList.toggle("sw-dim", !!on);
        darkness();
      },
      // out for ms, then everything stutters back on
      cut(ms = 700) {
        clearTimeout(cutT);
        clearTimeout(backT);
        root.classList.remove("sw-back");
        root.classList.add("sw-out");
        darkness();
        cutT = setTimeout(() => {
          root.classList.remove("sw-out");
          root.classList.add("sw-back");
          backT = setTimeout(() => {
            root.classList.remove("sw-back");
            darkness();
          }, 1150);
        }, ms);
      },
    };

    /* ---------- water: a bead forms on a ledge, hangs, falls, and ripples the water if it lands in some ---------- */
    function ripple(floor, x) {
      if (reduce || !floor) return;
      const r = document.createElement("i");
      r.className = "rip";
      r.style.left = (x ?? rand(0.05, 0.95) * floor.offsetWidth) + "px";
      floor.appendChild(r);
      setTimeout(() => r.remove(), 1800);
    }
    const LEDGES = ".panel, .lat, .card, .rec.ckpt, .ice-stage";
    function ledge() {
      return pick(
        [...document.querySelectorAll(LEDGES)].filter((el) => {
          if (el.closest(".mx-truth, .mx-swap, .room")) return false;
          const r = el.getBoundingClientRect();
          return (
            r.width > 140 &&
            r.bottom > 90 &&
            r.bottom < innerHeight - 40 &&
            r.left >= 0 &&
            r.right <= innerWidth
          );
        }),
      );
    }
    function drip(from) {
      if (reduce || drips.size >= MAX_DRIPS) return null;
      const el = from || ledge();
      if (!el) return null;
      const r = el.getBoundingClientRect(),
        x = r.left + rand(26, r.width - 26);
      const sec = el.closest("section"),
        floor =
          sec &&
          [
            ...sec.querySelectorAll(
              ":scope > .floor.water, :scope > .floor.grate, :scope > .floor .pud",
            ),
          ].find((f) => {
            const b = f.getBoundingClientRect();
            return f.classList.contains("pud")
              ? x > b.left + 8 && x < b.right - 8
              : true;
          });
      const fr = floor && floor.getBoundingClientRect(),
        toWater = fr && fr.top + fr.height * 0.4 - r.bottom,
        splash = toWater > 20 && toWater < 620;
      const fall = splash ? toWater + 6 : rand(110, 240);
      const d = document.createElement("i");
      d.className = "sw-drip";
      d.setAttribute("aria-hidden", "true");
      d.style.left = x + scrollX + "px";
      d.style.top = r.bottom + scrollY - 1 + "px";
      document.body.appendChild(d);
      const form = rand(1200, 1900),
        drop = 260 + fall * 0.8,
        f = form / (form + drop);
      const a = d.animate(
        [
          { transform: "translateY(0) scale(.15)", opacity: 0 },
          {
            transform: "translateY(0) scale(.55)",
            opacity: 0.9,
            offset: f * 0.25,
          },
          {
            transform: "translateY(1px) scale(1)",
            opacity: 1,
            offset: f,
            easing: "cubic-bezier(.55,0,1,.6)",
          },
          {
            transform: `translateY(${fall.toFixed(0)}px) scale(.75,1.5)`,
            opacity: splash ? 0.9 : 0,
          },
        ],
        { duration: form + drop, fill: "forwards" },
      );
      drips.add(a);
      const done = () => {
        drips.delete(a);
        d.remove();
      };
      a.onfinish = () => {
        done();
        if (splash) ripple(floor, x - floor.getBoundingClientRect().left);
      };
      a.oncancel = done;
      return d;
    }
    const DRIP = { deck: 0.18, hold: 0.55, sewer: 0.85, deep: 1 }; // how often it drips, by depth

    /* ---------- steam from a joint in the conduit, aboard the ship only ---------- */
    const railMQ = matchMedia("(min-width: 1200px)");
    function steam() {
      if (reduce || steams.size >= MAX_STEAM || !railMQ.matches) return null;
      const bx =
        parseFloat(getComputedStyle(root).getPropertyValue("--busx")) || 44;
      const top = $("main").getBoundingClientRect().top + scrollY,
        want = scrollY + rand(0.3, 0.72) * innerHeight;
      const y = top + Math.round((want - top) / 150) * 150 + 144; // the collars sit every 150 px down the conduit
      const at = secs.find((s) => {
        const r = s.getBoundingClientRect();
        return y - scrollY >= r.top && y - scrollY < r.bottom;
      });
      if (!ship(at)) return null;
      const s = document.createElement("div");
      s.className = "sw-steam";
      s.setAttribute("aria-hidden", "true");
      s.style.left = bx + 13 + "px";
      s.style.top = y + "px";
      s.innerHTML = Array.from(
        { length: 5 },
        (_, k) =>
          `<i style="animation-delay:${(k * 0.14).toFixed(2)}s;--dx:${rand(30, 85) | 0}px;--dy:${-rand(50, 125) | 0}px;--r:${rand(-90, 90) | 0}deg;background-image:url(textures/fx/${pick(["smoke-1", "smoke-4", "smoke-7", "smoke-8"])}.webp)"></i>`,
      ).join("");
      document.body.appendChild(s);
      steams.add(s);
      s.lastElementChild.addEventListener("animationend", () => {
        s.remove();
        steams.delete(s);
      });
      return s;
    }

    /* ---------- a tube stutters; a searchlight sweeps the sewers ---------- */
    function flicker() {
      const tube = pick(
        secs
          .filter((s) => s.classList.contains("sw-on") && depth(s) === "deck")
          .flatMap((s) => [...s.querySelectorAll(":scope > .tube")]),
      );
      if (!tube || tube.classList.contains("flick")) return;
      tube.classList.add("flick");
      setTimeout(() => tube.classList.remove("flick"), 1150);
    }
    function searchlight() {
      if (reduce || $(".sw-search") || ship(here())) return;
      const s = document.createElement("div");
      s.className = "sw-search";
      s.setAttribute("aria-hidden", "true");
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 4600);
    }

    // each runs again after a random wait, and skips its turn while the ship is quiet
    function every(a, b, fn) {
      setTimeout(
        function run() {
          if (!quiet()) fn();
          setTimeout(run, rand(a, b) * 1000);
        },
        rand(a, b) * 1000,
      );
    }
    if (!reduce) {
      every(0.9, 2.2, () => {
        if (Math.random() < DRIP[depth(here())]) drip();
      });
      every(1.2, 3.2, () => {
        const f = pick(
          secs
            .filter((s) => s.classList.contains("sw-on"))
            .flatMap((s) => [
              ...s.querySelectorAll(
                ":scope > .floor.water, :scope > .floor.grate, :scope > .floor .pud",
              ),
            ]),
        );
        ripple(f);
      });
      every(10, 20, steam);
      every(5, 11, flicker);
      every(30, 60, searchlight);
    }

    // the Matrix layer dims and cuts these lights when a Sentinel comes or an EMP goes off (SKIN.scene)
    SKIN.scene = { lamps, hold };
    window.SEWERS = {
      lamps,
      hold,
      live: () => ({ drips: drips.size, steam: steams.size }),
      fire: { drip, steam, flicker, searchlight },
    }; // fire.* runs one now (for testing)
  };
})();
