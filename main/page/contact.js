/* CONTACT: the phone rings until you pick it up. Heard (with sound on: shared/sfx.js), it rings with each shake of the
   handset while it's on screen, RINGS times each time it comes into view; picking up and hanging up click.
   init() receives the page's shared context from page/main.js. */
import { sfx } from "../shared/sfx.js";

const RINGS = 4,
  APART = 1500; // (ms: the handset and its ripples all start a cycle together; one ring for them all)

// the ring, in time with the handset's shake (its CSS animation), while the phone's on screen and not answered
function ringing(phone) {
  let seen = false,
    left = 0,
    last = 0;
  new IntersectionObserver(
    ([e]) => {
      seen = e.isIntersecting;
      if (seen) left = RINGS;
    },
    { threshold: 0.5 },
  ).observe(phone);
  const ring = () => {
    const now = performance.now();
    if (
      !seen ||
      left <= 0 ||
      now - last < APART ||
      phone.classList.contains("answered")
    )
      return;
    last = now;
    left--;
    sfx.play("ring", { vol: 0.5 });
  };
  phone.addEventListener("animationstart", ring);
  phone.addEventListener("animationiteration", ring);
}

export default function init({ $, C, SKIN, SITE }) {
  const phone = $("#phone"),
    callId = $("#callId"),
    mail = $("#mail");
  mail.href = "mailto:" + C.email;
  if (SKIN.phone) SKIN.phone(phone);
  ringing(phone);
  let callT = null;
  phone.addEventListener("click", () => {
    if (callT) {
      // hang up: the handset goes back on its hook and it rings again
      clearInterval(callT);
      callT = null;
      sfx.play("hangup", { vol: 0.6 });
      phone.classList.remove("answered");
      phone.setAttribute("aria-label", "Answer the call");
      callId.classList.remove("on");
      callId.querySelector("span").textContent = "Incoming call";
      mail.classList.remove("call");
      return;
    }
    phone.classList.add("answered");
    phone.setAttribute("aria-label", "Hang up");
    sfx.play("pickup", { vol: 0.8 }); // the handset comes off the hook
    callId.classList.add("on");
    mail.classList.add("call");
    let s = 0;
    const show = () =>
      (callId.querySelector("span").textContent = SITE.callLine
        ? SITE.callLine(s)
        : `Connected ${String((s / 60) | 0).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}. Say hi below.`);
    show();
    callT = setInterval(() => {
      s++;
      show();
    }, 1000);
  });
  $("#copy").addEventListener("click", async () => {
    const o = $("#copied");
    try {
      await navigator.clipboard.writeText(C.email);
      o.textContent = "copied";
    } catch (e) {
      o.textContent = "copy failed, use Write to me";
    }
    setTimeout(() => (o.textContent = ""), 2400);
  });
}
