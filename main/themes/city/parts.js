// 01 · THE DRESSING ON THE PAGE: the great spire behind the skills (its tip through the cloud layer that was the
// cistern's waterline, the upper city, the mid-city, the furnace depths glowing ember at its foot), and a small bolt
// arcing from each section's tower into its component whenever a burst from the bus arrives.
const NS = "http://www.w3.org/2000/svg";

// the skills backdrop, on the same 1000 x 720 frame the cistern's levels sit on
function spire(g) {
  const { L1, L2, L3, chain } = g;
  let ribs = "",
    lights = "",
    hooks = "";
  for (let y = 180; y < 720; y += 22) {
    const w = y < 400 ? 300 + (y - 180) * 0.9 : y < 500 ? 230 : 110;
    ribs += `<path d="M${500 - w / 2} ${y}Q500 ${y - 6} ${500 + w / 2} ${y}" class="cs-rib"/>`;
  }
  for (let k = 0; k < 90; k++) {
    const y = 170 + ((k * 37) % 540),
      w = y < 400 ? 300 : y < 500 ? 220 : 100,
      x = 500 + ((((k * 61) % 100) - 50) / 100) * w;
    lights += `<circle cx="${x.toFixed(0)}" cy="${y}" r="${k % 7 ? 1.1 : 1.8}" class="cs-light${y > 520 && k % 3 === 0 ? " ember" : ""}"/>`;
  }
  L3.xs.forEach((x) => {
    hooks += chain(x, L3.y + 14, 720);
  });
  return `<svg viewBox="0 0 1000 720" preserveAspectRatio="none" aria-hidden="true"><defs>
    <linearGradient id="csSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A2170"/><stop offset=".2" stop-color="#120E3A"/><stop offset="1" stop-color="#05040F"/></linearGradient>
    <linearGradient id="csBody" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0A0824"/><stop offset=".45" stop-color="#17134A"/><stop offset=".55" stop-color="#1D1858"/><stop offset="1" stop-color="#07061A"/></linearGradient>
    <radialGradient id="csFurnace" cx=".5" cy="1" r=".6"><stop offset="0" stop-color="rgba(255,120,60,.55)"/><stop offset=".5" stop-color="rgba(200,60,40,.18)"/><stop offset="1" stop-color="rgba(120,30,30,0)"/></radialGradient>
    <linearGradient id="csCloud" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(150,140,240,.0)"/><stop offset=".5" stop-color="rgba(150,140,240,.35)"/><stop offset="1" stop-color="rgba(90,80,200,.0)"/></linearGradient></defs>
    <rect width="1000" height="720" fill="url(#csSky)"/>
    <path d="M500 18L512 120L560 ${L1.y0 - 20}L${L1.x1 + 40} ${L1.y1 + 20}L${L2.x1 + 30} ${L2.y1 + 16}L${L3.xs[2] + 50} 720H${L3.xs[0] - 50}L${L2.x0 - 30} ${L2.y1 + 16}L${L1.x0 - 40} ${L1.y1 + 20}L440 ${L1.y0 - 20}L488 120Z" fill="url(#csBody)" stroke="rgba(170,180,255,.45)" stroke-width="1.2"/>
    ${ribs}${lights}<rect y="560" width="1000" height="160" fill="url(#csFurnace)"/>
    <rect y="120" width="1000" height="70" fill="url(#csCloud)" class="cs-cloud"/>
    <path d="M500 18L496 -10M500 18L470 60M500 18L530 60" stroke="rgba(220,226,255,.6)" stroke-width="1.2" fill="none" class="cs-arc"/>
    <g class="cs-hooks">${hooks}</g>
    <text x="24" y="150" class="cs-cap">cloud layer: your lookup starts here</text></svg>`;
}

// a bolt from the section's tower (its chip) into the component, when the bus delivers
function bolts() {
  document.querySelectorAll("main > section[data-chip]").forEach((sec) => {
    sec.addEventListener("bus:arrive", () => {
      const chip = sec.querySelector(":scope > .chip"),
        tgt = sec.querySelector(".panel, .bank, .card, .wal-wrap h2, #mail");
      if (!chip || !tgt || !chip.offsetParent) return;
      const a = chip.getBoundingClientRect(),
        b = tgt.getBoundingClientRect();
      if (a.bottom < 0 || a.top > innerHeight) return;
      const x0 = a.right,
        y0 = a.top + a.height / 2,
        x1 = b.left,
        y1 = b.top + Math.min(b.height / 2, 60);
      let d = `M${x0} ${y0}`;
      for (let k = 1; k < 7; k++) {
        const u = k / 7;
        d += `L${(x0 + (x1 - x0) * u).toFixed(0)} ${(y0 + (y1 - y0) * u + (Math.random() - 0.5) * 26).toFixed(0)}`;
      }
      d += `L${x1} ${y1}`;
      const svg = document.createElementNS(NS, "svg");
      svg.setAttribute("class", "city-bolt");
      svg.setAttribute("aria-hidden", "true");
      svg.innerHTML = `<path d="${d}"/><path d="${d}" class="core"/>`;
      document.body.appendChild(svg);
      setTimeout(() => svg.remove(), 520);
    });
  });
}

export function dress({ CITY }) {
  const ice = document.getElementById("ice");
  if (ice && CITY.ice) {
    const ph = ice.querySelector(".city-ice-ph");
    if (ph) ph.outerHTML = spire(CITY.ice);
  }
  bolts();
}
