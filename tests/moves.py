"""The fight's moves. The motion capture baked onto the shared skeleton (main/models/moves.glb and moves.json, from
tools/moves.py): every move there, every track bound to a bone on both Smith and you, no NaN and no bone changing length
as it plays, and the hips' travel across the ground taken out of the clip (it's in moves.json, for the game to apply).
    a throw lets go of you within 2 s, and is over within 2.5 s
    every move tagged with what it does, his long attacks with their paths, the blocks
    the block picker: every pick answers the blow, truly random (the style is the same mix hurt or fresh, alone or in a
    crowd; the same block twice running is allowed), the arm on the side the blow comes at; every style comes up; the
    knee and the elbow are close blows
    python tests/moves.py [baked] [library] [tags] [picker] [chamber]"""
import sys, json
from playwright.sync_api import sync_playwright
from pw import check, done, chrome, tab, BASE

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
fails = []
MOCAP = ['kick_front', 'kick_side', 'kick_back', 'kick_round', 'kick_axe', 'kick_spin_heel', 'kick_jump_front', 'kick_jump_spin',
         'kick_body', 'kick_round_low', 'teep', 'knee', 'elbow', 'combo_mt', 'guard_mt', 'sweep', 'hip_throw', 'takedown',
         'takedown_single', 'slam', 'stand_up']
BAKED = r"""async (names) => {
  const THREE = window.THREE, {model} = await import('/main/models/use.js'), {clone} = await import('three/addons/utils/SkeletonUtils.js');
  const moves = await model('moves'); if (!moves) return {missing:true};
  const info = await fetch('/main/models/moves.json').then(r => r.ok ? r.json() : null);
  const out = {absent:names.filter(n => !moves.animations.find(a => a.name === n)), noinfo:names.filter(n => !info || !info[n]), figs:{}};
  for (const key of ['smith', 'you']){
    const g = await model(key), root = clone(g.scene); root.updateMatrixWorld(true);
    const bones = {}; root.traverse(o => { if (o.isBone) bones[o.name] = o; });
    const unbound = new Set(), bad = [], drift = [];
    const pairs = Object.values(bones).filter(b => b.parent && b.parent.isBone).map(b => [b.parent, b, 0]);
    const P = (o, v = new THREE.Vector3()) => o.getWorldPosition(v);
    pairs.forEach(p => { p[2] = P(p[0]).distanceTo(P(p[1])); });
    const mixer = new THREE.AnimationMixer(root);
    for (const clip of moves.animations){
      clip.tracks.forEach(t => { const n = t.name.split('.')[0]; if (!bones[n]) unbound.add(n); });
      mixer.stopAllAction(); const act = mixer.clipAction(clip); act.reset().play();
      mixer.setTime(0); root.updateMatrixWorld(true); const h0 = P(bones.pelvis).clone();
      let worst = 0, nan = false, far = 0;
      for (let i = 0; i <= 30; i++){
        mixer.setTime(clip.duration * i / 30); root.updateMatrixWorld(true);
        pairs.forEach(([a, b, l]) => { const d = P(a).distanceTo(P(b)); if (!Number.isFinite(d)) nan = true; else if (l > .005) worst = Math.max(worst, Math.abs(d - l) / l); });
        const h = P(bones.pelvis); far = Math.max(far, Math.hypot(h.x - h0.x, h.z - h0.z));
      }
      act.stop();
      if (nan || worst > .01) bad.push([clip.name, nan, +worst.toFixed(4)]);
      if (far > .02) drift.push([clip.name, +far.toFixed(3)]);
    }
    out.figs[key] = {unbound:[...unbound].slice(0, 6), bad, drift};
  }
  return out; }"""

LIBRARY = r"""async () => {
  const THREE = window.THREE, {model} = await import('/main/models/use.js');
  const {loadMoves} = await import('/main/events/fight/moves.js'), {makeBody} = await import('/main/events/fight/body.js'), {makeAnimator} = await import('/main/events/fight/animator.js');
  const smith = await model('smith'), you = await model('you'), t0 = performance.now();
  const M = await loadMoves(THREE, {smith, you}), out = {count:M.names.length, ms:Math.round(performance.now() - t0), noclip:[], badwin:[], bad:[], kinds:{}};
  M.names.forEach(n => { const k = M.def(n).kind; out.kinds[k] = (out.kinds[k] || 0) + 1; });
  const P = (o, v = new THREE.Vector3()) => o.getWorldPosition(v);
  for (const key of ['smith', 'you']){
    const body = makeBody(THREE, key === 'smith' ? smith : you, {kind:key}); body.root.updateMatrixWorld(true);
    const pairs = Object.values(body.bones).filter(b => b.parent && b.parent.isBone && !/^coat_/.test(b.name)).map(b => [b.parent, b, P(b.parent).distanceTo(P(b))]);
    const mixer = new THREE.AnimationMixer(body.root);
    for (const n of M.names){
      const c = M.clip(n, body), d = M.def(n); if (!c){ out.noclip.push(key + ':' + n); continue; }
      d.hits.forEach(h => { if (h.t0 < 0 || h.t1 > d.dur + 1e-3 || h.t0 >= h.t1) out.badwin.push(n); });
      const a = mixer.clipAction(c); a.play(); let worst = 0, nan = false;
      for (let i = 0; i <= 20; i++){ mixer.setTime(c.duration * i / 20); body.root.updateMatrixWorld(true);
        pairs.forEach(([x, y, l]) => { const dd = P(x).distanceTo(P(y)); if (!Number.isFinite(dd)) nan = true; else if (l > .005) worst = Math.max(worst, Math.abs(dd - l) / l); }); }
      a.stop(); if (nan || worst > .01) out.bad.push([key, n, nan, +worst.toFixed(3)]);
    }
    mixer.uncacheRoot(body.root);
    // the jab, through the animator: in the middle of its hit window the left hand is well out in front of the chest
    if (key === 'smith'){ const A = makeAnimator(THREE, body, M), h = M.def('jab').hits[0]; A.play('jab', {fade:0}); A.update((h.t0 + h.t1) / 2);
      const hand = body.hand('L'), chest = body.chest(); out.jab = +(hand.z - chest.z).toFixed(3); out.jabHigh = +hand.y.toFixed(3);
      const kick = M.def('kick_side'); out.kick = kick.hits.map(x => [x.limb, +x.t0.toFixed(2), x.height, x.reach]); }
  // the throws: the one thrown is let go within 2 s, and the thrower is his own man again within 2.5 s
  out.throws = ['hip_throw', 'takedown'].map(n => { const d = M.def(n); return [n, +((d.release ?? d.dur) / d.speed).toFixed(2), +(d.dur / d.speed).toFixed(2)]; });
  }
  return out; }"""

# what each move does (the spec's categories), which of his are long, and the blocks
DOES = {'snap': ['jab', 'cross', 'hook_l', 'hook_r', 'kick_body', 'knee'], 'open': ['elbow', 'palm'], 'drive': ['teep', 'kick_front', 'kick_side', 'kick_back'],
        'turn': ['kick_round', 'kick_spin_heel'], 'lift': ['uppercut', 'kick_jump_front'], 'floor': ['sweep', 'kick_round_low', 'takedown', 'takedown_single', 'hip_throw'],
        'finish': ['kick_jump_spin', 'kick_axe']}
LONG = ['kick_spin_heel', 'kick_jump_spin', 'kick_jump_front', 'kick_axe', 'sweep', 'kick_round_low', 'takedown', 'takedown_single', 'hip_throw', 'slam', 'heavy_hit', 'cannon_hit', 'ball_slam']
# the twenty-one blocks, as agreed (crane's wing, one-leg crane, tiger claw, coiling snake, dragon circle, mantis hook,
# eagle claw grip, tai chi roll, wing chun slap, outward turn and low sweep, drunken holding the cup, the sway, leaning
# in, draped arm, the drunk fall, monkey duck and come up inside, slaps, pluck, cover, hop and roll)
BLOCKS = ['blk_wing', 'blk_crane', 'blk_claw', 'blk_snake', 'blk_dragon', 'blk_hook', 'blk_eagle', 'blk_taichi', 'blk_slap', 'blk_turn',
          'blk_low', 'blk_cup', 'blk_sway', 'blk_lean', 'blk_drape', 'blk_drunkfall', 'blk_duck', 'blk_slaps', 'blk_pluck', 'blk_cover', 'blk_hoproll']
TAGS = r"""async ([DOES, LONG, BLOCKS]) => {
  const THREE = window.THREE, {model} = await import('/main/models/use.js'), {loadMoves} = await import('/main/events/fight/moves.js'), {makeBody} = await import('/main/events/fight/body.js');
  const smith = await model('smith'), you = await model('you'), M = await loadMoves(THREE, {smith, you}), out = {wrong:[], notLong:[], longOrdinary:[], paths:[], blocks:[]}, {travelAt} = await import('/main/events/fight/moves.js');
  for (const [does, names] of Object.entries(DOES)) for (const n of names) for (const v of [n, n + '_m']){ const d = M.def(v); if (d && d.does !== does) out.wrong.push([v, d.does]); }
  for (const n of LONG){ const d = M.def(n); if (!d || !d.long) out.notLong.push(n); }
  ['jab', 'cross', 'hook_l', 'kick_round', 'kick_front', 'elbow'].forEach(n => { if (M.def(n)?.long) out.longOrdinary.push(n); });
  // a long move's path: at least 10 points, ending where the hand or foot is when it lands (the clip played on him)
  const body = makeBody(THREE, smith, {kind:'smith'}), LIMB = {hL:'hand_l', hR:'hand_r', fL:'ball_l', fR:'ball_r'};
  for (const n of ['kick_spin_heel', 'kick_axe', 'sweep', 'kick_jump_spin', 'heavy_hit']){
    const p = M.path(n, body); if (!p){ out.paths.push([n, 'none']); continue; }
    const mx = new THREE.AnimationMixer(body.root), a = mx.clipAction(M.clip(n, body)); a.play(); mx.setTime(p.land); body.root.updateMatrixWorld(true);
    const at = body.bones[LIMB[p.limb]].getWorldPosition(new THREE.Vector3()), end = p.points[p.points.length - 1];
    const tr = travelAt(M.def(n), p.land), tf = travelAt(M.def(n), p.from); at.x += tr[0] - tf[0]; at.z += tr[1] - tf[1];   // (the game carries him by the move's travel)
    a.stop(); mx.uncacheRoot(body.root); body.rest();
    const off = Math.hypot(at.x - end.x, at.y - end.y, at.z - end.z);
    if (p.points.length < 10 || off > .05) out.paths.push([n, p.points.length, +off.toFixed(3)]);
  }
  // the blocks: there, a block, with a style and what they answer, and they play without NaN or a bone changing length
  const P = (o, v = new THREE.Vector3()) => o.getWorldPosition(v);
  const pairs = Object.values(body.bones).filter(b => b.parent && b.parent.isBone && !/^coat_/.test(b.name)).map(b => [b.parent, b, P(b.parent).distanceTo(P(b))]);
  for (const n of BLOCKS){
    const d = M.def(n); if (!d || d.does !== 'block' || !d.style || !(d.answers || []).length){ out.blocks.push([n, 'def']); continue; }
    if (!['blk_duck', 'blk_slaps', 'blk_cover', 'blk_lean', 'blk_drunkfall'].includes(n) && !M.def(n + '_m')){ out.blocks.push([n, 'mirror']); continue; }   // (those cover both sides)
    const mx = new THREE.AnimationMixer(body.root), a = mx.clipAction(M.clip(n, body)); a.play(); let bad = false;
    for (let i = 0; i <= 10; i++){ mx.setTime(d.dur * i / 10); body.root.updateMatrixWorld(true); pairs.forEach(([x, y, l]) => { const dd = P(x).distanceTo(P(y)); if (!Number.isFinite(dd) || (l > .005 && Math.abs(dd - l) / l > .01)) bad = true; }); }
    a.stop(); mx.uncacheRoot(body.root); body.rest(); if (bad) out.blocks.push([n, 'bones']);
  }
  return out; }"""

# every kick (the sweep aside: a sweep stays low) chambers: before its blow lands the striking leg's knee comes up to
# the hips' height or above, as in proper martial arts. {name: {knee, hip}} for each that doesn't
CHAMBER = r"""async () => {
  const THREE = window.THREE, {model} = await import('/main/models/use.js'), {loadMoves} = await import('/main/events/fight/moves.js'), {makeBody} = await import('/main/events/fight/body.js');
  const g = await Promise.all([model('smith'), model('you')]), M = await loadMoves(THREE, {smith:g[0], you:g[1]}), body = makeBody(THREE, g[1], {kind:'you', near:false}), bad = {};
  for (const n of M.names){ const d = M.def(n); if (d.kind !== 'kick' || /^sweep/.test(n)) continue; const feet = (d.hits || []).filter(x => x.limb[0] === 'f'); if (!feet.length) continue; const h = feet.reduce((a, x) => x.reach > a.reach ? x : a);
    const s = h.limb === 'fL' ? 'l' : 'r', mx = new THREE.AnimationMixer(body.root), a = mx.clipAction(M.clip(n, body)); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.play();
    let knee = 0, hip = 0; const inv = new THREE.Matrix4(), V = () => new THREE.Vector3();
    for (let i = 0; i <= 60; i++){ mx.setTime(h.t0 * i / 60); body.root.updateMatrixWorld(true); inv.copy(body.root.matrixWorld).invert();
      const k = body.bones['calf_' + s].getWorldPosition(V()).applyMatrix4(inv); if (k.y > knee){ knee = k.y; hip = body.bones.pelvis.getWorldPosition(V()).applyMatrix4(inv).y; } }
    a.stop(); mx.uncacheRoot(body.root); body.rest();
    if (knee < hip - .05) bad[n] = {knee:+knee.toFixed(2), hip:+hip.toFixed(2)}; }
  return bad; }"""

PICKER = r"""async () => {
  const THREE = window.THREE, {model} = await import('/main/models/use.js'), {loadMoves} = await import('/main/events/fight/moves.js'), {makeBlocks, blowOf} = await import('/main/events/fight/blocks.js');
  const M = await loadMoves(THREE, {smith:await model('smith'), you:await model('you')});
  const seeded = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const KINDS = ['straight', 'hook', 'body', 'low', 'kick', 'close'], out = {wrong:[], twice:0, none:[]};
  // 300 picks at full health: each answers its blow (the same twice running counted, allowed)
  let B = makeBlocks({moves:M, rand:seeded(11)}), prev = null;
  for (let i = 0; i < 300; i++){ const kind = KINDS[i % KINDS.length], n = B.pick({kind, side:i % 2 ? 'L' : 'R'}, {hp:1, crowd:1, clean:0}); if (!n){ out.none.push(kind); continue; }
    const d = M.def(n); if (!d || !d.answers.includes(kind)) out.wrong.push([kind, n]); if (n === prev) out.twice++; prev = n; }
  // the style mix in a state (the same seed each time: truly random means the state changes nothing)
  const mix = state => { const B2 = makeBlocks({moves:M, rand:seeded(5)}), c = {}; for (let i = 0; i < 300; i++){ const n = B2.pick({kind:KINDS[i % KINDS.length], side:'R'}, state); if (n){ const s = M.def(n).style; c[s] = (c[s] || 0) + 1; } } return c; };
  // 600 fresh picks: the styles that come up
  const B4 = makeBlocks({moves:M, rand:seeded(9)}), seen = new Set(); for (let i = 0; i < 600; i++){ const n = B4.pick({kind:KINDS[i % KINDS.length], side:i % 2 ? 'L' : 'R'}, {hp:1, crowd:1, clean:0}); if (n) seen.add(M.def(n).style); }
  out.styles = [...seen].sort();
  out.knee = M.def('knee') ? blowOf(M.def('knee'), M.def('knee').hits[0]) : null; out.elbow = M.def('elbow') && M.def('elbow').hits.length ? blowOf(M.def('elbow'), M.def('elbow').hits[0]) : 'close';
  const fresh = JSON.stringify(mix({hp:1, crowd:1, clean:0})); out.sameMix = [{hp:.25, crowd:1, clean:0}, {hp:1, crowd:4, clean:0}, {hp:1, crowd:1, clean:6}].every(st => JSON.stringify(mix(st)) === fresh);
  // his left hand's hook comes at your right: the wing block (made for your left arm) comes as its mirror
  const B3 = makeBlocks({moves:M, rand:seeded(2)}), picks = []; for (let i = 0; i < 40; i++) picks.push(B3.pick({kind:'hook', side:'L'}, {hp:1, crowd:1, clean:0}));
  const wings = picks.filter(n => /^blk_wing/.test(n)); out.sides = wings.length > 0 && wings.every(n => n === 'blk_wing_m'); out.sideDetail = wings.slice(0, 4);
  return out; }"""

with sync_playwright() as p:
    b = chrome(p)
    pg, errs = tab(b)
    pg.goto(BASE + '/tests/blank.html', wait_until='load'); pg.wait_for_function('() => window.READY', timeout=30000)
    if want('baked'):
        r = pg.evaluate(BAKED, MOCAP)
        if r.get('missing'):
            check(False, 'moves: in the manifest and loads', fails)
        else:
            check(not r['absent'] and not r['noinfo'], f"every move baked, with its travel ({r['absent'][:4]} missing, {r['noinfo'][:4]} without travel)", fails)
            for k, f in r['figs'].items():
                check(not f['unbound'], f"{k}: every track lands on a bone ({f['unbound']})", fails)
                check(not f['bad'], f"{k}: no NaN, no bone changing length ({f['bad'][:3]})", fails)
                check(not f['drift'], f"{k}: the hips' travel is out of the clips ({f['drift'][:3]})", fails)
    if want('library'):
        r = pg.evaluate(LIBRARY)
        print(f"   {r['count']} moves {r['kinds']} in {r['ms']} ms; side kick hits {r['kick']}")
        check(not r['noclip'], f"every move has its clip on both bodies ({r['noclip'][:4]})", fails)
        check(not r['badwin'], f"every hit window lies inside its move ({r['badwin'][:4]})", fails)
        check(not r['bad'], f"every move plays on both without NaN or a bone changing length ({r['bad'][:3]})", fails)
        check(r['jab'] > .3 and r['jabHigh'] > 1.35, f"the jab's left hand is out in front at head height when it hits ({r['jab']} m out, {r['jabHigh']} m up)", fails)
        check(all(x[1] <= 2 and x[2] <= 2.5 for x in r['throws']), f"a throw lets go within 2 s and is over within 2.5 s ({r['throws']})", fails)
        check(len(r['kick']) >= 1 and r['kick'][0][0][0] == 'f', f"the side kick's hit is found, on a foot ({r['kick']})", fails)
    if want('picker'):
        r = pg.evaluate(PICKER)
        check(not r['wrong'] and not r['none'], f"every pick answers its blow (close ones too) ({r['wrong'][:3]} none for {sorted(set(r['none']))}; {r['twice']} twice running, allowed)", fails)
        every = ['crane', 'dragon', 'drunken', 'eagle', 'mantis', 'monkey', 'snake', 'tiger', 'wingchun']
        check(all(x in r['styles'] for x in every) and 'reloaded' not in r['styles'], f"over 600 picks every style comes up, and no Reloaded block ({r['styles']})", fails)
        check(r['knee'] == 'close' and r['elbow'] == 'close', f"the knee and the elbow are close blows ({r['knee']}, {r['elbow']})", fails)
        check(r['sameMix'], 'truly random: the style mix is the same hurt, in a crowd or after clean blocks as fresh', fails)
        check(r['sides'], f"a hook from his left gets a block on your right ({r['sideDetail']})", fails)
    if want('chamber'):
        bad = pg.evaluate(CHAMBER)
        check(not bad, f"every kick chambers: the knee up to the hips before the blow lands (not: {bad})", fails)
    if want('tags'):
        r = pg.evaluate(TAGS, [DOES, LONG, BLOCKS])
        check(not r['wrong'], f"every move does what the spec says (snap, open, drive, turn, lift, floor, finish) ({r['wrong'][:4]})", fails)
        check(not r['notLong'] and not r['longOrdinary'], f"his long attacks are long, his ordinary ones aren't ({r['notLong'][:4]} {r['longOrdinary'][:4]})", fails)
        check(not r['paths'], f"a long attack's path ends where its hand or foot lands, within 5 cm ({r['paths'][:4]})", fails)
        check(not r['blocks'], f"the twenty-one blocks are there with their mirrors, each with its style and what it answers, and play cleanly ({r['blocks'][:4]})", fails)
    check(not errs, f'no errors {errs[:2]}', fails)
    b.close()
done(fails, 'moves')
