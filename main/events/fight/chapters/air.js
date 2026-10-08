/* THE FIGHT, the film's fourth chapter (film.js runs it; ctx is its world):
     4 the air   punching and kicking in the rain high above the street, and he's overwhelmingly strong: you're taught to
                 fly and to kick; his part down the tower face, as the film has it (FALL). Then his blow snaps your head back, he grabs you, spins like a
                 hammer thrower and hurls you into the side of a building (the facade breaks open round you). */
const turnTo = (f, p) => Math.atan2(p.x - f.pos.x, p.z - f.pos.z);
// his part, falling down the tower face (R1 2:01 to 2:09): on top, punching; you kick off each other; his kick; a flurry
// as you fall; you hit back; his punch to your face
const FALL = [{attack:['cross', 'cross']}, {defend:1.5}, {attack:['kick_front']}, {attack:['jab', 'cross', 'hook_l', 'cross']}, {defend:2}, {attack:['cross']}];

export const air = {
  name:'the air',
  async setup(c){
    const {you, him, V, Z0, combat} = c, yf = you.fighter, hf = him.fighter;
    await c.building();   // (ready for where he throws you)
    you.at(V(0, 12, Z0 + 2.6), Math.PI); him.at(V(0, 12.4, Z0 - .4), 0); you.pitch = 0;
    for (const f of [yf, hf]){ f.air = true; f.flying = true; combat.start(f, 'fly_rise'); }
    c.free = true; c.bars(true); c.ai.profile('air'); c.ai.go(); you.lock(hf);
    c.ST.storm.level(1);
  },
  async play(c){
    const {you, him, V, combat, FX} = c, yf = you.fighter, hf = him.fighter, tmp = V();
    let n = 0, next = 1, done = false;
    c.hint('fly', true);
    c.on('hit', e => { if (e.from === yf.id && ++n === 2) c.hint('kick'); });
    c.on('script_done', () => { done = true; }); c.ai.script(FALL);
    c.tick(dt => { next -= dt; if (next <= 0){ next = 1 + Math.random() * 1.6; c.bolt({power:.8}); } });
    await c.until(() => done);
    c.free = false; c.ai.stop(); if (hf.out) combat.revive(hf);
    if (yf.guard) combat.act(yf, 'guard_off');
    await c.until(() => yf.down <= 0 && yf.thrown <= 0 && hf.down <= 0 && hf.thrown <= 0, {timeout:4});
    combat.clock.focus = false; combat.clock.focusBy = null; c.U.uSlow.value = 0;
    for (const f of [yf, hf]){ f.air = true; f.flying = true; f.vel.set(0, 0, 0); }

    // his blow snaps your head back
    const dir = V().subVectors(yf.pos, hf.pos).setY(0).normalize();
    hf.pos.copy(yf.pos).addScaledVector(dir, -1.05); hf.pos.y = yf.pos.y + .1; hf.yaw = turnTo(hf, yf.pos); you.at(yf.pos, turnTo(yf, hf.pos));
    combat.start(hf, 'cross'); await c.wait(.12);
    combat.start(yf, 'hit_head_back'); c.shake(1.1); c.H.red(.7, 500); FX.spray(you.body.bones.head.getWorldPosition(tmp), dir, 120); c.mark('snap');
    await c.wait(.5);

    // the grab, and the hammer throw
    const b = await c.building(), out = V(-b.room.s, 0, 0);
    combat.start(hf, 'hammer_spin'); combat.start(yf, 'hammer_thrown'); c.mark('hammer');
    const follow = c.shot('follow', {target:yf, back:5, up:1.4, dur:2.6});
    const hold = c.tick(() => { him.body.bones.hand_r.getWorldPosition(tmp); yf.pos.set(tmp.x, tmp.y - 1.25, tmp.z); yf.vel.set(0, 0, 0); });
    await c.wait(1.25);
    hold();
    // let go: into the building's face
    c.bounds = f => f === hf && c.streetBounds(f);
    const at = b.hole.at.clone(), fly = c.tick(() => { yf.vel.copy(tmp.subVectors(at, yf.pos).normalize().multiplyScalar(26)); });
    await c.until(() => yf.pos.distanceTo(at) < 1.6, {timeout:3});
    fly();
    b.open(); b.smash(at, out.clone().negate(), 10);
    FX.shards(at, c.small ? 60 : 140, out); FX.dust(at); c.shake(1.3); c.flash(.4, 300);
    yf.flying = false; yf.vel.set(0, 0, 0); yf.pos.set(at.x - out.x * 1.6, b.floorY, at.z); yf.floor = p => b.inside(p) ? b.floorY : 0;
    combat.start(yf, 'knockdown'); c.mark('hole');
    await follow;
    await c.shot('hole', {at, out, dur:1.8});
  },
};

export const CHAPTERS = [air];
