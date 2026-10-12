/* THE DOCK GATE: how you arrive in the Last City and how you leave it. Two halves of a riveted blast door meet in
   the middle with interlocking teeth, hazard-striped along the seam, a beacon turning above. Arriving, the locks
   draw back and the halves part; leaving, they slide shut behind you. (SKIN.fx.arrival and SKIN.leave.) */
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function build(open) {
  const g = document.createElement("div");
  g.className = "lc-gate" + (open ? " open" : "");
  g.setAttribute("aria-hidden", "true");
  g.innerHTML = `<div class="lc-gate-h l"><b>GATE</b><i class="lc-bolt"></i><i class="lc-bolt b2"></i></div><div class="lc-gate-h r"><b>3</b><i class="lc-bolt"></i><i class="lc-bolt b2"></i></div>
    <div class="lc-gate-beacon"><i></i></div>`;
  document.body.appendChild(g);
  return g;
}
export async function arrive(api) {
  const g = build(false);
  api.uncover(); // the page is behind the gate now
  await wait(60);
  g.classList.add("on");
  await wait(660); // the beacon turns a moment while the gate is shut
  g.classList.add("unlock"); // the locking bolts draw back
  await wait(380);
  g.classList.add("open"); // and the halves part
  await wait(1150);
  g.remove();
}
export async function leave() {
  if (reduce) return;
  const g = build(true);
  g.classList.add("on");
  await wait(30);
  g.classList.remove("open");
  await wait(900);
  g.classList.remove("unlock");
  await wait(460); // shut behind you
}
