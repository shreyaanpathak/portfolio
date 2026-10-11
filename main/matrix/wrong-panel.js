// 4. A wide strip of another part of the page sits in the wrong component for 3 s, glitching like the intro's
// headings. A world can dress the strip (SKIN.fx.strip(box) adds classes or children to it).
import { rand, pick, wait, $, fx } from "./state.js";
import { onScreen, inertClone } from "./dom.js";

export async function wrongPanel() {
  const target = pick(
    onScreen(".panel, .card, .qa, .rec, .ice-stage", 160, Infinity, true),
  );
  if (!target) return;
  const home = target.closest("section"),
    main = $("main");
  const sources = [...main.querySelectorAll(":scope > section")].filter(
    (s) => s !== home && s.id !== "hero",
  );
  const src = pick(sources);
  if (!src) return;
  const anchor = pick([
    ...src.querySelectorAll("h2, .panel, .card, .rec, .qa, .tier, .lede, .btn"),
  ]);
  if (!anchor) return;
  let ax = 0,
    ay = 0;
  for (let n = anchor; n && n !== src; n = n.offsetParent) {
    ax += n.offsetLeft;
    ay += n.offsetTop;
  }
  const mr = main.getBoundingClientRect(),
    b = target.getBoundingClientRect();
  const r = {
    left: b.left,
    width: b.width,
    top: Math.max(b.top, 84),
    height: Math.min(b.bottom, innerHeight - 10) - Math.max(b.top, 84),
  }; // the part you can see
  const w = Math.min(r.width - 16, rand(380, 520)) | 0,
    h = Math.min(r.height - 16, rand(110, 170)) | 0; // a wide strip
  if (w < 160 || h < 60) return;
  const sx = ax + rand(0, Math.max(0, anchor.offsetWidth - w)),
    sy = ay + rand(0, Math.max(0, anchor.offsetHeight - h));
  const box = document.createElement("div");
  box.className = "mx-swap live";
  box.setAttribute("aria-hidden", "true");
  Object.assign(box.style, {
    left: r.left - mr.left + rand(0, Math.max(0, r.width - w)) + "px",
    top: r.top - mr.top + rand(0, Math.max(0, r.height - h)) + "px",
    width: w + "px",
    height: h + "px",
  });
  const clone = inertClone(src);
  clone.style.cssText = `position:absolute;left:${-sx}px;top:${-sy}px;width:${src.offsetWidth}px;margin:0`;
  box.appendChild(clone);
  if (fx().strip) fx().strip(box, { src, target });
  main.appendChild(box);
  await wait(2600);
  box.classList.add("gone"); // fades out of phase, then it is gone
  await wait(400);
  box.remove();
}
