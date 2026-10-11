// 3. A component's bus loops impossibly.
// The section's four-lane bus bends out of the component's edge into a Penrose triangle: three bars that can't exist
// together, each striped with bus lanes, with pulses running round the loop forever. Then it pulls back into the bus.
// The triangle sits on a triangular grid (side 9, bars 2 wide) as three identical hockey-stick faces; each is the
// outer face of one bar and the inner face of the next, which is what makes the corners join impossibly. The pulses
// ride the bars' front edges, a loop that also can't exist. A world recolours it with SKIN.fx.tribar
// {faces:[3 fills], lane, edge, loop, glow}, or adds to it with SKIN.fx.tribarExtra(svgSize) -> svg markup.
import { rand, pick, wait, fx } from "./state.js";
import { over, onScreen } from "./dom.js";

export function tribar(S, look = {}) {
  const k = Object.assign(
    {
      faces: ["#1C2B47", "#2D4675", "#111B2E"],
      lane: "#4D8DFF",
      edge: "#4D8DFF",
      loop: "#BFD6FF",
      glow: "rgba(77,141,255,.95)",
    },
    fx().tribar || {},
    look,
  );
  const N = 9,
    u = S / N,
    h = 0.8660254,
    pad = 6;
  const P = (a, b) => [pad + (a + b / 2) * u, pad + (N - b) * h * u];
  const pts = (list) =>
    list
      .map(([a, b]) =>
        P(a, b)
          .map((v) => v.toFixed(1))
          .join(","),
      )
      .join(" ");
  const faces = [
    {
      at: [
        [0, 0],
        [N, 0],
        [N - 2, 1],
        [2, 1],
        [2, N - 4],
        [1, N - 3],
        [1, 1],
      ],
      fill: k.faces[0],
      rot: 0,
    },
    {
      at: [
        [N, 0],
        [0, N],
        [1, N - 2],
        [N - 3, 2],
        [2, 2],
        [2, 1],
        [N - 2, 1],
      ],
      fill: k.faces[1],
      rot: 60,
    },
    {
      at: [
        [0, N],
        [0, 0],
        [1, 1],
        [1, N - 3],
        [N - 4, 2],
        [N - 3, 2],
        [1, N - 2],
      ],
      fill: k.faces[2],
      rot: 120,
    },
  ];
  const id = "tb" + ((Math.random() * 1e9) | 0),
    lane = Math.max(3, u * 0.3).toFixed(1);
  const loop = [
    [1, 1],
    [N - 2, 1],
    [1, N - 2],
  ].map(([a, b]) =>
    P(a, b)
      .map((v) => v.toFixed(1))
      .join(" "),
  );
  const W = Math.ceil(N * u + pad * 2),
    H = Math.ceil(N * h * u + pad * 2);
  return (
    `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" style="--loop:${k.loop};--glow:${k.glow}"><defs>` +
    faces
      .map(
        (f, i) =>
          `<pattern id="${id}${i}" width="${lane}" height="${lane}" patternUnits="userSpaceOnUse" patternTransform="rotate(${f.rot})"><line x1="0" y1="${lane / 2}" x2="${lane}" y2="${lane / 2}" stroke="${k.lane}" stroke-opacity=".5" stroke-width=".9"/></pattern>`,
      )
      .join("") +
    `</defs><g stroke="${k.edge}" stroke-opacity=".85" stroke-width="1.2" stroke-linejoin="round">` +
    faces
      .map(
        (f, i) =>
          `<polygon fill="${f.fill}" points="${pts(f.at)}"/><polygon fill="url(#${id}${i})" points="${pts(f.at)}"/>`,
      )
      .join("") +
    `</g><path class="loop" d="M${loop.join("L")}Z" pathLength="300"/>${fx().tribarExtra ? fx().tribarExtra({ W, H, P, N, u }) : ""}</svg>`
  );
}
export async function impossible({ look } = {}) {
  const el = pick(
    onScreen(
      ".bank, #simd, .ann, .pool, .card, .ice-res, .rec.ckpt, .qa.open",
      180,
      Infinity,
      true,
    ),
  );
  if (!el) return;
  const b = el.getBoundingClientRect(),
    top = Math.max(b.top, 84),
    bottom = Math.min(b.bottom, innerHeight - 10);
  const S = Math.min(380, b.width * 0.7, ((bottom - top) * 0.85) / 0.866);
  if (S < 120) return;
  const wrap = document.createElement("div");
  wrap.className = "mx-imp";
  wrap.innerHTML = tribar(S, look);
  const w = S + 12,
    h = S * 0.866 + 12;
  over(wrap, {
    left: b.left + (b.width - w) / 2,
    top: top + (bottom - top - h) / 2,
  });
  el.classList.add("mx-dim");
  requestAnimationFrame(() => wrap.classList.add("in"));
  await wait(rand(2600, 3200));
  wrap.classList.remove("in");
  el.classList.remove("mx-dim");
  await wait(550);
  wrap.remove();
}
