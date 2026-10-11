// 01 · THE SWARM: the Deus Ex Machina, a face made of a few thousand points of light above the questions, stirring as
// an answer decodes; and the contact phone, a sphere of the same swarm that forms the face for a moment when you
// answer. Both are canvases drawn at 30 fps, and only while they're on screen.
const TAU = Math.PI * 2;

// points on the face: an oval head, two deep eye sockets, a brow ridge, the mouth a dark line
function facePoints(n) {
  const pts = [];
  while (pts.length < n) {
    const x = Math.random() * 2 - 1,
      y = Math.random() * 2.4 - 1.2;
    if ((x * x) / 0.7 + (y * y) / 1.3 > 1) continue;
    const eye = Math.hypot(Math.abs(x) - 0.32, y + 0.18) < 0.16,
      mouth = Math.abs(y - 0.55) < 0.04 && Math.abs(x) < 0.3;
    if (eye || mouth) continue;
    const brow = Math.abs(y + 0.38) < 0.05 && Math.abs(x) < 0.6;
    pts.push({
      x,
      y,
      z: Math.sqrt(Math.max(0, 1 - (x * x) / 0.7 - (y * y) / 1.3)),
      w: brow ? 1.6 : 1,
    });
  }
  return pts;
}
function sphere(n) {
  return Array.from({ length: n }, () => {
    const u = Math.random() * 2 - 1,
      a = Math.random() * TAU,
      r = Math.sqrt(1 - u * u);
    return { x: r * Math.cos(a), y: u, z: r * Math.sin(a), w: 1 };
  });
}

function swarm(cv, { count, shape, scale = 0.42, reduce }) {
  const c = cv.getContext("2d"),
    face = facePoints(count),
    ball = sphere(count);
  const P = face.map((f, i) => ({
    x: 0,
    y: 0,
    f,
    b: ball[i],
    j: Math.random() * TAU,
  }));
  let W = 0,
    H = 0,
    dpr = 1,
    on = false,
    last = 0,
    stir = 0,
    form = shape === "face" ? 1 : 0,
    formTo = form;
  const size = () => {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width;
    H = r.height;
    cv.width = W * dpr;
    cv.height = H * dpr;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  new ResizeObserver(size).observe(cv);
  size();
  new IntersectionObserver((es) => {
    on = es[0].isIntersecting;
  }).observe(cv);
  (function frame(now) {
    requestAnimationFrame(frame);
    if (!on || document.hidden || now - last < 33) return;
    last = now;
    const t = now / 1000,
      R = Math.min(W, H) * scale,
      cx = W / 2,
      cy = H / 2;
    stir *= 0.96;
    form += (formTo - form) * 0.06;
    c.clearRect(0, 0, W, H);
    c.globalCompositeOperation = "lighter";
    const rot = t * 0.25;
    P.forEach((p) => {
      const s = reduce ? 0 : stir;
      const fx = p.f.x,
        fy = p.f.y,
        bx = p.b.x * Math.cos(rot) - p.b.z * Math.sin(rot),
        by = p.b.y;
      const x =
          bx + (fx - bx) * form + Math.sin(t * 2 + p.j) * (0.012 + s * 0.08),
        y =
          by + (fy - by) * form + Math.cos(t * 1.7 + p.j) * (0.012 + s * 0.08);
      const z =
        p.f.z * form +
        ((p.b.x * Math.sin(rot) + p.b.z * Math.cos(rot) + 1) / 2) * (1 - form);
      const a = (0.18 + 0.6 * z) * p.f.w;
      c.fillStyle =
        z > 0.8 && Math.sin(p.j * 9) > 0.96
          ? `rgba(255,70,50,${a})`
          : `rgba(${(150 + 90 * z) | 0},${(165 + 80 * z) | 0},255,${a.toFixed(2)})`;
      c.fillRect(cx + x * R, cy + y * R, 1.4, 1.4);
    });
    c.globalCompositeOperation = "source-over";
  })(0);
  return {
    stir(v = 1) {
      stir = Math.max(stir, v);
    },
    form(v) {
      formTo = v;
    },
  };
}

export function mount({ reduce }) {
  const dem = document.querySelector(".city-dem canvas");
  if (dem) {
    const s = swarm(dem, { count: 2600, shape: "face", scale: 0.4, reduce }),
      st = document.querySelector(".city-dem .st");
    document.getElementById("faqList")?.addEventListener("click", (e) => {
      if (!e.target.closest("button.q")) return;
      s.stir(1);
      if (st) {
        st.textContent = "answering";
        clearTimeout(st._t);
        st._t = setTimeout(() => {
          st.textContent = "listening";
        }, 2600);
      }
    });
  }
  const ph = document.querySelector("#phone .city-swarm");
  if (ph) {
    const s = swarm(ph, { count: 900, shape: "sphere", scale: 0.4, reduce }),
      phone = document.getElementById("phone");
    phone.addEventListener("click", () => {
      const on = phone.classList.contains("answered");
      s.form(on ? 1 : 0);
      s.stir(0.6);
    });
  }
}
