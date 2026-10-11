/* MOBIL AVE, the cork boards: a framed board of cork pinned up on the wall behind each section's components, so they
   read clearly against the tiles. The boards are part of the station, not the page: they hang in the scene, between
   the wall and the trolley, so a passing trolley runs in front of them and behind the text. Each board follows its
   section's content wherever the page puts it (walking sideways, scrolling down on a phone). */
const PAD = 20; // how far the board reaches past the content on every side
let layer = null,
  raf = 0;
const boards = [];

function place() {
  raf = 0;
  boards.forEach(({ b, w }) => {
    const r = w.getBoundingClientRect(),
      c = getComputedStyle(w);
    const l = r.left + parseFloat(c.paddingLeft) - PAD,
      t = r.top + parseFloat(c.paddingTop) - PAD;
    const width =
      r.width -
      parseFloat(c.paddingLeft) -
      parseFloat(c.paddingRight) +
      PAD * 2;
    const height =
      r.height -
      parseFloat(c.paddingTop) -
      parseFloat(c.paddingBottom) +
      PAD * 2;
    // off screen: not drawn
    const on =
      l < innerWidth && l + width > 0 && t < innerHeight && t + height > 0;
    b.style.display = on ? "" : "none";
    if (on)
      Object.assign(b.style, {
        transform: `translate3d(${l.toFixed(1)}px,${t.toFixed(1)}px,0)`,
        width: width.toFixed(1) + "px",
        height: height.toFixed(1) + "px",
      });
  });
}
const soon = () => {
  if (!raf) raf = requestAnimationFrame(place);
};

export function cork() {
  const scene = document.querySelector(".mb-scene");
  if (!scene || layer) return;
  layer = document.createElement("div");
  layer.className = "mb-cork";
  layer.setAttribute("aria-hidden", "true");
  scene.querySelector(".mb-scene-train").before(layer);
  document.querySelectorAll("main > section:not(#contact)").forEach((sec) => {
    const w = sec.querySelector(":scope > .wrap");
    if (!w) return;
    const b = document.createElement("div");
    b.className = "mb-cork-board";
    b.dataset.for = sec.id;
    b.innerHTML =
      '<i class="pin"></i><i class="pin"></i><i class="pin"></i><i class="pin"></i>';
    layer.appendChild(b);
    boards.push({ b, w });
  });
  addEventListener("scroll", soon, { passive: true });
  addEventListener("resize", soon);
  const ro = new ResizeObserver(soon);
  boards.forEach(({ w }) => ro.observe(w));
  document.addEventListener("mb:walk", soon);
  place();
  // the walk applies its position in its own frame; catch up once it has
  addEventListener("scroll", () => requestAnimationFrame(soon), {
    passive: true,
  });
}
