/* THE FIGHT, your automatic blocks: most of his ordinary blows are blocked for you (combat.js decides that; his long
   attacks never are: you get out of their way). This picks which kung fu block answers each one.
     blowOf(def, hit) -> 'straight' | 'hook' | 'body' | 'low' | 'kick' | 'close'   (the kind of blow a move's hit is;
       close: the knee and the elbow)
     makeBlocks({moves, rand}) -> {pick(blow, state) -> name, style}
       blow: {kind, side: 'L' | 'R' (his hand or foot that's coming)}; state: {hp (0..1), crowd (how many close), clean
       (blocks in a row without being hit)}
     makeAutoBlock({moves, rand, chance}) -> what combat.js reads off a fighter (f.autoBlock): {chance, roll(),
       pick(def, hit, from, me) -> name, blocked(), hit()}
   The pick: the blocks that answer this kind of blow; the styles weighted by your state (fresh: wing chun, crane, tiger,
   mantis; under a third of your health: drunken; three or more close: monkey; five clean blocks in a row: the casual
   one-handed block); a style sticks for a run of three to five blocks, then may change; one block in seven is a
   wildcard from any style that fits; never the same block twice running. A block is made for one arm: a blow at your
   other side gets its mirror (_m). Seeded (`rand`), so a fight replays the same. */
// which side of you each block covers, as made (its mirror covers the other)
const COVERS = {blk_slap:'R', blk_low:'R', blk_claw:'R', blk_turn:'L', blk_wing:'L', blk_hook:'L', blk_casual:'L', blk_crane:'L', blk_sway:'L', blk_duck:'both',
  blk_snake:'L', blk_dragon:'L', blk_eagle:'L', blk_cup:'L', blk_drape:'L', blk_pluck:'L', blk_lean:'both', blk_slaps:'both', blk_cover:'both'};
const WEIGHT = {wingchun:3, crane:2, tiger:2, mantis:2, snake:2, dragon:2, eagle:1, monkey:.5, drunken:.4, taichi:0, reloaded:0};

export function blowOf(d, h){
  const n = (d.name || '').replace(/_m$/, '');
  if (/^(knee|elbow)/.test(n)) return 'close';
  if (/hook/.test(n)) return 'hook';
  if (d.kind === 'kick') return h.height === 'low' ? 'low' : h.height === 'mid' ? 'body' : 'kick';
  return h.height === 'mid' ? 'body' : h.height === 'low' ? 'low' : 'straight';
}

export function makeBlocks({moves, rand = Math.random}){
  const all = moves.names.filter(n => !/_m$/.test(n)).map(n => moves.def(n)).filter(d => d.does === 'block' && d.style && (d.answers || []).length);
  let style = null, left = 0, last = null;
  function weights(state){
    const w = {...WEIGHT};
    if (state.hp < 1 / 3) w.drunken = 10;
    if ((state.crowd || 1) >= 3) w.monkey = 10;
    if ((state.clean || 0) >= 5) w.reloaded = 12;
    return w;
  }
  const choose = (items, weight) => { const tot = items.reduce((s, x) => s + weight(x), 0); if (tot <= 0) return items[Math.floor(rand() * items.length)]; let r = rand() * tot; for (const x of items){ r -= weight(x); if (r <= 0) return x; } return items[items.length - 1]; };
  // a block made for one side, turned to the side the blow is coming at (his right hand comes at your left)
  const sided = (name, side) => { const c = COVERS[name] || 'both', at = side === 'R' ? 'L' : 'R'; return c === 'both' || c === at ? name : name + '_m'; };
  function pick(blow, state = {}){
    const fits = all.filter(d => d.answers.includes(blow.kind) && sided(d.name, blow.side) !== last);
    if (!fits.length) return null;
    const W = weights(state), present = [...new Set(fits.map(d => d.style))];
    let pool;
    if (rand() < 1 / 7) pool = fits;   // a wildcard
    else {
      // the style sticks for its run, unless it has nothing for this blow, or the state now calls for another strongly
      const strongest = present.reduce((a, s) => W[s] > W[a] ? s : a, present[0]);
      if (!style || left <= 0 || !present.includes(style) || W[strongest] >= 8 && style !== strongest){ style = choose(present, s => W[s]); left = 3 + Math.floor(rand() * 3); }
      pool = fits.filter(d => d.style === style);
    }
    const d = pool[Math.floor(rand() * pool.length)]; left--;
    return last = sided(d.name, blow.side);
  }
  return {pick, get style(){ return style; }};
}

export function makeAutoBlock({moves, rand = Math.random, chance = .8}){
  const B = makeBlocks({moves, rand}); let clean = 0;
  return {
    chance, rand,
    roll(){ return rand() < this.chance; },
    pick(d, h, from, me){ return B.pick({kind:blowOf(d, h), side:h.limb.endsWith('L') ? 'L' : 'R'}, {hp:me.hp / (me.maxHp || 1), crowd:me.crowd ?? 1, clean}); },
    blocked(){ clean++; }, hit(){ clean = 0; },
    get style(){ return B.style; },
  };
}
