// Placing effects on the page: overlays in document coordinates, picking parts that are on screen, copies of
// sections that can sit anywhere, and changing the DOM without anything on screen moving.

// place an overlay over a page rect, in document coordinates, so it scrolls with the page. A world that moves its
// sections some other way (Mobil Ave walks them sideways) names the element the overlay belongs in with
// SKIN.overHost(r), and the overlay is placed in that element's own coordinates so it travels with it
export function over(el, r, pad = 0) {
  const host =
    window.SKIN && typeof window.SKIN.overHost === "function"
      ? window.SKIN.overHost(r)
      : null;
  if (host) {
    const h = host.getBoundingClientRect();
    Object.assign(el.style, {
      left: r.left - h.left + host.scrollLeft - pad + "px",
      top: r.top - h.top + host.scrollTop - pad + "px",
    });
    host.appendChild(el);
    return el;
  }
  Object.assign(el.style, {
    left: r.left + scrollX - pad + "px",
    top: r.top + scrollY - pad + "px",
  });
  document.body.appendChild(el);
  return el;
}
// parts of the page on screen (wholly, or for big components mostly), not under the pointer, not being typed in
export function onScreen(sel, minW = 24, maxArea = Infinity, mostly = false) {
  return [...document.querySelectorAll(sel)].filter((el) => {
    const r = el.getBoundingClientRect();
    const inView = mostly
      ? r.top < innerHeight * 0.7 && r.bottom > innerHeight * 0.35
      : r.top > 76 && r.bottom < innerHeight - 8;
    return (
      r.width >= minW &&
      r.height >= 12 &&
      r.width * r.height <= maxArea &&
      inView &&
      r.left >= 0 &&
      r.right <= innerWidth &&
      !el.matches(":hover") &&
      !el.contains(document.activeElement) &&
      !el.closest(".mx-truth, .mx-swap")
    );
  });
}
// a copy of a section that can sit anywhere: no ids, nothing focusable, everything revealed
export function inertClone(sec) {
  const c = sec.cloneNode(true);
  c.removeAttribute("id");
  c.removeAttribute("data-intro-fragment");
  c.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
  c.querySelectorAll("[data-intro-fragment]").forEach((e) =>
    e.removeAttribute("data-intro-fragment"),
  );
  c.querySelectorAll(".rv").forEach((e) => e.classList.add("in"));
  c.inert = true;
  c.setAttribute("aria-hidden", "true");
  return c;
}
// change the DOM without anything on screen moving: measure an on-screen element before and after
export function holdStill(mutate) {
  const ref =
    [...document.querySelectorAll("main > section")].find((s) => {
      const r = s.getBoundingClientRect();
      return r.bottom > 0 && r.top < innerHeight;
    }) || document.body;
  const before = ref.getBoundingClientRect().top;
  mutate();
  const d = ref.getBoundingClientRect().top - before;
  if (d) scrollBy({ top: d, behavior: "instant" });
}
