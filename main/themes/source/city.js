// The Machine City behind the page (the Source). One canvas, fixed behind everything; it's drawn in a worker when the
// browser can hand a canvas to one (so the page's own thread stays free for scrolling), otherwise here. This side tells
// the drawing how deep the page is scrolled, how big the screen is, and when to stop: while the tab is hidden or the
// Architect's room is open. It also gives a flare on demand, for testing.
export default function city() {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cv = document.createElement("canvas");
  cv.className = "sx-city";
  cv.setAttribute("aria-hidden", "true");
  document.body.prepend(cv);
  const dpr = () => Math.min(devicePixelRatio || 1, 1.5);
  const depth = () => {
    const m = document.documentElement.scrollHeight - innerHeight;
    return m > 0 ? Math.max(0, Math.min(1, scrollY / m)) : 0;
  };
  const init = {
    type: "init",
    w: innerWidth,
    h: innerHeight,
    dpr: dpr(),
    reduce,
    p: depth(),
  };
  let send = () => {},
    queued = [];
  const post = (m) => {
    if (queued) queued.push(m);
    else send(m);
  };
  try {
    if (!cv.transferControlToOffscreen || typeof Worker === "undefined")
      throw new Error("no offscreen canvas");
    const off = cv.transferControlToOffscreen(),
      wk = new Worker(new URL("./city-worker.js", import.meta.url), {
        type: "module",
      });
    wk.onerror = (e) =>
      console.error("source: the city worker failed", e.message || e);
    wk.postMessage(Object.assign({}, init, { canvas: off }), [off]);
    send = (m) => wk.postMessage(m);
    queued.forEach(send);
    queued = null;
  } catch (e) {
    import("./city-render.js")
      .then(({ createCity }) => {
        const c = createCity(cv.getContext("2d"), init);
        send = (m) => c.message(m);
        queued.forEach(send);
        queued = null;
      })
      .catch((err) => console.error("source: the city failed", err));
  }
  // how deep you are: once a frame at most while scrolling
  let q = 0;
  addEventListener(
    "scroll",
    () => {
      if (!q)
        q = requestAnimationFrame(() => {
          q = 0;
          post({ type: "depth", p: depth() });
        });
    },
    { passive: true },
  );
  let rs = 0;
  addEventListener("resize", () => {
    clearTimeout(rs);
    rs = setTimeout(
      () => post({ type: "size", w: innerWidth, h: innerHeight, dpr: dpr() }),
      120,
    );
  });
  // it rests while nobody can see it
  const room = document.getElementById("architect");
  const awake = () =>
    post({ type: "run", on: !document.hidden && !(room && !room.hidden) });
  document.addEventListener("visibilitychange", awake);
  if (room)
    new MutationObserver(awake).observe(room, {
      attributes: true,
      attributeFilter: ["hidden"],
    });
  const S = window.SOURCE;
  S.fire.flare = () => post({ type: "flare" });
}
