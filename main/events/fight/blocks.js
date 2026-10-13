/* THE FIGHT, your automatic blocks: most of his ordinary blows are blocked for you (combat.js decides that; his long
   attacks never are: they're answered on the beat, combat.js). This picks which kung fu block answers each one.
     blowOf(def, hit) -> 'straight' | 'hook' | 'body' | 'low' | 'kick' | 'close'   (the kind of blow a move's hit is;
       close: the knee and the elbow)
     makeBlocks({moves, rand}) -> {pick(blow) -> name}
       blow: {kind (a blowOf kind, or 'long'), side: 'L' | 'R' (his hand or foot that's coming)}
     makeAutoBlock({moves, rand, chance}) -> what combat.js reads off a fighter (f.autoBlock): {chance, every,
       roll(by), reset(by), pick(def, hit) -> name}
       every (the duel's): set, each attacker's every'th blow lands instead, counted for him alone (by: his id);
       reset(by): his count starts over (all of them, by left out).
   The pick is truly random: a style at random of those with a block for this kind of blow, then one of its blocks
   at random (nothing about the fight weighs on it, and the same block may come twice running). A block is made for
   one arm: a blow at your other side gets its mirror (_m). Seeded (`rand`), so a fight replays the same. */

export function blowOf(d, h) {
  const n = (d.name || "").replace(/_m$/, "");
  if (/^(knee|elbow)/.test(n)) return "close";
  if (/hook/.test(n)) return "hook";
  if (d.kind === "kick")
    return h.height === "low" ? "low" : h.height === "mid" ? "body" : "kick";
  return h.height === "mid" ? "body" : h.height === "low" ? "low" : "straight";
}

export function makeBlocks({ moves, rand = Math.random }) {
  const all = moves.names
    .filter((n) => !/_m$/.test(n))
    .map((n) => moves.def(n))
    .filter((d) => d.does === "block" && d.style && (d.answers || []).length);
  const any = (list) => list[Math.floor(rand() * list.length)];
  // a block made for one side, turned to the side the blow is coming at (his right hand comes at your left)
  const sided = (d, side) => {
    const at = side === "R" ? "L" : "R";
    return !d.covers || d.covers === "both" || d.covers === at
      ? d.name
      : d.name + "_m";
  }; // (d.covers: the side of you it guards)
  function pick(blow) {
    const fits = all.filter((d) => d.answers.includes(blow.kind));
    if (!fits.length) return null;
    const style = any([...new Set(fits.map((d) => d.style))]);
    return sided(any(fits.filter((d) => d.style === style)), blow.side);
  }
  return { pick };
}

export function makeAutoBlock({ moves, rand = Math.random, chance = 0.8 }) {
  const B = makeBlocks({ moves, rand });
  return {
    chance,
    rand,
    every: 0,
    counts: new Map(), // (each attacker's blows since the last of his that landed)
    roll(by) {
      if (!this.every) return rand() < this.chance;
      const n = (this.counts.get(by) || 0) + 1;
      this.counts.set(by, n >= this.every ? 0 : n);
      return n < this.every;
    },
    reset(by) {
      if (by === undefined) this.counts.clear();
      else this.counts.delete(by);
    },
    pick(d, h) {
      return B.pick({
        kind: blowOf(d, h),
        side: h.limb.endsWith("L") ? "L" : "R",
      });
    },
  };
}
