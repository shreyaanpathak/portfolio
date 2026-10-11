"""The fight's combat engine (main/events/fight/combat.js), on its own: two stand-in fighters a metre apart and a table of
stand-in moves (their hands and feet reach out during each move's hit window), stepped by hand.
    his jab into your held guard is a block, and costs you nothing
    your guard raised 0.1 s before it lands is a parry: time slows, and he's left open 0.6 s
    raised 0.3 s before, it's only a block
    a dodge 0.15 s before it lands is a perfect dodge, and he misses
    each punch is a Snap at random (of the Snaps there are), never the same order every time
    a held punch, let go, breaks his guard
    a grab within reach throws him; out of reach, it misses
    a takedown: he's taken down (folding over you, tipped onto his back), not swung like the hammer throw
    in bullet time his clock runs at a quarter, yours at a half
    your health gone: you've lost (unless the chapter has you knocked down on purpose: then you're down)
    what you press during a hit-stop waits for it to end, and only the last one plays (a punch: the combo goes on)
    two fighters at the same spot are pushed apart, and nothing is NaN
    an ordinary blow of his is blocked for you about 80% of the time (over 200, seeded), standing; a long one never is;
    one that lands while you're mid-blow isn't
    after a few Snaps (a random number from 3 to 6, picked again each time), your next is an Open (the heavy hit or the
    axe kick): it breaks his guard (held or not) and leaves him open for 1.2 s
    from an Open, your choices land strong: Drive leaves him off balance, then Turn spins him, then Lift launches him,
    then Floor (a throw, him in the air) brings him down; Lift from nothing changes nothing; a plain kick does the
    strong next one
    on the ground: a blow doesn't finish him; Lift as he rises launches him; the beckon (the taunt) lets him up and
    fills your focus; his health gone finishes him
    a perfect dodge of his long attack is the tai chi roll: you roll him on past you (the way you dodged), open
    his loop on you: his long attack landing opens you; his Drive then leaves you off balance; a dodge breaks you out of
    it; his finish only knocks you down
    many: a blow never lands on its own side; who your choices go to is your target, else the nearest of them; a
    Smith's is you
    pressure (in the brawl): four Smiths close for a few seconds pass its threshold; past it, your next strike is the
    clear the situation needs: three swinging from all round, the spokes; a dozen packed round, the leap; four within
    reach, the full-circle sweep; three in a line in front, the spinning kick through them; each puts them down or
    throws them off, and the pressure starts again
    grabs in the brawl: a Smith's grab holds you; held, another's blow isn't blocked for you; your next press gets you
    free; held by one past the threshold, he's thrown over your shoulder; by two, the split kick throws both off
    the pole: held, Snap is its jab, Drive its thrust, Turn its sweep, Lift its bat, Floor its low sweep, each reaching
    him 2.2 m off along the pole; past the threshold, the clear is its whirl
    the orbit (orbit.js), two of you flying: the pair turns round its centre at fighting distance; Drive knocks him out
    and he's pulled back; Floor spikes him down and back; Lift sends him up and you after him; falling, both fall
    python tests/combat.py"""
import sys
from playwright.sync_api import sync_playwright
from pw import check, done, chrome, tab, BASE

fails = []
SETUP = r"""
  const THREE = window.THREE, {makeCombat} = await import('/main/events/fight/combat.js');
  const H = (t0, t1, limb, o = {}) => ({t0, t1, limb, height:'high', force:1, ...o});
  const defs = {
    stance:{name:'stance', kind:'move', dur:1.6, loop:true, hits:[], speed:1},
    jab:{name:'jab', kind:'punch', dur:.36, hits:[H(.07, .16, 'hL')], chain:[.16, .36], speed:1},
    cross:{name:'cross', kind:'punch', dur:.42, hits:[H(.1, .2, 'hR', {force:1.4})], chain:[.2, .42], speed:1},
    hook_l:{name:'hook_l', kind:'punch', dur:.5, hits:[H(.18, .27, 'hL', {force:1.8})], chain:[.27, .5], speed:1},
    uppercut:{name:'uppercut', kind:'punch', does:'lift', dur:.52, hits:[H(.22, .32, 'hR', {force:2})], chain:[.32, .52], speed:1},
    heavy_wind:{name:'heavy_wind', kind:'wind', dur:.5, hold:true, hits:[], speed:1},
    heavy_hit:{name:'heavy_hit', kind:'punch', dur:.45, hits:[H(.08, .18, 'hR', {force:3, guardBreak:true})], chain:[.26, .45], speed:1},
    block_high:{name:'block_high', kind:'block', dur:.3, hold:true, hits:[], speed:1},
    parry_l:{name:'parry_l', kind:'parry', dur:.3, hits:[], speed:1},
    hit_head_l:{name:'hit_head_l', kind:'react', dur:.55, hits:[], speed:1}, hit_head_r:{name:'hit_head_r', kind:'react', dur:.55, hits:[], speed:1},
    hit_body:{name:'hit_body', kind:'react', dur:.6, hits:[], speed:1}, stagger:{name:'stagger', kind:'react', dur:.8, hits:[], speed:1},
    knockdown:{name:'knockdown', kind:'react', dur:1, hits:[], speed:1}, down:{name:'down', kind:'react', dur:2, loop:true, hits:[], speed:1},
    get_up:{name:'get_up', kind:'move', dur:1, hits:[], speed:1}, beckon:{name:'beckon', kind:'move', dur:1.4, hits:[], speed:1}, step_l:{name:'step_l', kind:'move', dur:.6, loop:true, hits:[], speed:1}, step_r:{name:'step_r', kind:'move', dur:.6, loop:true, hits:[], speed:1},
    hip_throw:{name:'hip_throw', kind:'throw', dur:1.2, hits:[], speed:1}, hammer_thrown:{name:'hammer_thrown', kind:'react', dur:1, loop:true, hits:[], speed:1},
    kick_front:{name:'kick_front', kind:'kick', dur:1, hits:[H(.4, .52, 'fR', {height:'mid', force:2.2})], chain:[.52, .85], speed:1},
    kick_spin_heel:{name:'kick_spin_heel', kind:'kick', long:true, dur:1, hits:[H(.4, .52, 'fR', {force:2.2})], chain:[.52, .85], speed:1},
    blk:{name:'blk', kind:'block', does:'block', dur:.45, hits:[], speed:1},
    stumble:{name:'stumble', kind:'react', dur:.9, travel:.9, hits:[], speed:1},
    clr_spokes:{name:'clr_spokes', kind:'special', does:'clear', dur:.8, hits:[], speed:1}, clr_sweep:{name:'clr_sweep', kind:'special', does:'clear', dur:.8, hits:[], speed:1},
    hold_on:{name:'hold_on', kind:'move', dur:1, loop:true, hits:[], speed:1}, held:{name:'held', kind:'react', dur:1, loop:true, hits:[], speed:1},
    pole_jab:{name:'pole_jab', kind:'punch', dur:.4, hits:[H(.08, .18, 'pole', {force:1.6})], chain:[.18, .4], speed:1}, pole_thrust:{name:'pole_thrust', kind:'special', does:'drive', dur:.6, hits:[H(.15, .28, 'pole', {height:'mid', force:2.4})], chain:[.35, .6], speed:1},
    pole_sweep:{name:'pole_sweep', kind:'special', does:'turn', dur:.8, hits:[H(.2, .5, 'pole', {height:'mid', force:2.2})], chain:[.55, .8], speed:1}, pole_bat:{name:'pole_bat', kind:'special', does:'lift', dur:.7, hits:[H(.2, .32, 'pole', {force:2.6})], chain:[.45, .7], speed:1},
    pole_low:{name:'pole_low', kind:'special', does:'floor', dur:.8, hits:[H(.2, .5, 'pole', {height:'low', force:2})], chain:[.55, .8], speed:1}, pole_vault:{name:'pole_vault', kind:'special', does:'clear', dur:1.1, hits:[], speed:1},
    pole_chop:{name:'pole_chop', kind:'special', does:'snap', dur:.5, hits:[H(.2, .3, 'pole', {force:2})], chain:[.32, .5], speed:1},
    clr_split:{name:'clr_split', kind:'special', does:'clear', dur:.8, hits:[], speed:1},
    blk_taichi:{name:'blk_taichi', kind:'block', does:'block', dur:.6, hits:[], speed:1}, blk_taichi_m:{name:'blk_taichi_m', kind:'block', does:'block', dur:.6, hits:[], speed:1},
    hook_r:{name:'hook_r', kind:'punch', does:'snap', dur:.5, hits:[H(.18, .27, 'hR', {force:1.8})], chain:[.27, .5], speed:1},
    elbow:{name:'elbow', kind:'punch', does:'open', dur:.45, hits:[H(.1, .2, 'hR', {force:2})], chain:[.25, .45], speed:1},
    teep:{name:'teep', kind:'kick', does:'drive', dur:1, hits:[H(.3, .42, 'fR', {height:'mid', force:2})], chain:[.5, 1], speed:1},
    kick_side:{name:'kick_side', kind:'kick', does:'drive', dur:1, hits:[H(.3, .42, 'fR', {height:'mid', force:2})], chain:[.5, 1], speed:1},
    kick_round:{name:'kick_round', kind:'kick', does:'turn', dur:1, hits:[H(.3, .42, 'fR', {height:'mid', force:2})], chain:[.5, 1], speed:1},
    kick_round_m:{name:'kick_round_m', kind:'kick', does:'turn', dur:1, hits:[H(.3, .42, 'fL', {height:'mid', force:2})], chain:[.5, 1], speed:1},
    kick_jump_front:{name:'kick_jump_front', kind:'kick', does:'lift', dur:1, hits:[H(.3, .42, 'fR', {height:'mid', force:2})], chain:[.5, 1], speed:1},
    sweep:{name:'sweep', kind:'kick', does:'floor', dur:1, hits:[H(.3, .42, 'fR', {height:'mid', force:2})], chain:[.5, 1], speed:1},
    kick_jump_spin:{name:'kick_jump_spin', kind:'kick', does:'finish', dur:1, hits:[H(.3, .42, 'fL', {height:'mid', force:2.4})], chain:[.5, 1], speed:1},
    kick_axe:{name:'kick_axe', kind:'kick', does:'finish', dur:1, hits:[H(.3, .42, 'fR', {height:'mid', force:2.4})], chain:[.5, 1], speed:1},
    spin_away:{name:'spin_away', kind:'react', dur:.8, hits:[], speed:1},
    palm:{name:'palm', kind:'punch', does:'open', dur:.5, hits:[H(.22, .3, 'hR', {force:2.4, height:'mid'})], chain:[.3, .5], speed:1},
  };
  // a seeded random (mulberry32), and the automatic block as combat.js reads it off a fighter
  const seeded2 = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const auto = (chance, rand) => ({chance, rand, roll(){ return rand() < this.chance; }, pick:() => 'blk', blocked(){}, hit(){}});
  const moves = {def:n => defs[n], defs};
  // a stand-in body: during a move's hit window the striking hand or foot is out at its reach, in front, at head height
  function stand(f){
    return {
      limb(name, out){ const d = f.move, fw = new THREE.Vector3(Math.sin(f.yaw), 0, Math.cos(f.yaw));
        const h = d && d.hits.find(h => h.limb === name && f.t >= h.t0 && f.t <= h.t1);
        return out.copy(f.pos).addScaledVector(fw, h ? .95 : .25).add(new THREE.Vector3(0, h && h.height === 'mid' ? 1.1 : 1.5, 0)); },
      hurt(out = []){ out[0] = {p:f.pos.clone().add(new THREE.Vector3(0, 1.55, 0)), r:.13, part:'head'}; out[1] = {p:f.pos.clone().add(new THREE.Vector3(0, 1.15, 0)), r:.2, part:'body'}; return out; },
    };
  }
  const seeded = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const ev = [], C = makeCombat({THREE, moves, rand:seeded(21), on:(type, e) => ev.push({type, ...e, at:C.clock.t})});
  { const act0 = C.act; C.act = (f, a, c) => { if (f && f.side === 'you') C.clock.t = Math.round(C.clock.t / .5) * .5; return act0(f, a, c); }; }   // (your presses on the beat: these cases aren't about your timing, the film's are)
  const you = C.add({id:'you', side:'you', pos:new THREE.Vector3(0, 0, 0), yaw:0}), him = C.add({id:'smith', side:'smith', pos:new THREE.Vector3(0, 0, 1), yaw:Math.PI});
  you.body = stand(you); him.body = stand(him);
  const run = (s, dt = 1 / 120) => { for (let k = 0; k < Math.round(s / dt); k++){ C.update(dt); C.resolve(); } };
  const kinds = () => ev.map(e => e.type);
"""
CASES = {
 'takedown': "defs.takedown = {name:'takedown', kind:'throw', dur:1.5, release:1, hits:[], speed:1}; defs.taken_down = {name:'taken_down', kind:'react', dur:1, hits:[], speed:1}; you.cats = true; run(.2); C.act(you, 'floor', {cat:'floor', pick:'takedown'}); run(.1); const as = him.move && him.move.name; run(.5); return {as, thrown:him.thrown > 0, still:him.move && him.move.name};",
 'block': "run(.2); C.act(you, 'guard_on'); run(.3); const hp = you.hp; C.act(him, 'move:jab'); run(.3); return {ev:kinds(), hp0:hp, hp:you.hp};",
 'late': "run(.2); C.act(you, 'guard_on'); run(.3 - .07); C.act(him, 'move:jab'); run(.25); return {ev:kinds()};",
 'chain': "run(.2); you.openAt = 99; const seen = []; for (let i = 0; i < 12; i++){ C.act(you, 'punch'); seen.push(you.move.name); run(.6); } return {seen};",
 'guardbreak': "run(.2); C.act(him, 'guard_on'); run(.3); C.act(you, 'punch_hold'); run(.45); C.act(you, 'punch_release'); run(.3); return {ev:kinds(), stun:him.stun, guard:him.guard, move:ev.find(e => e.type === 'block')};",
 'grab': "run(.2); C.act(you, 'grab'); run(.1); const near = kinds().includes('throw'); him.pos.set(0, 0, 3); ev.length = 0; run(1.5); C.act(you, 'grab'); run(.1); return {near, far:kinds()};",
 'bullet': "run(.2); you.focus = 1; C.act(you, 'focus'); C.act(you, 'move:stance'); C.act(him, 'move:stance'); const t0 = you.t, h0 = him.t; run(.4); return {you:(you.t - t0) / .4, him:(him.t - h0) / .4, on:C.clock.focus};",
 'lost': "run(.2); you.hp = .01; C.act(him, 'move:jab'); run(.3); const lost = kinds().includes('lost'); you.hp = .01; you.scripted = true; ev.length = 0; C.act(him, 'move:jab'); run(.3); return {lost, scripted:kinds(), move:you.move && you.move.name};",
 'buffer': "run(.2); you.openAt = 99; ev.length = 0; C.act(you, 'punch'); for (let i = 0; i < 60 && !(C.clock.stop > 0); i++) run(1 / 120); const stopped = C.clock.stop > 0; C.act(you, 'kick'); C.act(you, 'punch'); const during = you.move.name; run(.6); return {stopped, during, after:ev.filter(e => e.type === 'start' && e.f === 'you').map(e => e.move)};",
 'overlap': "him.pos.copy(you.pos); run(.2); const d = you.pos.distanceTo(him.pos); return {d, nan:[you.pos.x, you.pos.z, him.pos.x, him.pos.z].some(v => !Number.isFinite(v))};",
}
# the automatic block: his jabs at you standing (you whole again after each), counted
AUTO = """run(.2); you.autoBlock = auto(.8, seeded(7)); let blocked = 0, hit = 0;
  for (let i = 0; i < 200; i++){ ev.length = 0; you.hp = 1; you.stun = 0; you.down = 0; you.pos.set(0, 0, 0); him.pos.set(0, 0, 1); you.vel.set(0, 0, 0); him.vel.set(0, 0, 0); C.start(you, 'stance'); C.start(him, 'stance'); him.stun = 0; run(.05);
    C.act(him, 'move:%s'); run(%s); const k = kinds(); if (k.includes('hit')) hit++; else if (ev.some(e => e.type === 'block' && e.auto)) blocked++; run(.4); }
  return {blocked, hit};"""
CASES['auto'] = AUTO % ('jab', '.3')
CASES['autolong'] = AUTO.replace('i < 200', 'i < 30') % ('kick_spin_heel', '.6')
# two combinations of three (each blow pressed inside the last one's chain window), then one more: the Open; and again
# with his guard held
# blow after blow, each from a metre (him whole again, guarding or not), until four Opens: how many blows came before
# each, and what the last one did
OPEN = """run(.2); const counts = []; let n = 0, last = null;
  for (let k = 0; k < 60 && counts.length < 4; k++){
    you.pos.set(0, 0, 0); him.pos.set(0, 0, 1); you.vel.set(0, 0, 0); him.vel.set(0, 0, 0); him.stun = 0; him.state = null; him.hp = 1; him.out = false; him.down = 0; C.start(him, 'stance'); %s
    ev.length = 0; C.act(you, 'punch'); const name = you.move.name; run(.5);
    if (name === 'heavy_hit' || name === 'kick_axe' || name === 'elbow'){ counts.push(n); n = 0; last = {name, ev:kinds(), state:him.state && him.state.name, stun:+him.stun.toFixed(2), guard:him.guard}; } else n++;
    run(.3); if (him.guard) C.act(him, 'guard_off'); }
  return {counts, ...last};"""
CASES['open'] = OPEN % ''
CASES['openguard'] = OPEN % "C.act(him, 'guard_on'); run(.2);"
# your choices, each from a metre: from an Open (him open, as it leaves him), Drive, Turn, Lift in turn; Lift from
# nothing; a plain right click with him off balance
CATS = """run(.2); you.cats = true; const at = () => { you.pos.set(0, 0, 0); him.pos.set(0, 0, 1); you.vel.set(0, 0, 0); him.vel.set(0, 0, 0); him.pos.y = 0; him.air = false; };
  const states = [], played = [];
  const go = a => { at(); ev.length = 0; C.act(you, a); played.push(you.move && you.move.name); run(.6); const s = ev.find(e => e.type === 'state'); states.push(s ? s.name : null); };
  %s
  return {states, moves:played};"""
CASES['cats'] = CATS % "him.state = {name:'open', until:C.clock.t + 1.2}; him.stun = 1.2; go('drive'); go('turn'); go('lift');"
CASES['weak'] = CATS % "go('lift');"
CASES['plain'] = CATS % "him.state = {name:'off', until:C.clock.t + 1.2}; him.stun = 1.2; go('kick');"
# on the ground (Floor with him in the air, a throw: brought down): a blow at once; Lift once he's getting up; the
# beckon; his health
FLOOR = """run(.2); you.cats = true; const at = () => { you.pos.set(0, 0, 0); him.pos.set(0, 0, 1); you.vel.set(0, 0, 0); him.vel.set(0, 0, 0); };
  at(); him.pos.y = 1.2; him.air = true; him.state = {name:'air', until:C.clock.t + 1.2}; him.stun = 1.2; C.act(you, 'floor'); run(1.4); const floored = him.state && him.state.name;
  ev.length = 0; at(); %s"""
CASES['finish'] = FLOOR % "him.hp = 1; C.act(you, 'punch'); run(.6); const fin = kinds().includes('finished'); run(3); return {floored, fin, out:!!him.out, down:him.down > 0, hp:him.hp};"
CASES['rising'] = FLOOR % "let n = 0; while (him.down > 0 && n++ < 400) run(1 / 120); run(.05); ev.length = 0; at(); C.act(you, 'lift'); run(.6); const s = ev.find(e => e.type === 'state'); return {floored, state:s && s.name};"
CASES['beckon'] = FLOOR % "you.focus = 0; C.beckon(you); run(.4); return {floored, focus:you.focus, down:him.down, state:him.state && him.state.name};"
CASES['hp0'] = "run(.2); him.hp = .01; C.act(you, 'punch'); run(.4); const fin = kinds().includes('finished'); run(3); return {fin, out:!!him.out, hp:him.hp, down:him.down > 0};"
CASES['automid'] = """run(.2); you.autoBlock = auto(1, seeded(3)); C.act(him, 'move:jab'); run(.02); C.act(you, 'punch'); run(.3); return {ev:kinds()};"""
# the dodge case needs the dodge pressed 0.15 s before the jab lands: start the dodge first, then the jab 0.07 - 0.15 s later
CASES['dodge'] = "run(.2); C.act(you, 'dodge_l'); run(.15 - .07); C.act(him, 'move:jab'); run(.25); return {ev:kinds(), open:him.stun};"
# his spinning heel kick (long), and you dodge 0.15 s before it lands, one way or the other
TAICHI = "run(.2); C.act(him, 'move:kick_spin_heel'); run(.4 - .15); C.act(you, '%s'); run(.35); const roll = you.move && you.move.name, st = him.state && him.state.name; run(.6); return {ev:kinds(), roll, state:st, z:+him.pos.z.toFixed(2)};"
CASES['taichi'] = TAICHI % 'dodge_l'
CASES['taichi_r'] = TAICHI % 'dodge_r'
# his loop on you (him choosing, as you do): his long kick lands; then his Drive
THEIRS = """run(.2); him.cats = true; const at = () => { you.pos.set(0, 0, 0); him.pos.set(0, 0, 1); you.vel.set(0, 0, 0); him.vel.set(0, 0, 0); you.pos.y = 0; you.air = false; };
  %s"""
CASES['theirs'] = THEIRS % "at(); C.act(him, 'move:kick_spin_heel'); run(.6); const s1 = you.state && you.state.name, k1 = kinds(); at(); ev.length = 0; C.act(him, 'drive'); run(.6); const s2 = you.state && you.state.name; return {s1, k1, s2};"
CASES['breakout'] = THEIRS % "at(); you.state = {name:'off', until:C.clock.t + 1.2}; C.start(you, 'stagger'); you.stun = 1.2; C.act(you, 'dodge_l'); run(.05); return {state:you.state && you.state.name, move:you.move && you.move.name};"
CASES['nofinish'] = THEIRS % "at(); you.state = {name:'air', until:C.clock.t + 1.2}; you.stun = 1.2; C.act(him, 'kick'); run(.6); return {out:!!you.out, hp:you.hp, down:you.down > 0, move:him.move && him.move.name};"
# you, him a metre in front, another Smith behind him (2 m), a third at his side, jabbing at him
CASES['many'] = """run(.2); const s2 = C.add({id:'s2', side:'smith', pos:new THREE.Vector3(0, 0, 2), yaw:Math.PI}); s2.body = stand(s2);
  const s3 = C.add({id:'s3', side:'smith', pos:new THREE.Vector3(1, 0, 1), yaw:-Math.PI / 2}); s3.body = stand(s3); run(.1);
  ev.length = 0; C.act(s3, 'move:jab'); run(.4); const through = !ev.some(e => e.type === 'hit' || e.type === 'block');
  const nearest = C.other(you).id, ofS3 = C.other(s3).id; you.target = s2; const aimed = C.other(you).id; s2.out = true; const gone = C.other(you).id;
  return {through, nearest, ofS3, aimed, gone};"""
# the brawl: you, and Smiths placed round you (each [x, z]); your pressure past its threshold, then a punch: the move it
# came out as, the clear, and how far each of them is afterwards, down or thrown
BRAWL = """run(.2); C.remove(him); you.crowd = true; const sm = %s.map(([x, z], i) => { const f = C.add({id:'b' + i, side:'smith', pos:new THREE.Vector3(x, 0, z), yaw:Math.atan2(-x, -z), hp:1 / 3}); f.body = stand(f); return f; });
  run(.1); %s you.pressure = 1.2; ev.length = 0; C.act(you, 'punch'); const move = you.move && you.move.name; run(.9);
  const c = ev.find(e => e.type === 'clear');
  return {move, clear:c && c.kind, d:sm.map(f => +Math.hypot(f.pos.x, f.pos.z).toFixed(2)), floored:sm.filter(f => f.down > 0 || f.thrown > 0 || f.air || f.out).length, n:sm.length, pressure:you.pressure};"""
ring = lambda n, r: [[round(r * __import__('math').sin(i / n * 6.2832), 3), round(r * __import__('math').cos(i / n * 6.2832), 3)] for i in range(n)]
CASES['spokes'] = BRAWL % (ring(3, 1.0), "sm.forEach(f => C.act(f, 'move:jab'));")
CASES['leap'] = BRAWL % (ring(6, 1.4) + ring(6, 2.2), '')
CASES['sweep'] = BRAWL % (ring(4, 1.2), '')
CASES['line'] = BRAWL % ([[0, 1.0], [.1, 1.7], [-.1, 2.4]], '')
# grabs: two brawling Smiths beside you (they hold, they don't throw); the first grabs you
GRABS = """run(.2); C.remove(him); you.crowd = true; you.autoBlock = auto(1, seeded2(4));
  const sm = [[.8, .3], [-.8, .3]].map(([x, z], i) => { const f = C.add({id:'b' + i, side:'smith', pos:new THREE.Vector3(x, 0, z), yaw:Math.atan2(-x, -z), hp:1 / 3}); f.body = stand(f); f.holds = true; return f; });
  run(.1); ev.length = 0; C.act(sm[0], 'grab'); run(.2); const held = (you.heldBy || []).map(f => f.id); %s"""
CASES['grabhold'] = GRABS % "sm[1].yaw = Math.atan2(-sm[1].pos.x, -sm[1].pos.z); C.act(sm[1], 'move:jab'); run(.3); const landed = kinds().includes('hit'); ev.length = 0; C.act(you, 'punch'); run(.1); return {held, landed, free:!(you.heldBy || []).length, ev:kinds(), b0:sm[0].move && sm[0].move.name};"
CASES['grabthrow'] = GRABS % "you.pressure = 1.2; C.act(you, 'punch'); const move = you.move && you.move.name; run(.9); return {held, move, b0:sm[0].down > 0 || sm[0].air, b1:sm[1].down > 0, free:!(you.heldBy || []).length};"
CASES['grabsplit'] = GRABS % "C.act(sm[1], 'grab'); run(.2); const two = (you.heldBy || []).length; you.pressure = 1.2; C.act(you, 'punch'); const move = you.move && you.move.name; run(.9); return {held, two, move, both:sm.every(f => f.down > 0 || f.air)};"
# the pole in your hand (a stand-in: from 0.3 m in front of you to 2.5 m, at chest height); him 2.2 m off
POLE = """run(.2); you.cats = true; you.weapon = 'pole'; const fw = () => new THREE.Vector3(Math.sin(you.yaw), 0, Math.cos(you.yaw));
  you.body.seg = (n, a, b) => { if (n !== 'pole') return false; a.copy(you.pos).addScaledVector(fw(), .3).setY(1.3); b.copy(you.pos).addScaledVector(fw(), 2.5).setY(1.3); return true; };
  %s"""
CASES['pole'] = POLE % """const moves_ = [], landed = [];
  for (const a of ['punch', 'drive', 'turn', 'lift', 'floor']){ you.pos.set(0, 0, 0); you.vel.set(0, 0, 0); him.pos.set(0, 0, 2.2); him.vel.set(0, 0, 0); him.stun = 0; him.down = 0; him.air = false; him.state = null; C.start(him, 'stance');
    ev.length = 0; C.act(you, a); moves_.push(you.move && you.move.name); run(1); landed.push(kinds().includes('hit')); }
  return {moves:moves_, landed};"""
CASES['polewhirl'] = POLE % """C.remove(him); you.crowd = true; const sm = [[2, 0], [-2, 0], [0, 2]].map(([x, z], i) => { const f = C.add({id:'b' + i, side:'smith', pos:new THREE.Vector3(x, 0, z), yaw:Math.atan2(-x, -z), hp:1 / 3}); f.body = stand(f); return f; });
  run(.1); you.pressure = 1.2; ev.length = 0; C.act(you, 'punch'); const move = you.move && you.move.name; run(1.1); const c = ev.find(e => e.type === 'clear');
  return {move, clear:c && c.kind, floored:sm.filter(f => f.down > 0 || f.air || f.out).length};"""
# the orbit: you and him flying, 10 m up, 1.3 m apart
ORBIT = """run(.2); const {makeOrbit} = await import('/main/events/fight/orbit.js');
  for (const f of [you, him]){ f.air = true; f.flying = true; f.vel.set(0, 0, 0); } you.pos.set(0, 10, 0); him.pos.set(0, 10, 1.1);
  const O = makeOrbit({combat:C, a:you, b:him}); O.on = true;
  const step = s => { for (let k = 0; k < Math.round(s * 120); k++){ O.update(1 / 120); C.update(1 / 120); C.resolve(); } };
  const ang = () => Math.atan2(him.pos.x - you.pos.x, him.pos.z - you.pos.z), gap = () => Math.hypot(him.pos.x - you.pos.x, him.pos.z - you.pos.z);
  const apart = () => him.pos.distanceTo(you.pos);   // (the orbit tips out of level: the distance between them, up and down too)
  %s"""
CASES['orbit'] = ORBIT % "let turned = 0, last = ang(), lo = 9, hi = 0; for (let i = 0; i < 50; i++){ step(.1); let d = ang() - last; d = Math.atan2(Math.sin(d), Math.cos(d)); turned += Math.abs(d); last = ang(); lo = Math.min(lo, apart()); hi = Math.max(hi, apart()); } return {turned, lo, hi};"
CASES['orbitdrive'] = ORBIT % "step(1); const dir = new THREE.Vector3(him.pos.x - you.pos.x, 0, him.pos.z - you.pos.z).normalize(); him.vel.addScaledVector(dir, 6); O.hear('state', {f:him.id, name:'off', from:you.id}); step(.6); const out = gap(); step(1.9); return {out, back:gap()};"
CASES['orbitfloor'] = ORBIT % "step(1); const y0 = him.pos.y; O.hear('state', {f:him.id, name:'ground', from:you.id}); step(.6); const drop = y0 - him.pos.y; step(2.4); return {drop, back:Math.abs(him.pos.y - you.pos.y), gap:gap()};"
CASES['orbitlift'] = ORBIT % "step(1); const y0 = him.pos.y, yy0 = you.pos.y; O.hear('state', {f:him.id, name:'air', from:you.id}); step(1); return {up:him.pos.y - y0, you:you.pos.y - yy0};"
CASES['orbitfall'] = ORBIT % "step(1); const y0 = you.pos.y, h0 = him.pos.y; O.fall = 8; step(1); return {you:y0 - you.pos.y, him:h0 - him.pos.y, gap:gap()};"
CASES['pressure'] = """run(.2); C.remove(him); you.crowd = true; [[1, 0], [-1, 0], [0, 1.2], [0, -1.2]].forEach(([x, z], i) => { const f = C.add({id:'b' + i, side:'smith', pos:new THREE.Vector3(x, 0, z), yaw:0, hp:1 / 3}); f.body = stand(f); });
  you.pressure = 0; run(4); const p4 = you.pressure; const solo = {}; return {p4};"""
# and the parry: the guard 0.1 s before the jab's hit lands at 0.07 s into it
CASES['parry'] = "run(.2); C.act(you, 'guard_on'); run(.1 - .07); C.act(him, 'move:jab'); run(.08); return {ev:kinds(), open:him.stun + (C.clock.t - ev.find(e => e.type === 'parry').at), slow:!!ev.find(e => e.type === 'parry')};"

with sync_playwright() as p:
    b = chrome(p)
    pg, errs = tab(b)
    pg.goto(BASE + '/tests/blank.html', wait_until='load'); pg.wait_for_function('() => window.READY', timeout=30000)
    R = {}
    for k, body in CASES.items():
        try: R[k] = pg.evaluate('async () => {' + SETUP + body + '}')
        except Exception as e: R[k] = {'error': str(e)[:300]}
    def ok(k, cond, msg):
        r = R[k]
        try: good = 'error' not in r and cond(r)
        except Exception: good = False
        check(good, f'{msg} ({r})', fails)
    ok('block', lambda r: 'block' in r['ev'] and 'hit' not in r['ev'] and r['hp'] == r['hp0'], 'his jab into your held guard is a block, and costs you nothing')
    ok('parry', lambda r: 'parry' in r['ev'] and r['open'] >= .55 and r['slow'], 'your guard raised 0.1 s before it lands is a parry: time slows, he is open 0.6 s')
    ok('late', lambda r: 'block' in r['ev'] and 'parry' not in r['ev'], 'raised 0.3 s before, only a block')
    ok('taichi', lambda r: 'perfect_dodge' in r['ev'] and 'open' in r['ev'] and r['roll'] == 'blk_taichi' and r['state'] == 'open' and r['z'] < .2 and 'hit' not in r['ev'], 'a perfect dodge of his long kick: the tai chi roll, and he goes on past you, open')
    ok('taichi_r', lambda r: r['roll'] == 'blk_taichi_m' and r['state'] == 'open', 'dodging the other way, the roll the other way')
    ok('theirs', lambda r: r['s1'] == 'open' and 'open' in r['k1'] and r['s2'] == 'off', 'his long kick lands and opens you; his Drive leaves you off balance')
    ok('breakout', lambda r: r['state'] is None and r['move'] == 'step_l', 'a dodge breaks you out of it')
    ok('nofinish', lambda r: not r['out'] and r['hp'] > 0 and r['down'], 'his finish only knocks you down')
    ok('many', lambda r: r['through'] and r['nearest'] == 'smith' and r['ofS3'] == 'you' and r['aimed'] == 's2' and r['gone'] == 'smith', "a blow never lands on its own side; your target is who your choices go to, else the nearest; a Smith's is you")
    ok('pressure', lambda r: r['p4'] >= 1, 'four Smiths close for four seconds: past the threshold')
    ok('spokes', lambda r: r['move'] == 'clr_spokes' and r['clear'] == 'spokes' and r['floored'] == 3 and min(r['d']) > 1.6, 'three swinging from all round: the spokes, all thrown off')
    ok('leap', lambda r: r['move'] == 'kick_jump_spin' and r['clear'] == 'leap' and r['floored'] >= 10, 'a dozen packed round: the leap, spinning over them')
    ok('sweep', lambda r: r['move'] == 'clr_sweep' and r['clear'] == 'sweep' and r['floored'] == 4 and r['pressure'] < .3, 'four within reach: the full-circle sweep, all down, and the pressure starts again')
    ok('line', lambda r: r['move'] == 'kick_spin_heel' and r['clear'] == 'line' and r['floored'] == 3, 'three in a line in front: the spinning kick through them')
    ok('grabhold', lambda r: r['held'] == ['b0'] and r['landed'] and r['free'] and 'escape' in r['ev'], "held, another's jab lands; your next press gets you free")
    ok('grabthrow', lambda r: r['held'] == ['b0'] and r['move'] == 'hip_throw' and r['b0'] and not r['b1'] and r['free'], 'held by one, past the threshold: thrown over your shoulder')
    ok('grabsplit', lambda r: r['two'] == 2 and r['move'] == 'clr_split' and r['both'], 'held by two: the split kick throws both off')
    ok('pole', lambda r: r['moves'] == ['pole_jab', 'pole_thrust', 'pole_sweep', 'pole_bat', 'pole_low'] and all(r['landed']), 'with the pole: each action its pole move, each reaching him 2.2 m off')
    ok('polewhirl', lambda r: r['move'] == 'pole_vault' and r['clear'] and r['floored'] == 3, 'with the pole, past the threshold: spun round it planted, all three off their feet')
    ok('orbit', lambda r: r['turned'] > 2 and r['lo'] >= .9 and r['hi'] <= 1.8, 'flying: the pair turns round its centre, 0.9 to 1.8 m apart')
    ok('orbitdrive', lambda r: r['out'] > 3 and r['back'] < 1.8, 'Drive in the air: he goes out of the orbit, and is pulled back')
    ok('orbitfloor', lambda r: r['drop'] > 3 and r['back'] < .8 and r['gap'] < 2, 'Floor in the air: spiked down, and back up')
    ok('orbitlift', lambda r: r['up'] > 3 and r['you'] > 2, 'Lift in the air: he goes up, and you after him')
    ok('orbitfall', lambda r: 6.5 < r['you'] < 9.5 and 6.5 < r['him'] < 9.5 and r['gap'] <= 1.8, 'the fall: both coming down together, still at fighting distance')
    ok('dodge', lambda r: 'perfect_dodge' in r['ev'] and 'whiff' in r['ev'] and 'hit' not in r['ev'], 'a dodge 0.15 s before is a perfect dodge, and he misses')
    ok('chain', lambda r: set(r['seen']) <= {'jab', 'cross', 'hook_l', 'hook_r'} and len(set(r['seen'])) >= 3, 'each punch is a Snap at random')
    ok('guardbreak', lambda r: 'guard_break' in r['ev'] and r['stun'] > 0 and not r['guard'], 'a held punch, let go, breaks his guard')
    ok('takedown', lambda r: r['as'] == 'taken_down' and r['still'] == 'taken_down' and r['thrown'], "a takedown: he's taken down (folding over you, tipped onto his back), not swung like the hammer throw")
    ok('grab', lambda r: r['near'] and 'whiff' in r['far'] and 'throw' not in r['far'], 'a grab within reach throws him; out of reach it misses')
    ok('bullet', lambda r: r['on'] and abs(r['you'] - .5) < .03 and abs(r['him'] - .25) < .03, 'in bullet time his clock runs at a quarter, yours at a half')
    ok('lost', lambda r: r['lost'] and 'lost' not in r['scripted'] and 'down' in r['scripted'], 'your health gone: you lose; knocked down on purpose: you are down')
    ok('buffer', lambda r: r['stopped'] and len(r['after']) == 2 and r['after'][0] == r['during'] and r['after'][1] in ('jab', 'cross', 'hook_l', 'hook_r'), 'what you press during a hit-stop waits, and only the last of it plays (the punch: another Snap)')
    ok('overlap', lambda r: r['d'] >= .54 and not r['nan'], 'two fighters at one spot are pushed apart, no NaN')
    ok('auto', lambda r: 140 <= r['blocked'] <= 180 and r['blocked'] + r['hit'] == 200, 'an ordinary blow is blocked for you about 80% of the time (70% to 90% of 200)')
    ok('autolong', lambda r: r['blocked'] == 0, 'a long attack is never blocked for you')
    ok('open', lambda r: len(r['counts']) == 4 and all(3 <= c <= 6 for c in r['counts']) and len(set(r['counts'])) > 1 and 'open' in r['ev'] and r['state'] == 'open' and r['stun'] >= .6,
       'after a random 3 to 6 Snaps (not the same each time), the next is an Open, and he is open')
    ok('openguard', lambda r: r.get('name') in ('heavy_hit', 'kick_axe', 'elbow') and 'open' in r['ev'] and not r['guard'], 'the Open breaks a guard he is holding')
    ok('cats', lambda r: r['states'] == ['off', 'spun', 'air'], 'from an Open: Drive leaves him off balance, Turn spins him, Lift launches him')
    ok('weak', lambda r: r['states'] == [None], 'Lift from nothing changes nothing')
    ok('plain', lambda r: r['moves'][0] in ('kick_round', 'kick_round_m', 'kick_spin_heel', 'kick_jump_spin') and r['states'] == ['spun'], 'a plain kick, him off balance: the strong next (Turn)')
    ok('finish', lambda r: r['floored'] == 'ground' and not r['fin'] and not r['out'] and r['hp'] > 0, 'Floor brings him down out of the air; on the ground, a blow does not finish him')
    ok('rising', lambda r: r['floored'] == 'ground' and r['state'] == 'air', 'Lift as he gets up launches him')
    ok('beckon', lambda r: r['floored'] == 'ground' and r['focus'] >= .29 and r['down'] <= 0 and r['state'] != 'ground', 'the beckon lets him up and fills your focus')
    ok('hp0', lambda r: r['fin'] and r['out'] and r['hp'] <= 0 and r['down'], 'his health gone finishes him, and it stays empty')
    ok('automid', lambda r: 'hit' in r['ev'] and not any(e == 'block' for e in r['ev']), 'his blow lands while you are mid-blow (no automatic block then)')
    check(not errs, f'no errors {errs[:2]}', fails)
    b.close()
done(fails, 'combat')
