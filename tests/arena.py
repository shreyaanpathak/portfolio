"""You, in first person (main/events/fight/you.js, controls.js), with Smith standing in front of you (tests/arena.html),
driven by real key presses and clicks:
    no walking: the arrows move you nowhere (the game moves you); Q, E, F and Shift do nothing
    one key for each category, each move picked at random from its category: a left click is Snap, W Drive, A Turn,
    S Floor, D Lift; a right click and Space do nothing; the category keys on screen, a square each with its key and three
    words, the one used glowing
    Space, pressed and held, never takes you flying (the game moves you)
    your view rises and falls with a back flip; with reduced motion it stays level
    Escape pauses (the one line says how to carry on), a click carries on, and Escape twice gives up
    the view stays locked on his face: the mouse swept about doesn't move it (within 3 degrees)
    python tests/arena.py [move] [strikes] [glance] [fly] [flip] [pause] [lockon]"""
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
        # no walking: the arrows (the keys that used to walk you; W, A, S, D are the categories now) move you nowhere
        P = "() => { const p = window.ARENA.you.fighter.pos; return [p.x, p.z]; }"
        p0 = pg.evaluate(P)
        for k in ('ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'): pg.keyboard.down(k); time.sleep(.4); pg.keyboard.up(k)
        p1 = pg.evaluate(P); moved = ((p1[0] - p0[0]) ** 2 + (p1[1] - p0[1]) ** 2) ** .5
        check(moved < .05, f'no walking: the arrows held move you nowhere ({moved:.2f} m)', fails)
        # and the keys that are gone: Q and E (the dodge), F (grab), Shift (the guard)
        n0 = pg.evaluate("() => window.ARENA.events.length")
        for k in ('KeyQ', 'KeyE', 'KeyF'): pg.keyboard.press(k); time.sleep(.3)
        pg.keyboard.down('ShiftLeft'); time.sleep(.3); g = pg.evaluate("() => window.ARENA.you.fighter.guard"); pg.keyboard.up('ShiftLeft')
        ev = pg.evaluate("() => window.ARENA.events.slice(%d).filter(e => e.f === 'you' && e.type === 'start' && e.move !== 'stance').map(e => e.move)" % n0)
        check(not ev and not g, f'Q, E, F and Shift do nothing (moves started: {ev}, guard {g})', fails)
        check(not errs, f'move: no errors {errs[:2]}', fails); pg.close()
    if want('strikes'):
        pg, errs = arena(b)
        CATS = {'snap':['jab', 'cross', 'hook_l', 'hook_r', 'kick_body', 'knee'], 'drive':['palm', 'teep', 'kick_front', 'kick_side', 'kick_back'],
                'turn':['kick_round', 'kick_spin_heel', 'kick_jump_spin'], 'lift':['uppercut', 'kick_jump_front'],
                'floor':['sweep', 'kick_round_low', 'takedown', 'takedown_single', 'hip_throw', 'slam']}
        STYLE = {'snap':['wc_chain', 'crane_beak', 'tiger_rake', 'snake_strike', 'mantis_hooks', 'eagle_talon', 'drunk_cup', 'monkey_flurry'],
                 'drive':['wc_heelkick', 'tiger_double', 'dragon_palm', 'taichi_push', 'drunk_shoulder'],
                 'turn':['wc_lapsau', 'crane_wing', 'mantis_pull', 'eagle_twist', 'taichi_whip', 'drunk_backfist', 'monkey_hop'],
                 'lift':['crane_kick', 'dragon_rise', 'drunk_fallkick', 'monkey_knee'], 'floor':['tiger_pounce', 'snake_sweep', 'dragon_tail', 'eagle_lock', 'taichi_throw', 'monkey_roll']}
        CATS = {c: [m for n in CATS[c] + STYLE[c] for m in (n, n + '_m')] for c in CATS}   # (the styles' own too, and every mirror: styles.js)
        started = lambda: pg.evaluate("() => window.ARENA.events.filter(e => e.type === 'start' && e.f === 'you').map(e => e.move.replace(/_m$/, ''))")
        def did(fn, key=None):
            pg.evaluate("() => { const A = window.ARENA; A.him.pos.set(A.you.fighter.pos.x, 0, A.you.fighter.pos.z - 1.4); A.him.vel.set(0, 0, 0); }")
            n0 = len(started()); fn(); time.sleep(.12)
            glow = pg.evaluate(f"() => {{ const k = document.querySelector('.fx-key.on'); return k ? k.dataset.cat : null; }}")
            time.sleep(2.6); m = started()[n0:]; return (m[0] if m else None), glow
        click = lambda button='left': (pg.mouse.down(button=button), time.sleep(.03), pg.mouse.up(button=button))
        got = {'snap':did(click), 'right':did(lambda: click('right')), 'drive':did(lambda: pg.keyboard.press('KeyW')), 'turn':did(lambda: pg.keyboard.press('KeyA')),
               'lift':did(lambda: pg.keyboard.press('KeyD')), 'floor':did(lambda: pg.keyboard.press('KeyS')), 'space':did(lambda: pg.keyboard.press('Space'))}
        ok = all(got[c][0] in CATS[c] and got[c][1] == c for c in CATS) and got['right'][0] is None and got['space'][0] in (None, 'stance') and got['space'][1] is None   # (stance: the Floor before it settling)
        shot(pg, 'arena_kick')
        check(ok, f'a left click is Snap, W Drive, A Turn, S Floor, D Lift (each a move of its category, its key glowing); a right click and Space nothing ({got})', fails)
        keys = pg.evaluate("() => [...document.querySelectorAll('.fx-keys .fx-key:not(.fx-taunt)')].map(k => [k.dataset.cat, k.querySelector('b').textContent, k.querySelector('span').textContent])")
        want_keys = [['snap', 'Click', 'quick chained strikes'], ['drive', 'W', 'knocks him back'], ['turn', 'A', 'spins him away'],
                     ['floor', 'S', 'puts him down'], ['lift', 'D', 'launches him up']]
        check(keys == want_keys, f'the category keys on screen, each with its key and three words ({keys})', fails)
        check(not errs, f'strikes: no errors {errs[:2]}', fails); pg.close()
    if want('glance'):
        # a kick or a low move from your eyes: at the blow, the striking foot is in your view (your eyes glance down to
        # it); a moment after, the view is back on his face; and through a jump kick, his face never leaves the view
        pg, errs = arena(b); got = {}
        for mv in ('kick_front', 'kick_side', 'kick_back', 'kick_round', 'kick_spin_heel', 'kick_jump_spin', 'kick_jump_front', 'kick_body', 'kick_round_low', 'kick_axe', 'sweep', 'knee', 'teep'):
            r = pg.evaluate("""async (mv) => { const A = window.ARENA, f = A.you.fighter, d = A.moves.def(mv), h = d.hits.reduce((a, x) => (x.reach ?? 0) > (a.reach ?? 0) ? x : a, d.hits[0]), foot = {fL:'foot_l', fR:'foot_r', hL:'hand_l', hR:'hand_r', kL:'calf_l', kR:'calf_r', eL:'lowerarm_l', eR:'lowerarm_r'}[h.limb];
              A.him.pos.set(f.pos.x, 0, f.pos.z - 1.4); A.combat.start(f, mv); let best = 9, frames = 0, face = 0;
              while (f.move && f.move.name === mv && f.t < h.t1 + .05){ await new Promise(r => requestAnimationFrame(r)); frames++;
                const hp = A.him.body.headPos(new A.THREE.Vector3()).project(A.cam); if (hp.z < 1 && Math.abs(hp.x) <= .95 && Math.abs(hp.y) <= .95) face++;
                if (f.t >= h.t0 - .05){ const p = A.you.body.bones[foot].getWorldPosition(new A.THREE.Vector3()).project(A.cam); if (p.z < 1) best = Math.min(best, Math.max(Math.abs(p.x), Math.abs(p.y))); } }
              return [+best.toFixed(2), +(face / Math.max(1, frames)).toFixed(2)]; }""", mv)
            pg.wait_for_timeout(1800); off = pg.evaluate(OFF); got[mv] = (r[0], off, r[1])
        shot(pg, 'arena_glance')
        check(all(v[0] <= .95 for v in got.values()), f"a kick or a low move: at the blow the striking foot is in your view ({got})", fails)
        check(all(v[1] < 3 for v in got.values()), f"and a moment after, your view is back on his face (degrees off: {[v[1] for v in got.values()]})", fails)
        check(all(got[m][2] >= .9 for m in ('kick_jump_front', 'kick_jump_spin')), f"through your jump kicks your own leg never takes his face out of your view (share of frames he's in view: {[(m, got[m][2]) for m in ('kick_jump_front', 'kick_jump_spin')]})", fails)
        check(not errs, f'glance: no errors {errs[:2]}', fails); pg.close()
    if want('fly'):
        pg, errs = arena(b)
        # Space (for the set pieces' jumps only), pressed, then held, never takes you flying (no flying of your own)
        pg.keyboard.press('Space'); time.sleep(.25); pg.keyboard.down('Space'); time.sleep(.8); pg.keyboard.up('Space'); time.sleep(1.5)
        s1 = pg.evaluate(ST); shot(pg, 'arena_fly')
        check(not s1['flying'] and s1['y'] < .3, f"Space, pressed and held, never takes you flying ({s1['flying']}, {s1['y']:.2f} m up)", fails)
        check(not errs, f'fly: no errors {errs[:2]}', fails); pg.close()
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
