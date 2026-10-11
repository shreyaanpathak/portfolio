/* THE PAGE: every component of main/, each in its own module here, built from the shared content (shared/data.js)
   and drawn the way the active world says. The world's script (themes/<id>.js) runs before this one and leaves its
   hooks in window.SKIN; anything it leaves out falls back to Broadcast Depth, the default look (green CRTs, steel
   gauges, the flooded cistern). The hooks are all optional; docs/superpowers/specs/theme-contract.md lists them.
   Each section represents a memory-system idea (DRAM, SIMD, Iceberg hashing, WAL, DiskANN, PagedAttention): they
   illustrate the idea, they don't implement it. Each component is started on its own, so one failing never takes
   the rest of the page with it. What the Matrix layer, the worlds and the story need is left on window.SITE. */
import * as U from "./util.js";
import bus from "./bus.js";
import dram from "./dram.js";
import latency from "./latency.js";
import simd from "./simd.js";
import projects from "./projects.js";
import cistern from "./cistern.js";
import wal from "./wal.js";
import writing from "./writing.js";
import faq from "./faq.js";
import contact from "./contact.js";
import sound from "./sound.js";

const SKIN = (window.SKIN = window.SKIN || {});
// the content, re-voiced by the world if it wants (the WAL as versions, the FAQ in the Architect's voice...)
const C =
  typeof SKIN.content === "function"
    ? SKIN.content(structuredClone(window.PORTFOLIO)) || window.PORTFOLIO
    : structuredClone(window.PORTFOLIO);
// headings, ledes and labels the world rewrites, before anything is built
Object.entries(SKIN.copy || {}).forEach(([sel, html]) =>
  document.querySelectorAll(sel).forEach((el) => {
    el.innerHTML = html;
  }),
);
document.querySelectorAll("[data-linkedin]").forEach((a) => {
  a.href = C.linkedin;
});

const SITE = (window.SITE = { content: C, skin: SKIN });
const ctx = { ...U, C, SKIN, SITE };
for (const [name, init] of Object.entries({
  bus,
  dram,
  latency,
  simd,
  projects,
  cistern,
  wal,
  writing,
  faq,
  contact,
  sound,
})) {
  try {
    init(ctx);
  } catch (e) {
    console.error(`page: the ${name} component failed`, e);
  }
}

// everything marked .rv eases in the first time it's on screen
const rv = new IntersectionObserver(
  (es) =>
    es.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        rv.unobserve(e.target);
      }
    }),
  { threshold: 0.12 },
);
document.querySelectorAll(".rv").forEach((el) => rv.observe(el));
SITE.reveal = (el) => rv.observe(el);
if (SKIN.built) {
  try {
    SKIN.built(SITE);
  } catch (e) {
    console.error("page: the world's built() hook failed", e);
  }
}
