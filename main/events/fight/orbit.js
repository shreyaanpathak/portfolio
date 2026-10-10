/* THE FIGHT, the orbit (the spec's Part D): an exchange in the air locks you both into an orbit round a shared centre.
   The pair revolves by itself at fighting distance (your view, locked on his face, turns with it); your controls are
   the same. Your choices have their air versions there (it hears combat's states): Drive knocks him out of the orbit
   and he's pulled back; Turn tumbles him end over end, still in it; Lift sends him up and the centre rises after him
   (you follow); Floor spikes him down, out of it a moment, then pulls him back up. fall: how fast the whole orbit comes
   down (m/s): the fall down the tower face.
   As the film has it, the orbit's never flat for long: its plane tilts (TILT.base, swaying by TILT.sway at TILT.rate)
   about a level axis that itself swings round (TILT.turn rad/s), so one of you rises over the other and back.
     makeOrbit({combat, a, b, speed, gap}) -> {update(dt), hear(type, e), on, fall, angle, centre}
   update(dt): before combat.update. on: whether it holds them (a chapter's; turning it on takes their centre from
   where they are). Each is steered by his velocity to his place, so the moves and blows still play out as they are. */
const OUT = {off:1, ground:1.2, lift:.5};   // seconds a choice takes him out of the orbit
const PULL = 6;                              // how hard each is drawn to his place (1/s)
const TILT = {base:.55, sway:.3, rate:.7, turn:.35};   // the orbit's tilt (rad), its sway (rad) and how fast (rad/s); the tilt's axis swinging round (rad/s)

export function makeOrbit({combat, a, b, speed = .6, gap = 1.1} = {}){   // (gap: within his reach, so he fights in it)
  const centre = a.pos.clone(), want = a.pos.clone(), mid = a.pos.clone(), dir = a.pos.clone();
  let on = false, fall = 0, angle = 0, rise = 0, t = 0;
  const out = new Map();   // fighter -> seconds left out of the orbit
  const away = f => (out.get(f) || 0) > 0;
  function start(){ centre.copy(a.pos).add(b.pos).multiplyScalar(.5); angle = Math.atan2(b.pos.x - a.pos.x, b.pos.z - a.pos.z); out.clear(); rise = 0; }
  function place(f, sign, dt){
    const left = (out.get(f) || 0) - dt; out.set(f, left); if (left > 0) return;
    // his place on the flat orbit, then tipped about the level axis (k) by the tilt now (Rodrigues' rotation)
    const r = gap / 2 * sign, vx = Math.sin(angle) * r, vz = Math.cos(angle) * r, th = TILT.base + TILT.sway * Math.sin(t * TILT.rate), az = t * TILT.turn;
    const kx = Math.cos(az), kz = Math.sin(az), c = Math.cos(th), s = Math.sin(th), kv = kx * vx + kz * vz;
    want.set(centre.x + vx * c + kx * kv * (1 - c), centre.y + (kz * vx - kx * vz) * s, centre.z + vz * c + kz * kv * (1 - c));
    f.vel.set((want.x - f.pos.x) * PULL, (want.y - f.pos.y) * PULL - fall, (want.z - f.pos.z) * PULL);
  }
  return {
    get on(){ return on; }, set on(v){ if (v && !on) start(); on = !!v; },
    get fall(){ return fall; }, set fall(v){ fall = v; },
    get angle(){ return angle; }, centre,
    update(dt){
      if (!on || dt <= 0 || !a.air || !b.air) return;
      angle += speed * dt; t += dt;
      // the centre: where they are (while both are in it), coming down with the fall, rising after a lift
      if (!away(a) && !away(b)){ mid.copy(a.pos).add(b.pos).multiplyScalar(.5); centre.x += (mid.x - centre.x) * Math.min(1, dt * 2); centre.z += (mid.z - centre.z) * Math.min(1, dt * 2); }
      centre.y += (rise - fall) * dt; rise = Math.max(0, rise - dt * 6);
      place(a, -1, dt); place(b, 1, dt);
    },
    hear(type, e){
      if (!on || type !== 'state') return;
      const g = e.f === a.id ? a : e.f === b.id ? b : null, f = g === a ? b : a; if (!g) return;
      if (e.name === 'off'){ out.set(g, OUT.off); dir.subVectors(g.pos, f.pos).setY(0).normalize(); g.vel.addScaledVector(dir, 4); }
      else if (e.name === 'spun'){ if (combat && combat.start) combat.start(g, 'tumble') || combat.start(g, 'spin_away'); }
      else if (e.name === 'air'){ out.set(g, OUT.lift); g.vel.y = 9; rise = 7; }   // (the centre rises about 4 m after him)
      else if (e.name === 'ground'){ out.set(g, OUT.ground); g.down = 0; g.vel.y = -12; }   // (in the air there's no ground to lie on: spiked down instead)
    },
  };
}
