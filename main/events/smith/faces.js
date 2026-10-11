// Smith, drawn: a man in a dark suit, white shirt and dark tie, hair cut short and close, rectangular sunglasses and an
// earpiece with its coil down his collar. Line art over flat shapes, so it reads at any size: a 40 px tile in the code
// grid, a silhouette in the rain on a project card, a face across a monitor.
const cache = new Map();

// draw him into ctx, his head centred at (x, y), h = the height of the head; look: {ink, skin, shirt, bg, rain, turn}
export function drawSmith(c, x, y, h, look = {}) {
  const k = Object.assign(
    {
      ink: "#050605",
      suit: "#0B0D0C",
      skin: "#B9BDB7",
      shirt: "#E9ECE8",
      tie: "#101311",
      glass: "#030303",
      glint: "rgba(255,255,255,.55)",
      turn: 0,
    },
    look,
  );
  const u = h / 100; // the head is 100 units tall
  c.save();
  c.translate(x, y);
  c.scale(u, u);
  // shoulders, lapels, shirt and tie
  c.fillStyle = k.suit;
  c.beginPath();
  c.moveTo(-150, 260);
  c.bezierCurveTo(-140, 120, -80, 92, -30, 78);
  c.lineTo(30, 78);
  c.bezierCurveTo(80, 92, 140, 120, 150, 260);
  c.closePath();
  c.fill();
  c.fillStyle = k.shirt;
  c.beginPath();
  c.moveTo(-26, 76);
  c.lineTo(0, 150);
  c.lineTo(26, 76);
  c.closePath();
  c.fill();
  c.fillStyle = k.tie;
  c.beginPath();
  c.moveTo(-7, 84);
  c.lineTo(7, 84);
  c.lineTo(11, 150);
  c.lineTo(0, 168);
  c.lineTo(-11, 150);
  c.closePath();
  c.fill();
  c.strokeStyle = k.ink;
  c.lineWidth = 3;
  c.lineJoin = "round";
  c.beginPath();
  c.moveTo(-30, 78);
  c.lineTo(-8, 150);
  c.lineTo(-44, 104);
  c.moveTo(30, 78);
  c.lineTo(8, 150);
  c.lineTo(44, 104);
  c.stroke();
  // neck and head
  c.fillStyle = k.skin;
  c.fillRect(-17, 44, 34, 38);
  c.beginPath();
  c.ellipse(k.turn * 6, 0, 36, 50, 0, 0, Math.PI * 2);
  c.fill();
  // hair: short, close, parted
  c.fillStyle = k.ink;
  c.beginPath();
  c.ellipse(k.turn * 6, -30, 38, 24, 0, Math.PI * 1.02, Math.PI * 1.98);
  c.fill();
  c.fillRect(-37 + k.turn * 6, -32, 8, 22);
  c.fillRect(29 + k.turn * 6, -32, 8, 22);
  // the sunglasses: two dark rectangles, a bar, a glint
  const gx = k.turn * 9;
  c.fillStyle = k.glass;
  c.beginPath();
  c.roundRect(-33 + gx, -12, 29, 17, 4);
  c.roundRect(4 + gx, -12, 29, 17, 4);
  c.fill();
  c.fillRect(-6 + gx, -8, 12, 4);
  c.fillRect(-38 + gx, -10, 6, 3);
  c.fillRect(32 + gx, -10, 6, 3);
  c.fillStyle = k.glint;
  c.fillRect(-28 + gx, -9, 9, 2.5);
  c.fillRect(9 + gx, -9, 9, 2.5);
  // mouth: a flat, patient line
  c.strokeStyle = "rgba(40,30,30,.75)";
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(-12 + gx * 0.6, 26);
  c.lineTo(12 + gx * 0.6, 25);
  c.stroke();
  // the earpiece, and its coil down into the collar
  c.strokeStyle = k.ink;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(36 + gx * 0.3, 6, 4, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  for (let t = 0; t <= 1; t += 0.04) {
    const px = 40 + gx * 0.3 + Math.sin(t * 40) * 3,
      py = 10 + t * 70;
    if (t) c.lineTo(px, py);
    else c.moveTo(px, py);
  }
  c.stroke();
  c.restore();
}
// a square tile of him, cached by size and look (the arrival grid and the wrong-place strip use many)
export function smithTile(size, look = {}, key = "") {
  const id = size + "|" + key;
  if (cache.has(id)) return cache.get(id);
  const cv = document.createElement("canvas"),
    dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = cv.height = Math.round(size * dpr);
  const c = cv.getContext("2d");
  c.scale(dpr, dpr);
  c.fillStyle = look.bg || "#030503";
  c.fillRect(0, 0, size, size);
  drawSmith(c, size / 2, size * 0.42, size * 0.44, look);
  cache.set(id, cv);
  return cv;
}
// a full figure for the margins: suit to the shins, hands at his sides, standing in the rain
export function suitFigure(h, look = {}) {
  const W = Math.round(h * 0.42),
    cv = document.createElement("canvas"),
    dpr = Math.min(devicePixelRatio || 1, 2);
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(h * dpr);
  const c = cv.getContext("2d");
  c.scale(dpr, dpr);
  const k = Object.assign(
      { suit: "#050706", edge: "rgba(150,200,165,.28)" },
      look,
    ),
    u = h / 400,
    cx = W / 2;
  c.fillStyle = k.suit;
  c.beginPath(); // body: shoulders, jacket, trousers
  c.moveTo(cx - 46 * u, 70 * u);
  c.quadraticCurveTo(cx, 58 * u, cx + 46 * u, 70 * u);
  c.lineTo(cx + 52 * u, 200 * u);
  c.lineTo(cx + 40 * u, 230 * u);
  c.lineTo(cx + 30 * u, 400 * u);
  c.lineTo(cx + 6 * u, 400 * u);
  c.lineTo(cx, 250 * u);
  c.lineTo(cx - 6 * u, 400 * u);
  c.lineTo(cx - 30 * u, 400 * u);
  c.lineTo(cx - 40 * u, 230 * u);
  c.lineTo(cx - 52 * u, 200 * u);
  c.closePath();
  c.fill();
  c.beginPath();
  c.ellipse(cx, 36 * u, 19 * u, 25 * u, 0, 0, Math.PI * 2);
  c.fill(); // head
  c.fillRect(cx - 9 * u, 52 * u, 18 * u, 16 * u); // neck
  // a cold rim of light down one side, the rain catching him
  c.strokeStyle = k.edge;
  c.lineWidth = 1.2 * u;
  c.beginPath();
  c.moveTo(cx + 46 * u, 72 * u);
  c.lineTo(cx + 52 * u, 200 * u);
  c.lineTo(cx + 40 * u, 230 * u);
  c.lineTo(cx + 30 * u, 400 * u);
  c.stroke();
  c.beginPath();
  c.arc(cx, 36 * u, 24 * u, -1.3, 0.4);
  c.stroke();
  c.fillStyle = "rgba(210,230,215,.6)";
  c.fillRect(cx - 14 * u, 30 * u, 11 * u, 4 * u);
  c.fillRect(cx + 3 * u, 30 * u, 11 * u, 4 * u); // the glint off his glasses
  c.fillStyle = "#C9CEC9";
  c.beginPath();
  c.moveTo(cx - 8 * u, 66 * u);
  c.lineTo(cx, 96 * u);
  c.lineTo(cx + 8 * u, 66 * u);
  c.fill(); // shirt
  return cv;
}
