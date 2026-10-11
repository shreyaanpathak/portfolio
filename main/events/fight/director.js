/* THE FIGHT, the brawl's director: which of the Smiths round you may attack. A few turns at a time (two);
   the rest wait theirs 3 to 5 m off, circling (their AI's hold). A turn passes on when its holder is dropped, thrown
   or beaten, or after a while (so it isn't always the same two: he finishes the combination he's in, then waits).
   Only those in front of you get a turn, and one who's got round behind you loses his: a blow never comes from behind.
     makeDirector({you, rand, turns, hold}) -> {update(dt, them), holders, turns}
   them: [{f, ai}], the brawl's Smiths and their AIs; holders: the fighters with a turn now; turns: how many at once;
   hold: [a, b] seconds a turn lasts. */
export function makeDirector({
  you,
  rand = Math.random,
  turns = 2,
  hold = [5, 8],
} = {}) {
  let holders = [];
  const left = new Map(),
    standing = (f) => !f.out && f.down <= 0 && f.thrown <= 0;
  const ahead = (f, deg) => {
    const d = Math.atan2(f.pos.x - you.pos.x, f.pos.z - you.pos.z) - you.yaw;
    return (
      Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) <= (deg * Math.PI) / 180
    );
  };
  const D = {
    turns,
    update(dt, them) {
      const of = (f) => them.find((x) => x.f === f);
      // a turn lasts while he's standing, and runs out (though he finishes the combination he's begun)
      holders = holders.filter((f) => {
        const x = of(f);
        if (!x || !standing(f) || !ahead(f, 75)) return false;
        left.set(f, left.get(f) - dt);
        return left.get(f) > 0 || !!x.ai.plan;
      });
      // the next: usually the nearest of those waiting, now and then another close by (so they come from all round)
      while (holders.length < D.turns) {
        const wait = them.filter(
          (x) => standing(x.f) && !holders.includes(x.f) && ahead(x.f, 55),
        );
        if (!wait.length) break;
        wait.sort(
          (a, b) =>
            Math.hypot(a.f.pos.x - you.pos.x, a.f.pos.z - you.pos.z) -
            Math.hypot(b.f.pos.x - you.pos.x, b.f.pos.z - you.pos.z),
        );
        const x =
          rand() < 0.6
            ? wait[0]
            : wait[Math.floor(rand() * Math.min(3, wait.length))];
        holders.push(x.f);
        left.set(x.f, hold[0] + rand() * (hold[1] - hold[0]));
      }
      for (const x of them)
        x.ai.hold = !holders.includes(x.f) || left.get(x.f) <= 0;
    },
    get holders() {
      return holders;
    },
  };
  return D;
}
