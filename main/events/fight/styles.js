/* THE FIGHT, the styles' own attacks: the 33 agreed (checklist section 3), three or four for each kung fu style, each in
   its category (Snap, Open, Drive, Turn, Lift, Floor) beside the rest, picked at random with them. Hand-keyed, each
   with his reaction to it (r_<name>, as reactions.js's).
     styleAttacks(P) -> {defs: {name: move}, reactions: {r_name: reaction}}   (P: moves.js's pose maker)
     STYLE_CATS: {snap, open, drive, turn, lift, floor}: the names in each category
   A move: {kind, does, style, dur (s), travel (m), tell, chain, hits:[{t0, t1, limb, height, force}], keys}. */

export const STYLE_CATS = {
  snap: [
    "wc_chain",
    "crane_beak",
    "tiger_rake",
    "snake_strike",
    "mantis_hooks",
    "eagle_talon",
    "drunk_cup",
    "monkey_flurry",
  ],
  open: ["wc_paksau", "snake_coil", "mantis_stamp"],
  drive: [
    "wc_heelkick",
    "tiger_double",
    "dragon_palm",
    "taichi_push",
    "drunk_shoulder",
  ],
  turn: [
    "wc_lapsau",
    "crane_wing",
    "mantis_pull",
    "eagle_twist",
    "taichi_whip",
    "drunk_backfist",
    "monkey_hop",
  ],
  lift: ["crane_kick", "dragon_rise", "drunk_fallkick", "monkey_knee"],
  floor: [
    "tiger_pounce",
    "snake_sweep",
    "dragon_tail",
    "eagle_lock",
    "taichi_throw",
    "monkey_roll",
  ],
};

export function styleAttacks(P) {
  const S = P("stance");
  // an attack: its kind, category, style, length (s), carry (m), its blows [t0, t1, limb, height, force, more], and its
  // poses after the stance [t, overrides]; it ends back in the stance
  const A = (kind, does, style, dur, travel, blows, poses) => {
    const first = blows[0][0];
    return {
      kind,
      does,
      style,
      dur,
      travel,
      tell: [0, Math.max(0.05, first - 0.02)],
      chain: [blows[blows.length - 1][1], dur],
      hits: blows.map(([t0, t1, limb, height, force, more]) => ({
        t0,
        t1,
        limb,
        height,
        force,
        ...(more || {}),
      })),
      keys: [[0, S], ...poses.map(([t, o]) => [t, P("stance", o)]), [dur, S]],
    };
  };
  // a reaction to one: as reactions.js's (posed for a blow from your right)
  const R = (dur, travel, poses) => ({
    kind: "react",
    dur,
    travel,
    keys: [[0, S], ...poses.map(([t, o]) => [t, P("stance", o)]), [dur, S]],
  });
  const guard = {
    hL: [0.36, 1.28, -0.05],
    hR: [-0.34, 1.32, -0.05],
    fist: 0.5,
  };
  const defs = {
    // wing chun: down the centre line
    wc_chain: A(
      "punch",
      "snap",
      "wingchun",
      0.5,
      0.3,
      [
        [0.08, 0.14, "hL", "high", 0.8],
        [0.2, 0.26, "hR", "high", 0.8],
        [0.32, 0.38, "hL", "high", 0.9],
      ],
      [
        [0.1, { hL: [0.02, 1.45, 0.62], hR: [-0.04, 1.3, 0.25], fist: 1 }],
        [0.22, { hR: [-0.02, 1.45, 0.62], hL: [0.04, 1.3, 0.25], fist: 1 }],
        [
          0.34,
          {
            hL: [0.02, 1.45, 0.64],
            hR: [-0.04, 1.3, 0.25],
            fist: 1,
            lean: 0.1,
          },
        ],
      ],
    ),
    wc_paksau: A(
      "punch",
      "open",
      "wingchun",
      0.55,
      0.25,
      [[0.24, 0.32, "hR", "high", 2.2]],
      [
        [
          0.12,
          {
            hL: [0.05, 1.25, 0.5],
            palmL: [0, -1, 0],
            fistL: 0,
            hR: [-0.1, 1.35, 0.2],
          },
        ],
        [
          0.26,
          {
            hL: [0.08, 1.05, 0.35],
            hR: [-0.02, 1.48, 0.72],
            fistR: 1,
            lean: 0.2,
            turn: -0.25,
          },
        ],
      ],
    ),
    wc_heelkick: A(
      "kick",
      "drive",
      "wingchun",
      0.6,
      0.35,
      [[0.26, 0.36, "fR", "mid", 2.4, { launch: 0.3 }]],
      [
        [0.14, { fR: [-0.1, 0.7, 0.3], drop: 0.06, lean: -0.05 }],
        [
          0.3,
          {
            fR: [-0.05, 0.95, 0.82],
            lean: -0.15,
            hL: [0.1, 1.35, 0.4],
            hR: [-0.1, 1.3, 0.3],
          },
        ],
      ],
    ),
    wc_lapsau: A(
      "punch",
      "turn",
      "wingchun",
      0.65,
      0.1,
      [[0.3, 0.4, "hL", "mid", 1.8]],
      [
        [0.12, { hL: [0.08, 1.3, 0.62], fistL: 0.6 }],
        [0.32, { hL: [0.42, 1.15, 0.1], fistL: 1, turn: 0.6, lean: -0.05 }],
        [0.45, { hL: [0.45, 1.12, 0.05], turn: 0.65 }],
      ],
    ),
    // crane
    crane_beak: A(
      "punch",
      "snap",
      "crane",
      0.42,
      0.2,
      [[0.12, 0.2, "hR", "high", 0.9]],
      [
        [0.06, { hR: [-0.15, 1.55, 0.15], fistR: 0, palmR: [0, -1, 0.2] }],
        [0.16, { hR: [-0.02, 1.6, 0.7], fistR: 0, lean: 0.15, turn: -0.3 }],
      ],
    ),
    crane_wing: A(
      "punch",
      "turn",
      "crane",
      0.62,
      0.12,
      [[0.24, 0.36, "hR", "high", 2]],
      [
        [0.12, { hR: [0.3, 1.4, 0.2], turn: 0.4, fistR: 0.2 }],
        [0.3, { hR: [-0.65, 1.45, 0.45], turn: -0.7, lean: 0.1, fistR: 0.2 }],
      ],
    ),
    crane_kick: A(
      "kick",
      "lift",
      "crane",
      0.62,
      0.1,
      [[0.28, 0.38, "fR", "high", 2.2, { launch: 0.9 }]],
      [
        [
          0.12,
          {
            fR: [-0.12, 0.5, 0.1],
            hL: [0.5, 1.55, -0.05],
            hR: [-0.5, 1.55, -0.05],
            fist: 0,
            drop: 0.04,
          },
        ],
        [
          0.32,
          {
            fR: [-0.06, 1.45, 0.55],
            lean: -0.25,
            hL: [0.55, 1.6, -0.1],
            hR: [-0.55, 1.6, -0.1],
          },
        ],
      ],
    ),
    // tiger
    tiger_rake: A(
      "punch",
      "snap",
      "tiger",
      0.48,
      0.2,
      [[0.16, 0.26, "hR", "high", 1.1]],
      [
        [0.08, { hR: [-0.1, 1.75, 0.45], fistR: 0.4, lean: 0.1 }],
        [0.22, { hR: [0.02, 1.2, 0.62], fistR: 0.4, lean: 0.25, turn: -0.2 }],
      ],
    ),
    tiger_double: A(
      "punch",
      "drive",
      "tiger",
      0.6,
      0.35,
      [[0.24, 0.32, "hR", "mid", 2.6, { launch: 0.3 }]],
      [
        [
          0.12,
          {
            hL: [0.2, 1.2, 0.05],
            hR: [-0.2, 1.2, 0.05],
            fist: 0.4,
            drop: 0.15,
          },
        ],
        [
          0.28,
          {
            hL: [0.12, 1.25, 0.78],
            hR: [-0.12, 1.25, 0.78],
            fist: 0.4,
            lean: 0.35,
            drop: 0.1,
            fL: [0.15, 0, 0.38],
          },
        ],
      ],
    ),
    tiger_pounce: A(
      "punch",
      "floor",
      "tiger",
      0.8,
      0.6,
      [[0.32, 0.44, "hR", "mid", 2.2]],
      [
        [
          0.14,
          {
            drop: 0.3,
            lean: 0.4,
            hL: [0.3, 1.1, 0.2],
            hR: [-0.3, 1.1, 0.2],
            fist: 0.4,
          },
        ],
        [
          0.36,
          {
            drop: 0.4,
            lean: 0.65,
            hL: [0.15, 1.0, 0.8],
            hR: [-0.15, 1.0, 0.8],
            fist: 0.7,
            fL: [0.15, 0, 0.5],
          },
        ],
        [
          0.6,
          { drop: 0.5, lean: 0.5, hL: [0.15, 0.6, 0.7], hR: [-0.15, 0.6, 0.7] },
        ],
      ],
    ),
    // snake
    snake_strike: A(
      "punch",
      "snap",
      "snake",
      0.36,
      0.22,
      [[0.1, 0.17, "hR", "high", 1]],
      [
        [0.05, { hR: [-0.1, 1.35, 0.25], fistR: 0, palmR: [0, 0, 1] }],
        [0.13, { hR: [-0.02, 1.5, 0.8], fistR: 0, lean: 0.2, turn: -0.25 }],
      ],
    ),
    snake_coil: A(
      "punch",
      "open",
      "snake",
      0.62,
      0.2,
      [[0.32, 0.4, "hR", "high", 2.2]],
      [
        [0.12, { hR: [0.05, 1.2, 0.45], fistR: 0, turn: 0.2 }],
        [0.24, { hR: [-0.15, 1.42, 0.55], fistR: 0, turn: -0.1 }],
        [0.36, { hR: [-0.02, 1.55, 0.78], fistR: 0, lean: 0.2, turn: -0.3 }],
      ],
    ),
    snake_sweep: A(
      "kick",
      "floor",
      "snake",
      0.72,
      0.1,
      [[0.3, 0.44, "fR", "low", 2]],
      [
        [
          0.14,
          { drop: 0.55, lean: 0.3, hL: [0.3, 0.9, 0.3], hR: [-0.3, 0.7, 0.2] },
        ],
        [
          0.34,
          {
            drop: 0.6,
            lean: 0.3,
            yaw: -0.8,
            fR: [-0.3, 0.05, 0.55],
            hR: [-0.4, 0.4, 0.1],
          },
        ],
      ],
    ),
    // dragon
    dragon_palm: A(
      "punch",
      "drive",
      "dragon",
      0.62,
      0.35,
      [[0.28, 0.36, "hR", "mid", 2.6, { launch: 0.5 }]],
      [
        [0.14, { hR: [-0.2, 1.0, 0.1], fistR: 0, drop: 0.2, turn: 0.4 }],
        [
          0.3,
          {
            hR: [-0.02, 1.35, 0.8],
            fistR: 0,
            palmR: [0, 0.3, 1],
            lean: 0.3,
            turn: -0.45,
            drop: 0.06,
            fL: [0.15, 0, 0.36],
          },
        ],
      ],
    ),
    dragon_rise: A(
      "punch",
      "lift",
      "dragon",
      0.66,
      0.15,
      [[0.3, 0.4, "hR", "high", 2.4, { launch: 1 }]],
      [
        [
          0.14,
          { hR: [-0.15, 0.95, 0.3], drop: 0.3, lean: 0.3, turn: 0.4, yaw: 0.4 },
        ],
        [
          0.34,
          {
            hR: [-0.02, 1.85, 0.45],
            drop: 0,
            lift: 0.12,
            lean: -0.05,
            turn: -0.4,
            yaw: -0.3,
          },
        ],
      ],
    ),
    dragon_tail: A(
      "special",
      "floor",
      "dragon",
      0.85,
      0,
      [[0.34, 0.56, "fR", "low", 2.2]],
      [
        [
          0.14,
          { drop: 0.6, lean: 0.3, hL: [0.3, 0.45, 0.3], hR: [-0.3, 0.45, 0.1] },
        ],
        [
          0.4,
          {
            drop: 0.62,
            yaw: -3.14,
            fR: [-0.75, 0.05, 0.1],
            hL: [0.3, 0.3, 0.3],
          },
        ],
        [0.6, { drop: 0.6, yaw: -6.283, fR: [-0.5, 0.05, 0.2] }],
      ],
    ),
    // mantis
    mantis_hooks: A(
      "punch",
      "snap",
      "mantis",
      0.55,
      0.25,
      [
        [0.12, 0.18, "hL", "high", 0.8],
        [0.26, 0.32, "hR", "high", 0.9],
        [0.38, 0.44, "hL", "high", 0.9],
      ],
      [
        [0.1, { hL: [0.1, 1.5, 0.6], fistL: 0.3, palmL: [0, -1, 0.4] }],
        [0.24, { hR: [-0.1, 1.5, 0.62], fistR: 0.3, hL: [0.1, 1.3, 0.3] }],
        [0.38, { hL: [0.08, 1.52, 0.64], fistL: 0.3, lean: 0.15 }],
      ],
    ),
    mantis_stamp: A(
      "kick",
      "open",
      "mantis",
      0.58,
      0.2,
      [[0.26, 0.34, "fR", "low", 2]],
      [
        [0.12, { fR: [-0.15, 0.55, 0.2], drop: 0.05 }],
        [0.3, { fR: [-0.1, 0.25, 0.75], lean: -0.1, drop: 0.1 }],
      ],
    ),
    mantis_pull: A(
      "punch",
      "turn",
      "mantis",
      0.7,
      -0.1,
      [[0.28, 0.4, "hL", "mid", 1.8]],
      [
        [0.14, { hL: [0.1, 1.35, 0.7], fistL: 0.5 }],
        [0.34, { hL: [0.48, 1.15, -0.05], fistL: 1, turn: 0.7, lean: -0.1 }],
        [0.5, { hL: [0.5, 1.12, -0.1], turn: 0.7 }],
      ],
    ),
    // eagle claw
    eagle_talon: A(
      "punch",
      "snap",
      "eagle",
      0.45,
      0.22,
      [[0.14, 0.22, "hR", "high", 1.1]],
      [
        [0.07, { hR: [-0.15, 1.5, 0.2], fistR: 0.4 }],
        [0.18, { hR: [-0.02, 1.55, 0.72], fistR: 0.4, lean: 0.2, turn: -0.25 }],
      ],
    ),
    eagle_twist: A(
      "punch",
      "turn",
      "eagle",
      0.72,
      0,
      [[0.3, 0.42, "hR", "mid", 1.8]],
      [
        [0.14, { hR: [-0.05, 1.3, 0.62], fistR: 0.6, hL: [0.08, 1.25, 0.55] }],
        [
          0.36,
          {
            hR: [-0.45, 1.15, 0.2],
            hL: [0.15, 1.1, 0.4],
            fist: 1,
            turn: -0.6,
            drop: 0.12,
          },
        ],
      ],
    ),
    eagle_lock: A(
      "punch",
      "floor",
      "eagle",
      0.9,
      0,
      [[0.4, 0.56, "hR", "low", 2]],
      [
        [0.16, { hR: [-0.05, 1.25, 0.6], hL: [0.08, 1.25, 0.55], fist: 0.8 }],
        [
          0.42,
          {
            hR: [-0.2, 0.8, 0.5],
            hL: [0.1, 0.85, 0.5],
            fist: 1,
            drop: 0.4,
            lean: 0.45,
            turn: -0.3,
          },
        ],
        [
          0.65,
          {
            hR: [-0.2, 0.55, 0.55],
            hL: [0.1, 0.6, 0.55],
            drop: 0.55,
            lean: 0.5,
          },
        ],
      ],
    ),
    // tai chi
    taichi_push: A(
      "punch",
      "drive",
      "taichi",
      0.72,
      0.25,
      [[0.34, 0.44, "hR", "mid", 2.8, { launch: 0.4 }]],
      [
        [
          0.18,
          {
            hL: [0.15, 1.2, 0.2],
            hR: [-0.15, 1.2, 0.2],
            fist: 0,
            drop: 0.18,
            lean: -0.08,
          },
        ],
        [
          0.38,
          {
            hL: [0.12, 1.3, 0.7],
            hR: [-0.12, 1.3, 0.7],
            fist: 0,
            palmL: [0, 0.3, 1],
            palmR: [0, 0.3, 1],
            lean: 0.25,
            drop: 0.12,
            fL: [0.15, 0, 0.34],
          },
        ],
      ],
    ),
    taichi_whip: A(
      "punch",
      "turn",
      "taichi",
      0.78,
      0,
      [[0.36, 0.48, "hL", "mid", 1.8]],
      [
        [
          0.16,
          {
            hR: [-0.45, 1.4, 0.3],
            fistR: 0.6,
            hL: [0.05, 1.25, 0.35],
            fistL: 0,
            turn: -0.3,
          },
        ],
        [
          0.42,
          {
            hL: [0.55, 1.35, 0.45],
            fistL: 0,
            palmL: [1, 0, 0],
            turn: 0.55,
            drop: 0.12,
          },
        ],
      ],
    ),
    taichi_throw: A(
      "punch",
      "floor",
      "taichi",
      0.95,
      -0.15,
      [[0.44, 0.6, "hL", "mid", 2]],
      [
        [0.18, { hL: [0.12, 1.3, 0.6], hR: [-0.12, 1.25, 0.5], fist: 0.4 }],
        [
          0.46,
          {
            hL: [0.45, 1.0, 0.1],
            hR: [-0.1, 1.0, 0.3],
            turn: 0.8,
            drop: 0.25,
            lean: -0.1,
          },
        ],
        [
          0.7,
          {
            hL: [0.5, 0.6, 0.3],
            hR: [0.05, 0.7, 0.45],
            turn: 0.9,
            drop: 0.35,
            lean: 0.3,
          },
        ],
      ],
    ),
    // drunken
    drunk_cup: A(
      "punch",
      "snap",
      "drunken",
      0.5,
      0.2,
      [[0.16, 0.24, "hR", "high", 1]],
      [
        [0.08, { hR: [-0.2, 1.45, 0.25], fistR: 0.5, tilt: 0.15, lean: -0.08 }],
        [
          0.2,
          {
            hR: [-0.04, 1.5, 0.66],
            fistR: 0.5,
            tilt: -0.1,
            lean: 0.15,
            turn: -0.2,
          },
        ],
      ],
    ),
    drunk_shoulder: A(
      "punch",
      "drive",
      "drunken",
      0.7,
      0.55,
      [[0.3, 0.42, "hR", "mid", 2.4, { launch: 0.2 }]],
      [
        [
          0.14,
          {
            tilt: 0.25,
            lean: -0.1,
            turn: 0.5,
            hR: [-0.3, 1.2, -0.1],
            hL: [0.3, 1.35, 0.2],
          },
        ],
        [
          0.34,
          {
            tilt: -0.1,
            lean: 0.35,
            turn: -0.9,
            drop: 0.12,
            hR: [-0.25, 1.25, 0.15],
            fL: [0.15, 0, 0.45],
          },
        ],
      ],
    ),
    drunk_backfist: A(
      "punch",
      "turn",
      "drunken",
      0.72,
      0.05,
      [[0.34, 0.44, "hR", "high", 1.8]],
      [
        [0.16, { yaw: 1.2, tilt: 0.2, hR: [0.2, 1.35, 0.2], fistR: 1 }],
        [
          0.38,
          { yaw: 2.4, tilt: -0.1, hR: [-0.55, 1.5, 0.45], fistR: 1, lean: 0.1 },
        ],
        [0.55, { yaw: 0.6 }],
      ],
    ),
    drunk_fallkick: A(
      "kick",
      "lift",
      "drunken",
      0.95,
      -0.2,
      [[0.44, 0.56, "fR", "high", 2.4, { launch: 1.1 }]],
      [
        [
          0.2,
          {
            drop: 0.5,
            lean: -0.45,
            hL: [0.4, 0.7, -0.3],
            hR: [-0.4, 0.7, -0.3],
          },
        ],
        [
          0.46,
          {
            drop: 0.65,
            lean: -0.7,
            pitch: -0.5,
            fR: [-0.08, 1.3, 0.55],
            hL: [0.45, 0.35, -0.35],
            hR: [-0.45, 0.35, -0.35],
          },
        ],
        [0.7, { drop: 0.4, lean: -0.3 }],
      ],
    ),
    // monkey
    monkey_flurry: A(
      "punch",
      "snap",
      "monkey",
      0.52,
      0.2,
      [
        [0.08, 0.13, "hL", "high", 0.6],
        [0.18, 0.23, "hR", "high", 0.6],
        [0.28, 0.33, "hL", "high", 0.6],
        [0.38, 0.43, "hR", "high", 0.7],
      ],
      [
        [0.08, { hL: [0.1, 1.45, 0.55], fistL: 0, drop: 0.2 }],
        [
          0.18,
          { hR: [-0.1, 1.45, 0.55], fistR: 0, hL: [0.2, 1.2, 0.2], drop: 0.22 },
        ],
        [0.28, { hL: [0.12, 1.5, 0.55], fistL: 0, drop: 0.2 }],
        [0.38, { hR: [-0.08, 1.5, 0.6], fistR: 0, drop: 0.2 }],
      ],
    ),
    monkey_hop: A(
      "punch",
      "turn",
      "monkey",
      0.8,
      0.4,
      [[0.46, 0.56, "hR", "mid", 1.8]],
      [
        [
          0.2,
          {
            lift: 0.35,
            yaw: 1.6,
            drop: 0.1,
            hL: [0.3, 1.2, 0.2],
            hR: [-0.3, 1.2, 0.2],
            fist: 0,
          },
        ],
        [
          0.46,
          {
            lift: 0,
            yaw: 3.14,
            drop: 0.25,
            hL: [0.12, 1.15, 0.7],
            hR: [-0.12, 1.15, 0.7],
            fist: 0,
          },
        ],
        [0.65, { yaw: 3.14, drop: 0.15 }],
        [0.8, { yaw: 6.283 }],
      ],
    ),
    monkey_knee: A(
      "kick",
      "lift",
      "monkey",
      0.68,
      0.3,
      [[0.3, 0.42, "fR", "high", 2.4, { launch: 1 }]],
      [
        [
          0.14,
          { drop: 0.35, lean: 0.2, hL: [0.3, 1.0, 0.3], hR: [-0.3, 1.0, 0.3] },
        ],
        [
          0.34,
          {
            lift: 0.45,
            fR: [-0.12, 1.25, 0.45],
            lean: -0.1,
            hL: [0.3, 1.6, 0.2],
            hR: [-0.3, 1.6, 0.2],
            fist: 0.4,
          },
        ],
      ],
    ),
    monkey_roll: A(
      "special",
      "floor",
      "monkey",
      0.9,
      0.6,
      [[0.42, 0.58, "fR", "low", 2]],
      [
        [
          0.18,
          {
            drop: 0.6,
            lean: 0.5,
            pitch: 0.8,
            hL: [0.3, 0.4, 0.5],
            hR: [-0.3, 0.4, 0.5],
          },
        ],
        [
          0.42,
          {
            drop: 0.75,
            pitch: 3.14,
            fR: [-0.15, 0.3, 0.6],
            fL: [0.15, 0.3, 0.6],
          },
        ],
        [0.7, { drop: 0.55, pitch: 6.283, lean: 0.3 }],
      ],
    ),
  };
  // his reaction to each (a few kinds of blow, each with its own lean, turn and fall)
  const snapBack = (k = 1) =>
    R(0.45, -0.1 * k, [
      [0.07, { lean: -0.25 * k, turn: -0.3 * k, tilt: 0.1, ...guard }],
      [0.22, { lean: -0.12 * k, turn: -0.12 * k }],
    ]);
  const driven = (back, fold) =>
    R(0.85, -back, [
      [
        0.1,
        {
          lean: fold ? 0.55 : -0.4,
          drop: fold ? 0.12 : 0.04,
          hL: [0.25, 1.1, fold ? 0.35 : -0.05],
          hR: [-0.25, 1.1, fold ? 0.35 : -0.05],
          fist: 0.4,
          fR: [-0.17, 0.06, -0.45],
        },
      ],
      [0.42, { lean: fold ? 0.15 : -0.2, fL: [0.13, 0.08, -0.38] }],
    ]);
  const turned = (yaw, drop = 0) =>
    R(0.9, -0.2, [
      [
        0.14,
        {
          yaw: -yaw * 0.6,
          tilt: 0.3,
          lean: -0.15,
          hL: [0.5, 1.3, 0],
          hR: [-0.5, 1.3, 0],
          fist: 0.3,
        },
      ],
      [0.45, { yaw: -yaw, drop }],
      [0.75, { yaw: -yaw }],
    ]);
  const launched = (up) =>
    R(0.85, -0.3, [
      [
        0.1,
        {
          pitch: -0.45,
          lean: -0.5,
          lift: up,
          hL: [0.5, 1.45, -0.1],
          hR: [-0.5, 1.45, -0.1],
          fist: 0.2,
        },
      ],
      [0.45, { pitch: -0.15, lift: 0, lean: -0.2 }],
    ]);
  const felled = (fwd) =>
    R(1.1, fwd ? 0.2 : -0.2, [
      [
        0.14,
        {
          pitch: fwd ? 0.5 : -0.6,
          lean: fwd ? 0.6 : -0.4,
          drop: 0.3,
          hL: [0.5, 0.9, fwd ? 0.3 : -0.2],
          hR: [-0.5, 0.9, fwd ? 0.3 : -0.2],
          fist: 0.1,
        },
      ],
      [0.45, { drop: 0.6, lean: 0.2, pitch: fwd ? 0.2 : -0.2 }],
      [0.85, { drop: 0.25 }],
    ]);
  const reactions = {
    r_wc_chain: snapBack(1.2),
    r_crane_beak: snapBack(0.9),
    r_tiger_rake: R(0.5, -0.1, [
      [
        0.08,
        {
          lean: -0.2,
          turn: -0.2,
          pitch: 0.15,
          hL: [0.2, 1.5, 0.25],
          hR: [-0.2, 1.5, 0.25],
          fist: 0.2,
        },
      ],
      [0.26, { lean: -0.1 }],
    ]),
    r_snake_strike: R(0.5, -0.05, [
      [
        0.06,
        {
          lean: -0.15,
          pitch: -0.2,
          hL: [0.1, 1.4, 0.2],
          hR: [-0.1, 1.38, 0.2],
          fist: 0.3,
        },
      ],
      [0.24, { lean: -0.05 }],
    ]),
    r_mantis_hooks: snapBack(1.1),
    r_eagle_talon: snapBack(1),
    r_drunk_cup: snapBack(0.8),
    r_monkey_flurry: R(0.55, -0.1, [
      [0.08, { lean: -0.15, turn: -0.2, tilt: 0.2, ...guard }],
      [0.2, { turn: 0.15, tilt: -0.15 }],
      [0.34, { turn: -0.1 }],
    ]),
    r_wc_paksau: R(0.7, -0.35, [
      [
        0.08,
        {
          lean: -0.45,
          turn: -0.45,
          tilt: 0.15,
          hL: [0.2, 1.0, 0.2],
          hR: [-0.4, 1.3, -0.1],
          fist: 0.3,
          fR: [-0.17, 0.06, -0.4],
        },
      ],
      [0.35, { lean: -0.25 }],
    ]),
    r_snake_coil: R(0.7, -0.3, [
      [
        0.08,
        {
          lean: -0.4,
          pitch: -0.15,
          hL: [0.45, 1.4, -0.1],
          hR: [-0.45, 1.35, -0.1],
          fist: 0.3,
        },
      ],
      [0.35, { lean: -0.2 }],
    ]),
    r_mantis_stamp: R(0.8, -0.05, [
      [
        0.1,
        {
          drop: 0.35,
          tilt: 0.25,
          lean: 0.15,
          fR: [-0.25, 0.15, 0.2],
          hL: [0.4, 1.2, 0.1],
          hR: [-0.35, 1.2, 0],
        },
      ],
      [0.45, { drop: 0.4, lean: 0.2, fR: [-0.17, 0, 0.3] }],
    ]),
    r_wc_heelkick: driven(0.9, true),
    r_tiger_double: driven(1.2, false),
    r_dragon_palm: driven(1.1, false),
    r_taichi_push: driven(1.6, false),
    r_drunk_shoulder: driven(1.2, true),
    r_wc_lapsau: turned(3.14),
    r_crane_wing: turned(1.6),
    r_mantis_pull: turned(3.14, 0.1),
    r_eagle_twist: turned(2.4, 0.25),
    r_taichi_whip: turned(1.8),
    r_drunk_backfist: turned(1.4),
    r_monkey_hop: R(0.85, -0.6, [
      [
        0.1,
        {
          lean: 0.45,
          drop: 0.08,
          hL: [0.3, 1.2, 0.3],
          hR: [-0.3, 1.2, 0.3],
          fist: 0.3,
        },
      ],
      [0.45, { lean: 0.2, fL: [0.13, 0.06, -0.35] }],
    ]),
    r_crane_kick: launched(0.25),
    r_dragon_rise: launched(0.4),
    r_drunk_fallkick: launched(0.35),
    r_monkey_knee: launched(0.3),
    r_tiger_pounce: felled(false),
    r_snake_sweep: felled(false),
    r_dragon_tail: felled(false),
    r_eagle_lock: felled(true),
    r_taichi_throw: felled(true),
    r_monkey_roll: felled(true),
  };
  return { defs, reactions };
}
