// 9. The way into the terminal. The terminal lives on its own page. It is locked until a crack is opened (or three
// quick knocks on the backtick key, so keyboard users are never shut out). Once unlocked, the nav's >_ button and the
// backtick key take you there. Coming back from the terminal, #architect and #rabbit carry its requests.
import { $ } from "./state.js";
import { me } from "./visitor.js";
import { awaken } from "./crack.js";
import { followRabbit } from "./rabbit.js";

let knocks = [];
export function deny(text = "ACCESS DENIED") {
  const d = document.createElement("div");
  d.className = "mx-deny";
  d.setAttribute("role", "status");
  d.textContent = text;
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 900);
}
function knock() {
  const now = performance.now();
  knocks = knocks.filter((t) => now - t < 1200);
  knocks.push(now);
  if (knocks.length >= 3) {
    knocks = [];
    awaken();
  } else deny();
}
export const goTerminal = () => {
  if (!me().found.fault) return deny();
  location.href = "../terminal/";
};
export function initDoor() {
  const btn = $("#conBtn");
  if (btn) {
    btn.hidden = !me().found.fault;
    btn.addEventListener("click", goTerminal);
  }
  addEventListener("keydown", (e) => {
    const typing =
      e.target.closest &&
      e.target.closest("input, textarea, [contenteditable]");
    if ((e.key === "`" || e.key === "~") && !typing) {
      e.preventDefault();
      if (me().found.fault) goTerminal();
      else knock();
    }
  });
  if (location.hash === "#architect" || location.hash === "#rabbit") {
    const rabbit = location.hash === "#rabbit",
      line = rabbit
        ? "Follow the white rabbit."
        : "Entering the Architect's room.";
    history.replaceState(null, "", location.pathname + location.search);
    setTimeout(() => followRabbit(line, rabbit), 400);
  }
}
