"""The fight's moves. The motion capture baked onto the shared skeleton (main/models/moves.glb and moves.json, from
tools/moves.py): every move there, every track bound to a bone on both Smith and you, no NaN and no bone changing length
as it plays, and the hips' travel across the ground taken out of the clip (it's in moves.json, for the game to apply).
    a throw lets go of you within 2 s, and is over within 2.5 s
    python tests/moves.py [baked] [library]"""
import sys, json
from playwright.sync_api import sync_playwright
from pw import check, done, BASE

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

with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True)
    pg = b.new_page(); pg.route('**/__mtime', lambda r: r.abort())
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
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
    check(not errs, f'no errors {errs[:2]}', fails)
    b.close()
done(fails, 'moves')
