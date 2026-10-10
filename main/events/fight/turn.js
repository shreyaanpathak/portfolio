/* THE FIGHT, your turn (one on one; the crowd fights as it always has). Most of the time every blow of his is blocked
   for you. Every TURN.blocks of them (1 to 10, at random) you get a turn: the blocks are off (if you don't attack, he
   gets through), the beat's ring shows, and for TURN.snaps beats (1 to 5) a click on the beat lands (off it, he blocks
   and counters); the last of them is the Open, breaking his guard. Then a combo lights up, a step at a time: a random
   run of Drive, Turn, Lift and Floor from the start (1 to 4 of them), each landing strong on the state the last left
   him in. A wrong key or a step missed (TURN.wait seconds) ends it; then the blocks are back and the count starts over.
   Outside your turn, a blow of yours is blocked and countered (combat.js: you.turn, read as you press).
     createTurns({you, hud, rand, usual}) -> {update(dt, on), hear(type, e), press(action), active, want, hold}
       you: your fighter (its autoBlock and turn set here); on: whether turns run now (one on one, your own fight);
       usual: the share of his blows blocked for you when turns aren't running (the crowd, a set piece)
       press(action): a press of yours, before combat hears it (the last Snap made the Open)
       want: the action your turn waits for now ('punch' for a Snap, or the combo's next), null outside one
       hold: set, turns stop running as if off (a scene staging the fight its own way) */
const randomInt = (a, b, rand) => a + Math.floor(rand() * (b - a + 1));

export const TURN = {blocks:[1, 10], snaps:[1, 5], steps:[1, 4], wait:2.5};
const COMBO = ['drive', 'turn', 'lift', 'floor'];
const SAY = {snap:['Click', 'Snap'], drive:['W', 'Drive'], turn:['A', 'Turn'], lift:['D', 'Lift'], floor:['S', 'Floor']};

export function createTurns({you, hud, rand = Math.random, usual = .8}){
  let left = randomInt(...TURN.blocks, rand), turn = null, running = false, hold = false;
  const blocking = on => { you.turn = !on; if (you.autoBlock) you.autoBlock.chance = on ? 1 : 0; };
  const asUsual = () => { you.turn = true; if (you.autoBlock) you.autoBlock.chance = usual; };   // (turns not running)
  asUsual();
  function begin(){ turn = {phase:'snap', snaps:randomInt(...TURN.snaps, rand), thrown:0, combo:COMBO.slice(0, randomInt(...TURN.steps, rand)), i:0, since:0}; blocking(false); show(); }
  function end(){ turn = null; left = randomInt(...TURN.blocks, rand); blocking(true); hud.prompt(null); }
  function show(){ const k = turn.phase === 'snap' ? 'snap' : turn.combo[turn.i]; hud.prompt(...SAY[k]); }
  return {
    get active(){ return !!turn; },
    get want(){ return !turn || turn.phase === 'done' ? null : turn.phase === 'snap' ? 'punch' : turn.combo[turn.i]; },
    get hold(){ return hold; }, set hold(v){ hold = !!v; },
    update(dt, on){
      if (!on || hold){ if (turn) end(); if (running){ running = false; asUsual(); } return; }
      if (!running){ running = true; blocking(true); }
      if (!turn) return;
      if (turn.phase === 'done'){ end(); return; }   // (the last step's press counted as yours; then the blocks are back)
      turn.since += dt; if (turn.since > TURN.wait) end();   // (a step let go by)
    },
    hear(type, e){ if (running && !turn && type === 'block' && e.auto && e.to === you.id && --left <= 0) begin(); },
    press(action){
      if (!turn) return;
      if (turn.phase === 'snap'){
        if (action !== 'punch'){ end(); return; }
        turn.thrown++; turn.since = 0;
        if (turn.thrown >= turn.snaps){ you.snaps = Math.max(you.snaps || 0, you.openAt ?? 3); turn.phase = 'combo'; }   // (this one: the Open)
        show(); return;
      }
      if (turn.phase === 'done') return;
      if (action !== turn.combo[turn.i]){ end(); return; }
      turn.i++; turn.since = 0;
      if (turn.i >= turn.combo.length){ turn.phase = 'done'; hud.prompt(null); } else show();
    },
  };
}
