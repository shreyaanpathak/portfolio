/* THE FIGHT, the duel: your side of a fight of your own, against the real Smith one on one, or in the brawl against
   whichever of the crowd you're on (aim). The words are the fight's lexicon's (docs/fight-lexicon.md). In the crowd
   the plates, the Open, the chain, the punishment and the combo are the same; the damage tuning below (his double
   health, your light Snaps, your slow plain moves, one in three of his getting through) stays the real one's, so a
   crowd still falls at a crowd's pace.
   - His ordinary blows: the auto block takes them for you, but every DUEL.every'th lands (one in three), unless you've
     landed DUEL.reset of yours (two) since his last attack began: then the count starts over.
   - Snaps (your click): light (you.snapDamage). After DUEL.openSnaps of them (1 or 2, at random) your click is the Open
     strike (combat.js), and landed, it gives an Open plate: a gold plate on him, any key, at random.
   - A gold plate (him.exposed): its key, pressed while it shows (DUEL.openFor; in the crowd crowdOpenFor), takes it: whatever you're doing is cut
     short and its strong move thrown at once (always landing: combat.js). Then, half the time (DUEL.follow), a chain
     plate: the key strong on the state you've put him in. While a plate shows, the wrong W, A, S or D, and he punishes
     you; one Snap is forgiven, two in a row, and he punishes you.
   - His pace (DUEL.pace): one on one his blows play twice as fast (his tells as long as they were, so they're read
     the same); a set piece, the crowd, or bullet time's combo (so it keeps its edge), at their own.
   - Plain moves (W, A, S, D with no plate up, outside the combo): you.plain makes them slower and harder-hitting
     (combat.js). Smith takes half the damage he would (him.armor): double health. His flashy moves (moves.js's long)
     are guarded like the rest (him.longGuarded: the auto block takes them too).
   - Bullet time (film.js, when your focus is full): its combo, DUEL.combo keys of W, A, S, D and Click, each one's move
     landing in turn, the last sending him stumbling back (a takedown: down already; missed: over all the same). A
     pause does nothing; a wrong key ends it.
     createDuel({you, him, combat, ai, hud, moves, rand, onTaken}) -> {on, aim(him, ai, crowd), foe, hear(type, e),
       press(action) -> taken, update(), opening, combo, taking, tough, startCombo(), stopCombo(), comboOver}
       aim(him, ai, crowd): the Smith it's on now and his AI (crowd: one of the brawl's); a plate on the last one goes.
       foe: the fighter it's on.
       taking: a plate's key pressed, its blow on the way.
       onTaken(opening): a plate of his taken (its key landed strong), as it closes. press: true if the press was taken
       by the duel (no move of its own). opening: the plate showing, or null. combo: you're in bullet time's combo.
       comboOver: its combo has ended (finished or broken), once. */
import { AS_STATE, STATE_CAT, boneFor } from "./openings.js";

export const DUEL = {
  every: 3,
  reset: 2,
  openSnaps: [1, 2],
  follow: 0.5,
  openFor: 0.8,
  crowdOpenFor: 1.2,
  takeFor: 1.5,
  combo: [3, 4],
  snapsAllowed: 1,
  pace: 2,
}; // (takeFor: s a plate's blow has to land once its key's pressed; crowdOpenFor: a plate's while in the crowd)
// your plain moves, one on one: their pace (a share of their own) and their damage (times their own); Snaps' damage
const PLAIN = { speed: 1 / 1.5, damage: 2 },
  SNAP_DAMAGE = 0.25,
  ARMOR = 2;
const KEY_OF = { punch: "Click", drive: "W", turn: "A", floor: "S", lift: "D" },
  COMBO_KEYS = Object.values(KEY_OF);
const CATS = Object.keys(AS_STATE);

export function createDuel({
  you,
  him,
  combat,
  ai,
  hud,
  moves,
  rand = Math.random,
  onTaken = () => {},
}) {
  let on = false,
    crowd = false,
    landed = 0,
    combo = null,
    comboOver = false,
    plateSnaps = 0,
    tough = 1;
  const A = () => you.autoBlock,
    def = (n) => moves.def(n);
  const pick = (list) => list[Math.floor(rand() * list.length)];
  // a plate of his: its category, where it shows on him, its clock
  function open(cat) {
    const t = combat.clock.t;
    him.exposed = {
      cat,
      bone: boneFor(cat, rand),
      from: t,
      until: t + (crowd ? DUEL.crowdOpenFor : DUEL.openFor),
    };
    plateSnaps = 0;
  }
  function close() {
    him.exposed = null;
    plateSnaps = 0;
  }
  // the plate showing: in its time, or being taken (its key pressed: it stays, wherever it was, till that blow lands)
  const shown = () =>
    him.exposed && (him.exposed.taking || combat.clock.t < him.exposed.until)
      ? him.exposed
      : null;
  // the combo's next move, once the one before it has landed its blow (or has none): whatever you were in the middle
  // of is cut short and it's thrown
  function swinging() {
    const m = you.move,
      d = m && combo.playing === m.name && def(m.name),
      h = d && d.hits && d.hits[0];
    return !!(h && you.t < h.t1);
  }
  function playNext() {
    if (!combo || !combo.queue.length || swinging()) return;
    const a = combo.queue.shift();
    combat.cut(you);
    combo.final = combo.finishing && !combo.queue.length; // (its last move: what ends it; a takedown's throw is heard as it starts)
    combat.act(you, a);
    if (!combo) return;
    combo.playing = you.move && you.move.name;
    if (combo.final) combo.last = combo.playing;
  }
  // the combo over: 'failed' (a wrong key: it shakes red), 'done' (its last landed: its pop already shown), or quietly
  function comboEnd(how) {
    if (!combo) return;
    if (how === "failed") hud.combo(combo.keys, combo.i, "failed");
    else if (!how) hud.combo(null);
    combo = null;
    comboOver = true;
    you.plainOff = false;
    pace(on && !crowd); // (out of bullet time: his twice as fast again)
  }
  // its rules on the fighters, or off them: the plates and the Open on whoever it's on, the damage tuning only one on one
  function apply() {
    const one = on && !crowd;
    him.openingsOnly = on;
    const a = A();
    if (a) a.every = one ? DUEL.every : 0;
    you.openSnaps = on ? DUEL.openSnaps : null;
    you.openAt = null; // (the Open sooner: combat.js)
    you.plain = one ? PLAIN : null;
    you.snapDamage = one ? SNAP_DAMAGE : null;
    him.armor = one ? ARMOR * tough : 1;
    him.longGuarded = one; // (combat.js)
    pace(one);
  }
  // his blows' speed: DUEL.pace times his own one on one, his own again after
  function pace(fast) {
    if (fast && him.ownSpeed === undefined) {
      him.ownSpeed = him.attackSpeed;
      him.attackSpeed = (him.ownSpeed || 1) * DUEL.pace;
    } else if (!fast && him.ownSpeed !== undefined) {
      him.attackSpeed = him.ownSpeed;
      delete him.ownSpeed;
    }
  }
  return {
    get opening() {
      return on && !combo ? shown() : null;
    },
    get on() {
      return on;
    },
    set on(v) {
      v = !!v;
      if (v === on) return;
      on = v;
      apply();
      if (!on) {
        close();
        comboEnd(null);
        hud.combo(null);
      }
    },
    get foe() {
      return him;
    },
    aim(h, a, inCrowd = false) {
      if (h === him && !!inCrowd === crowd) return;
      close();
      him.openingsOnly = false;
      him.armor = 1;
      him.longGuarded = false;
      pace(false); // (the last one, as he was)
      him = h;
      ai = a;
      crowd = !!inCrowd;
      landed = 0;
      apply();
    },
    hear(type, e) {
      if (!on) return;
      const mine = e.from === you.id && e.to === him.id;
      // his attack beginning: the count of yours landed starts again
      if (type === "start" && e.f === him.id) {
        const d = def(e.move);
        if (d && d.hits && d.hits.length) landed = 0;
      }
      // yours landing (or met by his guard): two of them since his last attack, and the one-in-three starts over
      if ((type === "hit" || type === "block") && mine) {
        if (++landed >= DUEL.reset && A()) A().count = 0;
      }
      // a plate taken (strong: him into its state): the next, half the time (the chain plate)
      if (
        type === "state" &&
        e.f === him.id &&
        e.from === you.id &&
        e.name !== "open"
      ) {
        if (him.exposed) onTaken(him.exposed);
        close();
        const next = STATE_CAT[e.name];
        if (next && !combo && rand() < DUEL.follow) open(next);
      }
      // your Open strike landed: an Open plate, any key
      if (type === "open" && e.from === you.id && e.to === him.id && !combo)
        open(pick(CATS));
      // the combo's last move landing or met by his guard (he staggers back), or a takedown (he's down already): it's
      // over (its last move over any other way: update())
      if (combo && combo.final && (!combo.last || e.move === combo.last)) {
        const struck = (type === "hit" || type === "block") && mine,
          thrown = type === "throw" && mine;
        if (struck || thrown) comboEnd("done");
        if (struck) combat.start(him, "stagger_back");
      }
    },
    press(action) {
      if (!on) return false;
      // bullet time's combo: each key its move, in turn; a wrong one ends it
      if (combo && !combo.finishing) {
        const k = KEY_OF[action];
        if (!k) return false;
        if (k !== combo.keys[combo.i]) {
          comboEnd("failed");
          return true;
        }
        if (++combo.i >= combo.keys.length) {
          combo.finishing = true;
          hud.combo(combo.keys, combo.i, "done");
        } else hud.combo(combo.keys, combo.i);
        combo.queue.push(action);
        playNext();
        return true; // (the duel plays it: at once, or as your last one lands)
      }
      if (combo) return false;
      const x = shown();
      if (!x) return false;
      // a plate: its key takes it, at once, whatever you're in (a blow of yours, or reeling from his)
      if (x.taking) return false; // (being taken: nothing else pressed counts against it)
      if (action === x.cat && you.down <= 0 && you.thrown <= 0) {
        x.taking = true;
        x.takeBy = combat.clock.t + DUEL.takeFor;
        combat.cut(you);
        you.stun = 0;
        return false;
      }
      if (AS_STATE[action]) {
        close();
        ai.punish("plate");
        return false;
      } // (the wrong one: he punishes it)
      if (action === "punch" && ++plateSnaps > DUEL.snapsAllowed) {
        close();
        ai.punish("snaps");
      } // (two Snaps in a row with it up: he punishes it)
      return false;
    },
    get combo() {
      return !!(on && combo);
    },
    // how much tougher his bar is than in the squall (chapters/health.js: after the brawl)
    set tough(k) {
      tough = k;
      if (on && !crowd) him.armor = ARMOR * tough;
    },
    get taking() {
      return !!(on && him.exposed && him.exposed.taking);
    }, // (a plate's key pressed, its blow on the way: film.js marks it gold)
    // bullet time's combo begun (film.js, your focus full): its keys
    startCombo() {
      if (!on) return false;
      close();
      comboOver = false;
      you.plainOff = true;
      pace(false); // (bullet time: his blows at their own speed, so it keeps its edge)
      const n =
        DUEL.combo[0] +
        Math.floor(rand() * (DUEL.combo[1] - DUEL.combo[0] + 1));
      combo = {
        keys: Array.from({ length: n }, () => pick(COMBO_KEYS)),
        i: 0,
        finishing: false,
        queue: [],
        playing: null,
        final: false,
        last: null,
      };
      hud.combo(combo.keys, 0);
      return true;
    },
    get comboOver() {
      const o = comboOver;
      comboOver = false;
      return o;
    },
    stopCombo() {
      comboEnd(null);
    }, // (bullet time over before the combo is: it goes)
    update() {
      if (!on) return;
      if (combo) playNext();
      if (
        combo &&
        combo.final &&
        (!combo.last || !you.move || you.move.name !== combo.last)
      )
        comboEnd("done"); // (its last move over, missed, parried or cut short by his: over all the same)
      if (
        him.exposed &&
        him.exposed.taking &&
        combat.clock.t > him.exposed.takeBy
      )
        close(); // (its blow never landed)
    },
  };
}
