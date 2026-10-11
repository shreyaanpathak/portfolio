/* THE FIGHT, his reactions: for every attack of yours, his own way of taking it when it lands (a jab snaps his head,
   a body kick folds him over, a sweep takes his legs, the pole's swing bats him round). Hand-keyed, posed for a blow
   from your right hand or foot (it lands on his left: his head turns to his right, turn < 0); from your left, its
   mirror (r_<attack>_m, made in moves.js).
     reactions(P) -> {r_<attack>: {kind:'react', dur (s), travel (m forward over it, < 0: back), keys}}
       P: moves.js's pose maker (passed in, as moves.js imports this)
   reactionFor(attack, limb) -> name   the reaction's move name (r_<attack>, or its mirror for a blow from the left);
                                       combat.js falls back to its plain hits where there's none
   A throw has its own: thrown with it (combat.js). The strong ones (Drive, Turn, Lift, Floor on the state that
   wants them) put him into their own states instead. */

export const reactionFor = (attack, limb) =>
  "r_" + attack.replace(/_m$/, "") + (limb && limb.endsWith("L") ? "_m" : "");

export function reactions(P) {
  const S = P("stance");
  // a reaction: dur seconds, travel metres, and its poses after the stance it starts from, [t, overrides, ease]
  const R = (dur, travel, poses) => ({
    kind: "react",
    dur,
    travel,
    keys: [
      [0, S],
      ...poses.map(([t, o, e]) =>
        e ? [t, P("stance", o), e] : [t, P("stance", o)],
      ),
      [dur, S],
    ],
  });
  const guardUp = {
    hL: [0.36, 1.28, -0.05],
    hR: [-0.34, 1.32, -0.05],
    fist: 0.5,
  };
  return {
    // the Snaps: quick, sharp, he's back at once
    r_jab: R(0.42, -0.08, [
      [0.06, { lean: -0.22, turn: -0.25, tilt: 0.08, ...guardUp }, "out"],
      [0.2, { lean: -0.12, turn: -0.12 }],
    ]),
    r_cross: R(0.55, -0.18, [
      [
        0.08,
        {
          lean: -0.42,
          turn: -0.6,
          tilt: 0.18,
          hL: [0.4, 1.25, -0.12],
          hR: [-0.38, 1.3, -0.1],
          fist: 0.4,
          fR: [-0.18, 0, -0.34],
        },
        "out",
      ],
      [0.26, { lean: -0.28, turn: -0.4, tilt: 0.1, ...guardUp }],
    ]),
    r_hook_l: R(0.65, -0.1, [
      [
        0.08,
        {
          lean: -0.15,
          turn: -0.95,
          tilt: 0.32,
          hL: [0.45, 1.2, 0.05],
          hR: [-0.2, 1.25, -0.15],
          fist: 0.3,
          fL: [0.32, 0, 0.05],
        },
        "out",
      ],
      [0.32, { turn: -0.55, tilt: 0.18, drop: 0.08, ...guardUp }],
    ]),
    r_hook_r: R(0.65, -0.1, [
      [
        0.08,
        {
          lean: -0.15,
          turn: -0.95,
          tilt: 0.32,
          hL: [0.45, 1.2, 0.05],
          hR: [-0.2, 1.25, -0.15],
          fist: 0.3,
          fL: [0.32, 0, 0.05],
        },
        "out",
      ],
      [0.32, { turn: -0.55, tilt: 0.18, drop: 0.08, ...guardUp }],
    ]),
    r_uppercut: R(0.75, -0.25, [
      [
        0.1,
        {
          lean: -0.55,
          pitch: -0.3,
          lift: 0.1,
          hL: [0.45, 1.35, -0.1],
          hR: [-0.45, 1.35, -0.1],
          fist: 0.2,
          fL: [0.13, 0.12, 0],
          fR: [-0.17, 0.1, 0],
        },
        "out",
      ],
      [0.4, { lean: -0.3, pitch: -0.12, drop: 0.06 }],
    ]),
    r_kick_body: R(0.75, -0.3, [
      [
        0.1,
        {
          drop: 0.2,
          lean: 0.7,
          turn: -0.25,
          tilt: 0.15,
          hL: [0.16, 1.0, 0.2],
          hR: [-0.05, 1.05, 0.25],
          fist: 0.7,
          fR: [-0.18, 0, -0.4],
        },
        "out",
      ],
      [
        0.4,
        {
          drop: 0.14,
          lean: 0.45,
          turn: -0.1,
          hL: [0.16, 1.05, 0.2],
          hR: [-0.05, 1.08, 0.25],
          fist: 0.6,
        },
      ],
    ]),
    r_knee: R(0.75, -0.15, [
      [
        0.1,
        {
          drop: 0.22,
          lean: 0.85,
          lift: 0.06,
          hL: [0.1, 1.0, 0.3],
          hR: [-0.1, 1.0, 0.3],
          fist: 0.7,
        },
        "out",
      ],
      [
        0.42,
        {
          drop: 0.16,
          lean: 0.55,
          hL: [0.12, 1.05, 0.28],
          hR: [-0.12, 1.05, 0.28],
          fist: 0.6,
        },
      ],
    ]),
    // the Opens: they break him
    r_heavy_hit: R(0.95, -0.85, [
      [
        0.1,
        {
          lean: -0.6,
          pitch: -0.15,
          turn: -0.5,
          hL: [0.5, 1.35, -0.15],
          hR: [-0.5, 1.35, -0.15],
          fist: 0.2,
          fR: [-0.17, 0.08, -0.45],
        },
        "out",
      ],
      [0.4, { lean: -0.4, fL: [0.13, 0.1, -0.4], fR: [-0.17, 0, -0.55] }],
      [0.7, { lean: -0.15, drop: 0.08, ...guardUp }],
    ]),
    r_elbow: R(0.65, -0.15, [
      [
        0.08,
        {
          turn: -0.8,
          tilt: 0.25,
          lean: -0.2,
          drop: 0.14,
          hL: [0.42, 1.2, 0],
          hR: [-0.3, 1.2, -0.1],
          fist: 0.3,
        },
        "out",
      ],
      [0.3, { turn: -0.4, drop: 0.18, lean: 0.1 }],
    ]),
    r_kick_axe: R(0.85, -0.1, [
      [
        0.12,
        {
          drop: 0.42,
          lean: 0.35,
          pitch: 0.15,
          hL: [0.25, 1.3, 0.2],
          hR: [-0.25, 1.3, 0.2],
          fist: 0.4,
          fL: [0.13, 0, 0.2],
          fR: [-0.17, 0, -0.2],
        },
        "in",
      ],
      [0.5, { drop: 0.3, lean: 0.2 }],
    ]),
    // Drive: driven back
    r_palm: R(0.75, -0.9, [
      [
        0.1,
        {
          lean: -0.35,
          drop: 0.05,
          hL: [0.3, 1.15, 0.15],
          hR: [-0.3, 1.15, 0.15],
          fist: 0.3,
          fR: [-0.17, 0.06, -0.4],
        },
        "out",
      ],
      [0.4, { lean: -0.2, fL: [0.13, 0.08, -0.35] }],
    ]),
    r_teep: R(0.85, -1.1, [
      [
        0.1,
        {
          lean: 0.55,
          drop: 0.12,
          hL: [0.2, 1.0, 0.35],
          hR: [-0.2, 1.0, 0.35],
          fist: 0.5,
        },
        "out",
      ],
      [0.35, { lean: -0.15, fL: [0.13, 0.1, -0.35], fR: [-0.17, 0, -0.5] }],
      [0.6, { lean: -0.05, drop: 0.06 }],
    ]),
    r_kick_front: R(0.8, -0.95, [
      [
        0.1,
        {
          lean: -0.45,
          hL: [0.4, 1.3, -0.05],
          hR: [-0.4, 1.3, -0.05],
          fist: 0.3,
          fR: [-0.17, 0.1, -0.4],
        },
        "out",
      ],
      [0.4, { lean: -0.25, fL: [0.13, 0.1, -0.4] }],
    ]),
    r_kick_side: R(0.9, -1.3, [
      [
        0.1,
        {
          lean: -0.35,
          lift: 0.18,
          hL: [0.48, 1.4, -0.1],
          hR: [-0.48, 1.4, -0.1],
          fist: 0.2,
          fL: [0.13, 0.2, 0.1],
          fR: [-0.17, 0.25, 0.05],
        },
        "out",
      ],
      [0.45, { lean: -0.2, lift: 0, fL: [0.13, 0, -0.3] }],
      [0.7, { drop: 0.1, lean: -0.05 }],
    ]),
    r_kick_back: R(0.95, -1.4, [
      [
        0.1,
        {
          lean: 0.55,
          drop: 0.1,
          hL: [0.3, 1.15, 0.35],
          hR: [-0.3, 1.15, 0.35],
          fist: 0.4,
          fL: [0.13, 0.12, -0.3],
        },
        "out",
      ],
      [0.45, { lean: 0.2, fR: [-0.17, 0.08, -0.5] }],
      [0.75, { drop: 0.08 }],
    ]),
    // Turn: spun round
    r_kick_round: R(0.85, -0.3, [
      [
        0.14,
        {
          yaw: -1.5,
          lean: -0.15,
          tilt: 0.25,
          hL: [0.5, 1.3, 0],
          hR: [-0.5, 1.3, 0],
          fist: 0.3,
        },
        "out",
      ],
      [0.5, { yaw: -0.6, tilt: 0.1 }],
      [0.7, { yaw: -0.15 }],
    ]),
    r_kick_spin_heel: R(0.95, -0.5, [
      [
        0.16,
        {
          yaw: -3.14,
          lean: -0.25,
          tilt: 0.3,
          hL: [0.55, 1.35, 0],
          hR: [-0.55, 1.35, 0],
          fist: 0.2,
        },
        "lin",
      ],
      [0.45, { yaw: -5.2, lean: -0.1, drop: 0.06 }, "out"],
      [0.8, { yaw: -6.283 }],
    ]),
    r_kick_jump_spin: R(1.05, -0.6, [
      [
        0.15,
        {
          yaw: -2.6,
          lean: -0.3,
          tilt: 0.35,
          hL: [0.55, 1.35, 0],
          hR: [-0.55, 1.35, 0],
          fist: 0.2,
        },
        "out",
      ],
      [0.5, { yaw: -3.14, drop: 0.42, lean: 0.2, fR: [-0.17, 0, -0.6] }],
      [0.85, { yaw: -3.14, drop: 0.15 }],
    ]),
    // Lift: sent up
    r_kick_jump_front: R(0.85, -0.35, [
      [
        0.1,
        {
          pitch: -0.5,
          lean: -0.5,
          lift: 0.25,
          hL: [0.5, 1.45, -0.1],
          hR: [-0.5, 1.45, -0.1],
          fist: 0.2,
          fL: [0.13, 0.2, 0.1],
          fR: [-0.17, 0.15, 0.1],
        },
        "out",
      ],
      [0.45, { pitch: -0.15, lift: 0, lean: -0.2 }],
    ]),
    // Floor: his legs
    r_sweep: R(1.1, -0.2, [
      [
        0.12,
        {
          pitch: -0.6,
          lean: -0.4,
          drop: 0.3,
          hL: [0.55, 0.9, -0.2],
          hR: [-0.55, 0.9, -0.2],
          fist: 0.1,
          fL: [0.13, 0.35, 0.45],
          fR: [-0.17, 0.3, 0.4],
        },
        "out",
      ],
      [
        0.4,
        {
          pitch: -0.2,
          drop: 0.6,
          lean: 0.2,
          hR: [-0.4, 0.3, 0.1],
          fR: [-0.17, 0, 0.3],
        },
      ],
      [0.8, { drop: 0.25, lean: 0.1 }],
    ]),
    r_kick_round_low: R(0.85, -0.15, [
      [
        0.1,
        {
          drop: 0.35,
          tilt: 0.2,
          turn: -0.2,
          fL: [0.32, 0.12, 0.25],
          hL: [0.4, 1.2, 0.1],
          hR: [-0.35, 1.25, 0],
          fist: 0.4,
        },
        "out",
      ],
      [
        0.4,
        { drop: 0.45, lean: 0.15, fL: [0.13, 0, 0.45], fR: [-0.17, 0, -0.35] },
      ],
      [0.65, { drop: 0.15 }],
    ]),
    // the pole: heavier, wider
    r_pole_jab: R(0.55, -0.3, [
      [
        0.08,
        {
          lean: -0.45,
          pitch: -0.12,
          hL: [0.4, 1.25, -0.1],
          hR: [-0.4, 1.25, -0.1],
          fist: 0.4,
          fR: [-0.17, 0.06, -0.38],
        },
        "out",
      ],
      [0.28, { lean: -0.25 }],
    ]),
    r_pole_chop: R(0.85, -0.1, [
      [
        0.1,
        {
          drop: 0.45,
          lean: 0.4,
          pitch: 0.12,
          hL: [0.25, 1.35, 0.25],
          hR: [-0.25, 1.35, 0.25],
          fist: 0.4,
        },
        "in",
      ],
      [0.5, { drop: 0.3, lean: 0.25 }],
    ]),
    r_pole_thrust: R(0.9, -1.2, [
      [
        0.1,
        {
          lean: 0.6,
          drop: 0.15,
          hL: [0.15, 1.0, 0.3],
          hR: [-0.15, 1.0, 0.3],
          fist: 0.6,
          fL: [0.13, 0.1, -0.3],
        },
        "out",
      ],
      [0.45, { lean: 0.2, fR: [-0.17, 0, -0.5] }],
    ]),
    r_pole_sweep: R(1, -0.6, [
      [
        0.12,
        {
          yaw: -1.9,
          lean: -0.2,
          tilt: 0.4,
          lift: 0.1,
          hL: [0.55, 1.4, 0],
          hR: [-0.55, 1.4, 0],
          fist: 0.2,
        },
        "out",
      ],
      [0.45, { yaw: -2.6, drop: 0.3, tilt: 0.2, fR: [-0.17, 0, -0.5] }],
      [0.8, { yaw: -2.8, drop: 0.1 }],
    ]),
    r_pole_bat: R(0.9, -0.4, [
      [
        0.1,
        {
          pitch: -0.55,
          lean: -0.55,
          lift: 0.3,
          hL: [0.55, 1.5, -0.1],
          hR: [-0.55, 1.5, -0.1],
          fist: 0.1,
        },
        "out",
      ],
      [0.5, { pitch: -0.2, lift: 0, lean: -0.25 }],
    ]),
    r_pole_low: R(1.1, -0.2, [
      [
        0.12,
        {
          pitch: -0.6,
          lean: -0.45,
          drop: 0.3,
          hL: [0.55, 0.9, -0.2],
          hR: [-0.55, 0.9, -0.2],
          fist: 0.1,
          fL: [0.13, 0.4, 0.5],
          fR: [-0.17, 0.35, 0.45],
        },
        "out",
      ],
      [0.45, { pitch: -0.2, drop: 0.6, lean: 0.2, hR: [-0.4, 0.3, 0.1] }],
      [0.85, { drop: 0.25 }],
    ]),
  };
}
