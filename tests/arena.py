"""You, in first person (main/events/fight/you.js, controls.js), with Smith standing in front of you (tests/arena.html),
driven by real key presses and clicks:
    W takes you toward him, and A circles you to the left
    a left click is a jab; a right click a front kick; W and a right click, a jump kick
    Space, and Space again in the air: you fly; W then flies where you look
    Shift held, then his jab: a block
    your view rises and falls with a back flip; with reduced motion it stays level
    Escape pauses (the one line says how to carry on), a click carries on, and Escape twice gives up
    the view stays locked on his face: the mouse swept about doesn't move it (within 3 degrees)
    python tests/arena.py [move] [strikes] [fly] [guard] [flip] [pause] [lockon]"""
import sys, time
from playwright.sync_api import sync_playwright
from pw import check, done, shot, chrome, tab, GPU, BASE

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
fails = []


KICK = r"""async () => {
  const A = window.ARENA, T = A.THREE, cam = A.cam, frame = () => new Promise(r => requestAnimationFrame(r));
  A.him.pos.set(A.you.fighter.pos.x, 0, A.you.fighter.pos.z - .85);
  for (let i = 0; i < 30; i++) await frame();
  const f0 = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), r0 = new T.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
  A.events.length = 0; A.combat.act(A.him, 'move:cross');
  let hitAt = null, peak = 0, peakAt = 0, right = 0, back = 99; const t0 = performance.now();
  while (performance.now() - t0 < 1600){ await frame();
    const f = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), ang = f.angleTo(f0) * 180 / Math.PI;
    if (!hitAt && A.events.some(e => e.type === 'hit' && e.to === 'you')) hitAt = performance.now();
    if (!hitAt) continue;
    const t = (performance.now() - hitAt) / 1000;
    if (ang > peak){ peak = ang; peakAt = t; right = f.clone().sub(f0).dot(r0); }
    if (t >= .5 && t <= .65) back = Math.min(back, A.you.knocked); }
  return {hit:!!hitAt, peak:+peak.toFixed(2), peakAt:+peakAt.toFixed(3), right:+right.toFixed(3), back:+back.toFixed(2)};
}"""


def arena(b, q=''):
    pg, errs = tab(b, 'Failed to load', w=1440)
    pg.goto(BASE + '/tests/arena.html' + q, wait_until='load'); pg.wait_for_function('() => window.READY && window.FRAMES > 20', timeout=120000)
    pg.mouse.move(720, 450); time.sleep(.3)
    return pg, errs


ST = "() => { const A = window.ARENA, f = A.you.fighter; return {x:f.pos.x, y:f.pos.y, z:f.pos.z, move:f.move && f.move.name, flying:f.flying, cy:A.cam.position.y, d:Math.hypot(f.pos.x - A.him.pos.x, f.pos.z - A.him.pos.z)}; }"
# how far (degrees) the middle of the view is from his face
OFF = """() => { const A = window.ARENA, T = A.THREE, c = A.cam, h = A.him.body.headPos(new T.Vector3()), f = new T.Vector3(0, 0, -1).applyQuaternion(c.quaternion), to = h.sub(c.position).normalize();
  return +(Math.acos(Math.min(1, f.dot(to))) * 180 / Math.PI).toFixed(1); }"""
with sync_playwright() as p:
    b = chrome(p, GPU)
    if want('lockon'):
        pg, errs = arena(b)
        worst = 0
        for x, y in ((100, 100), (1300, 800), (200, 700), (1250, 120), (720, 450)):
            pg.mouse.move(x, y, steps=10); time.sleep(.25); worst = max(worst, pg.evaluate(OFF))
        check(worst < 3, f"the mouse swept about: the view stays on his face (at most {worst} degrees off)", fails)
        check(not errs, f'lockon: no errors {errs[:2]}', fails); pg.close()
    if want('move'):
        pg, errs = arena(b)
        s0 = pg.evaluate(ST); pg.keyboard.down('KeyW'); time.sleep(.5); pg.keyboard.up('KeyW'); s1 = pg.evaluate(ST)
        check(s1['d'] < s0['d'] - .6, f"W takes you toward him ({s0['d']:.2f} -> {s1['d']:.2f} m)", fails)
        # A, then D: to your left, then your right, as you face him (facing +z your right is -x), measured as how far you went
        RT = "() => { const y = window.ARENA.you.yaw, p = window.ARENA.you.fighter.pos; return [p.x, p.z, -Math.cos(y), Math.sin(y)]; }"
        side = lambda a, b: (b[0] - a[0]) * a[2] + (b[1] - a[1]) * a[3]
        p0 = pg.evaluate(RT); pg.keyboard.down('KeyA'); time.sleep(.5); pg.keyboard.up('KeyA'); p1 = pg.evaluate(RT)
        pg.keyboard.down('KeyD'); time.sleep(.5); pg.keyboard.up('KeyD'); p2 = pg.evaluate(RT)
        check(side(p0, p1) < -.6, f'A takes you to your left ({side(p0, p1):.2f} m along your right)', fails)
        check(side(p1, p2) > .6, f'D takes you to your right ({side(p1, p2):.2f} m along your right)', fails)
        check(not errs, f'move: no errors {errs[:2]}', fails); pg.close()
    if want('strikes'):
        pg, errs = arena(b)
        started = lambda: pg.evaluate("() => window.ARENA.events.filter(e => e.type === 'start' && e.f === 'you').map(e => e.move)")
        n0 = len(started()); pg.mouse.down(); time.sleep(.03); pg.mouse.up(); time.sleep(1); m1 = started()[n0]
        n0 = len(started()); pg.mouse.down(button='right'); time.sleep(.03); pg.mouse.up(button='right'); time.sleep(2.2); m2 = started()[n0]
        n0 = len(started()); pg.keyboard.down('KeyW'); pg.mouse.down(button='right'); time.sleep(.03); pg.mouse.up(button='right'); pg.keyboard.up('KeyW'); m3 = started()[n0]
        time.sleep(2.2); n0 = len(started()); pg.keyboard.down('KeyC'); pg.mouse.down(button='right'); time.sleep(.03); pg.mouse.up(button='right'); pg.keyboard.up('KeyC'); m4 = started()[n0]
        time.sleep(.25); shot(pg, 'arena_kick')
        check(m1 == 'jab' and m2 in ('teep', 'kick_side') and m3 in ('teep', 'kick_side') and m4 in ('uppercut', 'kick_jump_front'),
              f'a left click jabs; a right click drives (on its own, and with W); with C it lifts ({m1}, {m2}, {m3}, {m4})', fails)
        check(not errs, f'strikes: no errors {errs[:2]}', fails); pg.close()
    if want('fly'):
        pg, errs = arena(b)
        pg.keyboard.press('Space'); time.sleep(.25); pg.keyboard.down('Space'); time.sleep(.5); pg.keyboard.up('Space')
        s1 = pg.evaluate(ST)
        pg.evaluate("() => { window.ARENA.you.lock(null); window.ARENA.you.pitch = .6; }")
        pg.keyboard.down('KeyW'); time.sleep(.8); pg.keyboard.up('KeyW'); s2 = pg.evaluate(ST); shot(pg, 'arena_fly')
        check(s1['flying'], f"Space, and Space held in the air: you fly ({s1['flying']}, {s1['y']:.2f} m up)", fails)
        check(s2['y'] > s1['y'] + 1.5, f"W flies where you look: looking up, you climb ({s1['y']:.2f} -> {s2['y']:.2f} m)", fails)
        check(not errs, f'fly: no errors {errs[:2]}', fails); pg.close()
    if want('guard'):
        pg, errs = arena(b)
        pg.keyboard.down('ShiftLeft'); time.sleep(.4)
        pg.evaluate("() => { const A = window.ARENA; A.him.pos.set(A.you.fighter.pos.x, 0, A.you.fighter.pos.z - .85); A.combat.act(A.him, 'move:jab'); }")
        time.sleep(.6); pg.keyboard.up('ShiftLeft'); shot(pg, 'arena_guard')
        ev = pg.evaluate("() => window.ARENA.events.filter(e => ['block', 'hit', 'parry'].includes(e.type)).map(e => e.type)")
        check('block' in ev and 'hit' not in ev, f'Shift held, then his jab: a block ({ev})', fails)
        check(not errs, f'guard: no errors {errs[:2]}', fails); pg.close()
    if want('view'):
        pg, errs = arena(b); time.sleep(1)
        # standing, facing him: the horizon is level, and almost nothing of your own body is in front of your eyes
        r = pg.evaluate("""() => { const A = window.ARENA, T = A.THREE, cam = A.cam; cam.updateMatrixWorld(true);
          const up = new T.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), fw = new T.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), rt = new T.Vector3(1, 0, 0).applyQuaternion(cam.quaternion);
          const roll = Math.asin(Math.max(-1, Math.min(1, rt.y)));
          const rc = new T.Raycaster(); rc.layers.enableAll(); const mine = A.you.body.meshes().filter(m => m.layers.mask !== 4); let hit = 0, n = 0;
          for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++){ rc.setFromCamera(new T.Vector2(i / 4.5, j / 4.5), cam); n++; const h = rc.intersectObjects(mine, false); if (h.length && h[0].distance < .6) hit++; }
          const sp = A.him.body.headPos(new T.Vector3()).project(cam);
          return {roll, pitchUp:up.y, fwY:fw.y, own:hit / n, him:[sp.x, sp.y, sp.z]}; }""")
        hx, hy, hz = r['him']
        check(abs(hx) < .3 and abs(hy) < .5 and hz < 1, f"standing, facing him: his head is in the middle of your view (at {hx:.2f}, {hy:.2f}, depth {hz:.2f})", fails)
        check(abs(r['roll']) < .05, f"standing, your view is level (roll {r['roll']:.3f} rad)", fails)
        check(r['own'] < .12, f"standing, your own body fills little of the view ({r['own'] * 100:.0f}% of rays hit you within .6 m)", fails)
        shot(pg, 'arena_view')
        check(not errs, f'view: no errors {errs[:2]}', fails); pg.close()
    if want('kick'):
        # his cross (his right hand) lands on your left: your view snaps right, at least 6 degrees, at once, and settles
        pg, errs = arena(b, '?autoblock=0')
        r = pg.evaluate(KICK)
        check(r['hit'] and r['peak'] >= 6 and r['peakAt'] <= .12 and r['right'] > 0, f"a blow on your left snaps your view right, 6 degrees or more, within 0.1 s ({r})", fails)
        check(r['hit'] and r['back'] <= .5, f"and it settles back within half a second ({r})", fails)
        check(not errs, f'kick: no errors {errs[:2]}', fails); pg.close()
    if want('flip'):
        for q in ('', '?reduce=1'):
            pg, errs = arena(b, q)
            r = pg.evaluate("""() => new Promise(res => { const A = window.ARENA; A.you.lock(null); const y0 = A.cam.position.y, q0 = A.cam.quaternion.clone(); let hi = y0, turn = 0;
              A.combat.act(A.you.fighter, 'move:back_flip'); const t0 = performance.now();
              (function f(){ hi = Math.max(hi, A.cam.position.y); turn = Math.max(turn, A.cam.quaternion.angleTo(q0)); if (performance.now() - t0 < 1100) requestAnimationFrame(f); else res({y0, hi, turn}); })(); })""")
            if q:
                check(r['turn'] < .05, f"with reduced motion the view stays level through a back flip (turned {r['turn']:.3f} rad)", fails)
            else:
                check(r['hi'] > r['y0'] + .3 and r['turn'] > .5, f"your view rises with a back flip and turns with it ({r['y0']:.2f} -> {r['hi']:.2f} m, {r['turn']:.2f} rad)", fails)
            check(not errs, f'flip{q}: no errors {errs[:2]}', fails); pg.close()
    if want('pause'):
        pg, errs = arena(b)
        pg.keyboard.press('Escape'); time.sleep(.2)
        r1 = pg.evaluate("() => ({paused:window.ARENA.controls.paused, line:document.querySelector('.fx-pause span').textContent, shown:getComputedStyle(document.querySelector('.fx-pause')).display})")
        shot(pg, 'arena_pause')
        pg.mouse.click(720, 450); time.sleep(.2); r2 = pg.evaluate("() => window.ARENA.controls.paused")
        pg.keyboard.press('Escape'); time.sleep(.1); pg.keyboard.press('Escape'); time.sleep(.1)
        ab = pg.evaluate("() => window.ARENA.events.some(e => e.type === 'input' && e.a === 'abort')")
        check(r1['paused'] and r1['shown'] == 'grid' and r1['line'] == 'Click to keep fighting.', f"Escape pauses, and the one line says how to carry on ({r1})", fails)
        check(not r2, 'a click carries on', fails)
        check(ab, 'Escape twice gives up', fails)
        check(not errs, f'pause: no errors {errs[:2]}', fails); pg.close()
    b.close()
done(fails, 'arena')
