/* THE FIGHT, the duel: one on one (the crowd fights as it always has), your side of it. The words are the fight's
   lexicon's (docs/fight-lexicon.md).
   - His ordinary blows: the auto block takes them for you, but every DUEL.every'th lands (one in three), unless you've
     landed DUEL.reset of yours (two) since his last attack began: then the count starts over.
   - Snaps (your click): light (you.snapDamage). After DUEL.openSnaps of them (1 or 2, at random) your click is the Open
     strike (combat.js), and landed, it gives an Open plate: a gold plate on him, any key, at random.
   - A gold plate (him.exposed): its key, pressed while it shows (DUEL.openFor), takes it: whatever you're doing is cut
     short and its strong move thrown at once (always landing: combat.js). Then, half the time (DUEL.follow), a chain
     plate: the key strong on the state you've put him in. While a plate shows, the wrong W, A, S or D, and he punishes
     you; one Snap is forgiven, two in a row, and he punishes you.
   - Plain moves (W, A, S, D with no plate up, outside the combo and a counter): you.plain makes them slower and
     harder-hitting (combat.js). Smith takes half the damage he would (him.armor): double health.
   - His flashy moves (his long, telegraphed ones): the counter plate. The plate that answers it (COUNTER) shows on him
     dimmed, with a circle closing in on it; as the circle touches it, it lights. Pressed then: the counter (his move
     stopped, you block, and its strong move lands). Too early or the wrong key: nothing of yours thrown, and his move
     comes on, unstoppable and unblockable (ai.plan.forced); too late, or no press: it lands as it would.
   - Bullet time (film.js, when your focus is full): its combo, DUEL.combo keys of W, A, S, D and Click, each one's move
     landing in turn, the last sending him stumbling back. A pause does nothing; a wrong key ends it.
     createDuel({you, him, combat, ai, hud, moves, rand, onTaken, now}) -> {on, hear(type, e), press(action) -> taken,
       update(), opening, counter, combo, taking, startCombo(), stopCombo(), comboOver}
       taking: a plate's key pressed, its blow on the way.
       onTaken(opening): a plate of his taken (its key landed strong), as it closes. now(): real seconds (the film's
       clock: paused when the film is). press: true if the press was taken by the duel (no move of its own). opening:
       the plate showing, or null. counter: the counter plate, {cat, bone, k: 0..1 the circle closing, lit}, or null.
       combo: you're in bullet time's combo. comboOver: its combo has ended (finished or broken), once. */
import {AS_STATE, STATE_CAT, boneFor} from './openings.js';

export const DUEL = {every:3, reset:2, openSnaps:[1, 2], follow:.5, openFor:.8, takeFor:1.5, combo:[3, 4], snapsAllowed:1,   // (takeFor: s a plate's blow has to land once its key's pressed)

  // the counter plate's circle: from its start (his flashy move told) it touches the plate after COUNTER.touch of the
  // telegraph's real seconds (telegraph.js's TELL.real), and the plate stays lit, to be pressed, till COUNTER.late of them
  counter:{touch:.72, late:.97, real:3}};
// your plain moves, one on one: their pace (a share of their own) and their damage (times their own); Snaps' damage
const PLAIN = {speed:1 / 1.5, damage:2}, SNAP_DAMAGE = .25, ARMOR = 2;
const KEY_OF = {punch:'Click', drive:'W', turn:'A', floor:'S', lift:'D'}, COMBO_KEYS = Object.values(KEY_OF);
const CATS = Object.keys(AS_STATE);
// the plate that answers each of his flashy moves (by its own name; else by its blow's height): a high or spinning kick,
// sweep his standing leg (Floor); a jumping kick, a sweep or a low kick, meet him in the air (Lift); a heavy punch, turn
// him past you (Turn); a throw, a grab, a push, drive him off (Drive)
const COUNTER = {kick_spin_heel:'floor', kick_axe:'floor', kick_jump_spin:'lift', kick_jump_front:'lift', sweep:'lift',
  kick_round_low:'lift', heavy_hit:'turn', takedown:'drive', takedown_single:'drive', hip_throw:'drive', slam:'drive', grab:'drive'};
const BY_HEIGHT = {high:'floor', low:'lift'};

export function createDuel({you, him, combat, ai, hud, moves, rand = Math.random, onTaken = () => {}, now = () => performance.now() / 1000}){
  let on = false, landed = 0, combo = null, counter = null, comboOver = false, plateSnaps = 0, blockAt = 0;
  const A = () => you.autoBlock, def = n => moves.def(n), base = n => String(n || '').replace(/_m$/, '');
  const pick = list => list[Math.floor(rand() * list.length)];
  // a plate of his: its category, where it shows on him, its clock
  function open(cat){ const t = combat.clock.t; him.exposed = {cat, bone:boneFor(cat, rand), from:t, until:t + DUEL.openFor}; plateSnaps = 0; }
  function close(){ him.exposed = null; plateSnaps = 0; }
  // the plate showing: in its time, or being taken (its key pressed: it stays, wherever it was, till that blow lands)
  const shown = () => him.exposed && (him.exposed.taking || combat.clock.t < him.exposed.until) ? him.exposed : null;
  // the combo's next move, once the one before it has landed its blow (or has none): whatever you were in the middle
  // of is cut short and it's thrown
  function swinging(){ const m = you.move, d = m && combo.playing === m.name && def(m.name), h = d && d.hits && d.hits[0]; return !!(h && you.t < h.t1); }
  function playNext(){
    if (!combo || !combo.queue.length || swinging()) return;
    const a = combo.queue.shift(); combat.cut(you); combat.act(you, a); combo.playing = you.move && you.move.name;
  }
  // the combo over: 'failed' (a wrong key: it shakes red), 'done' (its last landed: its pop already shown), or quietly
  function comboEnd(how){ if (!combo) return; if (how === 'failed') hud.combo(combo.keys, combo.i, 'failed'); else if (!how) hud.combo(null); combo = null; comboOver = true; you.plainOff = false; }
  // his flashy move told: its counter plate, the answer to it, the circle starting to close
  function counterFor(e){
    const n = base(e.move), d = def(n), h = d && d.hits && d.hits[0];
    return COUNTER[n] || BY_HEIGHT[e.height || (h && h.height)] || 'drive';
  }
  // the counter: his move stopped, you block it, and its strong move (the plate he's shown, taken) lands
  function counterHit(cat){
    const due = him.due, d = due && def(due.move), h = d && d.hits && d.hits[0];
    ai.interrupt(); combat.cut(him); combat.start(him, 'stagger');
    combat.cut(you); you.stun = 0; const blk = A() && d && h ? A().pick(d, h) : null; if (blk && def(blk)) combat.start(you, blk);
    open(cat); blockAt = now() + .18; counter = {...counter, done:true, cat};
  }
  return {
    get opening(){ return on && !combo && !counter ? shown() : null; },
    get counter(){ if (!on || !counter || counter.done) return null; const c = DUEL.counter, k = Math.min(1, (now() - counter.t0) / (c.touch * c.real));
      return {cat:counter.cat, bone:counter.bone, k, lit:k >= 1}; },
    get on(){ return on; },
    set on(v){
      v = !!v; if (v === on) return; on = v; him.openingsOnly = on;
      const a = A(); if (a) a.every = on ? DUEL.every : 0;
      you.openSnaps = on ? DUEL.openSnaps : null; you.openAt = null;   // (the Open sooner, one on one: combat.js)
      you.plain = on ? PLAIN : null; you.snapDamage = on ? SNAP_DAMAGE : null; him.armor = on ? ARMOR : 1;   // (combat.js)
      if (!on){ close(); comboEnd(null); hud.combo(null); counter = null; }
    },
    hear(type, e){
      if (!on) return;
      const mine = e.from === you.id && e.to === him.id;
      // his attack beginning: the count of yours landed starts again
      if (type === 'start' && e.f === him.id){ const d = def(e.move); if (d && d.hits && d.hits.length) landed = 0; }
      // yours landing (or met by his guard): two of them since his last attack, and the one-in-three starts over
      if ((type === 'hit' || type === 'block') && mine){ if (++landed >= DUEL.reset && A()) A().count = 0; }
      // a plate taken (strong: him into its state): the next, half the time (the chain plate)
      if (type === 'state' && e.f === him.id && e.from === you.id && e.name !== 'open'){ if (him.exposed) onTaken(him.exposed); close(); const next = STATE_CAT[e.name]; if (next && !combo && !counter && rand() < DUEL.follow) open(next); }
      // your Open strike landed: an Open plate, any key
      if (type === 'open' && e.from === you.id && e.to === him.id && !combo && !counter) open(pick(CATS));
      // his flashy move told: the counter plate (not in bullet time's combo: there it just comes)
      if (type === 'tell' && e.f === him.id && e.long && !combo){ close(); counter = {cat:counterFor(e), t0:now(), move:e.move}; counter.bone = boneFor(counter.cat, rand); }
      // the combo's last move landing: he staggers back, and it's over
      if (type === 'hit' && mine && combo && combo.finishing && !combo.queue.length){ comboEnd('done'); combat.start(him, 'stagger_back'); }
    },
    press(action){
      if (!on) return false;
      // bullet time's combo: each key its move, in turn; a wrong one ends it
      if (combo && !combo.finishing){
        const k = KEY_OF[action]; if (!k) return false;
        if (k !== combo.keys[combo.i]){ comboEnd('failed'); return true; }
        if (++combo.i >= combo.keys.length){ combo.finishing = true; hud.combo(combo.keys, combo.i, 'done'); }
        else hud.combo(combo.keys, combo.i);
        combo.queue.push(action); playNext(); return true;   // (the duel plays it: at once, or as your last one lands)
      }
      if (combo) return false;
      // the counter plate: lit, its key counters; anything sooner, later or else, and his move comes on
      if (counter && !counter.done){
        if (!KEY_OF[action]) return false;
        const c = DUEL.counter, t = now() - counter.t0, lit = t >= c.touch * c.real && t <= c.late * c.real;
        if (lit && action === counter.cat){ counterHit(counter.cat); return true; }
        counter = null; if (ai.plan) ai.plan.forced = true; return true;   // (missed: the key's swallowed, and his move comes on, unstoppable: smith-ai.js)
      }
      const x = shown(); if (!x) return false;
      // a plate: its key takes it, at once, whatever you're in (a blow of yours, or reeling from his)
      if (x.taking) return false;   // (being taken: nothing else pressed counts against it)
      if (action === x.cat && you.down <= 0 && you.thrown <= 0){ x.taking = true; x.takeBy = combat.clock.t + DUEL.takeFor; combat.cut(you); you.stun = 0; return false; }
      if (AS_STATE[action]){ close(); ai.punish('plate'); return false; }   // (the wrong one: he punishes it)
      if (action === 'punch' && ++plateSnaps > DUEL.snapsAllowed){ close(); ai.punish('snaps'); }   // (two Snaps in a row with it up: he punishes it)
      return false;
    },
    get combo(){ return !!(on && combo); },
    get taking(){ return !!(on && him.exposed && him.exposed.taking); },   // (a plate's key pressed, its blow on the way: film.js marks it gold)
    // bullet time's combo begun (film.js, your focus full): its keys
    startCombo(){
      if (!on) return false; close(); counter = null; comboOver = false; you.plainOff = true;
      const n = DUEL.combo[0] + Math.floor(rand() * (DUEL.combo[1] - DUEL.combo[0] + 1));
      combo = {keys:Array.from({length:n}, () => pick(COMBO_KEYS)), i:0, finishing:false, queue:[], playing:null}; hud.combo(combo.keys, 0); return true;
    },
    get comboOver(){ const o = comboOver; comboOver = false; return o; },
    stopCombo(){ comboEnd(null); },   // (bullet time over before the combo is: it goes)
    update(){
      if (!on) return;
      if (combo) playNext();
      if (him.exposed && him.exposed.taking && combat.clock.t > him.exposed.takeBy) close();   // (its blow never landed)
      if (counter && counter.done && now() >= blockAt){ const cat = counter.cat; counter = null; combat.act(you, cat); }   // (the block, then its strong move)
      else if (counter && !counter.done && (now() - counter.t0 > DUEL.counter.late * DUEL.counter.real || !him.tell && !him.due)) counter = null;   // (too late, or his move's gone)
    },
  };
}
