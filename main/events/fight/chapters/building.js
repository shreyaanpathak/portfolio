/* THE FIGHT, the film's fifth and sixth chapters, at the building (film.js runs them; ctx is its world):
     5 inside   you get up; he follows you in through the hole and tackles you, the two of you skidding across the
                floor into the back wall (it craters); his taunt; you beckon him on; the fury, as the film
                has it (FURY): walls break when either of you is thrown into them; then your straight punch, his snarl,
                and your spinning back kick blasts him out through a window, the glass bursting out round him
     6 return   he stops in the rain and looks back at you in the hole, lit by a bolt; he comes back, you dive out to
                meet him; click as you meet: windows shatter down the street and the lamp posts are torn out */
// his part of the fury (R1 3:33 to 4:00): close trading; a punch you slip; the silhouette fight's rapid strikes; your
// kicks (you press); both punching at once; his hook you lean from; your combination drives him back; your fist he
// catches; the blow that puts you down
const FURY = [{attack:['jab', 'cross']}, {attack:['cross']}, {attack:['jab', 'cross', 'hook_l']}, {defend:4}, {attack:['cross']}, {attack:['hook_r']}, {defend:3},
  {attack:['cross']}, {attack:['heavy_hit']}];
const turnTo = (f, p) => Math.atan2(p.x - f.pos.x, p.z - f.pos.z);
// the window blast's two shots: inside, BLAST.back m behind the window and BLAST.side to the side; outside, BLAST.out m
// out in front of it (twice as far to the side), for BLAST.outFor s; the fight slowed to BLAST.pace through both
const BLAST = {back:6.5, side:1.4, out:9, outFor:1.4, pace:.4};
const REACT = new Set(['stagger', 'spin_away', 'knockdown', 'hit_body', 'hit_head_back', 'hammer_thrown']);

// both of you on the office floor, kept inside the room (and its walls, until they break)
function room(c, b, {you = true, him = true} = {}){
  const f = p => b.inside(p) ? b.floorY : 0;
  c.you.fighter.floor = f; c.him.fighter.floor = f;
  c.bounds = x => { if ((x === c.you.fighter && you) || (x === c.him.fighter && him)){ if (!x.flying) x.pos.copy(b.collide(x.pos, .35)); } else c.streetBounds(x); };
}

export const inside = {
  name:'the building',
  async setup(c){
    const {you, him, V, combat} = c, yf = you.fighter, hf = him.fighter;
    const b = await c.building(); b.open(); b.light(true);
    const R = b.room, s = R.s, F = b.floorY, zc = b.hole.at.z;
    you.at(V(R.inX + s * 1.4, F, zc), -s * Math.PI / 2); him.at(V(R.inX + s * .3, F, zc + .4), s * Math.PI / 2);
    combat.start(yf, 'down'); combat.start(hf, 'stance');
    c.free = false; c.bars(true); c.ai.stop(); you.lock(hf); room(c, b);
  },
  async play(c){
    const {you, him, V, combat, FX} = c, yf = you.fighter, hf = him.fighter, tmp = V();
    const b = await c.building(), R = b.room, s = R.s, F = b.floorY, deeper = V(s, 0, 0);
    let broken = 0;
    c.mark('inside');
    await c.wait(.7);
    // you get up, facing the hole; he comes in through it and tackles you (R1 2:23 to 2:25)
    combat.start(yf, 'get_up'); await c.wait(1); combat.start(yf, 'stance'); you.at(yf.pos, -s * Math.PI / 2);
    hf.pos.copy(b.hole.at).addScaledVector(deeper, -2.5); hf.pos.y = F + 1.1; hf.air = true; hf.flying = true; hf.yaw = s * Math.PI / 2; combat.start(hf, 'fly_dive');
    c.bounds = null;
    const side = c.shot('face', {a:yf, b:hf, dur:3.4, dist:3, up:1, fov:58});   // (the tackle and the skid, seen from the side: from your eyes it doesn't read)
    const come = c.tick(() => { hf.vel.copy(tmp.subVectors(yf.pos, hf.pos).setY(yf.pos.y + 1 - hf.pos.y).normalize().multiplyScalar(15)); });
    await c.until(() => hf.pos.distanceTo(yf.pos) < 1.1, {timeout:3}); come();
    c.mark('tackle'); c.shake(.9); combat.start(yf, 'hammer_thrown'); combat.start(hf, 'hold_on'); hf.flying = false;
    // locked together, skidding across the floor in a wake of dust, into the back wall
    let skid = 7, dustT = 0;
    const slide = c.tick(dt => {
      yf.pos.addScaledVector(deeper, skid * dt); yf.pos.y = F + .2; yf.vel.set(0, 0, 0); hf.pos.copy(yf.pos).addScaledVector(deeper, -.7); hf.pos.y = F; hf.vel.set(0, 0, 0);
      skid = Math.max(1.5, skid - dt * 2.5); dustT -= dt; if (dustT <= 0){ dustT = .15; FX.dust(V(yf.pos.x, F + .1, yf.pos.z)); }
    });
    await c.until(() => (yf.pos.x - (R.outX - s * .9)) * s >= 0, {timeout:4});
    slide(); hf.air = false; yf.pos.y = F;
    broken += b.smash(tmp.copy(yf.pos).add(V(0, 1.1, 0)).addScaledVector(deeper, 1), deeper, 12); FX.dust(tmp.clone()); c.shake(1);   // (the back wall craters)
    combat.start(yf, 'knockdown'); combat.start(hf, 'stance');
    room(c, b);
    await side;
    await c.wait(.6);
    // you get up as he speaks (the film's, paraphrased: R1 2:40 to 3:05); then you beckon him on, without a word
    combat.start(yf, 'get_up');
    await c.say(`Can you feel it, ${c.name}? Closing in on you.`, {ms:900});
    you.at(yf.pos, turnTo(yf, hf.pos)); hf.yaw = turnTo(hf, yf.pos); combat.start(yf, 'stance');
    await c.say('I should thank you. It was your life that taught me what every life is for.', {ms:900});
    await c.say('To end.', {ms:900});
    await c.wait(.5);
    combat.start(yf, 'beckon'); c.mark('beckon');
    await c.wait(1.2);
    // the fury: anyone thrown into a wall goes through it
    c.free = true; c.ai.profile('building'); c.ai.go();
    let done = false; c.on('script_done', () => { done = true; }); c.ai.script(FURY);
    c.tick(() => { for (const f of [yf, hf]){ const m = f.move && f.move.name; if ((f.thrown > 0 || REACT.has(m) || /^r_/.test(m || '')) && f.vel.length() > 1.5){ const n = b.smash(tmp.copy(f.pos).add(V(0, 1.1, 0)), f.vel.clone().setY(0).normalize(), 8); if (n){ broken += n; c.shake(.5); } } } });
    await c.until(() => done);
    if (hf.out) combat.revive(hf);
    c.mark('fury');
    // your straight punch; his snarl; you turn, and the spinning back kick (R1 4:00 to 4:08)
    c.free = false; c.ai.stop(); combat.clock.focus = false; combat.clock.focusBy = null; c.U.uSlow.value = 0;
    await c.until(() => yf.down <= 0 && yf.thrown <= 0 && hf.down <= 0 && hf.thrown <= 0, {timeout:3});
    you.at(yf.pos, turnTo(yf, hf.pos)); hf.yaw = turnTo(hf, yf.pos); combat.start(yf, 'cross'); await c.wait(.2); combat.start(hf, 'hit_head_back'); c.shake(.5);
    await c.wait(1.1);
    combat.start(yf, 'kick_spin_heel'); c.mark('kick');
    await c.wait(.5);
    // out through a window, not the hole: the glass bursts out round him and he flies away backward into the rain
    const pane = V(R.inX, F + 1.3, b.hole.at.z + 3.6);
    if (!b.inside(V(R.inX + s * .6, F + 1, pane.z))) pane.z = b.hole.at.z - 3.6;
    const exit = pane.clone().addScaledVector(deeper, -6), front = pane.clone().addScaledVector(deeper, 1);   // (front: a metre in from the window)
    hf.air = true; hf.flying = true; combat.start(hf, 'spin_away'); c.bounds = x => x === yf && x.pos.copy(b.collide(x.pos, .35));
    let lined = false;   // (he's been carried to the window's front first, wherever the fury left him: by the hole, he'd go out by it)
    const through = () => lined && (hf.pos.x - (R.inX + s * .2)) * s <= 0;   // (he's reached the facade: on out from the window, never by the hole)
    const blast = c.tick(() => { if (!lined && hf.pos.distanceTo(front) < .6) lined = true; hf.vel.copy(tmp.subVectors(through() ? exit : lined ? pane : front, hf.pos).normalize().multiplyScalar(20)); });
    // the blast as the film shows it, slowed (BLAST): from inside the room, behind, as he's driven back out through the
    // glass; then from out in the rain in front of the window, looking back as he bursts out of it toward you
    const depth = Math.abs(R.outX - R.inX), within = V(R.inX + s * Math.min(depth - .8, BLAST.back), F + 1.5, pane.z + BLAST.side);
    c.shot('fixed', {at:within, look:hf, dur:3, scale:BLAST.pace}); c.mark('blast');
    await c.until(through, {timeout:3});
    c.outAt = hf.pos.clone();   // (where he went through the facade)
    const outside = c.shot('fixed', {at:pane.clone().addScaledVector(deeper, -BLAST.out).add(V(0, .3, BLAST.side * 2)), look:hf, dur:BLAST.outFor, scale:BLAST.pace});
    FX.shards(pane, c.small ? 70 : 160, deeper.clone().negate()); FX.spray(pane.clone(), deeper.clone().negate(), 200); c.flash(.35, 260); c.mark('window');
    await c.until(() => (hf.pos.x - (R.inX - s * 3)) * s <= 0, {timeout:3});
    blast(); hf.vel.multiplyScalar(.4);
    await outside;
    c.broken = broken;
  },
};

export const back = {
  name:'the second collision',
  async setup(c){
    const {you, him, V, combat} = c, yf = you.fighter, hf = him.fighter;
    const b = await c.building(); b.open(); b.light(true);
    const R = b.room, s = R.s, zc = b.hole.at.z;
    you.at(V(R.inX + s * .5, b.floorY, zc), -s * Math.PI / 2); combat.start(yf, 'stance');
    him.at(V(b.hole.at.x - s * 10, 12.5, zc + 1), s * Math.PI / 2); hf.air = true; hf.flying = true; combat.start(hf, 'fly_rise');
    c.free = false; c.bars(true); c.ai.stop(); you.lock(hf); room(c, b, {him:false});
  },
  async play(c){
    const {you, him, V, combat, FX, rings} = c, yf = you.fighter, hf = him.fighter, tmp = V();
    const b = await c.building(), s = b.room.s, out = V(-s, 0, 0);
    // he stops in the rain and looks back at you in the hole, lit by a bolt
    c.bolt({at:V(b.hole.at.x - s * 3, 0, b.hole.at.z + 4), power:1.4});
    c.tick(() => { if (!hf.flying) return; hf.yaw = turnTo(hf, yf.pos); });
    await c.shot('hole', {at:b.hole.at, out, dur:2.4}); c.mark('look');
    // he comes back; you dive out to meet him
    c.bounds = null; yf.air = true; yf.flying = true; combat.start(yf, 'fly'); c.mark('dive');
    const steer = c.tick(() => { const d = tmp.subVectors(hf.pos, yf.pos), L = d.length(); d.normalize(); yf.vel.copy(d).multiplyScalar(L > 2 ? 15 : 4); hf.vel.copy(d).multiplyScalar(L > 2 ? -13 : -3); you.yaw = turnTo(yf, hf.pos); yf.yaw = you.yaw; });
    await c.until(() => yf.pos.distanceTo(hf.pos) < 3.4, {timeout:6});
    c.mark('contact'); c.slow(.12, 8); c.hint('meet', true);
    const hit = await c.input(['punch', 'punch_hold', 'kick'], {timeout:c.reduce ? 3 : 2.4});
    c.slow(1, 6); steer();
    // the second collision: stronger. The glass down the street, the lamp posts torn out of the concrete
    const at = V().addVectors(yf.pos, hf.pos).multiplyScalar(.5);
    combat.start(yf, 'cross'); combat.start(hf, 'cross'); combat.clock.stop = c.reduce ? .05 : .36;
    c.flash(1, 1000); c.U.uAb.value = 2.2; c.push(at, {r:48, k:5}); c.shake(1.5);
    FX.ring(at, {size:22, life:1.4, opacity:.75, thin:true}); FX.ring(at, {size:12, life:.9, opacity:.5}); FX.spray(at, V(0, 0, 1), c.small ? 160 : 340); rings.ring(at, {size:3, life:.7});
    c.ST.towers.children.forEach(t => { if (Math.abs(t.position.z - at.z) > 70) return; t.userData.base ??= t.material.emissiveIntensity; t.userData.flash = 1; const sx = Math.sign(t.position.x), face = t.position.x - sx * (t.geometry.parameters.width / 2);
      FX.shards(V(face, 5 + Math.random() * 14, t.position.z + (Math.random() * 8 - 4)), c.small ? 50 : 120, V(-sx, .2, 0)); });
    let torn = 0;
    c.ST.lamps.forEach(l => { const p = l.group.getWorldPosition(V()); if (p.distanceTo(at) < 50 && !l.torn){ l.rip(V().subVectors(p, at).setY(0).normalize(), 9 + Math.random() * 6); torn++; } });
    c.torn = torn; c.mark('collision');
    if (!hit){ yf.hp = Math.max(.2, yf.hp - .12); c.H.red(.9, 600); }
    await c.wait(.05);
    // thrown apart, up into the storm
    const away = V().subVectors(yf.pos, hf.pos).normalize();
    yf.vel.copy(away).multiplyScalar(7).y += 4; hf.vel.copy(away).multiplyScalar(-7).y += 6; combat.start(yf, 'spin_away');
    await c.wait(1.4);
  },
};

export const CHAPTERS = [inside, back];
