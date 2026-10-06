"""The fight's two figures on the shared skeleton (tools/rig_onto.py): Smith (main/models/smith.glb) and you
(main/models/you.glb). Each loads through models/use.js; every bone the moves drive is there, with its clean name;
every mesh is skinned to that one skeleton; he stands 1.86 m; and posed hard (arms raised, a knee bent deep, the
spine turned, each limb aimed the same way in the world whatever its rest) no triangle edge of a centimetre or more stretches past 3 times its length at rest (a vertex weighted to
the wrong limb stretches far more; the armpits and the crotch of a low-poly body stretch about that much). You also wear a coat whose tails swing out
when you spin
(main/events/fight/coat.js).
    python tests/models.py [smith] [you]"""
import sys, json
from playwright.sync_api import sync_playwright
from pw import check, done, BASE

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
fails = []
BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head',
         'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r',
         'thigh_l', 'calf_l', 'foot_l', 'ball_l', 'thigh_r', 'calf_r', 'foot_r', 'ball_r',
         'index_01_l', 'pinky_01_l', 'thumb_01_l', 'index_01_r', 'pinky_01_r', 'thumb_01_r']
JS = r"""async ([key, want]) => {
  const THREE = window.THREE, {model} = await import('/main/models/use.js');
  const g = await model(key); if (!g) return {missing:true};
  const root = g.scene; root.updateMatrixWorld(true);
  const bones = {}, meshes = []; root.traverse(o => { if (o.isBone) bones[o.name] = o; if (o.isMesh) meshes.push(o); });
  const out = {missing:false, absent:want.filter(n => !bones[n]), meshes:meshes.length, names:meshes.map(m => m.material.name)};
  out.skinned = meshes.every(m => m.isSkinnedMesh);
  out.oneSkeleton = meshes.every(m => m.isSkinnedMesh && m.skeleton.bones.every(b => bones[b.name] === b));
  const v = new THREE.Vector3();
  const place = () => meshes.map(m => { const p = m.geometry.attributes.position, a = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++){ m.getVertexPosition(i, v); m.localToWorld(v); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; } return a; });
  const rest = place();
  let lo = Infinity, hi = -Infinity; rest.forEach(a => { for (let i = 1; i < a.length; i += 3){ lo = Math.min(lo, a[i]); hi = Math.max(hi, a[i]); } });
  out.height = hi - lo; out.feet = lo;
  // posed hard, by hand: turn a bone about an axis of the world
  const q = new THREE.Quaternion(), pw = new THREE.Quaternion();
  const turn = (n, axis, deg) => { const b = bones[n]; if (!b) return; b.parent.getWorldQuaternion(pw); q.setFromAxisAngle(new THREE.Vector3(...axis), deg * Math.PI / 180);
    b.quaternion.premultiply(pw.clone().invert().multiply(q).multiply(pw)); b.updateMatrixWorld(true); };
  // and aimed: a bone turned so the line to its child points a way in the world (the same pose whatever the rest)
  const P = n => bones[n].getWorldPosition(new THREE.Vector3());
  const aim = (n, child, dir) => { const b = bones[n]; if (!b || !bones[child]) return; const d0 = P(child).sub(P(n)).normalize(), d1 = new THREE.Vector3(...dir).normalize();
    b.parent.getWorldQuaternion(pw); q.setFromUnitVectors(d0, d1); b.quaternion.premultiply(pw.clone().invert().multiply(q).multiply(pw)); b.updateMatrixWorld(true); };
  turn('spine_02', [0, 1, 0], 40); root.updateMatrixWorld(true);
  aim('upperarm_l', 'lowerarm_l', [1, 1, .2]); aim('upperarm_r', 'lowerarm_r', [-1, 1, .2]); aim('lowerarm_l', 'hand_l', [.3, 1, .8]);
  aim('thigh_r', 'calf_r', [0, -.35, 1]); aim('calf_l', 'foot_l', [0, -.2, -1]);
  root.updateMatrixWorld(true);
  const posed = place();
  let worst = 0, where = '';
  meshes.forEach((m, k) => { const idx = m.geometry.index, n = idx ? idx.count : m.geometry.attributes.position.count, A = rest[k], B = posed[k];
    const e = (i, j) => { const r = Math.hypot(A[i * 3] - A[j * 3], A[i * 3 + 1] - A[j * 3 + 1], A[i * 3 + 2] - A[j * 3 + 2]); if (r < .01) return;
      const s = Math.hypot(B[i * 3] - B[j * 3], B[i * 3 + 1] - B[j * 3 + 1], B[i * 3 + 2] - B[j * 3 + 2]) / r; if (s > worst){ worst = s; where = m.material.name; } };
    for (let t = 0; t < n; t += 3){ const a = idx ? idx.getX(t) : t, b = idx ? idx.getX(t + 1) : t + 1, c = idx ? idx.getX(t + 2) : t + 2; e(a, b); e(b, c); e(c, a); } });
  out.stretch = +worst.toFixed(3); out.where = where;
  out.nan = posed.some(a => a.some(x => !Number.isFinite(x)));
  return out; }"""
COAT = r"""async () => {
  const THREE = window.THREE, {model} = await import('/main/models/use.js'), {clone} = await import('three/addons/utils/SkeletonUtils.js'), {makeCoat} = await import('/main/events/fight/coat.js');
  const g = await model('you'), root = clone(g.scene), holder = new THREE.Group(); holder.add(root); holder.updateMatrixWorld(true);
  const bones = {}; root.traverse(o => { if (o.isBone) bones[o.name] = o; });
  const absent = ['b', 'l', 'r'].flatMap(c => [1, 2, 3].map(i => `coat_${c}_${i}`)).filter(n => !bones[n]);
  if (absent.length) return {absent};
  const C = makeCoat(THREE, root), rad = () => C.tips().map(p => Math.hypot(p.x, p.z));
  for (let i = 0; i < 20; i++) C.update(1 / 60);
  const r0 = rad();
  for (let i = 0; i < 60; i++){ holder.rotation.y += 8 / 60; holder.updateMatrixWorld(true); C.update(1 / 60); }
  const r1 = rad(), out = r1.map((r, i) => r - r0[i]);
  return {absent, out, mean:out.reduce((a, b) => a + b, 0) / out.length, nan:C.tips().some(p => !Number.isFinite(p.x))}; }"""

with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome', headless=True, args=['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'])
    for key in ('smith', 'you'):
        if not want(key): continue
        pg = b.new_page(); pg.route('**/__mtime', lambda r: r.abort())
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)[:300]))
        pg.goto(BASE + '/tests/blank.html', wait_until='load'); pg.wait_for_function('() => window.READY', timeout=30000)
        r = pg.evaluate(JS, [key, BONES])
        if r['missing']:
            check(False, f'{key}: in the manifest and loads', fails); pg.close(); continue
        check(not r['absent'], f"{key}: every bone the moves drive, by its clean name (missing {r['absent'][:6]})", fails)
        check(r['skinned'] and r['oneSkeleton'], f"{key}: {r['meshes']} meshes, all skinned to the one skeleton", fails)
        check(1.84 <= r['height'] <= 1.88 and abs(r['feet']) < .02, f"{key}: stands 1.86 m, feet on the ground ({r['height']:.3f}, {r['feet']:.3f})", fails)
        check(r['stretch'] <= 3.0 and not r['nan'], f"{key}: posed hard, nothing stretches past 3x ({r['stretch']} in {r['where']})", fails)
        if key == 'you':
            c = pg.evaluate(COAT)
            check(not c['absent'], f"you: the coat's nine bones ({c['absent'][:3]} missing)", fails)
            if not c['absent']:
                check(c['mean'] > .15 and not c['nan'], f"you: spun at 8 rad/s for a second, the coat flares out ({c['mean']:.2f} m, {[round(x, 2) for x in c['out']]})", fails)
        check(not errs, f'{key}: no errors {errs[:2]}', fails)
        pg.close()
    b.close()
done(fails, 'models')
