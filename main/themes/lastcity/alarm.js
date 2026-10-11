/* THE SIEGE ALARM (SKIN.alarm): played just before the siege of the Last City starts, about 3 s, then it resolves.
   Every amber lamp goes red, warning beacons turn and sweep the walls, the klaxon light pulses, a stencilled
   warning comes up (SIEGE · ALL DOCKS) and dust shakes down from the girders. It cleans up after itself.
   Reduced motion: the lamps go red and the warning shows, steady, with no sweeping, pulsing or shaking. The klaxon
   sounds with it (shared/sfx.js; silent while sound is off). */
import { sfx } from "../../shared/sfx.js";

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function alarm() {
  const root = document.documentElement;
  if (root.classList.contains("lc-alarm")) return;
  root.classList.add("lc-alarm");
  const el = document.createElement("div");
  el.className = "lc-siege" + (reduce ? " still" : "");
  el.setAttribute("role", "alert");
  el.innerHTML = `<i class="lc-klaxon"></i><i class="lc-sweep l"></i><i class="lc-sweep r"></i>
    <div class="lc-warn"><b>SIEGE</b><span>ALL DOCKS</span><small>machines in the outer tunnels · all crews to stations</small></div>`;
  document.body.appendChild(el);
  sfx.play("klaxon", { vol: 0.55 });
  let tremor = null;
  if (!reduce) {
    try {
      tremor =
        (window.SKIN && window.SKIN.fx && window.SKIN.fx.tremor) ||
        (await import("./fx.js")).tremor;
    } catch {
      /* no tremor: the alarm goes on without it */
    }
    setTimeout(() => tremor && tremor(1.4), 500);
    setTimeout(() => tremor && tremor(1), 1900);
  }
  requestAnimationFrame(() => el.classList.add("on"));
  await wait(2600);
  el.classList.remove("on");
  await wait(400);
  el.remove();
  root.classList.remove("lc-alarm");
}
