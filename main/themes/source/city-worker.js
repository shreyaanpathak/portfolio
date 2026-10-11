// The Machine City, drawn off the page's thread: city.js hands this worker the canvas (as an OffscreenCanvas) and
// tells it the page's depth, its size, and when to run. The drawing itself is city-render.js.
import { createCity } from "./city-render.js";

let city = null;
self.onmessage = (e) => {
  const m = e.data;
  if (m.type === "init") {
    city = createCity(m.canvas.getContext("2d"), m);
    return;
  }
  if (city) city.message(m);
};
