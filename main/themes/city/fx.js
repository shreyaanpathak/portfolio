// 01 · THE MATRIX EFFECTS, AS THEY LOOK IN THE MACHINES' CITY.
//   glitch      electromagnetic interference: blue static bands and a discharge flicker across a part
//   crackArt    fracture lines glowing electric blue, like lightning frozen in glass
//   rabbit      you only see it while lightning flashes, silhouetted for the length of the flash
//   strip       the wrong-place strip as interference; glimpse squares lit by a flash
//   tribarExtra arcs jumping the Penrose loop's corners
//   arrival     travelling here: you break through the storm (clouds tear past, a strike, the city)
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);

export function create({ sky, reduce }) {
  async function glitch(api) {
    const el = api.pick(
      api.onScreen(
        "h3, .rec .title, .reg-lane, .tier, .kvstat > div, .ice-chip, .btn, .gauge, .kb, .hits li",
        24,
        340 * 140,
      ),
    );
    if (!el) return;
    el.classList.add("city-emi");
    await wait(620);
    el.classList.remove("city-emi");
  }
  function crackArt(S) {
    const cx = S / 2,
      cy = S / 2,
      n = 8 + ((Math.random() * 4) | 0);
    let d = "";
    for (let i = 0; i < n; i++) {
      let a = (i / n) * Math.PI * 2 + rand(-0.25, 0.25),
        x = cx,
        y = cy;
      const L = (S / 2) * rand(0.6, 1);
      d += `M${x.toFixed(1)} ${y.toFixed(1)}`;
      for (let l = 0; l < L; l += rand(8, 16)) {
        a += rand(-0.45, 0.45);
        x += Math.cos(a) * 12;
        y += Math.sin(a) * 12;
        d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
      }
    }
    return `<svg width="${S}" height="${S}" viewBox="0 0 ${S} ${S}" class="city-crack" aria-hidden="true"><path d="${d}" class="glow"/><path d="${d}" class="core"/><circle cx="${cx}" cy="${cy}" r="5" class="hole"/></svg>`;
  }
  // a strike lights the rabbit for the length of the flash; then only its afterimage is left, still clickable
  async function rabbit(api) {
    const el = document.createElement("pre");
    el.className = "mx-rabbit city-rabbit";
    el.textContent = api.RABBIT;
    el.setAttribute("role", "button");
    el.setAttribute("aria-label", "The white rabbit, seen by lightning");
    api.over(el, {
      left: api.rand(16, innerWidth - 90),
      top: api.rand(84, innerHeight - 80),
    });
    el.addEventListener(
      "click",
      () => {
        el.remove();
        api.caught();
      },
      { once: true },
    );
    if (sky && !reduce) {
      const f = document.createElement("div");
      f.className = "city-flash";
      document.body.appendChild(f);
      setTimeout(() => f.remove(), 700);
      sky.strike();
    }
    el.classList.add("show");
    await api.wait(1000);
    el.classList.remove("show");
    await api.wait(1500);
    el.remove();
  }
  const strip = (box) => box.classList.add("city-emi-strip");
  const glimpse = (mask) => mask.classList.add("city-flashlit");
  const onSwap = ({ phase }) => {
    if (phase === "shown" && sky && !reduce) sky.flicker();
  };
  const tribarExtra = ({ P, N }) =>
    [
      [0, 0],
      [N, 0],
      [0, N],
    ]
      .map(([a, b], i) => {
        const [x, y] = P(a, b);
        return `<path class="city-arc" style="animation-delay:${i * 0.37}s" d="M${x} ${y}l${rand(-14, 14)} ${rand(-18, -6)}l${rand(-10, 10)} ${rand(-14, -4)}l${rand(-8, 8)} ${rand(-12, -4)}"/>`;
      })
      .join("");
  // breaking through the storm: the clouds tear past, a strike, and the city is there
  async function arrival(api) {
    const o = document.createElement("div");
    o.className = "city-storm";
    o.setAttribute("aria-hidden", "true");
    o.innerHTML = '<i class="c1"></i><i class="c2"></i><i class="c3"></i>';
    document.body.appendChild(o);
    api.uncover();
    await wait(60);
    o.classList.add("go");
    await wait(1100);
    if (sky) sky.strike({ x: innerWidth * 0.6 });
    const f = document.createElement("div");
    f.className = "city-flash";
    document.body.appendChild(f);
    await wait(500);
    o.classList.add("gone");
    f.remove();
    await wait(900);
    o.remove();
  }
  return {
    glitch,
    crackArt,
    rabbit,
    strip,
    glimpse,
    onSwap,
    tribarExtra,
    arrival,
  };
}
