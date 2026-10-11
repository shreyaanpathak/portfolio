// Agent Smith, early: his versions of the Matrix effects have to be in place before the Matrix layer starts (it
// starts in the module after this one), so the arrival can resolve into his faces. Only while the story is his.
import { install } from "./hijack.js";

const st = window.STATE ? window.STATE.story.load().smith : { act: 0 },
  W = window.THEME_ID || "depth";
// only where he is: every world but Mobil Ave, the Last City and 01 while he's spreading; his own world, always
if (
  (typeof st.act === "number" &&
    st.act >= 2 &&
    !["mobil", "lastcity", "city"].includes(W)) ||
  (W === "smith" && (st.act >= 2 || st.act === "done"))
)
  install();
// afterwards: a thin gold scar down the bus, in every world, for good (smith.css; fight/call.js records it when he's beaten)
if (window.STATE && window.STATE.story.load().scar) {
  document.documentElement.classList.add("sm-scar");
  const main = document.querySelector("main");
  if (main && !main.querySelector(":scope > .sm-scar-line")) {
    const line = document.createElement("i");
    line.className = "sm-scar-line";
    line.setAttribute("aria-hidden", "true");
    main.appendChild(line);
  }
}
