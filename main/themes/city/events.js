// 01 · THE WORLD'S OWN EVENTS.
//   lightning  every 20 to 40 s a bolt forks out of the clouds into a tower: the screen flashes white-blue, the panels
//              throw shadows across the city behind them, and the DRAM's pods surge.
//   sight      rarely, Neo's sight: the page drops to black and the city burns gold; far off, the mainframe's door
//              glimmers, a path of light runs from it to the résumé, and the operator says where the door is.
//   Each strike's thunder follows its flash (shared/sfx.js; silent while sound is off).
import { sfx } from "../../shared/sfx.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function create({ CITY, sky, reduce }) {
  const root = document.documentElement;
  async function lightning() {
    if (reduce || !sky) return;
    const shadows = [...document.querySelectorAll(".panel, .bank, .lat, .card")]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.bottom > 0 && r.top < innerHeight;
      })
      .map((e) => {
        const r = e.getBoundingClientRect();
        return [r.left, r.top + scrollY, r.width, r.height];
      });
    const hit = sky.strike({ shadows });
    sfx.play("thunder", { vol: 0.6, delay: 0.35 });
    const f = document.createElement("div");
    f.className = "city-flash";
    f.setAttribute("aria-hidden", "true");
    f.style.setProperty("--fx", hit.x + "px");
    document.body.appendChild(f);
    root.classList.add("city-lit");
    CITY.surge = 1;
    const decay = setInterval(() => {
      CITY.surge *= 0.82;
      if (CITY.surge < 0.03) {
        CITY.surge = 0;
        clearInterval(decay);
      }
    }, 60);
    await wait(700);
    f.remove();
    root.classList.remove("city-lit");
  }
  // where the gold path ends: the hero's Résumé button (or any gold link on screen)
  const door = () => {
    const el = [...document.querySelectorAll(".gold-link")].find((e) => {
      const r = e.getBoundingClientRect();
      return r.width && r.bottom > 0 && r.top < innerHeight;
    });
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  async function sight() {
    if (!sky || !sky.ready()) return;
    sky.sight(true, door);
    root.classList.add("city-sight");
    const say = document.createElement("div");
    say.className = "city-say";
    say.setAttribute("role", "status");
    say.textContent = "there is a mainframe here. its door is gold.";
    document.body.appendChild(say);
    requestAnimationFrame(() => say.classList.add("on"));
    await wait(reduce ? 4000 : 5200);
    sky.sight(false);
    root.classList.remove("city-sight");
    say.classList.remove("on");
    await wait(700);
    say.remove();
  }
  return { lightning, sight };
}
