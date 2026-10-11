/* MOBIL AVE, the trolley's art: one car of a Boston Green Line train (a Type 7 light rail vehicle) seen side on, the
   way the reference photo has it. Two body sections joined by a dark bellows, each with a cab at its outer end; a
   cream body, a black band of windows, the green band along the bottom, three pairs of doors per section with tall
   windows, a roof of equipment boxes and a pantograph, three bogies under it.
   The doors are pocket doors: their leaves are drawn under the body, so opening them (.open on the trolley, see
   mobil.css) slides them into the walls and shows the lit car inside. Each door is a <g class="door"> with its
   opening, so trolley.js can find the one to stop at.
   lrv({lead, tail, n}): lead 'l' or 'r' puts the headlights at that end, tail the red lamps; n is the car's number. */
const W = 2600,
  H = 420,
  SEC = 1280,
  GAP = 40;
const TOP = 62,
  BOT = 356,
  WIN0 = 118,
  WIN1 = 236,
  GREEN = 270;
const DOOR = 156,
  half = DOOR / 2;
// door centres, as offsets inside a section measured from its outer (cab) end
const DOORS = [380, 690, 1000];
const s0 = 0,
  s1 = SEC + GAP; // the two sections' left edges
// the doors in car coordinates: section 1's counted from its left (cab) end, section 2's from its right (cab) end
// bottom: the lowest edge of the body (the skirt), where it meets the platform; the bogies are below it
export const CAR = {
  W,
  H,
  bottom: BOT + 2,
  doors: [DOORS.map((d) => s0 + d), DOORS.map((d) => s1 + SEC - d)],
};

const R = 46; // the cab's rounded top corner
const rect = (x, y, w, h) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
const rr = (x, y, w, h, r) =>
  `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
// a pane of the side windows: light tinted glass, a streak of reflection; through it you see what's behind the car
const pane = (
  x,
  y,
  w,
  h,
  cls = "pane",
) => `<rect class="${cls}" x="${x.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="${h}" rx="6" fill="#1B2A24" fill-opacity=".22"/>
  <path d="M${(x + w * 0.12).toFixed(1)} ${y + h - 6}L${(x + w * 0.38).toFixed(1)} ${y + 6}" stroke="#FFFFFF" stroke-opacity=".28" stroke-width="5" stroke-linecap="round"/>`;
// a section's outline: square at the bellows end, the cab's corner rounded at the other
const shell = (x, cab) =>
  cab === "l"
    ? `M${x + R} ${TOP}H${x + SEC}V${BOT}H${x}V${TOP + R}Q${x} ${TOP} ${x + R} ${TOP}Z`
    : `M${x} ${TOP}H${x + SEC - R}Q${x + SEC} ${TOP} ${x + SEC} ${TOP + R}V${BOT}H${x}Z`;

let uid = 0;
export function lrv({ lead = null, tail = null, n = 1 } = {}) {
  const id = "lrv" + ++uid;
  const secs = [
    [s0, "l", CAR.doors[0]],
    [s1, "r", CAR.doors[1]],
  ];
  let inside = "",
    leaves = "",
    bodies = "",
    bands = "",
    glass = "",
    frames = "",
    roof = "",
    doors = "";
  secs.forEach(([x, cab, ds], si) => {
    // the lit car behind every opening
    inside += ds
      .map(
        (d) =>
          `<rect x="${d - half}" y="${WIN0 - 22}" width="${DOOR}" height="${BOT - WIN0 + 22}" fill="url(#${id}in)"/><rect x="${d - 4}" y="${WIN0 - 12}" width="8" height="${BOT - WIN0 - 22}" fill="#A9B4AE"/><rect x="${d - half}" y="${BOT - 34}" width="${DOOR}" height="34" fill="#6E7A73"/>`,
      )
      .join("");
    // the leaves: cream, a tall window in each, a black rubber edge where they meet
    leaves += ds
      .map((d) =>
        [
          [d - half, "l"],
          [d, "r"],
        ]
          .map(
            ([
              lx,
              side,
            ]) => `<g class="leaf ${side}"><path d="${rect(lx, WIN0 - 22, half, BOT - WIN0 + 22)}M${lx + 14} ${WIN0}H${lx + half - 14}V${BOT - 52}H${lx + 14}Z" fill="#EEEADD" fill-rule="evenodd"/>
      ${pane(lx + 14, WIN0, half - 28, BOT - 52 - WIN0, "pane door-pane")}
      <rect x="${side === "l" ? lx + half - 4 : lx}" y="${WIN0 - 22}" width="4" height="${BOT - WIN0 + 22}" fill="#141816"/></g>`,
          )
          .join(""),
      )
      .join("");
    // between the doors: the window band above, the green band below; the side windows are holes through the body and
    // the band, with glass in them, so whatever is behind the car shows through
    const sd = [...ds].sort((a, b) => a - b); // the second section lists its doors from its cab end, right to left
    const spans = [
      [x, sd[0] - half],
      [sd[0] + half, sd[1] - half],
      [sd[1] + half, sd[2] - half],
      [sd[2] + half, x + SEC],
    ];
    let holes = "";
    spans.forEach(([a, b]) => {
      const cabEnd = (cab === "l" && a === x) || (cab === "r" && b === x + SEC);
      const ga =
          cabEnd && cab === "l" ? a + (cab === "l" && a === x ? 190 : 18) : a,
        gb = cabEnd && cab === "r" ? b - 190 : b;
      const panes = Math.max(1, Math.round((gb - ga - 24) / 150)),
        pw = (gb - ga - 12 * (panes + 1)) / panes,
        py = WIN0 + 10,
        ph = WIN1 - WIN0 - 20;
      let ps = "";
      for (let k = 0; k < panes; k++) {
        const px = ga + 12 + k * (pw + 12);
        ps += rr(+px.toFixed(1), py, +pw.toFixed(1), ph, 6);
        glass += pane(px, py, pw, ph);
      }
      holes += ps;
      bands += `<path d="${rect(ga, WIN0, gb - ga, WIN1 - WIN0)}${ps}" fill="#1B201E" fill-rule="evenodd"/><rect x="${a}" y="${GREEN}" width="${b - a}" height="${BOT - GREEN - 12}" fill="url(#${id}gr)"/><rect x="${a}" y="${GREEN - 6}" width="${b - a}" height="3" fill="#00843D" opacity=".55"/>`;
    });
    // the body, with a hole for every door and every side window
    bodies += `<path d="${shell(x, cab)}${ds.map((d) => rect(d - half, WIN0 - 22, DOOR, BOT - WIN0 + 22)).join("")}${holes}" fill="url(#${id}bd)" fill-rule="evenodd"/>`;
    // the door frames, and the doors as groups (their opening) for trolley.js
    frames += ds
      .map(
        (d) =>
          `<rect x="${d - half - 3}" y="${WIN0 - 25}" width="${DOOR + 6}" height="${BOT - WIN0 + 25}" fill="none" stroke="#2A302D" stroke-width="5"/>`,
      )
      .join("");
    doors += ds
      .map(
        (d, k) =>
          `<g class="door" data-door="${si}-${k}"><rect x="${d - half}" y="${WIN0 - 22}" width="${DOOR}" height="${BOT - WIN0 + 22}" fill="none"/></g>`,
      )
      .join("");
    // the roof: a lip along the top, boxes of equipment
    roof += `<rect x="${x + (cab === "l" ? R : 0)}" y="${TOP - 10}" width="${SEC - R}" height="12" fill="#D7D2C4"/>
      <rect x="${x + 300}" y="${TOP - 34}" width="380" height="26" rx="8" fill="#CFCABB" stroke="#B9B3A3" stroke-width="2"/><rect x="${x + 760}" y="${TOP - 26}" width="220" height="18" rx="6" fill="#C7C2B3"/>`;
  });
  // the pantograph on the first section, folded against the wire it reaches for
  const panto = `<path d="M${s0 + 420} ${TOP - 34}L${s0 + 520} ${TOP - 58}L${s0 + 620} ${TOP - 34}M${s0 + 470} ${TOP - 58}H${s0 + 570}" fill="none" stroke="#2A302D" stroke-width="5" stroke-linejoin="round"/>`;
  // the bellows between the sections
  let ribs = "";
  for (let x = SEC + 4; x < s1 - 2; x += 7)
    ribs += `<rect x="${x}" y="${TOP + 14}" width="3" height="${BOT - TOP - 30}" fill="#2F3532"/>`;
  const bellows = `<rect x="${SEC - 2}" y="${TOP + 10}" width="${GAP + 4}" height="${BOT - TOP - 22}" fill="#1A1E1C"/>${ribs}`;
  // the skirt and the bogies: one under each cab, one under the bellows
  const bogie = (
    x,
  ) => `<rect x="${x - 120}" y="${BOT - 4}" width="240" height="30" rx="6" fill="#2A302D"/>
    ${[-62, 62].map((d) => `<circle class="wheel" cx="${x + d}" cy="${BOT + 34}" r="26" fill="#161A18" stroke="#3A413D" stroke-width="5"/><circle cx="${x + d}" cy="${BOT + 34}" r="7" fill="#5E6863"/>`).join("")}`;
  const under = `<rect x="40" y="${BOT - 12}" width="${W - 80}" height="14" fill="#3A3F3D"/>${bogie(250)}${bogie(SEC + GAP / 2)}${bogie(W - 250)}`;
  // the cab's side window and, on the cars at either end of the train, the destination sign and the lamps
  const cabWin = (side) => {
    const x = side === "l" ? 22 : W - 22 - 150;
    return `<rect x="${x}" y="${WIN0 + 8}" width="150" height="${WIN1 - WIN0 - 16}" rx="10" fill="url(#${id}gl)"/>`;
  };
  const lamps = (side, kind) => {
    const x = side === "l" ? 14 : W - 14,
      out = side === "l" ? -1 : 1;
    if (kind === "tail")
      return `<rect x="${x - 7}" y="${GREEN + 18}" width="14" height="22" rx="5" fill="#FF4A36"/><circle cx="${x}" cy="${GREEN + 29}" r="26" fill="url(#${id}red)"/>`;
    const sx = side === "l" ? 40 : W - 40 - 250;
    return `<ellipse cx="${x + out * 170}" cy="${GREEN + 30}" rx="220" ry="54" fill="url(#${id}beam)"/>
      <rect x="${x - 8}" y="${GREEN + 16}" width="16" height="28" rx="6" fill="#FFF7E2"/><circle cx="${x}" cy="${GREEN + 30}" r="30" fill="url(#${id}glow)"/>
      <rect x="${sx}" y="${TOP + 14}" width="250" height="34" rx="3" fill="#0B0D0C"/>
      <text x="${sx + 125}" y="${TOP + 39}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="21" font-weight="600" letter-spacing="2" fill="#FFB547">MOBIL AVE</text>`;
  };
  return `<svg class="mb-lrv-car" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" overflow="visible" aria-hidden="true"><defs>
    <linearGradient id="${id}bd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FBF8EF"/><stop offset=".5" stop-color="#F1EDE0"/><stop offset="1" stop-color="#DCD6C6"/></linearGradient>
    <linearGradient id="${id}gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#109A4C"/><stop offset=".5" stop-color="#00843D"/><stop offset="1" stop-color="#006B31"/></linearGradient>
    <linearGradient id="${id}gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3B4844"/><stop offset=".45" stop-color="#232A27"/><stop offset=".5" stop-color="#4A5752"/><stop offset=".56" stop-color="#232A27"/><stop offset="1" stop-color="#1B201E"/></linearGradient>
    <linearGradient id="${id}in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#EAF2EC"/><stop offset="1" stop-color="#C9D6CE"/></linearGradient>
    <radialGradient id="${id}glow"><stop offset="0" stop-color="#FFF7E2" stop-opacity=".95"/><stop offset="1" stop-color="#FFF0C8" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}beam"><stop offset="0" stop-color="#FFF4D8" stop-opacity=".6"/><stop offset="1" stop-color="#FFF4D8" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}red"><stop offset="0" stop-color="#FF5A40" stop-opacity=".8"/><stop offset="1" stop-color="#FF3A2A" stop-opacity="0"/></radialGradient>
  </defs>
  ${under}${inside}${leaves}${bellows}${roof}${panto}${bodies}${bands}${glass}${frames}${cabWin("l")}${cabWin("r")}
  <text x="${s0 + 230}" y="${GREEN - 14}" text-anchor="middle" font-family="IBM Plex Sans, sans-serif" font-size="22" font-weight="700" fill="#1B201E">${3600 + n}</text>
  ${lead ? lamps(lead, "head") : ""}${tail ? lamps(tail, "tail") : ""}${doors}
  </svg>`;
}
