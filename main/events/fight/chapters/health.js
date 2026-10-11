/* THE FIGHT, his health through the film: what ends each free part (a fight of your own, one on one). In the squall
   you have to take all of his health (then the brawl); after the brawl his bar is HEALTH.later times as big as it was
   in the squall (the duel's armour that much stronger: duel.js's tough), it carries over from chapter to chapter, and
   each free part ends once you've taken its share (HEALTH.take) of what he has left: the air a quarter, the building a
   third, the sky two fifths, the crater exchange half. His rage (chapter 10) is his part as the film has it, not yours.
     hisAt(n) -> 0..1      his health as chapter n begins (full through the squall and the launch)
     markOf(n) -> 0..1     his health when chapter n's free part ends (0 in the squall: you finish him)
     toughAt(n) -> number  how much tougher his bar is in chapter n than in the squall */
// later: his bar after the brawl, times the squall's; take: each chapter's free part, the share of his health it takes;
// brawl: the chapter whose brawl he gets up from tougher
export const HEALTH = {
  later: 2.25,
  take: { 2: 1, 4: 0.25, 5: 0.33, 7: 0.4, 9: 0.5 },
  brawl: 2,
};

export const hisAt = (n) =>
  n <= HEALTH.brawl + 1
    ? 1
    : Object.entries(HEALTH.take).reduce(
        (hp, [k, share]) =>
          +k > HEALTH.brawl && +k < n ? hp * (1 - share) : hp,
        1,
      );
export const markOf = (n) => hisAt(n) * (1 - (HEALTH.take[n] ?? 0));
export const toughAt = (n) => (n > HEALTH.brawl ? HEALTH.later : 1);
