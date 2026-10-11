/* DRAM BANK: the name (or, once there's one in shared/data.js, the photo) stored as memory cells, with row addresses
   in the gutter. Charge leaks, a refresh sweeps down the rows when a burst from the bus arrives, and the cursor is a
   write head: what it writes outside the picture lights only faintly, and fades back to the picture in 3 s. By default it's one of the
   operator's green CRTs; a theme can swap the cells (SKIN.dram.cells), the glass, the inks and the words.
   init() receives the page's shared context from page/main.js. */
export default function init({ $, reduce, hx, C, SKIN, SITE }) {
  // Phosphor dots, pre-drawn: L brightness levels of a lit cell (two cells wide, for the bloom), then a dead cell
  // (charge gone, a faint afterglow) and an empty socket. Painting is then one drawImage per cell.
  function phosphor(cell, dpr, L) {
    const S = cell * 2,
      s = Math.round(S * dpr),
      sh = document.createElement("canvas"),
      b = sh.getContext("2d"),
      r = cell * 0.38;
    sh.width = s * (L + 2);
    sh.height = s;
    b.scale(s / S, s / S);
    for (let l = 0; l < L + 2; l++) {
      const x = l * S + S / 2,
        y = S / 2;
      if (l < L) {
        const q = (l + 1) / L;
        let g = b.createRadialGradient(x, y, 0, x, y, S / 2);
        g.addColorStop(0, `rgba(110,255,165,${(0.45 * q).toFixed(3)})`);
        g.addColorStop(0.4, `rgba(60,230,120,${(0.15 * q).toFixed(3)})`);
        g.addColorStop(1, "rgba(40,200,100,0)");
        b.fillStyle = g;
        b.fillRect(l * S, 0, S, S);
        g = b.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r);
        g.addColorStop(0, `rgba(235,255,242,${(0.3 + 0.7 * q).toFixed(3)})`);
        g.addColorStop(
          0.45,
          `rgba(130,250,175,${(0.28 + 0.72 * q).toFixed(3)})`,
        );
        g.addColorStop(1, `rgba(30,170,85,${(0.3 + 0.6 * q).toFixed(3)})`);
        b.fillStyle = g;
        b.beginPath();
        b.arc(x, y, r, 0, Math.PI * 2);
        b.fill();
      } else if (l === L) {
        b.fillStyle = "rgba(40,110,66,.42)";
        b.beginPath();
        b.arc(x, y, r, 0, Math.PI * 2);
        b.fill();
      } else {
        b.fillStyle = "rgba(80,190,120,.07)";
        b.beginPath();
        b.arc(x, y, r * 0.7, 0, Math.PI * 2);
        b.fill();
      }
    }
    return { cv: sh, S, s };
  }
  // the CRT's glass: scanlines, and the tube's dark corners
  function crtGlass(gc, W, H) {
    gc.fillStyle = "rgba(0,0,0,.28)";
    for (let y = 0; y < H; y += 3) gc.fillRect(0, y, W, 1);
    const vg = gc.createRadialGradient(
      W / 2,
      H / 2,
      Math.min(W, H) * 0.35,
      W / 2,
      H / 2,
      Math.hypot(W, H) * 0.58,
    );
    vg.addColorStop(0, "rgba(0,0,0,0)");
    vg.addColorStop(1, "rgba(0,0,0,.7)");
    gc.fillStyle = vg;
    gc.fillRect(0, 0, W, H);
  }
  const DRAM = Object.assign(
    {
      words: C.dramWords || C.name.toUpperCase().split(" "),
      cells: phosphor,
      glass: crtGlass,
      blend: "lighter",
      levels: 12,
      fps: 30,
      font: '700 {px}px "IBM Plex Sans", system-ui, sans-serif',
      ink: {
        addr: "rgba(114,242,166,.5)",
        hi: "#E2FFEC",
        rule: "rgba(114,242,166,.14)",
        cross: "rgba(114,242,166,.06)",
        sweep: "114,242,166",
        line: "#B8FFD2",
      },
      labels: {
        refreshing: "refreshing",
        leaking: "leaking",
        idle: "waiting for the bus",
        ref: "REF row",
        wr: "WR row",
      },
      over: null, // over(c, state): a theme's own paint each frame, between the cells and the glass
    },
    SKIN.dram || {},
  );
  if (SKIN.dram && SKIN.dram.ink)
    DRAM.ink = Object.assign(
      {},
      {
        addr: "rgba(114,242,166,.5)",
        hi: "#E2FFEC",
        rule: "rgba(114,242,166,.14)",
        cross: "rgba(114,242,166,.06)",
        sweep: "114,242,166",
        line: "#B8FFD2",
      },
      SKIN.dram.ink,
    );
  SITE.dram = (function dram() {
    const cv = $("#dram"),
      c = cv.getContext("2d");
    let W,
      H,
      cell,
      gut,
      cols,
      rows,
      bits,
      charge,
      leak,
      drawn,
      sweep = 0,
      last = 0,
      ptr = null,
      tick = 0,
      refreshing = false,
      sheet = null,
      base = null,
      glass = null;
    let photo = null; // the picture, once it has loaded (C.photo)
    // your brush: its radius (cells), how much faster what you write leaks than the picture does, and how far apart
    // (in brush radii) it's stamped along the pointer's path, so a quick stroke is one unbroken line
    const BRUSH = { r: 3.2, leak: 1.6, step: 0.5 };
    let path = [], // the pointer's positions since the last frame (canvas px)
      stamped = null; // where the brush last went down
    // what the cursor writes outside the picture (drawn): bits like the picture's, charged as it passes and leaking at
    // their own rates, lit and then dead the same way; but the refresh never reaches them (only the picture's rows are
    // refreshed), so they leak away for good, and once empty the socket's bare again
    const held = (i) => bits[i] || drawn[i]; // (a cell holding a bit: the picture's, or one you wrote)
    const refill = (a, b) => {
      for (let i = a; i < b; i++) if (bits[i]) charge[i] = 1;
    }; // (the picture's cells in a span, charged again)
    const liveTag = $(".bank-h .live");
    const TOP = 10,
      L = DRAM.levels,
      ink = DRAM.ink; // L: brightness levels of a lit cell
    const addr = (y) => "0x" + hx((y * cols) >> 3, 4); // byte address of the first cell in row y
    const bulb = (ctx, l, x, y) =>
      ctx.drawImage(
        sheet.cv,
        l * sheet.s,
        0,
        sheet.s,
        sheet.s,
        gut + x * cell + cell / 2 - cell,
        TOP + y * cell + cell / 2 - cell,
        sheet.S,
        sheet.S,
      );
    // the words, rasterised to one bit per cell: as many lines as there are words, as big as fits
    function spell(words) {
      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const o = off.getContext("2d", { willReadFrequently: true });
      o.fillStyle = "#000";
      o.fillRect(0, 0, cols, rows);
      const n = words.length,
        longest = Math.max(...words.map((w) => w.length)),
        gap = Math.min(0.37, 0.9 / n);
      o.fillStyle = "#fff";
      o.textAlign = "center";
      o.textBaseline = "middle";
      o.font = DRAM.font.replace(
        "{px}",
        Math.floor(Math.min((rows * 0.68) / n, cols / (longest * 0.76))),
      );
      words.forEach((w, k) =>
        o.fillText(w, cols / 2, rows * (0.5 + (k - (n - 1) / 2) * gap)),
      );
      const d = o.getImageData(0, 0, cols, rows).data;
      for (let i = 0; i < cols * rows; i++) bits[i] = d[i * 4] > 110 ? 1 : 0;
    }
    // the photo, one bit per cell: fitted to the bank (cover), grey, then dithered (Floyd-Steinberg) so the cells
    // carry its shading
    function picture(img) {
      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const o = off.getContext("2d", { willReadFrequently: true }),
        k = Math.max(cols / img.width, rows / img.height);
      const w = img.width * k,
        h = img.height * k;
      o.fillStyle = "#000";
      o.fillRect(0, 0, cols, rows);
      o.drawImage(img, (cols - w) / 2, (rows - h) / 2, w, h);
      const d = o.getImageData(0, 0, cols, rows).data,
        g = new Float32Array(cols * rows);
      for (let i = 0; i < g.length; i++)
        g[i] =
          (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x,
            v = g[i] > 0.5 ? 1 : 0,
            e = g[i] - v;
          bits[i] = v;
          if (x + 1 < cols) g[i + 1] += (e * 7) / 16;
          if (y + 1 < rows) {
            if (x) g[i + cols - 1] += (e * 3) / 16;
            g[i + cols] += (e * 5) / 16;
            if (x + 1 < cols) g[i + cols + 1] += e / 16;
          }
        }
    }
    const draw = () => {
      if (photo) picture(photo);
      else spell(DRAM.words);
    };
    function build() {
      const r = cv.getBoundingClientRect(),
        dpr = Math.min(devicePixelRatio || 1, 2);
      if (!r.width) return;
      W = r.width;
      H = r.height;
      cv.width = W * dpr;
      cv.height = H * dpr;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      cell = W < 480 ? 7 : 9;
      gut = W < 480 ? 48 : 62;
      cols = Math.floor((W - gut - 8) / cell);
      rows = Math.floor((H - TOP * 2) / cell);
      const n = cols * rows;
      bits = new Uint8Array(n);
      charge = new Float32Array(n);
      leak = new Float32Array(n);
      drawn = new Uint8Array(n);
      draw();
      for (let i = 0; i < n; i++) {
        charge[i] = 1;
        leak[i] = 0.02 + Math.random() ** 3 * 0.2;
      }
      if (sweep >= rows) sweep = 0;
      // the panel itself never changes: the rule beside the gutter and a socket for every cell
      sheet = DRAM.cells(cell, dpr, L);
      base = document.createElement("canvas");
      base.width = cv.width;
      base.height = cv.height;
      const bc = base.getContext("2d");
      bc.setTransform(dpr, 0, 0, dpr, 0, 0);
      bc.fillStyle = ink.rule;
      bc.fillRect(gut - 7, TOP, 1, rows * cell);
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) bulb(bc, L + 1, x, y);
      glass = document.createElement("canvas");
      glass.width = cv.width;
      glass.height = cv.height;
      const gc = glass.getContext("2d");
      gc.setTransform(dpr, 0, 0, dpr, 0, 0);
      DRAM.glass(gc, W, H);
      paint();
    }
    function paint() {
      c.clearRect(0, 0, W, H);
      c.drawImage(base, 0, 0, W, H);
      let live = 0,
        lost = 0;
      const row = Math.floor(sweep);
      const pr = ptr ? Math.floor((ptr.y - TOP) / cell) : -1,
        pc = ptr ? Math.floor((ptr.x - gut) / cell) : -1;
      const inGrid = pr >= 0 && pr < rows && pc >= 0 && pc < cols;
      // the address gutter: every sixth row
      c.font = `${W < 480 ? 9 : 10}px "IBM Plex Mono", ui-monospace, monospace`;
      c.textBaseline = "middle";
      for (let y = 0; y < rows; y += 6) {
        if (Math.abs(y - row) < 3 || (inGrid && Math.abs(y - pr) < 3)) continue;
        c.fillStyle = ink.addr;
        c.fillText(addr(y), 8, TOP + y * cell + cell / 2);
      }
      if (inGrid) {
        c.fillStyle = ink.cross;
        c.fillRect(gut, TOP + pr * cell, cols * cell, cell);
        c.fillRect(gut + pc * cell, TOP, cell, rows * cell);
      }
      // dead cells first, then the lit ones added on top so neighbouring glows build on each other
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          if (held(i) && charge[i] <= 0.3) {
            lost++;
            bulb(c, L, x, y);
          }
        }
      c.globalCompositeOperation = DRAM.blend;
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x,
            q = charge[i];
          if (held(i) && q > 0.3) {
            live++;
            bulb(c, Math.min(L - 1, (((q - 0.3) / 0.7) * L) | 0), x, y);
          }
        }
      c.globalCompositeOperation = "source-over";
      if (!reduce && refreshing) {
        // the refresh, a bright line sweeping down the rows
        const sy = TOP + row * cell,
          g = c.createLinearGradient(0, sy - 44, 0, sy);
        g.addColorStop(0, `rgba(${ink.sweep},0)`);
        g.addColorStop(1, `rgba(${ink.sweep},.16)`);
        c.fillStyle = g;
        c.fillRect(gut, sy - 44, W - gut, 44);
        c.fillStyle = ink.line;
        c.fillRect(gut - 7, sy, W - gut + 7, 1.5);
        c.fillStyle = ink.hi;
        c.fillText(addr(row), 8, sy);
      }
      if (inGrid) {
        c.fillStyle = ink.hi;
        c.fillText(addr(pr), 8, TOP + pr * cell + cell / 2);
      }
      if (DRAM.over)
        DRAM.over(c, {
          W,
          H,
          gut,
          cell,
          cols,
          rows,
          TOP,
          row,
          refreshing,
          ptr,
          bits,
          drawn,
          charge,
          t: performance.now(),
        });
      c.drawImage(glass, 0, 0, W, H);
      if (tick++ % 3 === 0) {
        const lb = DRAM.labels;
        $("#dRow").textContent = addr(row);
        $("#dLive").textContent = live;
        $("#dLost").textContent = lost;
        $("#dAddr").textContent = inGrid
          ? `${lb.wr} ${addr(pr)} col 0x${hx(pc, 2)}`
          : refreshing
            ? `${lb.ref} ${addr(row)}`
            : lb.idle;
        liveTag.textContent = refreshing ? lb.refreshing : lb.leaking;
      }
    }
    function frame(t) {
      requestAnimationFrame(frame);
      if (!bits || t - last < 1000 / DRAM.fps - 2) return; // 30 frames a second is plenty for a phosphor screen
      const dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      if (!reduce) {
        if (refreshing) {
          // one pass, top to bottom, in 1.6 s
          const prev = Math.floor(sweep);
          sweep += (dt * rows) / 1.6;
          const now = Math.min(rows - 1, Math.floor(sweep));
          refill(prev * cols, (now + 1) * cols); // (the picture's rows only: what you wrote isn't refreshed)
          if (sweep >= rows) {
            refreshing = false;
            sweep = rows - 1;
          }
        }
        for (let i = 0; i < charge.length; i++) {
          charge[i] = Math.max(
            0,
            charge[i] - leak[i] * dt * (drawn[i] ? BRUSH.leak : 1),
          );
          if (drawn[i] && !charge[i]) drawn[i] = 0;
        } // (a written bit leaked away: the socket's bare again)
      }
      if (ptr) {
        // the brush along everything the pointer crossed since the last frame (and on the spot, held still)
        for (const p of path.length ? path : [ptr]) {
          strokeTo(p);
        }
        path = [];
      }
      paint();
    }
    // a disc of the brush at (px, py) canvas px: its cells charged, written where the picture has none
    function stamp(px, py) {
      const cx = (px - gut) / cell,
        cy = (py - TOP) / cell,
        R = BRUSH.r;
      for (
        let y = Math.max(0, (cy - R) | 0);
        y < Math.min(rows, cy + R + 1);
        y++
      )
        for (
          let x = Math.max(0, (cx - R) | 0);
          x < Math.min(cols, cx + R + 1);
          x++
        )
          if ((x - cx) ** 2 + (y - cy) ** 2 < R * R) {
            const i = y * cols + x;
            charge[i] = 1;
            if (!bits[i]) drawn[i] = 1;
          }
    }
    // the brush from where it last went down to p, stamped every BRUSH.step radii
    function strokeTo(p) {
      const from = stamped || p,
        gap = Math.hypot(p.x - from.x, p.y - from.y),
        n = Math.max(1, Math.ceil(gap / (BRUSH.r * BRUSH.step * cell)));
      for (let k = 1; k <= n; k++) {
        stamp(
          from.x + ((p.x - from.x) * k) / n,
          from.y + ((p.y - from.y) * k) / n,
        );
      }
      stamped = p;
    }
    cv.addEventListener("pointermove", (e) => {
      const r = cv.getBoundingClientRect();
      // every position the browser saw (it can group several into one event), not just the last
      const seen = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      for (const ev of seen.length ? seen : [e]) {
        path.push({ x: ev.clientX - r.left, y: ev.clientY - r.top });
      }
      ptr = path[path.length - 1];
    });
    cv.addEventListener("pointerleave", () => {
      ptr = null;
      path = [];
      stamped = null;
    });
    const refresh = () => {
      refreshing = true;
      sweep = 0;
    };
    // a refresh pass starts when a burst from the bus reaches the bank
    $("#hero").addEventListener("bus:arrive", refresh);
    new ResizeObserver(build).observe(cv);
    document.fonts.ready.then(build); // redraw the name once the fonts have loaded
    build();
    requestAnimationFrame(frame);
    // the photo, if there is one (shared/data.js photo: a path from this page); until it loads, the name
    if (C.photo) {
      const img = new Image();
      img.onload = () => {
        photo = img;
        if (bits) {
          draw();
          refill(0, bits.length);
        }
      };
      img.src = C.photo;
    }
    // for the tests: what the bank shows, and how bright a cell is (0 dark, 1 full) at a point in the canvas
    const at = (x, y) => {
      const cx = Math.floor((x - gut) / cell),
        cy = Math.floor((y - TOP) / cell);
      return cx >= 0 && cy >= 0 && cx < cols && cy < rows ? cy * cols + cx : -1;
    };
    const info = () => {
      let lit = 0,
        l = cols,
        r = 0,
        t = rows,
        b = 0;
      for (let i = 0; i < bits.length; i++)
        if (bits[i]) {
          lit++;
          const x = i % cols,
            y = (i / cols) | 0;
          l = Math.min(l, x);
          r = Math.max(r, x);
          t = Math.min(t, y);
          b = Math.max(b, y);
        }
      return {
        words: photo ? null : DRAM.words,
        photo: !!photo,
        lit,
        margin: Math.min(l, cols - 1 - r, t, rows - 1 - b),
        cell,
      };
    };
    const peekAt = (x, y) => {
      const i = at(x, y);
      return i < 0 ? -1 : held(i) ? Math.max(0, (charge[i] - 0.3) / 0.7) : 0;
    };
    const emptyCell = () => {
      for (let y = rows - 3; y > 2; y--)
        for (let x = 4; x < cols - 4; x++) {
          let ok = true;
          for (let dy = -5; dy <= 5 && ok; dy++)
            for (let dx = -5; dx <= 5; dx++) {
              const j = (y + dy) * cols + x + dx;
              if (j < 0 || j >= bits.length || bits[j]) {
                ok = false;
                break;
              }
            }
          if (ok) return [gut + x * cell + cell / 2, TOP + y * cell + cell / 2];
        }
      return [gut + 10, TOP + 10];
    };
    // write(words): the bank spells something else from now on (fully charged, as if just written); rebuild(): redraw it all
    return {
      write(words) {
        DRAM.words = words;
        photo = null;
        if (bits) {
          spell(words);
          refill(0, bits.length);
        }
      },
      refresh,
      rebuild: build,
      skin: DRAM,
      info,
      peekAt,
      emptyCell,
    };
  })();
}
