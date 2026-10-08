/* THE FIGHT, the film's fifth and sixth chapters, at the building (film.js runs them; ctx is its world):
     5 inside   he drives you through walls of brick until the back of the room; you get up; his taunt; you beckon
                him on (G, taught); the fury: walls break when either of you is thrown into them (throws taught); fill
                your focus, then bullet time and a barrage of kicks (right button held), and a last kick blasts him
                back out through the hole into the rain
     6 return   he stops in the rain and looks back at you in the hole, lit by a bolt; he comes back, you dive out to
                meet him; click as you meet: windows shatter down the street and the lamp posts are torn out */
// his part of the fury (R1 3:33 to 4:00): close trading; a punch you slip; the silhouette fight's rapid strikes; your
// kicks (you press); both punching at once; his hook you lean from; your combination drives him back; your fist he
// catches; the blow that puts you down
const FURY = [{attack:['jab', 'cross']}, {attack:['cross']}, {attack:['jab', 'cross', 'hook_l']}, {defend:4}, {attack:['cross']}, {attack:['hook_r']}, {defend:3},
  {attack:['cross']}, {attack:['heavy_hit']}];
const turnTo = (f, p) => Math.atan2(p.x - f.pos.x, p.z - f.pos.z);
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
    // he drives you through the walls
    c.bounds = null; combat.start(yf, 'hammer_thrown'); combat.start(hf, 'run'); hf.yaw = s * Math.PI / 2;
    const drive = c.tick(dt => {
      yf.pos.addScaledVector(deeper, 6.5 * dt); yf.pos.y = F + .25; yf.vel.set(0, 0, 0);
      hf.pos.copy(yf.pos).addScaledVector(deeper, -.75); hf.pos.y = F;
      const n = b.smash(tmp.copy(yf.pos).add(V(0, 1.1, 0)), deeper, 10); if (n){ broken += n; FX.dust(tmp.clone()); c.shake(.6); }
    });
    await c.until(() => (yf.pos.x - (R.outX - s * 1.1)) * s >= 0, {timeout:4});
    drive(); yf.pos.y = F; c.mark('walls'); c.shake(1);
    combat.start(yf, 'knockdown'); combat.start(hf, 'stance');
    room(c, b);
    await c.wait(1.3);
    // you get up; he taunts you
    combat.start(yf, 'get_up'); await c.wait(1);
    you.at(yf.pos, turnTo(yf, hf.pos)); hf.yaw = turnTo(hf, yf.pos); combat.start(yf, 'stance');
    await c.say(`Get up, ${c.name}. I'm not finished with you.`, {ms:1000});
    // you beckon him on
    c.hint('beckon', true);
    await c.input(['beckon'], {timeout:12});
    combat.start(yf, 'beckon'); c.mark('beckon');
    await c.wait(1.2);
    // the fury: anyone thrown into a wall goes through it
    c.free = true; c.ai.profile('building'); c.ai.go(); c.hint('grab');
    let done = false; c.on('script_done', () => { done = true; }); c.ai.script(FURY);
    c.tick(() => { for (const f of [yf, hf]){ const m = f.move && f.move.name; if ((f.thrown > 0 || REACT.has(m)) && f.vel.length() > 1.5){ const n = b.smash(tmp.copy(f.pos).add(V(0, 1.1, 0)), f.vel.clone().setY(0).normalize(), 8); if (n){ broken += n; c.shake(.5); } } } });
    await c.until(() => done);
    if (hf.out) combat.revive(hf);
    c.mark('fury'); yf.focus = 1; c.hint('focus', true);
    if (!combat.clock.focus) await c.input(['focus'], {timeout:15});   // (already on: no waiting; and never toggled off)
    if (!combat.clock.focus) combat.act(yf, 'focus');
    c.hint('barrage', true);
    if (!(await c.input(['kick_hold'], {timeout:12}))) combat.act(yf, 'special_barrage');
    if (!yf.barrage) combat.act(yf, 'special_barrage');
    c.mark('barrage');
    await c.until(() => !yf.barrage, {timeout:7});
    // the last kick blasts him out through the hole
    c.free = false; c.ai.stop(); combat.clock.focus = false; combat.clock.focusBy = null; c.U.uSlow.value = 0;
    you.at(yf.pos, turnTo(yf, hf.pos)); combat.start(yf, 'kick_side');
    await c.wait(.55);
    const exit = b.hole.at.clone().addScaledVector(deeper, -4);
    hf.air = true; hf.flying = true; combat.start(hf, 'spin_away'); c.bounds = x => x === yf && x.pos.copy(b.collide(x.pos, .35));
    const blast = c.tick(() => { hf.vel.copy(tmp.subVectors(exit, hf.pos).normalize().multiplyScalar(20)); });
    const replay = c.shot('replay', {at:hf.pos.clone().add(V(0, 1.2, 0)), dur:1.4}); c.mark('blast');
    FX.spray(hf.pos.clone().add(V(0, 1.2, 0)), deeper.clone().negate(), 200);
    await c.until(() => (hf.pos.x - (b.hole.at.x - s * 2)) * s <= 0, {timeout:4});
    blast(); hf.vel.multiplyScalar(.4);
    await replay;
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
