/* MOBIL AVE, the train on the line (the trolley in the station is trolley.js).
   track(): the scroll packet is a train on the line down the left gutter: a lit cab front and two headlights at the
     end it's heading for (red tail lamps at the other), a beam of light on the track ahead. It slows as it passes a
     station: near a plaque the train is drawn toward it, so it lingers there and then catches up. A small board beside
     it says where it calls next. On phones the top strip says which platform you're on.
   Nothing here runs with reduced motion (the Matrix layer schedules no events then, and the train holds still). */

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const railMQ = matchMedia("(min-width: 1200px)");

export function track() {
  const pkt = document.getElementById("busPkt");
  if (!pkt || pkt.querySelector(".mb-car")) return;
  pkt.insertAdjacentHTML(
    "beforeend",
    '<i class="mb-beam"></i><i class="mb-car"><i class="lt"></i><i class="lt"></i><i class="tl"></i><i class="tl"></i></i><em class="mb-next"></em>',
  );
  const next = pkt.querySelector(".mb-next");
  const mbus = document.getElementById("mbus");
  if (mbus && !mbus.querySelector(".mb-mlbl"))
    mbus.insertAdjacentHTML("beforeend", '<b class="mb-mlbl"></b>');
  const mlbl = mbus && mbus.querySelector(".mb-mlbl");
  let lastY = scrollY,
    dir = 1,
    raf = 0,
    label = "",
    mlabel = "";
  function frame() {
    raf = 0;
    const y = scrollY,
      d = y - lastY;
    if (Math.abs(d) > 0.5) dir = d > 0 ? 1 : -1;
    lastY = y;
    pkt.classList.toggle("up", dir < 0);
    const secs = [...document.querySelectorAll("main > section[data-chip]")];
    if (railMQ.matches) {
      // the station nearest the train, and the next one it's heading for
      const ty = innerHeight * 0.45;
      let nd = Infinity,
        ahead = null,
        ad = Infinity;
      secs.forEach((s) => {
        const c = s._chip;
        if (!c) return;
        const r = c.getBoundingClientRect(),
          cy = r.top + r.height / 2 - ty;
        if (Math.abs(cy) < Math.abs(nd)) {
          nd = cy;
        }
        if (cy * dir > 24 && Math.abs(cy) < ad) {
          ad = Math.abs(cy);
          ahead = s;
        }
      });
      // drawn toward a nearby station: in page terms it moves at under half speed past the plaque, then catches up
      const R = 160,
        u = nd / R,
        o = !reduce && Math.abs(u) < 1 ? nd * 0.55 * (1 - u * u) ** 2 : 0;
      pkt.style.transform = `translate3d(0,${o.toFixed(1)}px,0)`;
      const txt = ahead ? "next · " + ahead.dataset.name : "end of the line";
      if (txt !== label) {
        label = txt;
        next.textContent = txt;
      }
    }
    if (mlbl) {
      const on = document.querySelector("main > section.on") || secs[0],
        i = secs.indexOf(on);
      const t = `platform ${String(i + 1).padStart(2, "0")} · ${on ? on.dataset.name : ""}`;
      if (t !== mlabel) {
        mlabel = t;
        mlbl.textContent = t;
      }
    }
  }
  addEventListener(
    "scroll",
    () => {
      if (!raf) raf = requestAnimationFrame(frame);
    },
    { passive: true },
  );
  addEventListener("resize", () => {
    if (!raf) raf = requestAnimationFrame(frame);
  });
  frame();
}
