"""The fight's sets (main/events/fight/sets/, physics.js), on the street:
    building: smashing someone into a wall knocks its blocks loose, and within 4 s they're at rest in the room (on the floor,
              or heaped against its walls, never outside it); a body
              is kept inside the room (by the walls still standing) until a wall's been smashed, then it gets through; with
              the hole open, a body goes out through it, but one driven at the back wall across from it stays in the room;
    sky:      the clouds and the city below show when they're asked to;
    crater:   it opens (the road's hole round it), and 12 points round its rim lie on its edge;
    lamps:    a lamp torn out of the concrete flies, and comes down to rest;
    and all of it at 45 fps or better on the Intel GPU.
    python tests/sets.py [building] [sky] [crater] [lamps]"""
import sys, time
from playwright.sync_api import sync_playwright
from pw import check, done, shot, chrome, tab, GPU, BASE

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
fails = []
SMASH = r"""() => { const B = window.SETS.building, T = window.THREE, R = B.room, wall = B.blocks[0];
  // a body driven at the first wall, straight at it from the side
  const mid = new T.Vector3(wall.at.x, B.floorY + 1.2, wall.at.z + 1.2), target = new T.Vector3(wall.at.x + R.s * .2, B.floorY, wall.at.z + 1.2);
  const held = B.collide(target, .35);
  const n = B.smash(mid, new T.Vector3(R.s, .1, 0), 9);
  const through = B.collide(target, .35);
  return {n, blocked:Math.abs(held.x - target.x) > .2, through:Math.abs(through.x - target.x) < .05}; }"""
REST = r"""() => { const B = window.SETS.building, P = window.SETS.physics, m = B.bricks.instanceMatrix.array; let lo = 99, hi = -99, n = 0;
  B.blocks.forEach((b, i) => { if (!b.free) return; const y = m[i * 16 + 13]; lo = Math.min(lo, y); hi = Math.max(hi, y); n++; });
  let moving = 0; P.world.forEachRigidBody(x => { if (x.isDynamic() && !x.isSleeping()){ const v = x.linvel(); if (v.x * v.x + v.y * v.y + v.z * v.z > .04) moving++; } });
  return {n, lo:+lo.toFixed(2), hi:+hi.toFixed(2), moving, floorY:B.floorY}; }"""
HOLE = r"""() => { const B = window.SETS.building, T = window.THREE, R = B.room, h = B.hole.at; B.open();
  const back = new T.Vector3(R.outX + R.s * .3, B.floorY, h.z), out = new T.Vector3(R.inX - R.s * 1, B.floorY, h.z);
  const kept = B.collide(back.clone(), .35), gone = B.collide(out.clone(), .35);
  return {kept:+kept.x.toFixed(2), wall:+R.outX.toFixed(2), inside:B.inside(kept), out:Math.abs(gone.x - out.x) < .05}; }"""
RIM = r"""() => { const C = window.SETS.crater, S = window.SETS, T = window.THREE; C.open();
  const pts = C.rim(12), off = pts.map(p => Math.abs(Math.hypot(p.x, p.z - S.Z0) - (C.r + .9)));
  return {n:pts.length, worst:Math.max(...off), shown:C.group.visible, hole:S.ST.road.mesh.material && true}; }"""

with sync_playwright() as p:
    b = chrome(p, GPU)
    pg, errs = tab(b, 'Failed to load', w=1440)
    pg.goto(BASE + '/tests/sets.html', wait_until='load'); pg.wait_for_function('() => window.READY && window.FRAMES > 20', timeout=120000)
    if want('building'):
        pg.evaluate("() => { const B = window.SETS.building, R = B.room; B.light(true); window.VIEW([R.inX + R.s * 1.2, B.floorY + 1.7, B.hole.at.z + 6], [R.inX + R.s * 7, B.floorY + 1.1, B.hole.at.z - 3]); }")
        time.sleep(.8)
        r = pg.evaluate(SMASH)
        check(r['n'] >= 3, f"smashing a body into a wall knocks blocks loose ({r['n']})", fails)
        check(r['blocked'] and r['through'], f"the wall keeps a body out until it's smashed, then it gets through ({r})", fails)
        time.sleep(.5); shot(pg, 'sets_building_smash')
        time.sleep(3.5)
        r = pg.evaluate(REST)
        check(r['moving'] == 0 and r['lo'] > r['floorY'] - .1 and r['hi'] < r['floorY'] + 3.4, f"within 4 s the blocks are at rest in the room, on its floor or heaped against its walls ({r})", fails)
        shot(pg, 'sets_building_rest')
        r = pg.evaluate(HOLE)
        check(r['inside'] and r['out'], f"with the hole open, a body gets out through it, and one at the back wall across from it stays in the room ({r})", fails)
        pg.evaluate("() => { const B = window.SETS.building; B.open(); window.VIEW([2, 7, B.hole.at.z + 16], [B.hole.at.x, B.hole.at.y, B.hole.at.z]); }")
        time.sleep(1); shot(pg, 'sets_building_hole')
    if want('sky'):
        pg.evaluate("() => { window.SETS.sky.show(1); window.VIEW([0, 175, window.SETS.Z0 + 60], [0, 130, window.SETS.Z0 - 120]); }")
        time.sleep(1.5); shot(pg, 'sets_sky')
        r = pg.evaluate("() => ({shown:window.SETS.sky.group.visible, city:window.SETS.sky.city.count})")
        check(r['shown'] and r['city'] > 300, f"the sky shows, the city below with it ({r})", fails)
        pg.evaluate("() => window.SETS.sky.show(0)")
    if want('crater'):
        r = pg.evaluate(RIM)
        check(r['n'] == 12 and r['worst'] < .01 and r['shown'], f"the crater opens, and 12 points round its rim lie on its edge ({r})", fails)
        pg.evaluate("() => window.VIEW([0, 9, window.SETS.Z0 + 14], [0, -2, window.SETS.Z0])"); time.sleep(1.5); shot(pg, 'sets_crater')
        pg.evaluate("() => window.SETS.crater.burst(window.SETS.crater.wall(new window.THREE.Vector3(1, 0, 0)))"); time.sleep(.5); shot(pg, 'sets_crater_burst')
    if want('lamps'):
        pg.evaluate("() => { const L = window.SETS.ST.lamps[2]; window._p0 = L.group.position.clone(); L.rip(new window.THREE.Vector3(1, 0, -1), 9); }")
        time.sleep(.4); mid = pg.evaluate("() => { const L = window.SETS.ST.lamps[2]; return [L.group.position.distanceTo(window._p0), L.group.position.y]; }")
        time.sleep(3); end = pg.evaluate("() => { const L = window.SETS.ST.lamps[2]; return [L.group.position.distanceTo(window._p0), L.group.position.y, L.torn.rest]; }")
        check(mid[0] > 1 and end[1] < .5 and end[2], f"a torn-out lamp flies ({mid[0]:.1f} m in 0.4 s) and comes down to rest ({end})", fails)
    fps = pg.evaluate("() => new Promise(res => { const f0 = window.FRAMES, t0 = performance.now(); setTimeout(() => res((window.FRAMES - f0) / ((performance.now() - t0) / 1000)), 3000); })")
    print(f'   fps {fps:.1f}')
    check(fps >= 45, f'45 fps or better with the sets ({fps:.1f})', fails)
    check(not errs, f'no errors {errs[:3]}', fails)
    b.close()
done(fails, 'sets')
