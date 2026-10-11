// 7. The white rabbit: one second, anywhere; the spot stays clickable a moment longer. Following it leads into the
// Architect's room and unlocks the White Room. A world shows it its own way (SKIN.fx.rabbit(api) -> Promise; call
// api.caught() when it's clicked), and a takeover can answer the click differently (SKIN.fx.rabbitCaught).
import { rand, wait, mx, fx, reduce } from "./state.js";
import { over } from "./dom.js";
import { me, save } from "./visitor.js";
import { openRoom } from "./room.js";

export const RABBIT = ["  //", " ('>", " /rr", "*\\))_"].join("\n");
export function caught() {
  const v = me();
  v.found.follower = true;
  save();
  if (fx().rabbitCaught) return fx().rabbitCaught();
  followRabbit();
}
export async function rabbit() {
  if (fx().rabbit) return fx().rabbit({ RABBIT, caught, over, wait, rand });
  const el = document.createElement("pre");
  el.className = "mx-rabbit";
  el.textContent = RABBIT;
  el.setAttribute("role", "button");
  el.setAttribute("aria-label", "The white rabbit");
  if (Math.random() < 0.5) el.style.transform = "scaleX(-1)";
  over(el, {
    left: rand(16, innerWidth - 90),
    top: rand(84, innerHeight - 80),
  });
  el.addEventListener(
    "click",
    () => {
      el.remove();
      caught();
    },
    { once: true },
  );
  el.classList.add("show");
  await wait(1000); // a full second: long enough to be sure, gone before you can point
  el.classList.remove("show");
  await wait(1500); // the afterimage: invisible, still clickable
  el.remove();
}
// unlock: following the rabbit (not walking in through the console's `architect`) is what earns the White Room
export async function followRabbit(
  line = "Follow the white rabbit.",
  unlock = true,
) {
  if (mx.roomOpen || !document.getElementById("architect")) return;
  // the White Room unlocks now; its coordinates come in when you leave the room
  if (unlock && window.THEMES && window.THEMES.unlock("white", { quiet: true }))
    mx.announce = "white";
  const white = document.createElement("div");
  white.className = "mx-white";
  document.body.appendChild(white);
  const toast = document.createElement("div");
  toast.className = "mx-toast";
  toast.textContent = line;
  document.body.appendChild(toast);
  requestAnimationFrame(() => {
    white.classList.add("on");
    toast.classList.add("on");
  });
  await wait(reduce ? 0 : 700);
  openRoom();
  await wait(reduce ? 0 : 500);
  toast.classList.remove("on");
  white.classList.remove("on");
  await wait(600);
  white.remove();
  toast.remove();
}
