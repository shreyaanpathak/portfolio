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

export const reactionFor = (attack, limb) => 'r_' + attack.replace(/_m$/, '') + (limb && limb.endsWith('L') ? '_m' : '');

export function reactions(P){
  const S = P('stance');
  // a reaction: dur seconds, travel metres, and its poses after the stance it starts from, [t, overrides, ease]
  const R = (dur, travel, poses) => ({kind:'react', dur, travel, keys:[[0, S], ...poses.map(([t, o, e]) => e ? [t, P('stance', o), e] : [t, P('stance', o)]), [dur, S]]});
  const guardUp = {hL:[.36, 1.28, -.05], hR:[-.34, 1.32, -.05], fist:.5};
  return {
    // the Snaps: quick, sharp, he's back at once
    r_jab:R(.42, -.08, [[.06, {lean:-.22, turn:-.25, tilt:.08, ...guardUp}, 'out'], [.2, {lean:-.12, turn:-.12}]]),
    r_cross:R(.55, -.18, [[.08, {lean:-.42, turn:-.6, tilt:.18, hL:[.4, 1.25, -.12], hR:[-.38, 1.3, -.1], fist:.4, fR:[-.18, 0, -.34]}, 'out'], [.26, {lean:-.28, turn:-.4, tilt:.1, ...guardUp}]]),
    r_hook_l:R(.65, -.1, [[.08, {lean:-.15, turn:-.95, tilt:.32, hL:[.45, 1.2, .05], hR:[-.2, 1.25, -.15], fist:.3, fL:[.32, 0, .05]}, 'out'], [.32, {turn:-.55, tilt:.18, drop:.08, ...guardUp}]]),
    r_hook_r:R(.65, -.1, [[.08, {lean:-.15, turn:-.95, tilt:.32, hL:[.45, 1.2, .05], hR:[-.2, 1.25, -.15], fist:.3, fL:[.32, 0, .05]}, 'out'], [.32, {turn:-.55, tilt:.18, drop:.08, ...guardUp}]]),
    r_uppercut:R(.75, -.25, [[.1, {lean:-.55, pitch:-.3, lift:.1, hL:[.45, 1.35, -.1], hR:[-.45, 1.35, -.1], fist:.2, fL:[.13, .12, 0], fR:[-.17, .1, 0]}, 'out'], [.4, {lean:-.3, pitch:-.12, drop:.06}]]),
    r_kick_body:R(.75, -.3, [[.1, {drop:.2, lean:.7, turn:-.25, tilt:.15, hL:[.16, 1.0, .2], hR:[-.05, 1.05, .25], fist:.7, fR:[-.18, 0, -.4]}, 'out'], [.4, {drop:.14, lean:.45, turn:-.1, hL:[.16, 1.05, .2], hR:[-.05, 1.08, .25], fist:.6}]]),
    r_knee:R(.75, -.15, [[.1, {drop:.22, lean:.85, lift:.06, hL:[.1, 1.0, .3], hR:[-.1, 1.0, .3], fist:.7}, 'out'], [.42, {drop:.16, lean:.55, hL:[.12, 1.05, .28], hR:[-.12, 1.05, .28], fist:.6}]]),
    // the Opens: they break him
    r_heavy_hit:R(.95, -.85, [[.1, {lean:-.6, pitch:-.15, turn:-.5, hL:[.5, 1.35, -.15], hR:[-.5, 1.35, -.15], fist:.2, fR:[-.17, .08, -.45]}, 'out'], [.4, {lean:-.4, fL:[.13, .1, -.4], fR:[-.17, 0, -.55]}], [.7, {lean:-.15, drop:.08, ...guardUp}]]),
    r_elbow:R(.65, -.15, [[.08, {turn:-.8, tilt:.25, lean:-.2, drop:.14, hL:[.42, 1.2, 0], hR:[-.3, 1.2, -.1], fist:.3}, 'out'], [.3, {turn:-.4, drop:.18, lean:.1}]]),
    r_kick_axe:R(.85, -.1, [[.12, {drop:.42, lean:.35, pitch:.15, hL:[.25, 1.3, .2], hR:[-.25, 1.3, .2], fist:.4, fL:[.13, 0, .2], fR:[-.17, 0, -.2]}, 'in'], [.5, {drop:.3, lean:.2}]]),
    // Drive: driven back
    r_palm:R(.75, -.9, [[.1, {lean:-.35, drop:.05, hL:[.3, 1.15, .15], hR:[-.3, 1.15, .15], fist:.3, fR:[-.17, .06, -.4]}, 'out'], [.4, {lean:-.2, fL:[.13, .08, -.35]}]]),
    r_teep:R(.85, -1.1, [[.1, {lean:.55, drop:.12, hL:[.2, 1.0, .35], hR:[-.2, 1.0, .35], fist:.5}, 'out'], [.35, {lean:-.15, fL:[.13, .1, -.35], fR:[-.17, 0, -.5]}], [.6, {lean:-.05, drop:.06}]]),
    r_kick_front:R(.8, -.95, [[.1, {lean:-.45, hL:[.4, 1.3, -.05], hR:[-.4, 1.3, -.05], fist:.3, fR:[-.17, .1, -.4]}, 'out'], [.4, {lean:-.25, fL:[.13, .1, -.4]}]]),
    r_kick_side:R(.9, -1.3, [[.1, {lean:-.35, lift:.18, hL:[.48, 1.4, -.1], hR:[-.48, 1.4, -.1], fist:.2, fL:[.13, .2, .1], fR:[-.17, .25, .05]}, 'out'], [.45, {lean:-.2, lift:0, fL:[.13, 0, -.3]}], [.7, {drop:.1, lean:-.05}]]),
    r_kick_back:R(.95, -1.4, [[.1, {lean:.55, drop:.1, hL:[.3, 1.15, .35], hR:[-.3, 1.15, .35], fist:.4, fL:[.13, .12, -.3]}, 'out'], [.45, {lean:.2, fR:[-.17, .08, -.5]}], [.75, {drop:.08}]]),
    // Turn: spun round
    r_kick_round:R(.85, -.3, [[.14, {yaw:-1.5, lean:-.15, tilt:.25, hL:[.5, 1.3, 0], hR:[-.5, 1.3, 0], fist:.3}, 'out'], [.5, {yaw:-.6, tilt:.1}], [.7, {yaw:-.15}]]),
    r_kick_spin_heel:R(.95, -.5, [[.16, {yaw:-3.14, lean:-.25, tilt:.3, hL:[.55, 1.35, 0], hR:[-.55, 1.35, 0], fist:.2}, 'lin'], [.45, {yaw:-5.2, lean:-.1, drop:.06}, 'out'], [.8, {yaw:-6.283}]]),
    r_kick_jump_spin:R(1.05, -.6, [[.15, {yaw:-2.6, lean:-.3, tilt:.35, hL:[.55, 1.35, 0], hR:[-.55, 1.35, 0], fist:.2}, 'out'], [.5, {yaw:-3.14, drop:.42, lean:.2, fR:[-.17, 0, -.6]}], [.85, {yaw:-3.14, drop:.15}]]),
    // Lift: sent up
    r_kick_jump_front:R(.85, -.35, [[.1, {pitch:-.5, lean:-.5, lift:.25, hL:[.5, 1.45, -.1], hR:[-.5, 1.45, -.1], fist:.2, fL:[.13, .2, .1], fR:[-.17, .15, .1]}, 'out'], [.45, {pitch:-.15, lift:0, lean:-.2}]]),
    // Floor: his legs
    r_sweep:R(1.1, -.2, [[.12, {pitch:-.6, lean:-.4, drop:.3, hL:[.55, .9, -.2], hR:[-.55, .9, -.2], fist:.1, fL:[.13, .35, .45], fR:[-.17, .3, .4]}, 'out'], [.4, {pitch:-.2, drop:.6, lean:.2, hR:[-.4, .3, .1], fR:[-.17, 0, .3]}], [.8, {drop:.25, lean:.1}]]),
    r_kick_round_low:R(.85, -.15, [[.1, {drop:.35, tilt:.2, turn:-.2, fL:[.32, .12, .25], hL:[.4, 1.2, .1], hR:[-.35, 1.25, 0], fist:.4}, 'out'], [.4, {drop:.45, lean:.15, fL:[.13, 0, .45], fR:[-.17, 0, -.35]}], [.65, {drop:.15}]]),
    // the pole: heavier, wider
    r_pole_jab:R(.55, -.3, [[.08, {lean:-.45, pitch:-.12, hL:[.4, 1.25, -.1], hR:[-.4, 1.25, -.1], fist:.4, fR:[-.17, .06, -.38]}, 'out'], [.28, {lean:-.25}]]),
    r_pole_chop:R(.85, -.1, [[.1, {drop:.45, lean:.4, pitch:.12, hL:[.25, 1.35, .25], hR:[-.25, 1.35, .25], fist:.4}, 'in'], [.5, {drop:.3, lean:.25}]]),
    r_pole_thrust:R(.9, -1.2, [[.1, {lean:.6, drop:.15, hL:[.15, 1.0, .3], hR:[-.15, 1.0, .3], fist:.6, fL:[.13, .1, -.3]}, 'out'], [.45, {lean:.2, fR:[-.17, 0, -.5]}]]),
    r_pole_sweep:R(1, -.6, [[.12, {yaw:-1.9, lean:-.2, tilt:.4, lift:.1, hL:[.55, 1.4, 0], hR:[-.55, 1.4, 0], fist:.2}, 'out'], [.45, {yaw:-2.6, drop:.3, tilt:.2, fR:[-.17, 0, -.5]}], [.8, {yaw:-2.8, drop:.1}]]),
    r_pole_bat:R(.9, -.4, [[.1, {pitch:-.55, lean:-.55, lift:.3, hL:[.55, 1.5, -.1], hR:[-.55, 1.5, -.1], fist:.1}, 'out'], [.5, {pitch:-.2, lift:0, lean:-.25}]]),
    r_pole_low:R(1.1, -.2, [[.12, {pitch:-.6, lean:-.45, drop:.3, hL:[.55, .9, -.2], hR:[-.55, .9, -.2], fist:.1, fL:[.13, .4, .5], fR:[-.17, .35, .45]}, 'out'], [.45, {pitch:-.2, drop:.6, lean:.2, hR:[-.4, .3, .1]}], [.85, {drop:.25}]]),
  };
}
