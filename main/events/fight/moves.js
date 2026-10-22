/* THE FIGHT, the moves: every move either fighter makes, as an animation clip on the shared skeleton, with what the
   fight needs to know about it.
     loadMoves(THREE, {smith, you}) -> Promise<{defs, def(name), clip(name, body), names}>   (smith, you: their glTFs)
   Two kinds:
   - motion capture (main/models/moves.glb, the Motifect pack baked by tools/moves.py): the kicks, the knee and elbow,
     the throws and takedowns, each also mirrored (<name>_m). Where they hit is found here: the frame where a hand or
     foot reaches furthest out in front, and which one. And in the same file, the everyday loops from the Quaternius
     Universal Animation Library: walk, idle, run, jog (each with its pace: the speed its feet step at, m/s).
   - keyed by hand (HAND below), in body.js's posing language: the punches, guards and parries, the hits taken, the
     falls and getting up, the flip, the beckon, the energy ball, the throat, the hammer throw, flight. Baked into clips
     here, once, by posing a body frame by frame.
   A def: {name, kind, dur, speed, loop, hold, hits:[{t0, t1, limb:'hL'|'hR'|'fL'|'fR', reach, height, force, launch,
   unblockable, guardBreak}], chain:[t0, t1] (when the next move can follow), travel (metres forward over the move, or
   the motion capture's own curve, scaled), tell:[t0, t1] (what the other one can read), air, release (a throw: when the
   one thrown is let go)}. Times are in the clip's
   own seconds; `speed` plays it faster (the fight divides by it). */
import { makeBody, NEUTRAL, LIMB_BONES } from "./body.js";
import { bump } from "./geom.js";
import { reactions } from "./reactions.js";
import { styleAttacks } from "./styles.js";

const FPS = 60; // (the hand-keyed moves, baked: a pose for every frame the screen shows)
// building blocks
const B = {
  stance: {
    hL: [0.14, 1.44, 0.33],
    hR: [-0.13, 1.39, 0.24],
    fL: [0.13, 0, 0.22],
    fR: [-0.17, 0, -0.24],
    drop: 0.08,
    lean: 0.1,
    turn: 0.32,
    tilt: 0,
    fist: 1,
    elbow: 1,
  },
  guard: {
    hL: [0.11, 1.47, 0.32],
    hR: [-0.11, 1.45, 0.29],
    fL: [0.13, 0, 0.2],
    fR: [-0.16, 0, -0.22],
    drop: 0.1,
    lean: 0.18,
    turn: 0.12,
    fist: 1,
    elbow: 1,
  },
  jab: {
    hL: [0.03, 1.58, 0.66],
    hR: [-0.13, 1.4, 0.2],
    lean: 0.24,
    turn: 0.55,
    drop: 0.07,
    fL: [0.14, 0, 0.3],
  },
  cross: {
    hL: [0.14, 1.42, 0.2],
    hR: [-0.02, 1.58, 0.64],
    lean: 0.3,
    turn: -0.45,
    tilt: -0.06,
    fL: [0.14, 0, 0.3],
    fR: [-0.18, 0, -0.22],
  },
  blockHigh: {
    hL: [0.06, 1.62, 0.3],
    hR: [-0.07, 1.6, 0.28],
    elbow: 1.4,
    fist: 1,
    lean: 0.04,
    drop: 0.1,
    turn: 0.1,
  },
  blockLow: {
    hL: [0.12, 1.15, 0.36],
    hR: [-0.1, 1.12, 0.34],
    drop: 0.16,
    lean: 0.22,
    elbow: 1.2,
  },
  windHeavy: {
    hR: [-0.34, 1.36, -0.32],
    hL: [0.14, 1.45, 0.32],
    turn: 0.75,
    drop: 0.12,
    lean: 0.04,
  },
  heavy: {
    hR: [0, 1.56, 0.78],
    hL: [0.16, 1.4, 0.15],
    lean: 0.38,
    turn: -0.65,
    fL: [0.15, 0, 0.38],
    fR: [-0.17, 0, -0.18],
  },
  cannonWind: {
    hR: [-0.38, 1.3, -0.45],
    hL: [0.32, 1.48, 0.36],
    turn: 0.95,
    drop: 0.22,
    lean: -0.06,
    fR: [-0.2, 0, -0.34],
  },
  cannon: {
    hR: [0, 1.62, 0.9],
    hL: [0.2, 1.35, -0.05],
    lean: 0.45,
    turn: -0.75,
    drop: 0.04,
    fL: [0.15, 0, 0.45],
    fR: [-0.18, 0, -0.15],
  },
  lying: {
    pitch: -1.5,
    lift: -0.82,
    fL: [0.17, 0.04, -0.08],
    fR: [-0.15, 0.1, 0.06],
    hL: [0.45, 1.1, -0.3],
    hR: [-0.45, 1.1, -0.3],
    fist: 0.2,
    lean: 0,
    turn: 0,
    drop: 0,
  },
  gather: {
    hL: [0.16, 1.36, 0.36],
    hR: [-0.16, 1.14, 0.44],
    drop: 0.16,
    lean: 0.15,
    turn: 0,
    fist: 0,
  },
  fly: {
    pitch: 1.45,
    hR: [-0.04, 2.05, 0.12],
    hL: [0.22, 1.05, 0.02],
    fL: [0.08, 0, -0.05],
    fR: [-0.08, 0.04, -0.08],
    fist: 1,
    lean: 0,
    turn: 0,
    drop: 0,
  },
  rise: {
    pitch: 0.1,
    hL: [0.18, 0.95, 0.1],
    hR: [-0.18, 0.95, 0.1],
    fL: [0.07, 0, 0],
    fR: [-0.07, 0.15, 0.12],
    fist: 1,
    lean: 0,
    turn: 0,
    drop: 0,
  },
  dive: {
    pitch: 2.3,
    hR: [-0.06, 2.0, 0.1],
    hL: [0.06, 2.0, 0.1],
    fL: [0.06, 0, -0.05],
    fR: [-0.06, 0, -0.05],
    fist: 1,
    lean: 0,
    turn: 0,
    drop: 0,
  },
};
const P = (base, o = {}) => ({
  ...NEUTRAL,
  ...(typeof base === "string" ? B[base] : base),
  ...o,
});
export const LYING = P("lying"); // on his back in the road (the crowd's beaten copies lie so too)
const mirror = (p) => {
  const m = { ...p };
  for (const [a, b] of [
    ["hL", "hR"],
    ["fL", "fR"],
    ["fistL", "fistR"],
    ["palmL", "palmR"],
  ]) {
    const x = p[a],
      y = p[b];
    m[a] = Array.isArray(y) ? [-y[0], y[1], y[2]] : y;
    m[b] = Array.isArray(x) ? [-x[0], x[1], x[2]] : x;
  }
  ["turn", "tilt", "yaw", "roll"].forEach((k) => {
    if (m[k]) m[k] = -m[k];
  });
  return m;
};

// the hand-keyed moves: keys [t, pose] (a third entry, once its ease, is no longer used: at() curves through the keys)
const HAND = {
  stance: {
    kind: "move",
    loop: true,
    dur: 1.6,
    keys: [
      [0, P("stance")],
      [
        0.8,
        P("stance", {
          drop: 0.1,
          hL: [0.14, 1.42, 0.32],
          hR: [-0.13, 1.37, 0.23],
        }),
      ],
      [1.6, P("stance")],
    ],
  },
  step_f: {
    kind: "move",
    loop: true,
    dur: 0.6,
    keys: [
      [0, P("stance")],
      [
        0.3,
        P("stance", {
          fL: [0.13, 0.06, 0.34],
          fR: [-0.17, 0, -0.14],
          drop: 0.06,
        }),
      ],
      [0.6, P("stance")],
    ],
  },
  step_b: {
    kind: "move",
    loop: true,
    dur: 0.6,
    keys: [
      [0, P("stance")],
      [
        0.3,
        P("stance", {
          fL: [0.13, 0, 0.1],
          fR: [-0.17, 0.06, -0.36],
          drop: 0.06,
        }),
      ],
      [0.6, P("stance")],
    ],
  },
  step_l: {
    kind: "move",
    loop: true,
    dur: 0.6,
    keys: [
      [0, P("stance")],
      [
        0.3,
        P("stance", {
          fL: [0.26, 0.06, 0.22],
          fR: [-0.06, 0, -0.24],
          drop: 0.06,
        }),
      ],
      [0.6, P("stance")],
    ],
  },
  step_r: {
    kind: "move",
    loop: true,
    dur: 0.6,
    keys: [
      [0, P("stance")],
      [
        0.3,
        P("stance", {
          fL: [0.02, 0, 0.22],
          fR: [-0.3, 0.06, -0.24],
          drop: 0.06,
        }),
      ],
      [0.6, P("stance")],
    ],
  },
  // punches
  jab: {
    kind: "punch",
    dur: 0.36,
    travel: 0.24,
    tell: [0, 0.07],
    chain: [0.16, 0.36],
    hits: [{ t0: 0.07, t1: 0.16, limb: "hL", height: "high", force: 1 }],
    keys: [
      [0, P("stance")],
      [0.1, P("stance", B.jab), "out"],
      [0.2, P("stance", B.jab)],
      [0.36, P("stance")],
    ],
  },
  cross: {
    kind: "punch",
    dur: 0.42,
    travel: 0.27,
    tell: [0, 0.1],
    chain: [0.2, 0.42],
    hits: [{ t0: 0.1, t1: 0.2, limb: "hR", height: "high", force: 1.4 }],
    keys: [
      [0, P("stance")],
      [0.13, P("stance", B.cross), "out"],
      [0.24, P("stance", B.cross)],
      [0.42, P("stance")],
    ],
  },
  hook_l: {
    kind: "punch",
    dur: 0.5,
    travel: 0.18,
    tell: [0, 0.16],
    chain: [0.27, 0.5],
    hits: [{ t0: 0.18, t1: 0.27, limb: "hL", height: "high", force: 1.8 }],
    keys: [
      [0, P("stance")],
      [0.12, P("stance", { hL: [0.36, 1.5, 0.22], turn: 0.7 })],
      [
        0.24,
        P("stance", { hL: [-0.12, 1.55, 0.48], turn: -0.45, lean: 0.2 }),
        "out",
      ],
      [0.32, P("stance", { hL: [-0.14, 1.53, 0.44], turn: -0.5, lean: 0.2 })],
      [0.5, P("stance")],
    ],
  },
  hook_r: {
    kind: "punch",
    dur: 0.5,
    travel: 0.18,
    tell: [0, 0.16],
    chain: [0.27, 0.5],
    hits: [{ t0: 0.18, t1: 0.27, limb: "hR", height: "high", force: 1.8 }],
    keys: [
      [0, P("stance")],
      [0.12, P("stance", { hR: [-0.4, 1.45, 0.1], turn: 0.55 })],
      [0.24, P("stance", { hR: [0.2, 1.58, 0.58], turn: -0.55, lean: 0.2 })],
      [0.32, P("stance", { hR: [0.22, 1.56, 0.54], turn: -0.6, lean: 0.2 })],
      [0.5, P("stance")],
    ],
  }, // (reaching out in front of your eyes)
  uppercut: {
    kind: "punch",
    dur: 0.52,
    travel: 0.15,
    tell: [0, 0.2],
    chain: [0.32, 0.52],
    hits: [
      { t0: 0.22, t1: 0.32, limb: "hR", height: "high", force: 2, launch: 0.6 },
    ],
    keys: [
      [0, P("stance")],
      [
        0.16,
        P("stance", {
          hR: [-0.14, 1.02, 0.3],
          drop: 0.2,
          lean: 0.3,
          turn: 0.1,
        }),
      ],
      [
        0.28,
        P("stance", {
          hR: [-0.03, 1.7, 0.42],
          drop: 0.02,
          lean: 0.02,
          turn: -0.35,
          lift: 0.04,
        }),
        "out",
      ],
      [0.52, P("stance")],
    ],
  },
  palm: {
    kind: "punch",
    dur: 0.5,
    travel: 0.3,
    tell: [0, 0.16],
    chain: [0.3, 0.5],
    hits: [
      { t0: 0.22, t1: 0.3, limb: "hR", height: "mid", force: 2.4, launch: 0.4 },
    ],
    keys: [
      [0, P("stance")],
      [0.14, P("stance", { hR: [-0.25, 1.35, -0.05], turn: 0.5 })],
      [
        0.26,
        P("stance", {
          hR: [0, 1.42, 0.74],
          fistR: 0.05,
          fistL: 1,
          lean: 0.34,
          turn: -0.55,
          fL: [0.15, 0, 0.36],
        }),
        "out",
      ],
      [0.5, P("stance", { fistR: 1, fistL: 1 })],
    ],
  },
  heavy_wind: {
    kind: "wind",
    dur: 0.5,
    hold: true,
    tell: [0, 0.5],
    keys: [
      [0, P("stance")],
      [0.5, P("stance", B.windHeavy)],
    ],
  },
  heavy_hit: {
    kind: "punch",
    dur: 0.45,
    travel: 0.25,
    tell: [0, 0.05],
    chain: [0.26, 0.45],
    hits: [
      {
        t0: 0.08,
        t1: 0.18,
        limb: "hR",
        height: "high",
        force: 3,
        guardBreak: true,
        launch: 0.5,
      },
    ],
    keys: [
      [0, P("stance", B.windHeavy)],
      [0.12, P("stance", { ...B.heavy, hR: [0, 1.6, 0.92], lean: 0.3 })],
      [0.26, P("stance", { ...B.heavy, hR: [0, 1.6, 0.92], lean: 0.3 })],
      [0.45, P("stance")],
    ],
  }, // (out in front of your eyes)
  cannon_wind: {
    kind: "wind",
    dur: 0.8,
    hold: true,
    tell: [0, 0.8],
    keys: [
      [0, P("stance")],
      [0.8, P("stance", B.cannonWind)],
    ],
  },
  cannon_hit: {
    kind: "special",
    dur: 0.6,
    travel: 0.5,
    tell: [0, 0.04],
    chain: [0.4, 0.6],
    hits: [
      {
        t0: 0.1,
        t1: 0.22,
        limb: "hR",
        height: "high",
        force: 6,
        unblockable: true,
        launch: 2,
      },
    ],
    keys: [
      [0, P("stance", B.cannonWind)],
      [0.16, P("stance", B.cannon), "out"],
      [0.36, P("stance", B.cannon)],
      [0.6, P("stance")],
    ],
  },
  // guards
  // the tells: the moment before a blow, held while he waits to throw it (which hand or foot, read from the shoulders and the weight)
  tell_hL: {
    kind: "wind",
    dur: 0.2,
    hold: true,
    keys: [
      [0, P("stance")],
      [
        0.2,
        P("stance", {
          hL: [0.15, 1.5, 0.13],
          turn: 0.46,
          drop: 0.12,
          lean: 0.06,
        }),
        "out",
      ],
    ],
  },
  tell_hR: {
    kind: "wind",
    dur: 0.2,
    hold: true,
    keys: [
      [0, P("stance")],
      [
        0.2,
        P("stance", {
          hR: [-0.24, 1.44, -0.04],
          turn: 0.64,
          drop: 0.12,
          lean: 0.06,
        }),
        "out",
      ],
    ],
  },
  tell_fL: {
    kind: "wind",
    dur: 0.2,
    hold: true,
    keys: [
      [0, P("stance")],
      [
        0.2,
        P("stance", {
          drop: 0.17,
          lean: -0.05,
          turn: 0.2,
          fL: [0.13, 0.05, 0.16],
          hL: [0.15, 1.5, 0.24],
        }),
        "out",
      ],
    ],
  },
  tell_fR: {
    kind: "wind",
    dur: 0.2,
    hold: true,
    keys: [
      [0, P("stance")],
      [
        0.2,
        P("stance", {
          drop: 0.17,
          lean: -0.05,
          turn: 0.52,
          fR: [-0.18, 0.05, -0.3],
          hR: [-0.15, 1.46, 0.1],
        }),
        "out",
      ],
    ],
  },
  // the automatic blocks (blocks.js picks one for each blow): kung fu from every style, each about half a second, each
  // with what it answers (straight punches, hooks, blows to the body, low blows, kicks, close blows; long: his long
  // attacks, blocked on the beat), its style and the side of you it covers ('L', 'R', or 'both'); one made for one arm
  // is mirrored (_m) for the other. Posed to happen up
  // in front of your own eyes (hands 40 to 60 cm out, about eye height), each with a shape of its own
  // wing chun: the slap, flat palm down across the centre line
  blk_slap: {
    kind: "block",
    does: "block",
    covers: "R",
    style: "wingchun",
    answers: ["straight", "body"],
    dur: 0.45,
    keys: [
      [0, P("stance")],
      [
        0.1,
        P("stance", {
          hR: [-0.06, 1.66, 0.46],
          fistR: 0,
          palmR: [0.4, -0.9, 0],
          turn: 0.1,
          lean: 0.06,
        }),
      ],
      [
        0.24,
        P("stance", {
          hR: [0.06, 1.5, 0.56],
          fistR: 0,
          palmR: [0.5, -0.85, 0],
          turn: 0.18,
          lean: 0.1,
          drop: 0.06,
        }),
      ],
      [0.45, P("stance")],
    ],
  },
  // wing chun: the outward turn, the forearm rolling up and out, palm up
  blk_turn: {
    kind: "block",
    does: "block",
    covers: "L",
    style: "wingchun",
    answers: ["straight"],
    dur: 0.45,
    keys: [
      [0, P("stance")],
      [
        0.1,
        P("stance", {
          hL: [0.04, 1.56, 0.48],
          fistL: 0,
          palmL: [0, 0.9, 0.3],
          elbow: 0.6,
        }),
      ],
      [
        0.24,
        P("stance", {
          hL: [0.08, 1.68, 0.54],
          fistL: 0,
          palmL: [0.3, 0.95, 0],
          elbow: 0.6,
          turn: -0.12,
          lean: 0.04,
        }),
      ],
      [0.45, P("stance")],
    ],
  },
  // wing chun: the low sweep, the arm cutting down and out across the bottom of the view
  blk_low: {
    kind: "block",
    does: "block",
    covers: "R",
    style: "wingchun",
    answers: ["low", "body"],
    dur: 0.45,
    keys: [
      [0, P("stance")],
      [
        0.1,
        P("stance", {
          hR: [0.06, 1.5, 0.5],
          fistR: 0,
          palmR: [-0.3, -0.95, 0],
          drop: 0.1,
          lean: 0.12,
        }),
      ],
      [
        0.24,
        P("stance", {
          hR: [-0.22, 1.34, 0.58],
          fistR: 0,
          palmR: [-0.6, -0.8, 0],
          drop: 0.16,
          lean: 0.2,
          turn: 0.1,
        }),
      ],
      [0.45, P("stance")],
    ],
  },
  // crane: the wing, the whole arm sweeping out wide from the middle
  blk_wing: {
    kind: "block",
    does: "block",
    covers: "L",
    style: "crane",
    answers: ["hook", "kick"],
    dur: 0.45,
    keys: [
      [0, P("stance")],
      [
        0.1,
        P("stance", {
          hL: [-0.04, 1.62, 0.52],
          fistL: 0,
          palmL: [0.95, 0, -0.3],
          elbow: 0.3,
          hR: [-0.1, 1.42, 0.3],
        }),
      ],
      [
        0.24,
        P("stance", {
          hL: [0.34, 1.6, 0.5],
          fistL: 0,
          palmL: [0.95, 0, -0.3],
          elbow: 0.15,
          turn: 0.16,
          lean: 0.02,
          hR: [-0.1, 1.4, 0.28],
        }),
      ],
      [0.45, P("stance")],
    ],
  },
  // crane: on one leg, the knee up, both arms spread like wings, hands hanging
  blk_crane: {
    kind: "block",
    does: "block",
    covers: "L",
    style: "crane",
    answers: ["low"],
    dur: 0.5,
    keys: [
      [0, P("stance")],
      [
        0.12,
        P("stance", {
          fL: [0.13, 0.45, 0.26],
          hL: [0.2, 1.58, 0.5],
          hR: [-0.2, 1.58, 0.5],
          fistL: 0.25,
          fistR: 0.25,
          palmL: [0, -1, 0],
          palmR: [0, -1, 0],
          lean: -0.02,
        }),
      ],
      [
        0.3,
        P("stance", {
          fL: [0.13, 0.56, 0.32],
          hL: [0.28, 1.54, 0.48],
          hR: [-0.28, 1.54, 0.48],
          fistL: 0.25,
          fistR: 0.25,
          palmL: [0, -1, 0],
          palmR: [0, -1, 0],
          lean: -0.02,
          turn: 0.06,
        }),
      ],
      [0.5, P("stance")],
    ],
  },
  // tiger: the claw raised high, slammed down onto his arm; the other hand chambered at the hip
  blk_claw: {
    kind: "block",
    does: "block",
    covers: "R",
    style: "tiger",
    answers: ["body", "straight"],
    dur: 0.45,
    keys: [
      [0, P("stance")],
      [
        0.1,
        P("stance", {
          hR: [-0.02, 1.82, 0.44],
          fistR: 0.5,
          hL: [0.18, 1.12, 0.06],
          fistL: 1,
        }),
      ],
      [
        0.24,
        P("stance", {
          hR: [0, 1.42, 0.62],
          fistR: 0.55,
          palmR: [0, -1, 0],
          hL: [0.18, 1.1, 0.04],
          fistL: 1,
          drop: 0.12,
          lean: 0.24,
          turn: -0.1,
        }),
      ],
      [0.45, P("stance")],
    ],
  },
  // snake: the arm coiling along his and sliding in, fingers together, to his throat
  blk_snake: {
    kind: "block",
    does: "block",
    covers: "L",
    style: "snake",
    answers: ["straight"],
    dur: 0.45,
    keys: [
      [0, P("stance")],
      [
        0.1,
        P("stance", {
          hL: [0.18, 1.52, 0.44],
          fistL: 0,
          palmL: [-0.4, -0.9, 0],
          elbow: 0.7,
        }),
      ],
      [
        0.24,
        P("stance", {
          hL: [-0.04, 1.6, 0.7],
          fistL: 0,
          palmL: [-0.15, -0.95, 0.2],
          elbow: 0.5,
          turn: -0.2,
          lean: 0.2,
          fL: [0.15, 0, 0.34],
        }),
      ],
      [0.45, P("stance")],
    ],
  },
  // dragon: a big circle of the arm, from high across you, down through the middle and out
  blk_dragon: {
    kind: "block",
    does: "block",
    covers: "L",
    style: "dragon",
    answers: ["body"],
    dur: 0.55,
    keys: [
      [0, P("stance")],
      [
        0.1,
        P("stance", {
          hL: [-0.24, 1.72, 0.46],
          fistL: 0.2,
          palmL: [-0.6, 0.2, 0.7],
          turn: -0.2,
        }),
      ],
      [
        0.22,
        P("stance", {
          hL: [0, 1.36, 0.58],
          fistL: 0,
          palmL: [0.3, -0.9, 0.2],
          drop: 0.16,
          lean: 0.14,
        }),
      ],
      [
        0.36,
        P("stance", {
          hL: [0.24, 1.32, 0.56],
          fistL: 0,
          palmL: [0.9, -0.3, -0.2],
          turn: 0.24,
          drop: 0.2,
          lean: 0.12,
          fL: [0.18, 0, 0.3],
        }),
      ],
      [0.55, P("stance")],
    ],
  },
  // mantis: the hooked hand catching his wrist out in front, and dragging it across and past
  blk_hook: {
    kind: "block",
    does: "block",
    covers: "L",
    style: "mantis",
    answers: ["straight"],
    opens: 0.35,
    dur: 0.45,
    keys: [
      [0, P("stance")],
      [
        0.1,
        P("stance", {
          hL: [0.02, 1.62, 0.6],
          fistL: 0.6,
          palmL: [-0.3, -0.6, 0.7],
          lean: 0.1,
        }),
      ],
      [
        0.25,
        P("stance", {
          hL: [0.22, 1.46, 0.44],
          fistL: 0.75,
          turn: 0.4,
          lean: -0.04,
          fL: [0.18, 0, 0.12],
        }),
      ],
      [0.45, P("stance")],
    ],
  },
  // eagle claw: the claw catching his wrist high, then twisting it down and in
  blk_eagle: {
    kind: "block",
    does: "block",
    covers: "L",
    style: "eagle",
    answers: ["straight", "close"],
    dur: 0.5,
    keys: [
      [0, P("stance")],
      [
        0.1,
        P("stance", {
          hL: [0.06, 1.72, 0.56],
          fistL: 0.55,
          palmL: [0, -1, 0],
          lean: 0.1,
        }),
      ],
      [
        0.28,
        P("stance", {
          hL: [0.02, 1.3, 0.56],
          fistL: 0.75,
          palmL: [0.3, 0.9, 0],
          turn: 0.08,
          drop: 0.12,
          lean: 0.12,
        }),
      ],
      [0.5, P("stance")],
    ],
  },
  // tai chi: rolling back, both hands following his arm on past you as the waist turns (his long attacks)
  blk_taichi: {
    kind: "block",
    does: "block",
    covers: "L",
    style: "taichi",
    answers: ["long"],
    dur: 0.6,
    keys: [
      [0, P("stance")],
      [
        0.14,
        P("stance", {
          hL: [0.14, 1.6, 0.54],
          hR: [-0.02, 1.48, 0.46],
          fistL: 0,
          fistR: 0,
          palmL: [-0.7, 0, 0.7],
          palmR: [0, 1, 0],
          lean: 0.06,
        }),
      ],
      [
        0.36,
        P("stance", {
          hL: [-0.06, 1.52, 0.5],
          hR: [-0.24, 1.42, 0.4],
          fistL: 0,
          fistR: 0,
          palmL: [-0.7, -0.3, 0.6],
          palmR: [0, 0.9, 0.3],
          turn: -0.3,
          drop: 0.14,
          lean: -0.04,
          fR: [-0.2, 0, -0.34],
        }),
      ],
      [0.6, P("stance")],
    ],
  },
  // drunken: the cup raised to drink, the forearm lifting his punch up over you
  blk_cup: {
    kind: "block",
    does: "block",
    covers: "L",
    style: "drunken",
    answers: ["straight"],
    dur: 0.5,
    keys: [
      [0, P("stance")],
      [
        0.12,
        P("stance", {
          hL: [0.08, 1.58, 0.46],
          fistL: 0.45,
          palmL: [-0.2, 0, -1],
          elbow: 1.4,
          hR: [-0.2, 1.12, 0.2],
          fistR: 0.45,
          tilt: 0.12,
        }),
      ],
      [
        0.3,
        P("stance", {
          hL: [0.04, 1.74, 0.48],
          fistL: 0.45,
          palmL: [-0.2, 0.3, -0.9],
          elbow: 1.4,
          hR: [-0.2, 1.1, 0.18],
          fistR: 0.45,
          lean: -0.14,
          tilt: 0.2,
          drop: 0.06,
        }),
      ],
      [0.5, P("stance")],
    ],
  },
  // drunken: the sway, leaning far back as it goes by, hands loose out in front
  blk_sway: {
    kind: "block",
    does: "block",
    covers: "L",
    style: "drunken",
    answers: ["straight", "hook"],
    dur: 0.5,
    keys: [
      [0, P("stance")],
      [
        0.12,
        P("stance", {
          lean: -0.36,
          tilt: 0.2,
          hL: [0.18, 1.36, 0.72],
          hR: [-0.2, 1.24, 0.66],
          fistL: 0.4,
          fistR: 0.3,
          fL: [0.15, 0, 0.32],
          fR: [-0.2, 0, -0.36],
          drop: 0.04,
        }),
      ],
      [
        0.3,
        P("stance", {
          lean: -0.42,
          tilt: 0.24,
          hL: [0.2, 1.32, 0.74],
          hR: [-0.22, 1.2, 0.68],
          fistL: 0.4,
          fistR: 0.3,
          drop: 0.06,
        }),
      ],
      [0.5, P("stance")],
    ],
  },
  // drunken: leaning in, shoulder first, smothering it before it's thrown, forearms stacked
  blk_lean: {
    kind: "block",
    does: "block",
    covers: "both",
    style: "drunken",
    answers: ["close", "body"],
    dur: 0.5,
    keys: [
      [0, P("stance")],
      [
        0.12,
        P("stance", {
          lean: 0.3,
          turn: -0.24,
          tilt: -0.14,
          drop: 0.12,
          hL: [0.2, 1.4, 0.56],
          hR: [-0.06, 1.5, 0.6],
          fistL: 0.45,
          fistR: 0.45,
          fL: [0.15, 0, 0.36],
        }),
      ],
      [
        0.3,
        P("stance", {
          lean: 0.36,
          turn: -0.3,
          tilt: -0.18,
          drop: 0.14,
          hL: [0.22, 1.36, 0.58],
          hR: [-0.04, 1.46, 0.62],
          fistL: 0.45,
          fistR: 0.45,
          fL: [0.15, 0, 0.36],
        }),
      ],
      [0.5, P("stance")],
    ],
  },
  // drunken: the arm draped high over his like a friend's, then him pulled down after it
  blk_drape: {
    kind: "block",
    does: "block",
    covers: "L",
    style: "drunken",
    answers: ["straight", "hook"],
    opens: 0.3,
    dur: 0.5,
    keys: [
      [0, P("stance")],
      [
        0.12,
        P("stance", {
          hL: [0.08, 1.86, 0.5],
          fistL: 0.3,
          palmL: [0, -1, 0.1],
          elbow: 1.3,
          tilt: 0.14,
        }),
      ],
      [
        0.3,
        P("stance", {
          hL: [-0.14, 1.48, 0.62],
          fistL: 0.4,
          palmL: [0, -1, 0.1],
          elbow: 1.1,
          lean: 0.24,
          tilt: 0.16,
          drop: 0.08,
          turn: -0.18,
        }),
      ],
      [0.5, P("stance")],
    ],
  },
  // drunken: the drunk fall, toppling back to the ground under it and kicking up from there (his long attacks)
  blk_drunkfall: {
    kind: "block",
    does: "block",
    covers: "both",
    style: "drunken",
    answers: ["long"],
    dur: 0.9,
    keys: [
      [0, P("stance")],
      [
        0.16,
        P("stance", {
          drop: 0.36,
          lean: -0.5,
          tilt: 0.2,
          hL: [0.32, 1.5, 0.4],
          hR: [-0.3, 1.4, 0.36],
          fistL: 0.4,
          fistR: 0.4,
          fL: [0.15, 0, 0.4],
        }),
      ],
      [
        0.36,
        P("stance", {
          drop: 0.62,
          lean: -0.9,
          hL: [0.34, 1.2, 0.1],
          hR: [-0.34, 1.16, 0.06],
          fistL: 0.4,
          fistR: 0.4,
          fR: [-0.1, 0.95, 0.72],
          fL: [0.16, 0.1, 0.3],
        }),
      ],
      [
        0.56,
        P("stance", {
          drop: 0.6,
          lean: -0.86,
          hL: [0.34, 1.2, 0.1],
          hR: [-0.34, 1.16, 0.06],
          fistL: 0.4,
          fistR: 0.4,
          fR: [-0.1, 1.05, 0.76],
          fL: [0.16, 0.1, 0.3],
        }),
      ],
      [0.9, P("stance")],
    ],
  },
  // monkey: ducking low, hands up by the face, and coming up inside his guard
  blk_duck: {
    kind: "block",
    does: "block",
    covers: "both",
    style: "monkey",
    answers: ["hook", "kick"],
    dur: 0.45,
    keys: [
      [0, P("stance")],
      [
        0.12,
        P("stance", {
          drop: 0.38,
          lean: 0.3,
          hL: [0.12, 1.24, 0.62],
          hR: [-0.12, 1.22, 0.6],
          fist: 1,
        }),
      ],
      [
        0.3,
        P("stance", {
          drop: 0.16,
          lean: 0.24,
          hL: [0.1, 1.56, 0.54],
          hR: [-0.1, 1.52, 0.52],
          fist: 1,
        }),
      ],
      [0.45, P("stance")],
    ],
  },
  // monkey: quick flicking slaps, one hand then the other, hunched
  blk_slaps: {
    kind: "block",
    does: "block",
    covers: "both",
    style: "monkey",
    answers: ["straight", "hook"],
    dur: 0.42,
    keys: [
      [0, P("stance")],
      [
        0.08,
        P("stance", {
          hL: [0.12, 1.42, 0.62],
          fistL: 0,
          palmL: [-0.3, 0, 0.95],
          drop: 0.18,
          lean: 0.28,
          tilt: 0.08,
        }),
      ],
      [
        0.17,
        P("stance", {
          hL: [0.18, 1.32, 0.44],
          hR: [-0.1, 1.4, 0.62],
          fistL: 0.2,
          fistR: 0,
          palmR: [0.3, 0, 0.95],
          drop: 0.2,
          lean: 0.3,
          tilt: -0.08,
        }),
      ],
      [
        0.26,
        P("stance", {
          hL: [0.1, 1.42, 0.64],
          hR: [-0.16, 1.3, 0.44],
          fistL: 0,
          fistR: 0.2,
          palmL: [-0.3, 0, 0.95],
          drop: 0.2,
          lean: 0.3,
          tilt: 0.08,
        }),
      ],
      [0.42, P("stance")],
    ],
  },
  // monkey: the fingertips plucking his wrist out in front and snatching it down to your side
  blk_pluck: {
    kind: "block",
    does: "block",
    covers: "L",
    style: "monkey",
    answers: ["straight"],
    opens: 0.35,
    dur: 0.45,
    keys: [
      [0, P("stance")],
      [
        0.1,
        P("stance", {
          hL: [0.04, 1.52, 0.66],
          fistL: 0.55,
          palmL: [0, -1, 0],
          hR: [-0.12, 1.22, 0.3],
          drop: 0.14,
          lean: 0.26,
        }),
      ],
      [
        0.26,
        P("stance", {
          hL: [0.2, 1.34, 0.54],
          fistL: 0.65,
          palmL: [0, -1, 0],
          hR: [-0.1, 1.18, 0.32],
          drop: 0.2,
          lean: 0.16,
          turn: 0.24,
          tilt: 0.06,
        }),
      ],
      [0.45, P("stance")],
    ],
  },
  // monkey: crouched small behind both forearms
  blk_cover: {
    kind: "block",
    does: "block",
    covers: "both",
    style: "monkey",
    answers: ["straight", "hook", "body", "close"],
    dur: 0.5,
    keys: [
      [0, P("stance")],
      [
        0.1,
        P("stance", {
          drop: 0.34,
          lean: 0.42,
          tilt: 0.08,
          hL: [0.1, 1.36, 0.66],
          hR: [-0.1, 1.34, 0.66],
          fist: 0.6,
          elbow: 1.4,
        }),
      ],
      [
        0.3,
        P("stance", {
          drop: 0.36,
          lean: 0.44,
          tilt: -0.06,
          hL: [0.09, 1.34, 0.66],
          hR: [-0.09, 1.32, 0.66],
          fist: 0.6,
          elbow: 1.4,
        }),
      ],
      [0.5, P("stance")],
    ],
  },
  // monkey: hop and roll, a hop aside and down, rolling the body away, hands out for the ground (his long attacks)
  blk_hoproll: {
    kind: "block",
    does: "block",
    covers: "L",
    style: "monkey",
    answers: ["long"],
    dur: 0.7,
    keys: [
      [0, P("stance")],
      [
        0.14,
        P("stance", {
          lift: 0.28,
          roll: 0.35,
          drop: 0.1,
          hL: [0.3, 1.5, 0.5],
          hR: [-0.24, 1.42, 0.48],
          fL: [0.2, 0.3, 0.1],
          fR: [-0.04, 0.22, -0.1],
          fist: 0.3,
        }),
      ],
      [
        0.36,
        P("stance", {
          roll: 0.7,
          drop: 0.46,
          lean: 0.3,
          hL: [0.36, 1.0, 0.5],
          hR: [-0.1, 1.06, 0.56],
          fL: [0.24, 0.1, 0.2],
          fR: [-0.2, 0.2, -0.2],
          fist: 0.2,
        }),
      ],
      [0.7, P("stance")],
    ],
  },
  block_high: {
    kind: "block",
    dur: 0.3,
    hold: true,
    keys: [
      [0, P("stance")],
      [0.12, P("stance", B.blockHigh), "out"],
      [0.3, P("stance", B.blockHigh)],
    ],
  },
  block_low: {
    kind: "block",
    dur: 0.3,
    hold: true,
    keys: [
      [0, P("stance")],
      [0.12, P("stance", B.blockLow), "out"],
      [0.3, P("stance", B.blockLow)],
    ],
  },
  parry_l: {
    kind: "parry",
    dur: 0.3,
    keys: [
      [0, P("stance", B.blockHigh)],
      [
        0.08,
        P("stance", {
          ...B.blockHigh,
          hL: [-0.16, 1.52, 0.44],
          turn: -0.3,
          fistL: 0.4,
          fistR: 1,
        }),
        "out",
      ],
      [0.3, P("stance", { fistL: 1, fistR: 1 })],
    ],
  },
  parry_r: {
    kind: "parry",
    dur: 0.3,
    keys: [
      [0, P("stance", B.blockHigh)],
      [
        0.08,
        P("stance", {
          ...B.blockHigh,
          hR: [0.16, 1.52, 0.44],
          turn: 0.6,
          fistR: 0.4,
          fistL: 1,
        }),
        "out",
      ],
      [0.3, P("stance", { fistL: 1, fistR: 1 })],
    ],
  },
  // what being hit does
  hit_head_l: {
    kind: "react",
    dur: 0.55,
    travel: -0.12,
    keys: [
      [0, P("stance")],
      [
        0.08,
        P("stance", {
          hL: [0.4, 1.25, -0.12],
          hR: [-0.38, 1.3, -0.1],
          lean: -0.4,
          turn: -0.45,
          tilt: 0.2,
          fist: 0.4,
          fR: [-0.18, 0, -0.34],
        }),
        "out",
      ],
      [
        0.25,
        P("stance", {
          hL: [0.36, 1.28, -0.05],
          hR: [-0.34, 1.32, -0.05],
          lean: -0.3,
          turn: -0.35,
          tilt: 0.15,
          fist: 0.5,
        }),
      ],
      [0.55, P("stance")],
    ],
  },
  hit_head_r: {
    kind: "react",
    dur: 0.55,
    travel: -0.12,
    keys: [
      [0, P("stance")],
      [
        0.08,
        P("stance", {
          hL: [0.4, 1.25, -0.12],
          hR: [-0.38, 1.3, -0.1],
          lean: -0.4,
          turn: 0.75,
          tilt: -0.2,
          fist: 0.4,
          fR: [-0.18, 0, -0.34],
        }),
        "out",
      ],
      [0.25, P("stance", { lean: -0.3, turn: 0.65, tilt: -0.15, fist: 0.5 })],
      [0.55, P("stance")],
    ],
  },
  hit_head_back: {
    kind: "react",
    dur: 0.6,
    travel: -0.2,
    keys: [
      [0, P("stance")],
      [
        0.08,
        P("stance", {
          lean: -0.55,
          pitch: -0.12,
          hL: [0.35, 1.2, -0.1],
          hR: [-0.35, 1.2, -0.1],
          fist: 0.4,
        }),
        "out",
      ],
      [0.3, P("stance", { lean: -0.35, pitch: -0.06 })],
      [0.6, P("stance")],
    ],
  },
  hit_body: {
    kind: "react",
    dur: 0.6,
    travel: -0.15,
    keys: [
      [0, P("stance")],
      [
        0.1,
        P("stance", {
          hL: [0.12, 1.08, 0.28],
          hR: [-0.14, 1.06, 0.26],
          drop: 0.18,
          lean: 0.65,
          turn: 0.1,
          tilt: -0.06,
          fist: 0.6,
        }),
        "out",
      ],
      [
        0.35,
        P("stance", {
          hL: [0.12, 1.12, 0.28],
          hR: [-0.14, 1.1, 0.26],
          drop: 0.15,
          lean: 0.5,
          fist: 0.6,
        }),
      ],
      [0.6, P("stance")],
    ],
  },
  // the brawl's clears (combat.js): spun round with both palms out, throwing them off all round (the spokes)
  clr_spokes: {
    kind: "special",
    does: "clear",
    dur: 0.8,
    keys: [
      [0, P("stance")],
      [
        0.14,
        P("stance", {
          drop: 0.22,
          lean: 0.2,
          turn: 0.6,
          hL: [0.2, 1.2, 0.25],
          hR: [-0.2, 1.18, 0.25],
          fistL: 0,
          fistR: 0,
        }),
      ],
      [
        0.38,
        P("stance", {
          yaw: 3.14,
          drop: 0.14,
          lean: 0.05,
          hL: [0.62, 1.32, 0.18],
          hR: [-0.62, 1.32, 0.18],
          fistL: 0,
          fistR: 0,
          palmL: [1, 0, 0],
          palmR: [-1, 0, 0],
        }),
        "lin",
      ],
      [
        0.6,
        P("stance", {
          yaw: 6.283,
          drop: 0.12,
          hL: [0.6, 1.3, 0.2],
          hR: [-0.6, 1.3, 0.2],
          fistL: 0,
          fistR: 0,
          palmL: [1, 0, 0],
          palmR: [-1, 0, 0],
        }),
        "out",
      ],
      [0.8, P("stance", { yaw: 6.283 })],
    ],
  },
  // down low, one leg out, a full circle at their ankles
  clr_sweep: {
    kind: "special",
    does: "clear",
    dur: 0.8,
    keys: [
      [0, P("stance")],
      [
        0.12,
        P("stance", {
          drop: 0.6,
          lean: 0.35,
          hL: [0.25, 0.7, 0.35],
          hR: [-0.2, 0.62, 0.3],
          fR: [-0.7, 0.02, 0.1],
          fist: 0.4,
        }),
      ],
      [
        0.36,
        P("stance", {
          yaw: 3.14,
          drop: 0.62,
          lean: 0.35,
          hL: [0.25, 0.7, 0.35],
          hR: [-0.2, 0.62, 0.3],
          fR: [-0.75, 0.02, 0.05],
          fist: 0.4,
        }),
        "lin",
      ],
      [
        0.58,
        P("stance", {
          yaw: 6.283,
          drop: 0.6,
          lean: 0.3,
          hL: [0.25, 0.72, 0.35],
          hR: [-0.2, 0.64, 0.3],
          fR: [-0.72, 0.02, 0.1],
          fist: 0.4,
        }),
        "lin",
      ],
      [0.8, P("stance", { yaw: 6.283 }), "out"],
    ],
  },
  // up, both legs kicked out to the sides at once (held from both sides)
  clr_split: {
    kind: "special",
    does: "clear",
    dur: 0.8,
    keys: [
      [0, P("stance")],
      [
        0.1,
        P("stance", {
          drop: 0.3,
          lean: 0.15,
          hL: [0.2, 1.1, 0.2],
          hR: [-0.2, 1.1, 0.2],
        }),
      ],
      [
        0.25,
        P("stance", {
          lift: 0.55,
          drop: 0,
          lean: 0,
          fL: [0.75, 0.55, 0.05],
          fR: [-0.75, 0.55, 0.05],
          hL: [0.35, 1.55, 0.15],
          hR: [-0.35, 1.55, 0.15],
          fist: 1,
        }),
        "out",
      ],
      [
        0.45,
        P("stance", {
          lift: 0.4,
          fL: [0.7, 0.45, 0.05],
          fR: [-0.7, 0.45, 0.05],
          hL: [0.35, 1.5, 0.15],
          hR: [-0.35, 1.5, 0.15],
          fist: 1,
        }),
      ],
      [0.8, P("stance", { drop: 0.2, lean: 0.1 }), "in"],
    ],
  },
  // the pole (pole.js lies it along the line from your right hand through your left), its moves as the film has them:
  // Snap its jab and the overhead chop; your choices its thrust (Drive), the baseball swing (Turn), batting one up
  // (Lift), the sweep at ankle height (Floor); the clear, spun round it planted; the twirl as you take it up
  pole_jab: {
    kind: "punch",
    does: "snap",
    dur: 0.4,
    travel: 0.2,
    tell: [0, 0.07],
    chain: [0.18, 0.4],
    hits: [{ t0: 0.08, t1: 0.18, limb: "pole", height: "high", force: 1.6 }],
    keys: [
      [0, P("stance", { hR: [-0.12, 1.2, 0.1], hL: [0.06, 1.3, 0.42] })],
      [
        0.1,
        P("stance", {
          hR: [-0.06, 1.26, 0.3],
          hL: [0.03, 1.32, 0.66],
          lean: 0.18,
          turn: -0.15,
        }),
        "out",
      ],
      [
        0.2,
        P("stance", {
          hR: [-0.06, 1.26, 0.3],
          hL: [0.03, 1.32, 0.66],
          lean: 0.18,
          turn: -0.15,
        }),
      ],
      [0.4, P("stance", { hR: [-0.12, 1.2, 0.1], hL: [0.06, 1.3, 0.42] })],
    ],
  },
  pole_thrust: {
    kind: "special",
    does: "drive",
    dur: 0.6,
    travel: 0.35,
    tell: [0, 0.12],
    chain: [0.35, 0.6],
    hits: [{ t0: 0.14, t1: 0.28, limb: "pole", height: "mid", force: 2.6 }],
    keys: [
      [0, P("stance", { hR: [-0.12, 1.2, 0.1], hL: [0.06, 1.3, 0.42] })],
      [
        0.1,
        P("stance", {
          hR: [-0.2, 1.15, -0.1],
          hL: [0, 1.2, 0.25],
          turn: 0.3,
          drop: 0.12,
        }),
      ],
      [
        0.2,
        P("stance", {
          hR: [-0.04, 1.22, 0.45],
          hL: [0.02, 1.26, 0.86],
          lean: 0.35,
          turn: -0.2,
          drop: 0.08,
          fL: [0.15, 0, 0.42],
        }),
        "out",
      ],
      [
        0.38,
        P("stance", {
          hR: [-0.04, 1.22, 0.45],
          hL: [0.02, 1.26, 0.86],
          lean: 0.32,
          turn: -0.2,
          fL: [0.15, 0, 0.42],
        }),
      ],
      [0.6, P("stance", { hR: [-0.12, 1.2, 0.1], hL: [0.06, 1.3, 0.42] })],
    ],
  },
  // as the film has it (Reloaded, the pole): the two-handed baseball swing, the footing out to his chest: wound back
  // over your right shoulder, through in front of you, round to your left
  pole_sweep: {
    kind: "special",
    does: "turn",
    dur: 0.8,
    tell: [0, 0.16],
    chain: [0.6, 0.8],
    hits: [{ t0: 0.28, t1: 0.5, limb: "pole", height: "mid", force: 2.4 }],
    keys: [
      [0, P("stance", { hR: [-0.12, 1.2, 0.1], hL: [0.06, 1.3, 0.42] })],
      [
        0.18,
        P("stance", {
          hR: [-0.25, 1.35, 0.05],
          hL: [-0.62, 1.4, -0.12],
          turn: 0.45,
          drop: 0.12,
          lean: -0.05,
        }),
        "out",
      ],
      [
        0.38,
        P("stance", {
          hR: [-0.1, 1.25, 0.25],
          hL: [-0.02, 1.25, 0.68],
          drop: 0.1,
          lean: 0.15,
        }),
        "lin",
      ],
      [
        0.55,
        P("stance", {
          hR: [0.1, 1.3, 0.2],
          hL: [0.52, 1.32, 0.35],
          turn: -0.45,
          lean: 0.1,
        }),
        "out",
      ],
      [0.8, P("stance", { hR: [-0.12, 1.2, 0.1], hL: [0.06, 1.3, 0.42] })],
    ],
  },
  // the overhead chop: up over your head and down onto him
  pole_chop: {
    kind: "special",
    does: "snap",
    dur: 0.5,
    travel: 0.15,
    tell: [0, 0.1],
    chain: [0.32, 0.5],
    hits: [{ t0: 0.2, t1: 0.3, limb: "pole", height: "high", force: 2 }],
    keys: [
      [0, P("stance", { hR: [-0.12, 1.2, 0.1], hL: [0.06, 1.3, 0.42] })],
      [
        0.12,
        P("stance", {
          hR: [-0.1, 1.9, 0],
          hL: [-0.05, 2.15, 0.35],
          lean: -0.08,
        }),
        "out",
      ],
      [
        0.25,
        P("stance", {
          hR: [-0.08, 1.1, 0.3],
          hL: [-0.02, 0.95, 0.72],
          lean: 0.3,
          drop: 0.12,
        }),
        "in",
      ],
      [
        0.35,
        P("stance", {
          hR: [-0.08, 1.1, 0.3],
          hL: [-0.02, 0.95, 0.72],
          lean: 0.28,
          drop: 0.1,
        }),
      ],
      [0.5, P("stance", { hR: [-0.12, 1.2, 0.1], hL: [0.06, 1.3, 0.42] })],
    ],
  },
  pole_bat: {
    kind: "special",
    does: "lift",
    dur: 0.7,
    tell: [0, 0.14],
    chain: [0.45, 0.7],
    hits: [
      {
        t0: 0.22,
        t1: 0.32,
        limb: "pole",
        height: "high",
        force: 2.6,
        launch: 1.8,
      },
    ],
    keys: [
      [0, P("stance", { hR: [-0.12, 1.2, 0.1], hL: [0.06, 1.3, 0.42] })],
      [
        0.14,
        P("stance", {
          hR: [-0.26, 0.82, -0.08],
          hL: [-0.12, 0.7, 0.3],
          drop: 0.24,
          lean: 0.2,
          turn: 0.35,
        }),
      ],
      [
        0.3,
        P("stance", {
          hR: [-0.05, 1.62, 0.2],
          hL: [0.04, 2.0, 0.46],
          drop: 0.02,
          lean: -0.08,
          turn: -0.25,
          lift: 0.04,
        }),
        "out",
      ],
      [
        0.45,
        P("stance", {
          hR: [-0.05, 1.6, 0.2],
          hL: [0.04, 1.98, 0.44],
          lean: -0.06,
          turn: -0.25,
        }),
      ],
      [0.7, P("stance", { hR: [-0.12, 1.2, 0.1], hL: [0.06, 1.3, 0.42] })],
    ],
  },
  pole_low: {
    kind: "special",
    does: "floor",
    dur: 0.8,
    tell: [0, 0.12],
    chain: [0.6, 0.8],
    hits: [{ t0: 0.15, t1: 0.55, limb: "pole", height: "low", force: 2 }],
    keys: [
      [0, P("stance", { hR: [-0.12, 1.2, 0.1], hL: [0.06, 1.3, 0.42] })],
      [
        0.12,
        P("stance", {
          drop: 0.55,
          lean: 0.35,
          hR: [0.05, 0.62, 0.22],
          hL: [0.48, 0.4, 0.28],
          fR: [-0.5, 0.02, -0.1],
        }),
      ],
      [
        0.35,
        P("stance", {
          yaw: 3.14,
          drop: 0.56,
          lean: 0.35,
          hR: [0.05, 0.62, 0.22],
          hL: [0.5, 0.38, 0.26],
          fR: [-0.5, 0.02, -0.1],
        }),
        "lin",
      ],
      [
        0.58,
        P("stance", {
          yaw: 6.283,
          drop: 0.55,
          lean: 0.32,
          hR: [0.05, 0.62, 0.22],
          hL: [0.5, 0.4, 0.26],
          fR: [-0.5, 0.02, -0.1],
        }),
        "lin",
      ],
      [
        0.8,
        P("stance", {
          yaw: 6.283,
          hR: [-0.12, 1.2, 0.1],
          hL: [0.06, 1.3, 0.42],
        }),
        "out",
      ],
    ],
  },
  // the clear: the pole planted ahead of you, hands high on it, and you spin round it, legs out, kicking at those round
  // you (its footing on the road: down and forward from your hands)
  pole_vault: {
    kind: "special",
    does: "clear",
    dur: 1.1,
    keys: [
      [0, P("stance", { hR: [-0.12, 1.2, 0.1], hL: [0.06, 1.3, 0.42] })],
      [
        0.15,
        P("stance", {
          hR: [-0.1, 1.7, 0.1],
          hL: [-0.1, 1.43, 0.46],
          drop: 0.2,
          lean: 0.1,
        }),
        "out",
      ],
      [
        0.4,
        P("stance", {
          yaw: 3.14,
          lift: 0.45,
          hR: [-0.1, 1.7, 0.1],
          hL: [-0.1, 1.43, 0.46],
          fL: [0.55, 0.55, 0.15],
          fR: [-0.55, 0.6, 0.15],
          lean: -0.15,
        }),
        "lin",
      ],
      [
        0.7,
        P("stance", {
          yaw: 6.283,
          lift: 0.45,
          hR: [-0.1, 1.7, 0.1],
          hL: [-0.1, 1.43, 0.46],
          fL: [0.55, 0.55, 0.15],
          fR: [-0.55, 0.6, 0.15],
          lean: -0.15,
        }),
        "lin",
      ],
      [
        0.9,
        P("stance", {
          yaw: 6.283,
          drop: 0.15,
          hR: [-0.1, 1.6, 0.1],
          hL: [-0.1, 1.35, 0.46],
        }),
        "in",
      ],
      [
        1.1,
        P("stance", {
          yaw: 6.283,
          hR: [-0.12, 1.2, 0.1],
          hL: [0.06, 1.3, 0.42],
        }),
      ],
    ],
  },
  // the twirl: spun overhead, as they close (taken up, it's the first thing you do with it)
  pole_twirl: {
    kind: "move",
    dur: 1.2,
    keys: [
      [0, P("stance", { hR: [-0.12, 1.2, 0.1], hL: [0.06, 1.3, 0.42] })],
      [0.2, P("stance", { hR: [-0.15, 1.85, 0.05], hL: [0.2, 1.95, 0.25] })],
      [
        0.5,
        P("stance", { hR: [0.15, 1.85, 0.05], hL: [-0.2, 1.95, -0.15] }),
        "lin",
      ],
      [
        0.8,
        P("stance", { hR: [-0.15, 1.85, 0.05], hL: [0.2, 1.95, 0.25] }),
        "lin",
      ],
      [
        1.2,
        P("stance", { hR: [-0.12, 1.2, 0.1], hL: [0.06, 1.3, 0.42] }),
        "out",
      ],
    ],
  },
  // his rage: crouched low, both fists twisted in your lapels, hauling you up; and you, held up limp by your coat
  lapels: {
    kind: "special",
    hold: true,
    dur: 0.5,
    keys: [
      [0, P("stance")],
      [
        0.3,
        P("stance", {
          hL: [0.12, 1.32, 0.44],
          hR: [-0.12, 1.3, 0.44],
          fist: 1,
          drop: 0.32,
          lean: 0.28,
          turn: 0.05,
        }),
        "out",
      ],
      [
        0.5,
        P("stance", {
          hL: [0.12, 1.36, 0.42],
          hR: [-0.12, 1.34, 0.42],
          fist: 1,
          drop: 0.3,
          lean: 0.22,
          turn: -0.05,
        }),
      ],
    ],
  },
  held_by_lapels: {
    kind: "react",
    hold: true,
    dur: 0.5,
    keys: [
      [0, P("stance")],
      [
        0.3,
        P(NEUTRAL, {
          lean: -0.18,
          hL: [0.24, 0.98, 0.05],
          hR: [-0.24, 0.98, 0.05],
          fist: 0.1,
          fL: [0.12, 0.04, 0.06],
          fR: [-0.12, 0, -0.04],
        }),
        "out",
      ],
      [
        0.5,
        P(NEUTRAL, {
          lean: -0.22,
          hL: [0.25, 0.96, 0.04],
          hR: [-0.25, 0.96, 0.04],
          fist: 0.1,
          fL: [0.12, 0.06, 0.08],
          fR: [-0.12, 0, -0.06],
        }),
      ],
    ],
  },
  // the copy attempt: his hand driven flat into your chest; and you, arms flung out, head back, as the black spreads
  copy_in: {
    kind: "move",
    hold: true,
    dur: 0.5,
    keys: [
      [0, P("stance")],
      [
        0.25,
        P("stance", {
          hR: [0, 1.3, 0.62],
          fistR: 0,
          palmR: [0, 0, 1],
          hL: [0.25, 1.15, 0.1],
          fistL: 0.6,
          lean: 0.22,
          turn: -0.25,
          fL: [0.15, 0, 0.36],
        }),
        "out",
      ],
      [
        0.5,
        P("stance", {
          hR: [0, 1.3, 0.6],
          fistR: 0.1,
          palmR: [0, 0, 1],
          hL: [0.25, 1.15, 0.1],
          fistL: 0.6,
          lean: 0.24,
          turn: -0.25,
          fL: [0.15, 0, 0.36],
        }),
      ],
    ],
  },
  copied: {
    kind: "react",
    hold: true,
    dur: 0.6,
    keys: [
      [0, P("stance")],
      [
        0.2,
        P("stance", {
          lean: -0.3,
          hL: [0.5, 1.3, 0.02],
          hR: [-0.5, 1.3, 0.02],
          fist: 0.2,
          drop: 0.04,
        }),
        "out",
      ],
      [
        0.6,
        P("stance", {
          lean: -0.36,
          hL: [0.55, 1.25, -0.02],
          hR: [-0.55, 1.25, -0.02],
          fist: 0.5,
          drop: 0.06,
        }),
      ],
    ],
  },
  // the brawl's grab: both hands locked on you, hauling; and you, held, straining against it
  hold_on: {
    kind: "move",
    loop: true,
    dur: 1,
    keys: [
      [
        0,
        P("stance", {
          hL: [0.13, 1.3, 0.48],
          hR: [-0.13, 1.28, 0.48],
          fist: 0.75,
          lean: 0.18,
          drop: 0.1,
        }),
      ],
      [
        0.5,
        P("stance", {
          hL: [0.15, 1.27, 0.44],
          hR: [-0.11, 1.3, 0.46],
          fist: 0.8,
          lean: 0.12,
          drop: 0.12,
          turn: 0.08,
        }),
      ],
      [
        1,
        P("stance", {
          hL: [0.13, 1.3, 0.48],
          hR: [-0.13, 1.28, 0.48],
          fist: 0.75,
          lean: 0.18,
          drop: 0.1,
        }),
      ],
    ],
  },
  held: {
    kind: "react",
    loop: true,
    dur: 1,
    keys: [
      [
        0,
        P("stance", {
          hL: [0.32, 1.22, 0.12],
          hR: [-0.32, 1.2, 0.1],
          fist: 0.8,
          lean: -0.12,
          drop: 0.06,
        }),
      ],
      [
        0.5,
        P("stance", {
          hL: [0.36, 1.18, 0.08],
          hR: [-0.3, 1.24, 0.12],
          fist: 0.8,
          lean: -0.06,
          turn: 0.12,
          drop: 0.08,
        }),
      ],
      [
        1,
        P("stance", {
          hL: [0.32, 1.22, 0.12],
          hR: [-0.32, 1.2, 0.1],
          fist: 0.8,
          lean: -0.12,
          drop: 0.06,
        }),
      ],
    ],
  },
  // tumbling end over end in the air (Turn, in the orbit)
  tumble: {
    kind: "react",
    dur: 0.9,
    air: true,
    keys: [
      [0, P("stance")],
      [
        0.3,
        P("stance", {
          pitch: -2.1,
          hL: [0.45, 1.4, 0.1],
          hR: [-0.45, 1.35, 0.1],
          fist: 0.3,
          fL: [0.13, 0.3, 0.2],
          fR: [-0.13, 0.2, -0.1],
        }),
        "lin",
      ],
      [
        0.6,
        P("stance", {
          pitch: -4.2,
          hL: [0.4, 1.3, 0],
          hR: [-0.4, 1.3, 0],
          fist: 0.3,
          fL: [0.13, 0.2, 0.1],
          fR: [-0.13, 0.35, 0.2],
        }),
        "lin",
      ],
      [0.9, P("stance", { pitch: -6.283 }), "out"],
    ],
  },
  // lurching on forward, past where you were (the tai chi roll's)
  stumble: {
    kind: "react",
    dur: 0.9,
    travel: 0.9,
    keys: [
      [0, P("stance")],
      [
        0.25,
        P("stance", {
          lean: 0.45,
          drop: 0.15,
          hL: [0.42, 1.2, 0.3],
          hR: [-0.4, 1.26, 0.2],
          fist: 0.3,
          fL: [0.13, 0.05, 0.45],
        }),
        "out",
      ],
      [
        0.55,
        P("stance", {
          lean: 0.3,
          drop: 0.1,
          hL: [0.36, 1.25, 0.25],
          hR: [-0.36, 1.28, 0.18],
          fist: 0.3,
          fR: [-0.17, 0.06, 0.3],
          fL: [0.13, 0, 0.1],
        }),
      ],
      [0.9, P("stance"), "in"],
    ],
  },
  spin_away: {
    kind: "react",
    dur: 0.8,
    travel: -0.6,
    keys: [
      [0, P("stance")],
      [
        0.4,
        P("stance", {
          yaw: 3.14,
          lift: 0.25,
          hL: [0.6, 1.3, 0],
          hR: [-0.6, 1.3, 0],
          fist: 0.3,
        }),
        "lin",
      ],
      [0.8, P("stance", { yaw: 6.283 }), "out"],
    ],
  },
  // thrown back (a combo's last blow, his guard broken): the head and chest snap back, the arms swing loose and
  // uneven (one out for balance, one trailing), two stumbling steps back under him (each foot planted where it lands
  // while he drifts back past it: the steps keyed against the travel, so nothing slides), and he catches himself,
  // back in his guard
  stagger_back: {
    kind: "react",
    dur: 1.1,
    travel: -1.3,
    keys: [
      [0, P("stance")],
      [
        0.12,
        P("stance", {
          lean: -0.42,
          turn: 0.48,
          drop: 0.1,
          hL: [0.24, 1.3, 0.08],
          hR: [-0.3, 1.16, -0.04],
          fist: 0.5,
          fL: [0.13, 0, 0.26],
          fR: [-0.17, 0.1, -0.38],
        }),
      ], // (the arms in and up, covering: a frame held here reads as a flinch)
      [
        0.3,
        P("stance", {
          lean: -0.35,
          turn: 0.36,
          tilt: 0.08,
          drop: 0.12,
          hL: [0.3, 1.28, 0.14],
          hR: [-0.36, 1.04, -0.2],
          fist: 0.35,
          fL: [0.13, 0, 0.46],
          fR: [-0.18, 0, -0.51],
        }),
      ],
      [
        0.43,
        P("stance", {
          lean: -0.25,
          turn: 0.3,
          drop: 0.14,
          hL: [0.3, 1.2, 0.18],
          hR: [-0.4, 1.05, -0.2],
          fist: 0.35,
          fL: [0.14, 0.14, -0.05],
          fR: [-0.18, 0, -0.28],
        }),
      ],
      [
        0.55,
        P("stance", {
          lean: -0.15,
          turn: 0.2,
          tilt: -0.05,
          drop: 0.12,
          hL: [0.26, 1.22, 0.2],
          hR: [-0.34, 1.12, -0.08],
          fist: 0.45,
          fL: [0.14, 0, -0.4],
          fR: [-0.18, 0, -0.1],
        }),
      ],
      [
        0.7,
        P("stance", {
          lean: -0.02,
          turn: 0.25,
          drop: 0.1,
          hL: [0.2, 1.3, 0.25],
          hR: [-0.26, 1.22, 0.05],
          fist: 0.6,
          fL: [0.13, 0, -0.14],
          fR: [-0.18, 0.04, 0.16],
        }),
      ],
      [
        0.8,
        P("stance", {
          lean: 0.06,
          drop: 0.1,
          hL: [0.17, 1.38, 0.3],
          hR: [-0.16, 1.34, 0.2],
          fist: 0.85,
          fL: [0.13, 0, 0.01],
          fR: [-0.17, 0.12, -0.09],
        }),
      ],
      [
        0.9,
        P("stance", { lean: 0.08, fL: [0.13, 0, 0.14], fR: [-0.17, 0, -0.35] }),
      ],
      [1.1, P("stance")],
    ],
  },
  // knocked back a step (his guard broken by a heavy blow, a parry, his poise gone): the same, shorter: one step back
  // and the other foot after it, the arms loose, back in his guard
  stagger: {
    kind: "react",
    dur: 0.8,
    travel: -0.45,
    keys: [
      [0, P("stance")],
      [
        0.12,
        P("stance", {
          lean: -0.3,
          turn: 0.45,
          drop: 0.1,
          hL: [0.22, 1.32, 0.1],
          hR: [-0.28, 1.2, 0],
          fist: 0.55,
          fL: [0.13, 0, 0.27],
          fR: [-0.17, 0.1, -0.36],
        }),
      ], // (the arms in and up: a flinch)
      [
        0.35,
        P("stance", {
          lean: -0.2,
          turn: 0.38,
          drop: 0.12,
          hL: [0.26, 1.28, 0.14],
          hR: [-0.3, 1.2, -0.02],
          fist: 0.5,
          fL: [0.13, 0, 0.4],
          fR: [-0.17, 0, -0.51],
        }),
      ],
      [
        0.6,
        P("stance", {
          lean: -0.02,
          drop: 0.1,
          hL: [0.18, 1.36, 0.26],
          hR: [-0.18, 1.32, 0.15],
          fist: 0.8,
          fL: [0.13, 0.1, 0.37],
          fR: [-0.17, 0, -0.31],
        }),
      ],
      [0.8, P("stance")],
    ],
  },
  knockdown: {
    kind: "react",
    dur: 1,
    travel: -0.6,
    keys: [
      [0, P("stance")],
      [
        0.25,
        P("stance", {
          lean: -0.4,
          hL: [0.4, 1.3, 0],
          hR: [-0.4, 1.3, 0],
          fL: [0.14, 0.2, 0.3],
        }),
      ],
      [
        0.6,
        P({
          ...B.lying,
          pitch: -1.2,
          lift: -0.55,
          fL: [0.14, 0.3, 0.5],
          fR: [-0.14, 0.2, 0.4],
          hL: [0.5, 1.0, -0.2],
          hR: [-0.5, 1.0, -0.2],
        }),
        "in",
      ],
      [1, P("lying"), "out"],
    ],
  },
  down: {
    kind: "react",
    loop: true,
    dur: 2,
    keys: [
      [0, P("lying")],
      [1, P("lying", { lift: -0.8 })],
      [2, P("lying")],
    ],
  },
  get_up: {
    kind: "move",
    dur: 1,
    keys: [
      [0, P("lying")],
      [
        0.35,
        P({
          ...B.lying,
          pitch: -1.9,
          lift: -0.7,
          fL: [0.14, 0.4, 0.1],
          fR: [-0.14, 0.4, 0.1],
        }),
      ],
      [
        0.6,
        P("stance", {
          pitch: -0.3,
          lift: 0.25,
          fL: [0.14, 0.1, 0.2],
          fR: [-0.14, 0.1, -0.1],
        }),
        "out",
      ],
      [1, P("stance")],
    ],
  },
  // the fancy ones
  back_flip: {
    kind: "move",
    dur: 0.9,
    travel: -1.1,
    air: true,
    keys: [
      [0, P("stance")],
      [0.14, P("stance", { drop: 0.28, lean: 0.25 })],
      [
        0.28,
        P("stance", {
          lift: 0.75,
          pitch: -0.8,
          hL: [0.35, 1.75, 0.1],
          hR: [-0.35, 1.75, 0.1],
          fL: [0.12, 0.1, 0.1],
          fR: [-0.12, 0.1, 0.1],
        }),
        "out",
      ],
      [
        0.44,
        P("stance", {
          lift: 0.95,
          pitch: -3.0,
          fL: [0.12, 0.55, 0.25],
          fR: [-0.12, 0.55, 0.25],
          hL: [0.35, 1.4, 0],
          hR: [-0.35, 1.4, 0],
        }),
        "lin",
      ],
      [
        0.62,
        P("stance", {
          lift: 0.5,
          pitch: -5.0,
          fL: [0.12, 0.4, 0.25],
          fR: [-0.12, 0.4, 0.25],
        }),
        "lin",
      ],
      [0.8, P("stance", { lift: 0, pitch: -6.283, drop: 0.28 }), "out"],
      [0.9, P("stance", { pitch: -6.283 })],
    ],
  },
  beckon: {
    kind: "move",
    dur: 1.4,
    keys: [
      [0, P("stance", { fistR: 1 })],
      [
        0.3,
        P("stance", {
          hR: [-0.05, 1.35, 0.55],
          fistR: 0,
          fistL: 1,
          lean: 0.05,
          turn: -0.1,
        }),
      ],
      [
        0.5,
        P("stance", {
          hR: [-0.05, 1.36, 0.5],
          fistR: 0.8,
          fistL: 1,
          lean: 0.05,
          turn: -0.1,
        }),
      ],
      [
        0.7,
        P("stance", {
          hR: [-0.05, 1.35, 0.55],
          fistR: 0,
          fistL: 1,
          lean: 0.05,
          turn: -0.1,
        }),
      ],
      [
        0.9,
        P("stance", {
          hR: [-0.05, 1.36, 0.5],
          fistR: 0.8,
          fistL: 1,
          lean: 0.05,
          turn: -0.1,
        }),
      ],
      [1.1, P("stance", { hR: [-0.05, 1.35, 0.55], fistR: 0, fistL: 1 })],
      [1.4, P("stance", { fistR: 1, fistL: 1 })],
    ],
  },
  coat_open: {
    kind: "move",
    dur: 1.1,
    keys: [
      [0, P(NEUTRAL)],
      [
        0.35,
        P(NEUTRAL, {
          hL: [0.45, 1.05, -0.05],
          hR: [-0.45, 1.05, -0.05],
          fist: 0.2,
        }),
      ],
      [0.7, P("stance", { hL: [0.3, 1.2, 0.1], hR: [-0.3, 1.2, 0.1] })],
      [1.1, P("stance")],
    ],
  },
  ball_gather: {
    kind: "special",
    loop: true,
    dur: 1.2,
    keys: [
      [0, P("gather")],
      [0.3, P("gather", { hL: [0.18, 1.2, 0.45], hR: [-0.18, 1.3, 0.36] })],
      [0.6, P("gather", { hL: [0.16, 1.12, 0.38], hR: [-0.16, 1.38, 0.42] })],
      [0.9, P("gather", { hL: [0.14, 1.28, 0.48], hR: [-0.14, 1.24, 0.32] })],
      [1.2, P("gather")],
    ],
  },
  ball_slam: {
    kind: "special",
    dur: 0.55,
    travel: 0.3,
    chain: [0.35, 0.55],
    hits: [
      {
        t0: 0.12,
        t1: 0.24,
        limb: "hR",
        height: "mid",
        force: 8,
        unblockable: true,
        launch: 3,
      },
    ],
    keys: [
      [0, P("gather")],
      [
        0.16,
        P("gather", {
          hL: [0.09, 1.3, 0.78],
          hR: [-0.09, 1.28, 0.78],
          lean: 0.38,
          fL: [0.15, 0, 0.4],
          fR: [-0.17, 0, -0.2],
          drop: 0.06,
        }),
        "out",
      ],
      [
        0.35,
        P("gather", {
          hL: [0.09, 1.3, 0.76],
          hR: [-0.09, 1.28, 0.76],
          lean: 0.36,
        }),
      ],
      [0.55, P("stance")],
    ],
  },
  throat_lift: {
    kind: "special",
    dur: 1.2,
    hold: true,
    keys: [
      [0, P("stance")],
      [0.3, P("stance", { hR: [0, 1.55, 0.55], fistR: 0.5, lean: 0.1 })],
      [1.2, P("stance", { hR: [0, 1.95, 0.5], lean: -0.05, fistR: 0.6 })],
    ],
  },
  held_by_throat: {
    kind: "react",
    loop: true,
    dur: 1,
    keys: [
      [
        0,
        P(NEUTRAL, {
          lift: 0.45,
          hL: [0.06, 1.55, 0.14],
          hR: [-0.06, 1.55, 0.14],
          fL: [0.12, 0, 0.05],
          fR: [-0.12, -0.05, -0.05],
          fist: 0.2,
          lean: -0.05,
        }),
      ],
      [
        0.5,
        P(NEUTRAL, {
          lift: 0.45,
          hL: [0.06, 1.55, 0.14],
          hR: [-0.06, 1.55, 0.14],
          fL: [0.12, 0.05, 0.12],
          fR: [-0.12, -0.02, -0.08],
          fist: 0.2,
        }),
      ],
      [
        1,
        P(NEUTRAL, {
          lift: 0.45,
          hL: [0.06, 1.55, 0.14],
          hR: [-0.06, 1.55, 0.14],
          fL: [0.12, 0, 0.05],
          fR: [-0.12, -0.05, -0.05],
          fist: 0.2,
          lean: -0.05,
        }),
      ],
    ],
  },
  hammer_spin: {
    kind: "special",
    dur: 1.4,
    keys: [
      [0, P("stance", { hR: [0, 1.4, 0.6], hL: [0.1, 1.4, 0.6], lean: -0.1 })],
      [
        1.4,
        P("stance", {
          yaw: 12.566,
          hR: [0, 1.4, 0.6],
          hL: [0.1, 1.4, 0.6],
          lean: -0.2,
        }),
        "in",
      ],
    ],
  },
  // taken down (a takedown or a slam on him): he folds over the one driving into his waist, his hands on their back;
  // his feet scooped off the road as he tips back; falling backward, legs up, arms flung out; on his way down onto his
  // back, as the knockdown has him at 0.6 s (combat.js lets go of him at the throw's release, and his knockdown goes on
  // from there)
  taken_down: {
    kind: "react",
    dur: 1,
    keys: [
      [0, P("stance")],
      [
        0.18,
        P("stance", {
          lean: 0.5,
          drop: 0.12,
          hL: [0.22, 1.02, 0.38],
          hR: [-0.22, 1.02, 0.38],
          fL: [0.14, 0.02, 0.12],
          fR: [-0.14, 0.02, -0.1],
          fist: 0.1,
        }),
      ],
      [
        0.45,
        P(NEUTRAL, {
          lift: 0.02,
          lean: 0.15,
          pitch: -0.35,
          hL: [0.42, 1.45, -0.05],
          hR: [-0.42, 1.4, -0.1],
          fL: [0.14, 0.2, 0.3],
          fR: [-0.14, 0.1, 0.22],
          fist: 0.2,
        }),
      ],
      [
        0.75,
        P(NEUTRAL, {
          lift: -0.28,
          pitch: -0.85,
          hL: [0.5, 1.3, -0.25],
          hR: [-0.5, 1.25, -0.3],
          fL: [0.14, 0.35, 0.42],
          fR: [-0.14, 0.28, 0.45],
          fist: 0.2,
        }),
      ],
      [
        1,
        P({
          ...B.lying,
          pitch: -1.2,
          lift: -0.55,
          fL: [0.14, 0.3, 0.5],
          fR: [-0.14, 0.2, 0.4],
          hL: [0.5, 1.0, -0.2],
          hR: [-0.5, 1.0, -0.2],
        }),
      ],
    ],
  },
  hammer_thrown: {
    kind: "react",
    loop: true,
    dur: 1,
    keys: [
      [
        0,
        P(NEUTRAL, {
          pitch: -0.5,
          hL: [0.5, 1.3, -0.1],
          hR: [-0.5, 1.3, -0.1],
          fL: [0.14, 0.2, 0.2],
          fR: [-0.14, 0.1, 0.25],
          fist: 0.2,
        }),
      ],
      [
        1,
        P(NEUTRAL, {
          pitch: -0.55,
          hL: [0.55, 1.25, -0.1],
          hR: [-0.5, 1.32, -0.1],
          fL: [0.14, 0.25, 0.2],
          fR: [-0.14, 0.1, 0.3],
          fist: 0.2,
        }),
      ],
    ],
  },
  // flight
  fly: {
    kind: "move",
    loop: true,
    air: true,
    dur: 1.2,
    keys: [
      [0, P("fly")],
      [0.6, P("fly", { hR: [-0.04, 2.04, 0.15], fR: [-0.08, 0.08, -0.12] })],
      [1.2, P("fly")],
    ],
  },
  fly_rise: {
    kind: "move",
    loop: true,
    air: true,
    dur: 1.2,
    keys: [
      [0, P("rise")],
      [0.6, P("rise", { fR: [-0.07, 0.18, 0.14] })],
      [1.2, P("rise")],
    ],
  },
  fly_dive: {
    kind: "move",
    loop: true,
    air: true,
    dur: 1,
    keys: [
      [0, P("dive")],
      [0.5, P("dive", { fL: [0.06, 0.03, -0.08] })],
      [1, P("dive")],
    ],
  },
  air_guard: {
    kind: "block",
    loop: true,
    air: true,
    dur: 1,
    keys: [
      [0, P("rise", { ...B.blockHigh, pitch: 0.15 })],
      [1, P("rise", { ...B.blockHigh, pitch: 0.2 })],
    ],
  },
  comet: {
    kind: "special",
    loop: true,
    air: true,
    dur: 0.8,
    keys: [
      [
        0,
        P("dive", {
          pitch: 2.6,
          hL: [0.2, 1.4, 0.45],
          hR: [-0.2, 1.4, 0.45],
          fist: 0.6,
        }),
      ],
      [
        0.8,
        P("dive", {
          pitch: 2.65,
          hL: [0.2, 1.42, 0.45],
          hR: [-0.2, 1.38, 0.45],
          fist: 0.6,
        }),
      ],
    ],
  },
  crouch_launch: {
    kind: "move",
    dur: 0.55,
    keys: [
      [0, P("stance")],
      [
        0.3,
        P("stance", {
          drop: 0.45,
          lean: 0.45,
          hL: [0.2, 0.9, 0.3],
          hR: [-0.2, 0.9, 0.3],
          fist: 1,
        }),
      ],
      [0.45, P("rise", { lift: 0.25, lean: -0.05 }), "out"],
      [0.55, P("rise", { lift: 0.5 })],
    ],
  },
  land: {
    kind: "move",
    dur: 0.5,
    keys: [
      [
        0,
        P("stance", {
          lift: 0.2,
          fL: [0.13, 0.1, 0.2],
          fR: [-0.17, 0.1, -0.2],
        }),
      ],
      [
        0.12,
        P("stance", {
          drop: 0.4,
          lean: 0.35,
          hL: [0.25, 0.8, 0.3],
          hR: [-0.25, 0.85, 0.3],
        }),
        "out",
      ],
      [0.5, P("stance")],
    ],
  },
};
// a block made for one arm (covers 'L' or 'R': the side of you it guards) gets its mirror, for the other
// the blocks held in front of the face (in your view they're right in front of your eyes): a hand raised past the
// chest is brought in toward you (to within FACE.near of its reach, metres forward), toward the middle (FACE.centre of
// how far out to the side it was) and up toward the eyes (FACE.lift of the way to FACE.eye, metres up)
const FACE = {
  above: 1.2,
  near: 0.26,
  keep: 0.4,
  centre: 0.55,
  eye: 1.58,
  lift: 0.4,
};
for (const d of Object.values(HAND))
  if (d.kind === "block")
    for (const [, pose] of d.keys.slice(1, -1))
      for (const k of ["hL", "hR"]) {
        const h = pose[k];
        if (h && h[1] > FACE.above)
          pose[k] = [
            h[0] * FACE.centre,
            h[1] + (FACE.eye - h[1]) * FACE.lift,
            h[2] > FACE.near
              ? FACE.near + (h[2] - FACE.near) * FACE.keep
              : h[2],
          ];
      } // (a new one: poses share their arrays)
for (const n of Object.keys(HAND))
  if (HAND[n].kind === "block" && HAND[n].covers && HAND[n].covers !== "both")
    HAND[n + "_m"] = {
      ...HAND[n],
      covers: HAND[n].covers === "L" ? "R" : "L",
      keys: HAND[n].keys.map(([t, p, e]) => [t, mirror(p), e]),
    };
// his reaction to each of your attacks (reactions.js), and each one's mirror, for a blow from your left
// the styles' own attacks (styles.js), each mirrored for the other hand or foot, and his reactions to them
const STYLED = styleAttacks(P),
  swapLimb = (l) => l[0] + (l[1] === "L" ? "R" : "L");
for (const [n, d] of Object.entries(STYLED.defs)) {
  HAND[n] = d;
  HAND[n + "_m"] = {
    ...d,
    hits: d.hits.map((h) => ({ ...h, limb: swapLimb(h.limb) })),
    keys: d.keys.map(([t, p, e]) => [t, mirror(p), e]),
  };
}
for (const [n, r] of Object.entries({ ...reactions(P), ...STYLED.reactions })) {
  HAND[n] = r;
  HAND[n + "_m"] = { ...r, keys: r.keys.map(([t, p, e]) => [t, mirror(p), e]) };
}
// what each move does to the other's body (the spec's categories), and which of his are long: never blocked for you,
// you get out of their way (a move's mirror, _m, does the same)
const DOES = {
  jab: "snap",
  cross: "snap",
  hook_l: "snap",
  hook_r: "snap",
  kick_body: "snap",
  knee: "snap",
  elbow: "open",
  palm: "open",
  teep: "drive",
  kick_front: "drive",
  kick_side: "drive",
  kick_back: "drive",
  kick_round: "turn",
  kick_spin_heel: "turn",
  uppercut: "lift",
  kick_jump_front: "lift",
  sweep: "floor",
  kick_round_low: "floor",
  takedown: "floor",
  takedown_single: "floor",
  hip_throw: "floor",
  kick_jump_spin: "finish",
  kick_axe: "finish",
};
const LONG = new Set([
  "kick_spin_heel",
  "kick_jump_spin",
  "kick_jump_front",
  "kick_axe",
  "sweep",
  "kick_round_low",
  "takedown",
  "takedown_single",
  "hip_throw",
  "slam",
  "heavy_hit",
  "cannon_hit",
  "ball_slam",
]);
// how far a move has carried its body by clip time t, in its own space ([dx, dz], forward +z): motion capture, its own
// curve scaled; the rest, a distance (a strike steps in before it lands, most of the step at the start; anything else
// eases in and out)
// a move's travel over the ground, from `start` (clip seconds) on: from there, and its time from 0
function cutRoot(root, start) {
  if (!root) return null;
  if (!start) return root;
  let i = 0;
  while (i < root.length - 2 && root[i + 1][0] <= start) i++;
  const [t0, ...a] = root[i],
    b = root[Math.min(i + 1, root.length - 1)],
    u = b[0] > t0 ? Math.min(1, (start - t0) / (b[0] - t0)) : 1,
    at = a.map((v, k) => v + (b[k + 1] - v) * u); // (where it is at the start)
  return [
    [0, 0, 0, 0],
    ...root
      .filter((r) => r[0] > start)
      .map(([t, ...v]) => [t - start, ...v.map((x, k) => x - at[k])]),
  ];
}

export function travelAt(d, t) {
  if (!d) return [0, 0];
  if (d.root) {
    const r = d.root;
    let i = 0;
    while (i < r.length - 2 && r[i + 1][0] <= t) i++;
    const [t0, x0, z0] = r[i],
      [t1, x1, z1] = r[Math.min(i + 1, r.length - 1)],
      u = t1 > t0 ? Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : 1;
    return [
      (x0 + (x1 - x0) * u) * (d.travel || 0),
      (z0 + (z1 - z0) * u) * (d.travel || 0),
    ];
  }
  if (!d.travel) return [0, 0];
  const u = Math.min(1, t / d.dur),
    e =
      d.kind === "punch" || d.kind === "special"
        ? 1 - Math.pow(1 - Math.min(1, u * 2.2), 2)
        : u * u * (3 - 2 * u);
  return [0, d.travel * e];
}

// a move's main blow (the hit that reaches furthest), when it lands (its window's middle), and where his limb starts
// when he throws a long one: about half a second before
export function mainHit(d) {
  if (!d || !d.hits || !d.hits.length) return null;
  const h = d.hits.reduce(
      (a, x) => ((x.reach ?? 0) > (a.reach ?? 0) ? x : a),
      d.hits[0],
    ),
    land = h.t0 + (h.t1 - h.t0) * 0.5;
  return { h, land, from: Math.max(0, land - 0.55) };
}

// the motion capture: [clip name, kind, speed, travel scale, air]
// name: [kind, speed, travel scale, in the air, {release: when a throw lets go, start, end: where the move starts and ends
//   (clip seconds: a throw is its push only, no setup, no grab, no lift),
//   strike: {limb, t, height}: its blow, where finding it by the furthest reach gets it wrong (clip seconds; a mirror's
//   limb is the other side's)}]
const MOCAP = {
  kick_front: ["kick", 1.5, 0.4],
  kick_side: ["kick", 1.6, 0.4],
  kick_back: ["kick", 1.6, 0.25],
  kick_round: ["kick", 1.5, 0.5],
  kick_axe: ["kick", 1.5, 0.3],
  kick_spin_heel: ["kick", 1.45, 0.35],
  kick_jump_front: [
    "kick",
    1.5,
    0.2,
    true,
    { strike: { limb: "fL", t: 1.24, height: "high" } },
  ],
  kick_jump_spin: ["kick", 1.45, 0.25, true],
  kick_body: ["kick", 1.5, 0.6],
  kick_round_low: ["kick", 1.5, 0.5],
  teep: ["kick", 1.5, 0.5],
  knee: ["kick", 1.3, 1, false, { limbs: ["kL", "kR"], out: 0.12 }],
  elbow: ["punch", 1.3, 1, false, { limbs: ["eL", "eR"], out: 0.2 }],
  combo_mt: ["combo", 1.4, 0.3],
  guard_mt: ["move", 1, 0],
  sweep: ["kick", 1.4, 0.3],
  hip_throw: [
    "throw",
    1.3,
    0,
    false,
    { start: 0.35, release: 1.15, end: 1.45 },
  ], // (folding him over the hip)
  takedown: ["throw", 1.3, 0.5, false, { start: 0.3, release: 0.75, end: 1 }], // (the shoot)
  takedown_single: [
    "throw",
    1.3,
    0.3,
    false,
    { start: 0.9, release: 2, end: 2.3 },
  ], // (the lunge and drive)
  slam: ["throw", 1.2, 0, false, { start: 0.2, release: 0.7, end: 0.95 }], // (the thrust)
  stand_up: ["move", 1.2, 0],
  walk: ["move", 1, 0, false, { loop: true }],
  idle: ["move", 1, 0, false, { loop: true }],
  run: ["move", 1, 0, false, { loop: true }],
  jog: ["move", 1, 0, false, { loop: true }],
};
const LIMBS = { hL: "hand_l", hR: "hand_r", fL: "ball_l", fR: "ball_r" }; // (where a blow's looked for, unless a move names its own: LIMB_BONES)

// the pose at t: through every key on a smooth curve (a monotone cubic for each number in the pose: its speed changes
// continuously from key to key, never overshooting a key, at rest at the first and the last), so a move never snaps
// from one pose to the next; it reaches each key's pose at that key's time, as keyed (the keys' eases are no longer used)
function at(keys, t) {
  const n = keys.length;
  if (n === 1) return { ...keys[0][1] };
  let i = 0;
  while (i < n - 2 && keys[i + 1][0] <= t) i++;
  const T = keys.map((k) => k[0]),
    t0 = T[i],
    t1 = T[i + 1],
    h = t1 - t0,
    s = h > 0 ? Math.max(0, Math.min(1, (t - t0) / h)) : 1;
  const h00 = 2 * s * s * s - 3 * s * s + 1,
    h10 = s * s * s - 2 * s * s + s,
    h01 = -2 * s * s * s + 3 * s * s,
    h11 = s * s * s - s * s;
  // each key's value of a number (a key without it keeps the one before; null where it's unset, e.g. a palm left to
  // itself), and the curve's slope there
  const val = (k, key, j) => {
    for (let q = k; q >= 0; q--) {
      const v = keys[q][1][key];
      if (v !== undefined) return v === null ? null : j < 0 ? v : v[j];
    }
    return null;
  };
  const slope = (k, key, j) => {
    if (k === 0 || k === n - 1) return 0;
    const ha = T[k] - T[k - 1],
      hb = T[k + 1] - T[k],
      va = val(k - 1, key, j),
      v = val(k, key, j),
      vb = val(k + 1, key, j);
    if (ha <= 0 || hb <= 0 || va === null || vb === null) return 0;
    const da = (v - va) / ha,
      db = (vb - v) / hb;
    return da * db <= 0
      ? 0
      : (3 * (ha + hb)) / ((2 * hb + ha) / da + (hb + 2 * ha) / db);
  };
  const one = (key, j) =>
    h00 * val(i, key, j) +
    h10 * h * slope(i, key, j) +
    h01 * val(i + 1, key, j) +
    h11 * h * slope(i + 1, key, j);
  const o = {},
    a = keys[i][1],
    b = keys[i + 1][1];
  for (const key in a) {
    const x = a[key],
      y = b[key] === undefined ? x : b[key];
    if (x === null || y === null)
      o[key] = s < 1 ? x : y; // (unset at either end: no curve, it holds)
    else
      o[key] = Array.isArray(x)
        ? x.map((_, j) => one(key, j))
        : typeof x === "number"
          ? one(key, -1)
          : x;
  }
  return o;
}

// a hand-keyed move baked into a clip: the body posed and solved each frame, every bone's turn and the hips' place kept
function bake(THREE, body, name, def) {
  const N = Math.round(def.dur * FPS) + 1,
    bones = Object.values(body.bones).filter((b) => !/^coat_/.test(b.name));
  const tracks = bones.map((b) => ({ b, v: [] })),
    pv = [],
    times = [];
  for (let f = 0; f < N; f++) {
    const t = Math.min(def.dur, f / FPS);
    times.push(t);
    body.pose(at(def.keys, t));
    body.solve(0);
    tracks.forEach((x) => x.v.push(...x.b.quaternion.toArray()));
    pv.push(...body.bones.pelvis.position.toArray());
  }
  body.rest();
  return new THREE.AnimationClip(name, def.dur, [
    ...tracks.map(
      (x) =>
        new THREE.QuaternionKeyframeTrack(`${x.b.name}.quaternion`, times, x.v),
    ),
    new THREE.VectorKeyframeTrack("pelvis.position", times, pv),
  ]);
}

// where a motion-capture move hits: the frames where a hand or foot is furthest out in front of the hips (model space),
// one hit per peak of 45 cm or more, a quarter second apart (not in the move's last moment: that's it settling, a
// foot stepping down, not a strike)
function strikes(
  THREE,
  body,
  clip,
  { limbs = Object.keys(LIMBS), out = 0.45 } = {},
) {
  // (limbs: where to look; out: how far in front a peak must be, m)
  const mixer = new THREE.AnimationMixer(body.root),
    act = mixer.clipAction(clip);
  act.play();
  const N = 60,
    v = new THREE.Vector3(),
    hip = new THREE.Vector3(),
    ext = Object.fromEntries(limbs.map((k) => [k, []])),
    hgt = Object.fromEntries(limbs.map((k) => [k, []]));
  for (let i = 0; i <= N; i++) {
    mixer.setTime((clip.duration * i) / N);
    body.root.updateMatrixWorld(true);
    body.bones.pelvis.getWorldPosition(hip);
    for (const k of limbs) {
      body.bones[LIMB_BONES[k]].getWorldPosition(v);
      ext[k].push(v.z - hip.z);
      hgt[k].push(v.y);
    }
  }
  act.stop();
  mixer.uncacheRoot(body.root);
  body.rest();
  const hits = [];
  for (const k in ext) {
    const e = ext[k];
    for (let i = 1; i < N; i++)
      if (e[i] >= out && e[i] >= e[i - 1] && e[i] >= e[i + 1]) {
        const t = (clip.duration * i) / N,
          y = hgt[k][i];
        if (t + 0.06 > clip.duration) continue;
        if (hits.some((h) => Math.abs(h.t - t) < 0.25 && h.reach >= e[i]))
          continue;
        for (let j = hits.length - 1; j >= 0; j--)
          if (Math.abs(hits[j].t - t) < 0.25) hits.splice(j, 1);
        hits.push({
          t,
          limb: k,
          reach: +e[i].toFixed(3),
          height:
            y > 1.3 ? "high" : y > (k[0] === "k" ? 0.45 : 0.75) ? "mid" : "low",
        }); // (a knee rising into him is to his body)
      }
  }
  return hits
    .sort((a, b) => a.t - b.t)
    .map((h) => ({
      t0: Math.max(0, h.t - 0.07),
      t1: h.t + 0.06,
      limb: h.limb,
      reach: h.reach,
      height: h.height,
      force: "fk".includes(h.limb[0]) ? 2.2 : 1.6,
    }));
}

// a kick, chambered: before the blow, the striking leg's knee comes up to the hips' height in front of the body (as in
// proper martial arts), then the captured strike goes on. kneePeak: how high that knee gets before the blow, against
// the hips (in the figure's own space, metres); chamber(): the clip with that leg corrected where it doesn't, from a
// third of the way to the blow (highest at 70%, the capture's own again by the blow itself)
const CHAMBER = { from: 0.3, peak: 0.7, ahead: 0.3, lift: 0.12, tuck: 0.42 }; // fractions of the way to the blow; metres: knee ahead of and above the hips, foot under the knee
function legOf(hit) {
  return hit.limb === "fL" ? "l" : "r";
}
function kneePeak(THREE, body, clip, hit) {
  const mx = new THREE.AnimationMixer(body.root),
    act = mx.clipAction(clip),
    inv = new THREE.Matrix4(),
    p = new THREE.Vector3(),
    calf = body.bones["calf_" + legOf(hit)];
  act.play();
  let knee = 0,
    hip = 0;
  for (let i = 0; i <= 30; i++) {
    mx.setTime((hit.t0 * i) / 30);
    body.root.updateMatrixWorld(true);
    inv.copy(body.root.matrixWorld).invert();
    const k = calf.getWorldPosition(p).applyMatrix4(inv).y;
    if (k > knee) {
      knee = k;
      hip = body.bones.pelvis.getWorldPosition(p).applyMatrix4(inv).y;
    }
  }
  act.stop();
  mx.uncacheRoot(body.root);
  body.rest();
  return { knee, hip };
}
function chamber(THREE, body, clip, hit) {
  const s = legOf(hit),
    thigh = body.bones["thigh_" + s],
    calf = body.bones["calf_" + s],
    foot = body.bones["foot_" + s];
  const mx = new THREE.AnimationMixer(body.root),
    act = mx.clipAction(clip),
    V = () => new THREE.Vector3();
  const hipW = V(),
    footW = V(),
    knee = V(),
    target = V(),
    pole = V(),
    ahead = V(),
    pq = new THREE.Quaternion();
  const N = Math.round(clip.duration * FPS) + 1,
    times = [],
    qt = [],
    qc = [];
  act.play();
  for (let f = 0; f < N; f++) {
    const t = Math.min(clip.duration, f / FPS),
      w = bump(t / hit.t0, CHAMBER.from, CHAMBER.peak, 1);
    mx.setTime(t);
    body.root.updateMatrixWorld(true);
    times.push(t);
    if (w > 0) {
      thigh.getWorldPosition(hipW);
      foot.getWorldPosition(footW);
      ahead
        .set(0, 0, 1)
        .applyQuaternion(body.bones.pelvis.getWorldQuaternion(pq))
        .setY(0)
        .normalize(); // (the way the hips face, now)
      knee.copy(hipW).addScaledVector(ahead, CHAMBER.ahead);
      knee.y += CHAMBER.lift;
      target.copy(knee).addScaledVector(ahead, -0.04);
      target.y -= CHAMBER.tuck;
      body.reachLeg(
        s,
        target.lerpVectors(footW, target, w),
        pole
          .copy(knee)
          .addScaledVector(ahead, 0.5)
          .setY(knee.y + 0.2),
      );
      body.root.updateMatrixWorld(true);
    }
    qt.push(...thigh.quaternion.toArray());
    qc.push(...calf.quaternion.toArray());
  }
  act.stop();
  mx.uncacheRoot(body.root);
  body.rest();
  const tracks = clip.tracks.filter(
    (tr) =>
      tr.name !== thigh.name + ".quaternion" &&
      tr.name !== calf.name + ".quaternion",
  );
  tracks.push(
    new THREE.QuaternionKeyframeTrack(thigh.name + ".quaternion", times, qt),
    new THREE.QuaternionKeyframeTrack(calf.name + ".quaternion", times, qc),
  );
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

export async function loadMoves(THREE, { you }) {
  const { model } = await import("../../models/use.js");
  const [glb, info] = await Promise.all([
    model("moves"),
    fetch(new URL("../../models/moves.json", import.meta.url)).then((r) =>
      r.json(),
    ),
  ]);
  const scratch = makeBody(THREE, you, { kind: "you", near: false }),
    bakeRest = scratch.pelvisRest.clone();
  const defs = {},
    clips = {};
  for (const name in HAND) {
    const d = HAND[name];
    clips[name] = bake(THREE, scratch, name, d);
    defs[name] = {
      name,
      speed: 1,
      loop: false,
      hold: false,
      hits: [],
      travel: 0,
      chain: null,
      tell: null,
      air: false,
      ...d,
      keys: undefined,
      held: d.keys.length > 2 ? d.keys[d.keys.length - 2][0] : null,
    };
  } // (held: its last key before it lets go)
  for (const anim of glb.animations) {
    const base = anim.name.replace(/_m$/, ""),
      m = MOCAP[base];
    if (!m) continue;
    const [kind, speed, travel, air, o = {}] = m,
      mirroredLimb = (l) =>
        anim.name.endsWith("_m") ? l[0] + (l[1] === "L" ? "R" : "L") : l;
    const hits =
      kind === "move" || kind === "throw"
        ? []
        : o.strike
          ? [
              {
                t0: o.strike.t - 0.07,
                t1: o.strike.t + 0.06,
                limb: mirroredLimb(o.strike.limb),
                reach: 1,
                height: o.strike.height,
                force: "fk".includes(o.strike.limb[0]) ? 2.2 : 1.6,
              },
            ]
          : strikes(
              THREE,
              scratch,
              anim,
              o.limbs ? { limbs: o.limbs, out: o.out ?? 0.2 } : {},
            );
    const start = o.start || 0;
    if (start) {
      const cut = THREE.AnimationUtils.subclip(
        anim,
        anim.name,
        Math.round(start * FPS),
        Math.round((o.end ?? anim.duration) * FPS),
        FPS,
      );
      clips[anim.name] = cut;
    } // (a throw's push only: the clip from its start, its time from 0)
    const clip = clips[anim.name] || anim,
      dur = start
        ? clip.duration
        : Math.min(anim.duration, o.end ?? anim.duration),
      last = hits.length ? hits[hits.length - 1].t1 : dur * 0.5;
    const feet = hits.filter((h) => h.limb[0] === "f"),
      footHit =
        kind === "kick" &&
        base !== "sweep" &&
        feet.length &&
        feet.reduce((a, h) => (h.reach > a.reach ? h : a)); // (its main kick: the foot that reaches furthest)
    const peak = footHit && kneePeak(THREE, scratch, anim, footHit);
    clips[anim.name] =
      peak && peak.knee < peak.hip - 0.05
        ? chamber(THREE, scratch, anim, footHit)
        : clip; // (every kick but the sweep chambers)
    defs[anim.name] = {
      name: anim.name,
      kind,
      dur,
      speed,
      loop: base === "guard_mt" || !!o.loop,
      pace: info[anim.name]?.pace,
      hold: false,
      hits,
      chain: [last, dur * 0.85],
      travel,
      root: cutRoot(info[anim.name]?.root, start),
      release: o.release != null ? o.release - start : undefined,
      tell: hits.length ? [0, Math.max(0, hits[0].t0)] : null,
      air: !!air,
      mirrored: anim.name.endsWith("_m"),
    };
  }
  scratch.dispose();
  for (const name in defs) {
    const d = defs[name],
      base = name.replace(/_m$/, "");
    d.does =
      DOES[base] ||
      d.does ||
      (d.kind === "block" || d.kind === "parry"
        ? "block"
        : d.kind === "react"
          ? "react"
          : d.kind === "special"
            ? "special"
            : "move");
    d.long = LONG.has(base);
  }
  // a clip made for one body, fitted to another: the hips' track moved by the difference in where their hips rest
  const fitted = new WeakMap();
  function clip(name, body) {
    const c = clips[name];
    if (!c) return null;
    let per = fitted.get(body);
    if (!per) fitted.set(body, (per = {}));
    if (per[name]) return per[name];
    const out = c.clone(),
      track = out.tracks.find((t) => t.name === "pelvis.position");
    if (track) {
      const r = body.pelvisRest,
        dx = r.x - bakeRest.x,
        dy = r.y - bakeRest.y,
        dz = r.z - bakeRest.z;
      for (let i = 0; i < track.values.length; i += 3) {
        track.values[i] += dx;
        track.values[i + 1] += dy;
        track.values[i + 2] += dz;
      }
    }
    return (per[name] = out);
  }
  return { defs, def: (n) => defs[n], clip, names: Object.keys(defs) };
}
export { HAND, B, P, mirror };
