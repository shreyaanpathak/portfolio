/* The Architect's other door. The screen goes black, and the boy with the spoon says it:
     Do not try to find the portfolio. That's impossible. Instead, only try to realize the truth.
     There is no portfolio.
   Then a portal of falling code opens in the middle of the dark, Free your mind written under it; it leads out of
   this site altogether (https://tilakpatell.com, in a new tab). Escape, or the way back, returns to the room. */
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
const URL_OUT = "https://tilakpatell.com/";
let open = null;

async function type(el, text, ms = 34) {
  if (reduce) {
    el.textContent = text;
    return;
  }
  for (let i = 1; i <= text.length; i++) {
    if (!open) return;
    el.textContent = text.slice(0, i);
    await wait(ms);
  }
}
// the portal: code falling inside a ring of light
function portal(box) {
  const cv = box.querySelector("canvas"),
    M = window.MATRIX && window.MATRIX.api && window.MATRIX.api.code;
  const S = box.clientWidth || 280;
  if (!M || !cv) return () => {};
  const c = M.hiDPI(cv, S, S, 1.5),
    draw = M.rainField(Math.ceil(S / 13), Math.ceil(S / 13), M.glyphSheet(13));
  let run = true,
    last = performance.now();
  (function frame(now) {
    if (!run) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    c.clearRect(0, 0, S, S);
    draw(c, dt, () => 1);
    requestAnimationFrame(frame);
  })(last);
  return () => {
    run = false;
  };
}

export async function nospoon() {
  if (open) return;
  const el = document.createElement("div");
  el.className = "ns";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-modal", "true");
  el.setAttribute("aria-label", "There is no portfolio");
  el.innerHTML = `<button class="ns-back" type="button">back to the room</button>
    <p class="ns-boy"></p><h2 class="ns-truth"></h2>
    <a class="ns-portal" href="${URL_OUT}" target="_blank" rel="noopener"><span class="ring"><canvas aria-hidden="true"></canvas></span><b>Free your mind</b></a>`;
  document.body.appendChild(el);
  let stop = () => {};
  const key = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  function close() {
    if (!open) return;
    open = null;
    stop();
    el.classList.remove("on");
    removeEventListener("keydown", key, true);
    setTimeout(() => el.remove(), 400);
  }
  open = { close };
  addEventListener("keydown", key, true);
  el.querySelector(".ns-back").addEventListener("click", close);
  requestAnimationFrame(() => el.classList.add("on"));
  el.querySelector(".ns-back").focus({ preventScroll: true });
  await wait(500);
  if (!open) return;
  await type(
    el.querySelector(".ns-boy"),
    "Do not try to find the portfolio. That’s impossible. Instead, only try to realize the truth.",
    22,
  );
  await wait(500);
  if (!open) return;
  await type(el.querySelector(".ns-truth"), "There is no portfolio.", 55);
  await wait(400);
  if (!open) return;
  el.classList.add("opened");
  stop = portal(el.querySelector(".ns-portal .ring"));
}
