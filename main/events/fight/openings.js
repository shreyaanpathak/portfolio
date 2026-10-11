/* THE FIGHT, his openings (the duel's, duel.js): where each category of yours takes him, and which comes next. Drive:
   the chest; Turn: the flank, under an arm; Lift: the chin; Floor: the thigh of the leg he stands on (in view). Taken (landing strong), it
   puts him in that category's state, and the strong next on that state is the one that can open after it.
     AS_STATE: {cat: the state that category is strong on}   STATE_CAT: {state: the category strong on it}
     boneFor(cat, rand) -> the bone of his body it shows on */
export const AS_STATE = {
  drive: "open",
  turn: "off",
  lift: "spun",
  floor: "air",
};
export const STATE_CAT = {
  open: "drive",
  off: "turn",
  spun: "lift",
  air: "floor",
  rising: "lift",
};
const side = (rand) => (rand() < 0.5 ? "l" : "r");
const BONES = {
  drive: () => "spine_03",
  turn: (rand) => "upperarm_" + side(rand),
  lift: () => "head",
  floor: (rand) => "thigh_" + side(rand),
}; // (Floor: the thigh, in view; the calf was below it)

export const boneFor = (cat, rand = Math.random) => BONES[cat](rand);
