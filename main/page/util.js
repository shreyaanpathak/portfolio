// Small helpers every component of the page shares.
export const $ = (s) => document.querySelector(s);
export const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const pic = (seed, w, h) =>
  `https://picsum.photos/seed/${seed}/${w}/${h}`;
// run fn once, the first time el is on screen
export const once = (el, fn, threshold = 0.3) => {
  const io = new IntersectionObserver(
    (es) => {
      if (es[0].isIntersecting) {
        fn();
        io.disconnect();
      }
    },
    { threshold },
  );
  io.observe(el);
};
export const sleep = (ms) => new Promise((r) => setTimeout(r, reduce ? 0 : ms));
export const esc = (s) =>
  String(s).replace(
    /[<>&"]/g,
    (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c],
  );
export const hx = (n, w) => n.toString(16).toUpperCase().padStart(w, "0");
export const fnv = (s) => {
  let h = 2166136261;
  for (const ch of s) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
