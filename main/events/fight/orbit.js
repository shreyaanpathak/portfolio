/* THE FIGHT, the orbit (the spec's Part D): an exchange in the air locks you both into an orbit round a shared centre.
   The pair revolves by itself at fighting distance (your view, locked on his face, turns with it); your controls are
   the same. Your choices have their air versions there (it hears combat's states): Drive knocks him out of the orbit
   and he's pulled back; Turn tumbles him end over end, still in it; Lift sends him up and the centre rises after him
   (you follow); Floor spikes him down, out of it a moment, then pulls him back up. fall: how fast the whole orbit comes
   down (m/s): the fall down the tower face.
   As the film has it, the orbit keeps changing its axis: the pair revolves in a plane, and every AXIS.every
   revolutions the plane turns to a new one (tipped AXIS.tilt from the last, at random), always through the line between
   you, so nobody jumps, and never steeper than AXIS.steep (so your blows still reach): one of you rises over the other,
   then across, then under.
     makeOrbit({combat, a, b, speed, gap}) -> {update(dt), hear(type, e), on, fall, angle, centre}
   update(dt): before combat.update. on: whether it holds them (a chapter's; turning it on takes their centre from
   where they are). Each is steered by his velocity to his place, so the moves and blows still play out as they are. */
const OUT = { off: 1, ground: 1.2, lift: 0.5 }; // seconds a choice takes him out of the orbit
const PULL = 6; // how hard each is drawn to his place (1/s)
// the orbit's axis: a new one every `every` revolutions, tipped between `tilt` (rad) from the last, its plane never more than
// `steep` (rad) off level (steeper, one of you is over the other and no blow reaches); `tries`: picks to find one that fits
const AXIS = { every: 0.8, tilt: [0.45, 1.2], steep: 0.8, tries: 16 };

export function makeOrbit({
  combat,
  a,
  b,
  speed = 0.6,
  gap = 1.1,
  rand = Math.random,
} = {}) {
  // (gap: within his reach, so he fights in it)
  const centre = a.pos.clone(),
    want = a.pos.clone(),
    mid = a.pos.clone(),
    dir = a.pos.clone();
  const line = a.pos.clone(),
    axis = a.pos.clone().set(0, 1, 0),
    p = a.pos.clone(),
    q = a.pos.clone(); // (line: from the centre toward b, unit; axis: the orbit's, unit)
  let on = false,
    fall = 0,
    angle = 0,
    rise = 0,
    since = 0; // (angle: radians revolved; since: since the axis last changed)
  const out = new Map(); // fighter -> seconds left out of the orbit
  const away = (f) => (out.get(f) || 0) > 0;
  function start() {
    centre.copy(a.pos).add(b.pos).multiplyScalar(0.5);
    line.subVectors(b.pos, a.pos).normalize();
    if (!line.lengthSq()) line.set(0, 0, 1);
    angle = 0;
    since = 0;
    newAxis();
    out.clear();
    rise = 0;
  }
  // a new axis: one through the line between you (so the line stays in the new plane), tipped from the last
  function newAxis() {
    p.set(0, 1, 0);
    if (Math.abs(line.y) > 0.9) p.set(1, 0, 0);
    p.cross(line).normalize();
    q.crossVectors(line, p); // (p, q: across the line)
    const was = Math.atan2(axis.dot(q), axis.dot(p)),
      [lo, hi] = AXIS.tilt,
      level = Math.cos(AXIS.steep);
    let best = null,
      bestY = -1;
    for (let i = 0; i < AXIS.tries; i++) {
      // (a tip from the last that keeps the plane near enough level; else the most level tried)
      const tip = was + (lo + rand() * (hi - lo)) * (rand() < 0.5 ? -1 : 1),
        y = Math.abs(p.y * Math.cos(tip) + q.y * Math.sin(tip));
      if (y >= level) {
        best = tip;
        break;
      }
      if (y > bestY) {
        bestY = y;
        best = tip;
      }
    }
    axis
      .copy(p)
      .multiplyScalar(Math.cos(best))
      .addScaledVector(q, Math.sin(best))
      .normalize();
  }
  function place(f, sign, dt) {
    const left = (out.get(f) || 0) - dt;
    out.set(f, left);
    if (left > 0) return;
    want.copy(centre).addScaledVector(line, (gap / 2) * sign); // (his place: on the line, either side of the centre)
    f.vel.set(
      (want.x - f.pos.x) * PULL,
      (want.y - f.pos.y) * PULL - fall,
      (want.z - f.pos.z) * PULL,
    );
  }
  return {
    get on() {
      return on;
    },
    set on(v) {
      if (v && !on) start();
      on = !!v;
    },
    get fall() {
      return fall;
    },
    set fall(v) {
      fall = v;
    },
    get angle() {
      return angle;
    },
    centre,
    update(dt) {
      if (!on || dt <= 0 || !a.air || !b.air) return;
      angle += speed * dt;
      since += speed * dt;
      line.applyAxisAngle(axis, speed * dt).normalize(); // (round the axis)
      if (since >= AXIS.every * Math.PI * 2) {
        since = 0;
        newAxis();
      } // (every AXIS.every revolutions, a new axis)
      // the centre: where they are (while both are in it), coming down with the fall, rising after a lift
      if (!away(a) && !away(b)) {
        mid.copy(a.pos).add(b.pos).multiplyScalar(0.5);
        centre.x += (mid.x - centre.x) * Math.min(1, dt * 2);
        centre.z += (mid.z - centre.z) * Math.min(1, dt * 2);
      }
      centre.y += (rise - fall) * dt;
      rise = Math.max(0, rise - dt * 6);
      place(a, -1, dt);
      place(b, 1, dt);
    },
    hear(type, e) {
      if (!on || type !== "state") return;
      const g = e.f === a.id ? a : e.f === b.id ? b : null,
        f = g === a ? b : a;
      if (!g) return;
      if (e.name === "off") {
        out.set(g, OUT.off);
        dir.subVectors(g.pos, f.pos).setY(0).normalize();
        g.vel.addScaledVector(dir, 4);
      } else if (e.name === "spun") {
        if (combat && combat.start) {
          if (!combat.start(g, "tumble")) combat.start(g, "spin_away");
        }
      } else if (e.name === "air") {
        out.set(g, OUT.lift);
        g.vel.y = 9;
        rise = 7;
      } // (the centre rises about 4 m after him)
      else if (e.name === "ground") {
        out.set(g, OUT.ground);
        g.down = 0;
        g.vel.y = -12;
      } // (in the air there's no ground to lie on: spiked down instead)
    },
  };
}
