"""The brawl (tests/brawl.html: you, the crowd, brawl.js bringing Smiths out of it):
    lying: Smiths step out of the crowd as full bodies; beaten, each becomes a lying copy where he fell and his body
    is free for the next; never more than six full bodies at once
    aim: two Smiths, one near, one further: your view locks on the nearer, and your punch goes to him; when the further
    one comes at you, the lock goes to him (and your next punch with it)
    over: the brawl's view, behind and above you, looking where you look
    gait: a Smith walking toward you walks (his feet stepping at his pace), not a fighting shuffle slid along the road
    python tests/brawl.py [lying] [aim] [over] [gait]"""
import sys, time
from playwright.sync_api import sync_playwright
from pw import check, done, shot, chrome, tab, GPU, BASE

ONLY = sys.argv[1:]
want = lambda k: not ONLY or k in ONLY
fails = []

# the step each speed over the ground shows (him.js's gaitFor): forward 2.6 m/s (the brawl's walk) and 2.4 (his own),
# a slow shuffle in, a jog, a run, backing off, circling, standing
GAIT = r"""async () => { const {gaitFor} = await import('/main/events/fight/him.js');
  const f = (vz, vx = 0) => gaitFor({move:{name:'stance'}, flying:false, yaw:0, vel:{x:vx, y:0, z:vz, length(){ return Math.hypot(vx, vz); }}});
  return {brawl:f(2.6), his:f(2.4), shuffle:f(1), jog:f(4), run:f(8), back:f(-1.6), circle:f(0, -1.1), still:f(.2)}; }"""

# four step out; then, five times, one is beaten (finished) and another steps out; where each fell, and how many
# full bodies there were at most
LYING = r"""async () => {
  const B = window.BRAWL, wait = ms => new Promise(r => setTimeout(r, ms)), most = {bodies:0};
  const watch = setInterval(() => { most.bodies = Math.max(most.bodies, B.brawl.bodies); }, 50);
  B.brawl.enter(4, B.you.fighter.pos); await wait(800);
  const fell = [];
  for (let i = 0; i < 5; i++){
    const f = B.brawl.fighters.find(f => !f.out); if (!f) break;
    B.combat.finish(f); await wait(2200); fell.push([f.pos.x, f.pos.z]);
    B.brawl.enter(1, B.you.fighter.pos); await wait(400);
  }
  await wait(600); clearInterval(watch);
  const lying = B.crowd.lying.map(s => [s.x, s.z]);
  const off = fell.map(([x, z]) => Math.min(...lying.map(([a, b]) => Math.hypot(a - x, b - z))));
  return {lying:lying.length, off:off.map(v => +v.toFixed(2)), most:most.bodies, now:B.brawl.bodies, fighting:B.brawl.fighters.filter(f => !f.out).length};
}"""

# two step out; one 1.1 m off to your left-front, one 2.3 m ahead: the lock, and your punch; then the further one comes
# at you (a jab from out of reach), and the lock and your punch go to him
AIM = r"""async () => {
  const B = window.BRAWL, y = B.you, wait = ms => new Promise(r => setTimeout(r, ms));
  const [a, b] = B.brawl.enter(2, y.fighter.pos); const p = y.fighter.pos.clone();
  const put = (f, x, z) => { f.pos.set(p.x + x, 0, p.z + z); f.vel.set(0, 0, 0); f.yaw = Math.atan2(p.x - f.pos.x, p.z - f.pos.z); };
  const hitsOn = () => B.events.filter(e => e.type === 'hit' || e.type === 'block').map(e => e.to);
  const out = {};
  put(a, .95, -.55); put(b, 0, -2.3); y.fighter.pos.copy(p); await wait(500);
  B.events.length = 0; B.combat.act(y.fighter, 'punch'); await wait(1600);   // (a Snap at random: the body kick lands later than a jab)
  out.near = {target:y.fighter.target && y.fighter.target.id, hit:hitsOn(), want:a.id};
  put(a, .95, -.55); put(b, 0, -2.3); y.fighter.pos.copy(p); await wait(300);
  B.combat.act(b, 'move:jab'); await wait(120); const lockedOn = y.fighter.target && y.fighter.target.id;
  B.events.length = 0; B.combat.act(y.fighter, 'punch'); await wait(1600);   // (a Snap at random: the body kick lands later than a jab)
  out.far = {target:lockedOn, hit:hitsOn().filter(id => id !== y.fighter.id), want:b.id};
  return out; }"""

with sync_playwright() as p:
    b = chrome(p, GPU)
    pg, errs = tab(b, 'Failed to load', w=1280, h=800)
    pg.goto(BASE + '/tests/brawl.html?view=over', wait_until='load')
    pg.wait_for_function('() => window.READY && window.FRAMES > 20', timeout=120000)
    if want('lying'):
        r = pg.evaluate(LYING)
        shot(pg, 'brawl_lying')
        check(r['lying'] == 5 and all(o < .35 for o in r['off']), f"five beaten: five lying copies, each where he fell ({r['lying']}, {r['off']})", fails)
        check(r['most'] <= 6 and r['fighting'] == 4, f"never more than six full bodies; four still fighting ({r['most']}, {r['fighting']})", fails)
    if want('aim'):
        r = pg.evaluate(AIM)
        ok = all(v['target'] == v['want'] and v['hit'] and all(h == v['want'] for h in v['hit']) for v in r.values())
        check(ok, f"locked on the nearer, your punch goes to him; the further one comes at you: the lock and your punch go to him ({r})", fails)
    if want('over'):
        r = pg.evaluate("""() => { const B = window.BRAWL, y = B.you, c = B.ST.camera, e = y.eye(new B.THREE.Vector3()), fw = [Math.sin(y.yaw), Math.cos(y.yaw)];
          return {behind:+((c.position.x - e.x) * fw[0] + (c.position.z - e.z) * fw[1]).toFixed(2), above:+(c.position.y - e.y).toFixed(2), mode:y.mode}; }""")
        shot(pg, 'brawl_over')
        check(r['mode'] == 'over' and r['behind'] < -2 and r['above'] > .5, f"the brawl's view: behind you and above ({r})", fails)
    if want('gait'):
        r = pg.evaluate(GAIT)
        want_g = {'brawl':'walk', 'his':'walk', 'shuffle':'step_f', 'jog':'jog', 'run':'run', 'back':'step_b', 'circle':'step_r', 'still':None}
        check(r == want_g, f"a Smith walking toward you walks (not a shuffle slid along), and each other speed its own step ({r})", fails)
    check(not errs, f'no errors {errs[:2]}', fails)
    b.close()
done(fails, 'brawl')
