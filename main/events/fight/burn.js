/* THE FIGHT, the end: you let him in, and everything burns.
     he takes you     his copy-wave (glossy black, his green code shimmering in it) pours over everything from where his
                      hand went in, the cursor too. Black. Nothing.
     the gold         light cracks out of the black where the cursor was, gold, branching, and the black breaks away.
     everything burns every Smith lights up from the inside, gold veins, and burns away like paper held to a flame,
                      embers and ash rising through the rain; the rain turns to gold sparks, then stops.
   burn(ctx) resolves when the street is empty and warm with light; the caller burns the page and moves on.
   ctx: from the film's end (chapters/end.js: {root, H, U, scene, camera, ST, FX, ALL, me, pointer, B, reduce, crowd}); {plain:true} without WebGL. */
const wait = (ms, reduce) =>
  new Promise((r) => setTimeout(r, reduce ? Math.min(ms, 250) : ms));
const GL = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789";

export async function burn(ctx) {
  const { root, H, reduce, pointer } = ctx;
  const cv = root.querySelector(".ff-burn"),
    c = cv.getContext("2d");
  const d = Math.min(devicePixelRatio || 1, 2),
    W = innerWidth,
    Hh = innerHeight;
  cv.width = W * d;
  cv.height = Hh * d;
  c.setTransform(d, 0, 0, d, 0, 0);
  const anim = (ms, f) =>
    new Promise((res) => {
      const t0 = performance.now(),
        dur = reduce ? Math.min(ms, 300) : ms;
      (function g(now) {
        const u = Math.max(0, Math.min(1, (now - t0) / dur));
        f(u);
        if (u < 1) requestAnimationFrame(g);
        else res();
      })(t0);
    });

  /* ---------- he takes you ---------- */
  if (!ctx.plain) {
    const main =
      ctx.ALL.find((e) => e.near && e.mode !== "still") || ctx.ALL[0];
    if (main) {
      main.mode = "hold";
      main.s.set("punchR", 6);
      main.s.punch("R", ctx.camera.position.clone());
    }
    ctx.me.shake = 0.6;
  }
  await wait(450, reduce);
  root.classList.add("wave");
  H.hide();
  const cx = W / 2,
    cy = Hh * 0.55,
    diag = Math.hypot(W, Hh);
  const N = 72,
    seeds = Array.from({ length: N }, (_, i) => ({
      a: (i / N) * Math.PI * 2,
      k: 0.75 + Math.random() * 0.5,
      w: Math.random() * 6,
    }));
  const cols = Array.from({ length: Math.ceil(W / 18) }, (_, i) => ({
    x: i * 18 + 9,
    y: Math.random() * Hh,
    v: 80 + Math.random() * 160,
  }));
  let tt = 0;
  await anim(1600, (u) => {
    tt += 1 / 60;
    const r = Math.pow(u, 1.4) * diag * 0.75;
    c.clearRect(0, 0, W, Hh);
    // the liquid: a wobbling front, pushing out faster in some places
    c.beginPath();
    seeds.forEach((s, i) => {
      const rr =
          r * s.k * (1 + 0.08 * Math.sin(tt * 3 + s.w)) + (u > 0.85 ? diag : 0),
        x = cx + Math.cos(s.a) * rr,
        y = cy + Math.sin(s.a) * rr;
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    });
    c.closePath();
    c.fillStyle = "#010302";
    c.fill();
    // a wet sheen along its front
    c.save();
    c.clip();
    c.strokeStyle = "rgba(170,255,205,.28)";
    c.lineWidth = 3;
    c.stroke();
    // his code, shimmering inside it
    c.font = '600 15px "IBM Plex Mono", monospace';
    c.textAlign = "center";
    cols.forEach((col) => {
      col.y = (col.y + col.v / 60) % (Hh + 200);
      for (let j = 0; j < 9; j++) {
        c.fillStyle = `rgba(80,190,110,${(0.35 - j * 0.035).toFixed(3)})`;
        c.fillText(
          GL[(col.x + j * 7 + ((tt * 10) | 0)) % GL.length],
          col.x,
          col.y - j * 17,
        );
      }
    });
    c.restore();
  });
  c.fillStyle = "#000";
  c.fillRect(0, 0, W, Hh);
  if (!ctx.plain) {
    ctx.U.uDark.value = 1;
    ctx.ST.rain.uAlpha.value = 0;
  }
  await wait(900, reduce);

  /* ---------- the gold: it cracks out of the black where the cursor was ---------- */
  const px = pointer.x,
    py = pointer.y,
    cracks = [];
  const grow = (x, y, a, len, w, depth) => {
    const pts = [[x, y]];
    const n = 8 + ((Math.random() * 6) | 0);
    for (let i = 0; i < n; i++) {
      a += (Math.random() - 0.5) * 0.55;
      x += (Math.cos(a) * len) / n;
      y += (Math.sin(a) * len) / n;
      pts.push([x, y]);
      if (depth < 3 && Math.random() < 0.25)
        grow(
          x,
          y,
          a + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.7),
          len * 0.5,
          w * 0.7,
          depth + 1,
        );
    }
    cracks.push({ pts, w, depth });
  };
  for (let k = 0; k < 13; k++)
    grow(
      px,
      py,
      (k / 13) * Math.PI * 2 + Math.random() * 0.3,
      diag * (0.35 + Math.random() * 0.4),
      3.2,
      0,
    );
  const drawCracks = (u, glow) => {
    c.save();
    c.lineCap = "round";
    c.lineJoin = "round";
    c.globalCompositeOperation = "lighter";
    cracks.forEach((cr) => {
      const n = Math.max(
        1,
        Math.floor(
          cr.pts.length *
            Math.min(1, u * (1.2 + cr.depth * 0.3) - cr.depth * 0.15),
        ),
      );
      if (n < 2) return;
      [
        [cr.w * 5, `rgba(255,170,50,${0.18 * glow})`],
        [cr.w * 2, `rgba(255,200,90,${0.55 * glow})`],
        [cr.w * 0.7, `rgba(255,248,220,${glow})`],
      ].forEach(([lw, st]) => {
        c.beginPath();
        c.moveTo(...cr.pts[0]);
        for (let i = 1; i < n; i++) c.lineTo(...cr.pts[i]);
        c.lineWidth = lw;
        c.strokeStyle = st;
        c.stroke();
      });
    });
    const g = c.createRadialGradient(px, py, 0, px, py, 60 + 140 * u);
    g.addColorStop(0, `rgba(255,240,200,${glow})`);
    g.addColorStop(1, "rgba(255,170,40,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, W, Hh);
    c.restore();
  };
  await anim(1300, (u) => {
    c.globalCompositeOperation = "source-over";
    c.fillStyle = "#000";
    c.fillRect(0, 0, W, Hh);
    drawCracks(u, 1);
  });
  if (ctx.plain) {
    await anim(1400, (u) => {
      c.globalCompositeOperation = "source-over";
      c.fillStyle = `rgba(255,214,120,${u})`;
      c.fillRect(0, 0, W, Hh);
      drawCracks(1, 1 - u * 0.5);
    });
    return;
  }
  // the black breaks away from the cracks, and behind it the street is burning gold
  const { U, ST, FX, ALL, B } = ctx;
  U.uDark.value = 0;
  U.uGold.value = 0.55;
  ST.rain.uAlpha.value = 1;
  ST.rain.uGold.value = 1;
  ALL.forEach((e) => {
    e.burnAt =
      0.25 +
      Math.hypot(e.pos.x - ctx.me.pos.x, e.pos.z - ctx.me.pos.z) * 0.18 +
      Math.random() * 0.4;
    e.s.burn.uGlow.value = 0;
  });
  let bt = 0;
  B.burnFrame = (dt) => {
    bt += dt;
    for (const e of ALL) {
      const k = bt - e.burnAt;
      if (k < 0 || e.gone) continue;
      e.s.burn.uGlow.value = Math.min(1, k / 0.7);
      const b = Math.max(0, (k - 0.6) / 2.4);
      e.s.burn.uBurn.value = Math.min(1, b);
      if (b > 0 && b < 1 && Math.random() < 0.9) {
        FX.embers(e.pos, 7, [1.7, 0.95, 0.35], 0.32);
        if (Math.random() < 0.5) FX.ash(e.pos, 3);
      }
      if (b >= 1) {
        e.gone = true;
        e.s.root.visible = false;
        FX.embers(e.pos, 40, [1.8, 1.1, 0.45], 0.4);
      }
    }
    if (ctx.crowd) ctx.crowd.burnFrame(bt, ctx.me.pos, FX); // the crowd too (the film fight's)
    // the rain: gold sparks, slowing, then none
    ST.rain.uAlpha.value = Math.max(0, 1 - Math.max(0, bt - 2.6) / 2.2);
  };
  await anim(1000, (u) => {
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, W, Hh);
    const r = u * diag * 1.1;
    c.fillStyle = "#000";
    c.fillRect(0, 0, W, Hh);
    c.globalCompositeOperation = "destination-out";
    const g = c.createRadialGradient(px, py, r * 0.7, px, py, r + 1);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, W, Hh);
    c.globalCompositeOperation = "source-over";
    drawCracks(1, 1 - u);
  });
  c.clearRect(0, 0, W, Hh);
  root.classList.remove("wave");
  // until the last of them is ash
  const t0 = performance.now();
  while (
    ALL.some((e) => !e.gone) &&
    performance.now() - t0 < (reduce ? 1500 : 9000)
  )
    await wait(120);
  ALL.forEach((e) => {
    e.gone = true;
    e.s.root.visible = false;
  });
  await wait(1600, reduce);
  // the light comes up warm and white
  await anim(1500, (u) => {
    U.uFlash.value = u * 0.92;
    U.uGold.value = 0.55 + u * 0.4;
  });
}
