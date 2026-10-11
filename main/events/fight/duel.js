/* THE FIGHT, the duel (one on one; the crowd fights as it always has): your side of it.
   His blows: blocked for you, but every DUEL.every'th lands (one in five) — unless you've landed DUEL.reset of yours
   (two) since his last attack began: then the count starts over, so pressing him well you take nothing.
   Your click, between his attacks, is a Snap; after DUEL.openSnaps of them (0 to 2, at random), your click is the
   Open strike (combat.js: a heavy blow that breaks his guard). Landed, it opens him: the gold W (Drive) opening on
   him at once, for DUEL.openFor seconds like the rest. A Snap instead, while it's up, and he punishes it: a blow of his
   that isn't a Snap, unblockable. After every DUEL.openEvery'th attack of his (every second), the moment its blow is
   spent, he's open too (never while his telegraph's combo is up: the two never show together): a gold opening
   (openings.js) for DUEL.openFor seconds, its category at random; its key takes it (landing strong, him into that
   category's state), and then, half the time (DUEL.follow), the next opens: the strong next on that state. Its key
   works whenever it's pressed while the opening shows, whatever either of you is doing: whatever move you're in is
   cut short and its move thrown at once, his blows don't close it, and it always lands (it steps you in and goes
   through his guard: combat.js).
   His telegraphed attack: a random combo (DUEL.combo keys of W, A, S, D and Click) to put in, in its slow motion: each
   key does its move, one after another into him, each landing before the next begins (keys put in faster wait their
   turn, so every one of them lands; the first stops his attack; a wrong key before the first is in is
   forgiven: the letter only nudges), time held slowed while you're at it
   (combo: you're in one; the fight slows for it and lets you move at your own pace); all of it, and the last sends him
   stumbling back; a wrong key, or a pause of DUEL.stall seconds, and his attack comes through anyway, unblockable.
   Not begun before it lands, it lands.
     createDuel({you, him, combat, ai, hud, moves, rand, onTaken}) -> {set on, hear(type, e), press(action) -> taken, update(), opening, combo}
       onTaken(opening): an opening of his taken (its key landed strong), as it closes
       on: whether the duel runs now; press: true if the press was taken (a wrong key in a combo), not a move; opening:
       his, or null */
import {AS_STATE, STATE_CAT, boneFor} from './openings.js';

export const DUEL = {every:5, reset:2, openEvery:2, openSnaps:[0, 2], follow:.5, openFor:.8, combo:[3, 4], stall:1.6};
const BLOWS = new Set(['punch', 'kick', 'special', 'combo']);
const KEY_OF = {punch:'Click', drive:'W', turn:'A', floor:'S', lift:'D'}, COMBO_KEYS = Object.values(KEY_OF);
const CATS = Object.keys(AS_STATE);

export function createDuel({you, him, combat, ai, hud, moves, rand = Math.random, onTaken = () => {}}){
  let on = false, landed = 0, attacks = 0, spent = null, combo = null, lastCat = null;
  const A = () => you.autoBlock, def = n => moves.def(n);
  const pick = list => list[Math.floor(rand() * list.length)];
  // an opening of his: its category, where it shows on him, and its clock (DUEL.openFor)
  function open(cat){ lastCat = cat; const t = combat.clock.t; him.exposed = {cat, bone:boneFor(cat, rand), from:t, until:t + DUEL.openFor}; }
  function close(){ him.exposed = null; }
  // the combo's next move, once the one before it has landed its blow (or has none): whatever you were in the middle
  // of is cut short and it's thrown
  function swinging(){ const m = you.move, d = m && combo.playing === m.name && def(m.name), h = d && d.hits && d.hits[0]; return !!(h && you.t < h.t1); }
  function playNext(){
    if (!combo || !combo.queue.length || swinging()) return;
    const a = combo.queue.shift(); combat.cut(you); combat.act(you, a); combo.playing = you.move && you.move.name;
  }
  function comboEnd(how){ if (!combo) return; if (how) hud.combo(combo.keys, combo.i, how); else hud.combo(null); combo = null; }
  return {
    get opening(){ return on && !combo && him.exposed && combat.clock.t < him.exposed.until ? him.exposed : null; },
    get on(){ return on; },
    set on(v){
      v = !!v; if (v === on) return; on = v; him.openingsOnly = on;
      const a = A(); if (a) a.every = on ? DUEL.every : 0;
      you.openSnaps = on ? DUEL.openSnaps : null; you.openAt = null;   // (the Open sooner, one on one: combat.js)
      if (!on){ close(); comboEnd(null); hud.combo(null); }
    },
    hear(type, e){
      if (!on) return;
      const mine = e.from === you.id && e.to === him.id;
      // his attack beginning: the count of yours landed starts again
      if (type === 'start' && e.f === him.id){ const d = def(e.move); if (d && BLOWS.has(d.kind)){ landed = 0; if (++attacks >= DUEL.openEvery){ attacks = 0; spent = d; } } }   // (every third: open when it's spent)
      // yours landing (or met by his guard): two of them since his last attack, and the one-in-five starts over
      if ((type === 'hit' || type === 'block') && mine){ if (++landed >= DUEL.reset && A()) A().count = 0; }
      // an opening taken (strong: him into its state): the next, half the time
      if (type === 'state' && e.f === him.id && e.from === you.id && e.name !== 'open'){ if (him.exposed) onTaken(him.exposed); close(); const next = STATE_CAT[e.name]; if (next && !combo && rand() < DUEL.follow) open(next); }
      // your Open strike landed: the gold W on him, at once (a Snap instead, while it's up, he punishes)
      if (type === 'open' && e.from === you.id && e.to === him.id && !combo){ open('drive'); him.exposed.fromOpen = true; }
      // his telegraphed blow told: its combo
      if (type === 'tell' && e.f === him.id && e.long){
        close(); spent = null;   // (the combo comes: any opening goes, and none opens while it's up)
        const n = DUEL.combo[0] + Math.floor(rand() * (DUEL.combo[1] - DUEL.combo[0] + 1));
        combo = {keys:Array.from({length:n}, () => pick(COMBO_KEYS)), i:0, due:null, started:false, last:0, finishing:false, queue:[], playing:null}; hud.combo(combo.keys, 0); }
      // the combo's last move landing: he staggers back
      if (type === 'hit' && mine && combo && combo.finishing && !combo.queue.length){ combo = null; combat.start(him, 'stagger_back'); }
    },
    press(action){
      if (!on) return false;
      if (combo && !combo.finishing){
        const k = KEY_OF[action]; if (!k) return false;
        if (k !== combo.keys[combo.i] && !combo.started){ hud.combo(combo.keys, 0, 'nudge'); return true; }   // (wrong before the first is in: forgiven, the letter nudges)
        if (k !== combo.keys[combo.i]){ comboEnd('failed'); ai.punish('combo'); return true; }   // (wrong once it's begun: his attack comes through)
        combo.started = true; combo.last = performance.now() / 1000;
        if (++combo.i >= combo.keys.length){ combo.finishing = true; hud.combo(combo.keys, combo.i, 'done'); }
        else hud.combo(combo.keys, combo.i);
        combo.queue.push(action); playNext(); return true;   // (the duel plays it: at once, or as your last one lands)
      }
      if (combo) return false;
      const x = him.exposed, shown = x && combat.clock.t < x.until;
      if (shown && action === x.cat && you.down <= 0 && you.thrown <= 0){ combat.cut(you); you.stun = 0; return false; }   // (its key: whatever you're in, a blow of yours or reeling from his, is cut short, and its move thrown at once)
      if (shown && action === 'punch' && x.fromOpen){ close(); ai.punish('snaps'); }   // (a Snap after the Open, its W not taken: he answers it)
      return false;
    },
    get combo(){ return !!(on && combo && combo.started); },
    update(){
      if (!on) return;
      if (spent){ const m = him.move, last = spent.hits && spent.hits[spent.hits.length - 1];   // (his third attack: open the moment its blow is spent)
        if (!m || m.name !== spent.name || !last || him.t > last.t1){ spent = null; if (him.down <= 0 && him.thrown <= 0 && !combo) open(pick(CATS.filter(c => c !== lastCat))); } }
      if (!combo) return;
      if (!combo.started){   // (not begun: when his blow comes, or goes, the combo goes with it)
        const due = him.due; if (!combo.due && due && due.long) combo.due = due;   // (told a moment before its timing's set: taken up now)
        if (combo.due && due !== combo.due) comboEnd(null);
        return;
      }
      playNext();
      if (performance.now() / 1000 - combo.last > DUEL.stall && !combo.queue.length){   // (stopped short: his attack comes through; the last key in, and he staggers back anyway)
        if (combo.finishing){ combo = null; combat.start(him, 'stagger_back'); } else { comboEnd('failed'); ai.punish('combo'); }
      }
    },
  };
}
