/* THE FIGHT, the film's fourth chapter (film.js runs it; ctx is its world):
     4 the air   punching and kicking in the rain high above the street, and he's overwhelmingly strong: you're taught to
                 fly and to kick; the two of you turning round each other (the orbit), his part as the film has it
                 (FALL). Then down the tower face together, still fighting; his blow snaps your head back, and his
                 punch hurls you into the facade, which breaks open round you. */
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
    c.orbit.on = true;   // (in the air: the two of you turning round each other)
    c.tick(dt => { next -= dt; if (next <= 0){ next = 1 + Math.random() * 1.6; c.bolt({power:.8}); } });
    await c.until(() => done);
    c.orbit.on = false; c.free = false; c.ai.stop(); if (hf.out) combat.revive(hf);
    if (yf.guard) combat.act(yf, 'guard_off');
    await c.until(() => yf.down <= 0 && yf.thrown <= 0 && hf.down <= 0 && hf.thrown <= 0, {timeout:4});
    combat.clock.focus = false; combat.clock.focusBy = null; c.U.uSlow.value = 0;
    for (const f of [yf, hf]){ f.air = true; f.flying = true; f.vel.set(0, 0, 0); }

    // the fall: down the tower face together, still fighting (R1 2:01 to 2:09): in front of the building, high above
    // where you'll go in, the orbit falling, blows traded on the way down
    const b = await c.building(), out = V(-b.room.s, 0, 0), hole = b.hole.at.clone(), along = V(out.z, 0, -out.x);
    const top = hole.clone().addScaledVector(out, 2.4); top.y = hole.y + 14;
    yf.pos.copy(top).addScaledVector(along, .55); hf.pos.copy(top).addScaledVector(along, -.55);
    for (const f of [yf, hf]){ f.air = true; f.flying = true; f.vel.set(0, 0, 0); }
    you.at(yf.pos, turnTo(yf, hf.pos)); hf.yaw = turnTo(hf, yf.pos); c.mark('fall');
    c.orbit.on = true; c.orbit.fall = 9;
    let turn = 0;
    const trade = c.tick(dt => { turn -= dt; if (turn > 0) return; turn = .42; if (Math.random() < .55) combat.start(hf, Math.random() < .5 ? 'cross' : 'hook_r'); else combat.start(yf, 'jab'); });
    await c.until(() => c.orbit.centre.y <= hole.y + 1.2, {timeout:4});
    trade(); c.orbit.on = false; c.orbit.fall = 0;
    for (const f of [yf, hf]) f.vel.set(0, 0, 0);

    // his blow snaps your head back
    const dir = V().subVectors(yf.pos, hf.pos).setY(0).normalize();
    hf.pos.copy(yf.pos).addScaledVector(dir, -1.05); hf.pos.y = yf.pos.y + .1; hf.yaw = turnTo(hf, yf.pos); you.at(yf.pos, turnTo(yf, hf.pos));
    combat.start(hf, 'cross'); await c.wait(.12);
    combat.start(yf, 'hit_head_back'); c.shake(1.1); c.H.red(.7, 500); FX.spray(you.body.bones.head.getWorldPosition(tmp), dir, 120); c.mark('snap');
    await c.wait(.5);

    // his punch hurls you at the facade
    hf.yaw = turnTo(hf, yf.pos); combat.start(hf, 'heavy_hit'); await c.wait(.1);
    combat.start(yf, 'hammer_thrown'); c.shake(1.2); c.mark('punch');
    const follow = c.shot('follow', {target:yf, back:5, up:1.4, dur:1.6});
    // into the building's face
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
