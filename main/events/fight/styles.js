/* THE FIGHT, the styles' own attacks: the 33 agreed (checklist section 3), three or four for each kung fu style, each in
   its category (Snap, Open, Drive, Turn, Lift, Floor) beside the rest, picked at random with them. Hand-keyed, each
   with his reaction to it (r_<name>, as reactions.js's).
     styleAttacks(P) -> {defs: {name: move}, reactions: {r_name: reaction}}   (P: moves.js's pose maker)
     STYLE_CATS: {snap, open, drive, turn, lift, floor}: the names in each category
   A move: {kind, does, style, dur (s), travel (m), tell, chain, hits:[{t0, t1, limb, height, force}], keys}. */

export const STYLE_CATS = {
  snap:['wc_chain', 'crane_beak', 'tiger_rake', 'snake_strike', 'mantis_hooks', 'eagle_talon', 'drunk_cup', 'monkey_flurry'],
  open:['wc_paksau', 'snake_coil', 'mantis_stamp'],
  drive:['wc_heelkick', 'tiger_double', 'dragon_palm', 'taichi_push', 'drunk_shoulder'],
  turn:['wc_lapsau', 'crane_wing', 'mantis_pull', 'eagle_twist', 'taichi_whip', 'drunk_backfist', 'monkey_hop'],
  lift:['crane_kick', 'dragon_rise', 'drunk_fallkick', 'monkey_knee'],
  floor:['tiger_pounce', 'snake_sweep', 'dragon_tail', 'eagle_lock', 'taichi_throw', 'monkey_roll'],
};

export function styleAttacks(P){
  const S = P('stance');
  // an attack: its kind, category, style, length (s), carry (m), its blows [t0, t1, limb, height, force, more], and its
  // poses after the stance [t, overrides]; it ends back in the stance
  const A = (kind, does, style, dur, travel, blows, poses) => {
    const first = blows[0][0];
    return {kind, does, style, dur, travel, tell:[0, Math.max(.05, first - .02)], chain:[blows[blows.length - 1][1], dur],
      hits:blows.map(([t0, t1, limb, height, force, more]) => ({t0, t1, limb, height, force, ...(more || {})})),
      keys:[[0, S], ...poses.map(([t, o]) => [t, P('stance', o)]), [dur, S]]};
  };
  // a reaction to one: as reactions.js's (posed for a blow from your right)
  const R = (dur, travel, poses) => ({kind:'react', dur, travel, keys:[[0, S], ...poses.map(([t, o]) => [t, P('stance', o)]), [dur, S]]});
  const guard = {hL:[.36, 1.28, -.05], hR:[-.34, 1.32, -.05], fist:.5};
  const defs = {
    // wing chun: down the centre line
    wc_chain:A('punch', 'snap', 'wingchun', .5, .3, [[.08, .14, 'hL', 'high', .8], [.2, .26, 'hR', 'high', .8], [.32, .38, 'hL', 'high', .9]],
      [[.1, {hL:[.02, 1.45, .62], hR:[-.04, 1.3, .25], fist:1}], [.22, {hR:[-.02, 1.45, .62], hL:[.04, 1.3, .25], fist:1}], [.34, {hL:[.02, 1.45, .64], hR:[-.04, 1.3, .25], fist:1, lean:.1}]]),
    wc_paksau:A('punch', 'open', 'wingchun', .55, .25, [[.24, .32, 'hR', 'high', 2.2]],
      [[.12, {hL:[.05, 1.25, .5], palmL:[0, -1, 0], fistL:0, hR:[-.1, 1.35, .2]}], [.26, {hL:[.08, 1.05, .35], hR:[-.02, 1.48, .72], fistR:1, lean:.2, turn:-.25}]]),
    wc_heelkick:A('kick', 'drive', 'wingchun', .6, .35, [[.26, .36, 'fR', 'mid', 2.4, {launch:.3}]],
      [[.14, {fR:[-.1, .7, .3], drop:.06, lean:-.05}], [.3, {fR:[-.05, .95, .82], lean:-.15, hL:[.1, 1.35, .4], hR:[-.1, 1.3, .3]}]]),
    wc_lapsau:A('punch', 'turn', 'wingchun', .65, .1, [[.3, .4, 'hL', 'mid', 1.8]],
      [[.12, {hL:[.08, 1.3, .62], fistL:.6}], [.32, {hL:[.42, 1.15, .1], fistL:1, turn:.6, lean:-.05}], [.45, {hL:[.45, 1.12, .05], turn:.65}]]),
    // crane
    crane_beak:A('punch', 'snap', 'crane', .42, .2, [[.12, .2, 'hR', 'high', .9]],
      [[.06, {hR:[-.15, 1.55, .15], fistR:0, palmR:[0, -1, .2]}], [.16, {hR:[-.02, 1.6, .7], fistR:0, lean:.15, turn:-.3}]]),
    crane_wing:A('punch', 'turn', 'crane', .62, .12, [[.24, .36, 'hR', 'high', 2]],
      [[.12, {hR:[.3, 1.4, .2], turn:.4, fistR:.2}], [.3, {hR:[-.65, 1.45, .45], turn:-.7, lean:.1, fistR:.2}]]),
    crane_kick:A('kick', 'lift', 'crane', .62, .1, [[.28, .38, 'fR', 'high', 2.2, {launch:.9}]],
      [[.12, {fR:[-.12, .5, .1], hL:[.5, 1.55, -.05], hR:[-.5, 1.55, -.05], fist:0, drop:.04}], [.32, {fR:[-.06, 1.45, .55], lean:-.25, hL:[.55, 1.6, -.1], hR:[-.55, 1.6, -.1]}]]),
    // tiger
    tiger_rake:A('punch', 'snap', 'tiger', .48, .2, [[.16, .26, 'hR', 'high', 1.1]],
      [[.08, {hR:[-.1, 1.75, .45], fistR:.4, lean:.1}], [.22, {hR:[.02, 1.2, .62], fistR:.4, lean:.25, turn:-.2}]]),
    tiger_double:A('punch', 'drive', 'tiger', .6, .35, [[.24, .32, 'hR', 'mid', 2.6, {launch:.3}]],
      [[.12, {hL:[.2, 1.2, .05], hR:[-.2, 1.2, .05], fist:.4, drop:.15}], [.28, {hL:[.12, 1.25, .78], hR:[-.12, 1.25, .78], fist:.4, lean:.35, drop:.1, fL:[.15, 0, .38]}]]),
    tiger_pounce:A('punch', 'floor', 'tiger', .8, .6, [[.32, .44, 'hR', 'mid', 2.2]],
      [[.14, {drop:.3, lean:.4, hL:[.3, 1.1, .2], hR:[-.3, 1.1, .2], fist:.4}], [.36, {drop:.4, lean:.65, hL:[.15, 1.0, .8], hR:[-.15, 1.0, .8], fist:.7, fL:[.15, 0, .5]}], [.6, {drop:.5, lean:.5, hL:[.15, .6, .7], hR:[-.15, .6, .7]}]]),
    // snake
    snake_strike:A('punch', 'snap', 'snake', .36, .22, [[.1, .17, 'hR', 'high', 1]],
      [[.05, {hR:[-.1, 1.35, .25], fistR:0, palmR:[0, 0, 1]}], [.13, {hR:[-.02, 1.5, .8], fistR:0, lean:.2, turn:-.25}]]),
    snake_coil:A('punch', 'open', 'snake', .62, .2, [[.32, .4, 'hR', 'high', 2.2]],
      [[.12, {hR:[.05, 1.2, .45], fistR:0, turn:.2}], [.24, {hR:[-.15, 1.42, .55], fistR:0, turn:-.1}], [.36, {hR:[-.02, 1.55, .78], fistR:0, lean:.2, turn:-.3}]]),
    snake_sweep:A('kick', 'floor', 'snake', .72, .1, [[.3, .44, 'fR', 'low', 2]],
      [[.14, {drop:.55, lean:.3, hL:[.3, .9, .3], hR:[-.3, .7, .2]}], [.34, {drop:.6, lean:.3, yaw:-.8, fR:[-.3, .05, .55], hR:[-.4, .4, .1]}]]),
    // dragon
    dragon_palm:A('punch', 'drive', 'dragon', .62, .35, [[.28, .36, 'hR', 'mid', 2.6, {launch:.5}]],
      [[.14, {hR:[-.2, 1.0, .1], fistR:0, drop:.2, turn:.4}], [.3, {hR:[-.02, 1.35, .8], fistR:0, palmR:[0, .3, 1], lean:.3, turn:-.45, drop:.06, fL:[.15, 0, .36]}]]),
    dragon_rise:A('punch', 'lift', 'dragon', .66, .15, [[.3, .4, 'hR', 'high', 2.4, {launch:1}]],
      [[.14, {hR:[-.15, .95, .3], drop:.3, lean:.3, turn:.4, yaw:.4}], [.34, {hR:[-.02, 1.85, .45], drop:0, lift:.12, lean:-.05, turn:-.4, yaw:-.3}]]),
    dragon_tail:A('special', 'floor', 'dragon', .85, 0, [[.34, .56, 'fR', 'low', 2.2]],
      [[.14, {drop:.6, lean:.3, hL:[.3, .45, .3], hR:[-.3, .45, .1]}], [.4, {drop:.62, yaw:-3.14, fR:[-.75, .05, .1], hL:[.3, .3, .3]}], [.6, {drop:.6, yaw:-6.283, fR:[-.5, .05, .2]}]]),
    // mantis
    mantis_hooks:A('punch', 'snap', 'mantis', .55, .25, [[.12, .18, 'hL', 'high', .8], [.26, .32, 'hR', 'high', .9], [.38, .44, 'hL', 'high', .9]],
      [[.1, {hL:[.1, 1.5, .6], fistL:.3, palmL:[0, -1, .4]}], [.24, {hR:[-.1, 1.5, .62], fistR:.3, hL:[.1, 1.3, .3]}], [.38, {hL:[.08, 1.52, .64], fistL:.3, lean:.15}]]),
    mantis_stamp:A('kick', 'open', 'mantis', .58, .2, [[.26, .34, 'fR', 'low', 2]],
      [[.12, {fR:[-.15, .55, .2], drop:.05}], [.3, {fR:[-.1, .25, .75], lean:-.1, drop:.1}]]),
    mantis_pull:A('punch', 'turn', 'mantis', .7, -.1, [[.28, .4, 'hL', 'mid', 1.8]],
      [[.14, {hL:[.1, 1.35, .7], fistL:.5}], [.34, {hL:[.48, 1.15, -.05], fistL:1, turn:.7, lean:-.1}], [.5, {hL:[.5, 1.12, -.1], turn:.7}]]),
    // eagle claw
    eagle_talon:A('punch', 'snap', 'eagle', .45, .22, [[.14, .22, 'hR', 'high', 1.1]],
      [[.07, {hR:[-.15, 1.5, .2], fistR:.4}], [.18, {hR:[-.02, 1.55, .72], fistR:.4, lean:.2, turn:-.25}]]),
    eagle_twist:A('punch', 'turn', 'eagle', .72, 0, [[.3, .42, 'hR', 'mid', 1.8]],
      [[.14, {hR:[-.05, 1.3, .62], fistR:.6, hL:[.08, 1.25, .55]}], [.36, {hR:[-.45, 1.15, .2], hL:[.15, 1.1, .4], fist:1, turn:-.6, drop:.12}]]),
    eagle_lock:A('punch', 'floor', 'eagle', .9, 0, [[.4, .56, 'hR', 'low', 2]],
      [[.16, {hR:[-.05, 1.25, .6], hL:[.08, 1.25, .55], fist:.8}], [.42, {hR:[-.2, .8, .5], hL:[.1, .85, .5], fist:1, drop:.4, lean:.45, turn:-.3}], [.65, {hR:[-.2, .55, .55], hL:[.1, .6, .55], drop:.55, lean:.5}]]),
    // tai chi
    taichi_push:A('punch', 'drive', 'taichi', .72, .25, [[.34, .44, 'hR', 'mid', 2.8, {launch:.4}]],
      [[.18, {hL:[.15, 1.2, .2], hR:[-.15, 1.2, .2], fist:0, drop:.18, lean:-.08}], [.38, {hL:[.12, 1.3, .7], hR:[-.12, 1.3, .7], fist:0, palmL:[0, .3, 1], palmR:[0, .3, 1], lean:.25, drop:.12, fL:[.15, 0, .34]}]]),
    taichi_whip:A('punch', 'turn', 'taichi', .78, 0, [[.36, .48, 'hL', 'mid', 1.8]],
      [[.16, {hR:[-.45, 1.4, .3], fistR:.6, hL:[.05, 1.25, .35], fistL:0, turn:-.3}], [.42, {hL:[.55, 1.35, .45], fistL:0, palmL:[1, 0, 0], turn:.55, drop:.12}]]),
    taichi_throw:A('punch', 'floor', 'taichi', .95, -.15, [[.44, .6, 'hL', 'mid', 2]],
      [[.18, {hL:[.12, 1.3, .6], hR:[-.12, 1.25, .5], fist:.4}], [.46, {hL:[.45, 1.0, .1], hR:[-.1, 1.0, .3], turn:.8, drop:.25, lean:-.1}], [.7, {hL:[.5, .6, .3], hR:[.05, .7, .45], turn:.9, drop:.35, lean:.3}]]),
    // drunken
    drunk_cup:A('punch', 'snap', 'drunken', .5, .2, [[.16, .24, 'hR', 'high', 1]],
      [[.08, {hR:[-.2, 1.45, .25], fistR:.5, tilt:.15, lean:-.08}], [.2, {hR:[-.04, 1.5, .66], fistR:.5, tilt:-.1, lean:.15, turn:-.2}]]),
    drunk_shoulder:A('punch', 'drive', 'drunken', .7, .55, [[.3, .42, 'hR', 'mid', 2.4, {launch:.2}]],
      [[.14, {tilt:.25, lean:-.1, turn:.5, hR:[-.3, 1.2, -.1], hL:[.3, 1.35, .2]}], [.34, {tilt:-.1, lean:.35, turn:-.9, drop:.12, hR:[-.25, 1.25, .15], fL:[.15, 0, .45]}]]),
    drunk_backfist:A('punch', 'turn', 'drunken', .72, .05, [[.34, .44, 'hR', 'high', 1.8]],
      [[.16, {yaw:1.2, tilt:.2, hR:[.2, 1.35, .2], fistR:1}], [.38, {yaw:2.4, tilt:-.1, hR:[-.55, 1.5, .45], fistR:1, lean:.1}], [.55, {yaw:.6}]]),
    drunk_fallkick:A('kick', 'lift', 'drunken', .95, -.2, [[.44, .56, 'fR', 'high', 2.4, {launch:1.1}]],
      [[.2, {drop:.5, lean:-.45, hL:[.4, .7, -.3], hR:[-.4, .7, -.3]}], [.46, {drop:.65, lean:-.7, pitch:-.5, fR:[-.08, 1.3, .55], hL:[.45, .35, -.35], hR:[-.45, .35, -.35]}], [.7, {drop:.4, lean:-.3}]]),
    // monkey
    monkey_flurry:A('punch', 'snap', 'monkey', .52, .2, [[.08, .13, 'hL', 'high', .6], [.18, .23, 'hR', 'high', .6], [.28, .33, 'hL', 'high', .6], [.38, .43, 'hR', 'high', .7]],
      [[.08, {hL:[.1, 1.45, .55], fistL:0, drop:.2}], [.18, {hR:[-.1, 1.45, .55], fistR:0, hL:[.2, 1.2, .2], drop:.22}], [.28, {hL:[.12, 1.5, .55], fistL:0, drop:.2}], [.38, {hR:[-.08, 1.5, .6], fistR:0, drop:.2}]]),
    monkey_hop:A('punch', 'turn', 'monkey', .8, .4, [[.46, .56, 'hR', 'mid', 1.8]],
      [[.2, {lift:.35, yaw:1.6, drop:.1, hL:[.3, 1.2, .2], hR:[-.3, 1.2, .2], fist:0}], [.46, {lift:0, yaw:3.14, drop:.25, hL:[.12, 1.15, .7], hR:[-.12, 1.15, .7], fist:0}], [.65, {yaw:3.14, drop:.15}], [.8, {yaw:6.283}]]),
    monkey_knee:A('kick', 'lift', 'monkey', .68, .3, [[.3, .42, 'fR', 'high', 2.4, {launch:1}]],
      [[.14, {drop:.35, lean:.2, hL:[.3, 1.0, .3], hR:[-.3, 1.0, .3]}], [.34, {lift:.45, fR:[-.12, 1.25, .45], lean:-.1, hL:[.3, 1.6, .2], hR:[-.3, 1.6, .2], fist:.4}]]),
    monkey_roll:A('special', 'floor', 'monkey', .9, .6, [[.42, .58, 'fR', 'low', 2]],
      [[.18, {drop:.6, lean:.5, pitch:.8, hL:[.3, .4, .5], hR:[-.3, .4, .5]}], [.42, {drop:.75, pitch:3.14, fR:[-.15, .3, .6], fL:[.15, .3, .6]}], [.7, {drop:.55, pitch:6.283, lean:.3}]]),
  };
  // his reaction to each (a few kinds of blow, each with its own lean, turn and fall)
  const snapBack = (k = 1) => R(.45, -.1 * k, [[.07, {lean:-.25 * k, turn:-.3 * k, tilt:.1, ...guard}], [.22, {lean:-.12 * k, turn:-.12 * k}]]);
  const driven = (back, fold) => R(.85, -back, [[.1, {lean:fold ? .55 : -.4, drop:fold ? .12 : .04, hL:[.25, 1.1, fold ? .35 : -.05], hR:[-.25, 1.1, fold ? .35 : -.05], fist:.4, fR:[-.17, .06, -.45]}], [.42, {lean:fold ? .15 : -.2, fL:[.13, .08, -.38]}]]);
  const turned = (yaw, drop = 0) => R(.9, -.2, [[.14, {yaw:-yaw * .6, tilt:.3, lean:-.15, hL:[.5, 1.3, 0], hR:[-.5, 1.3, 0], fist:.3}], [.45, {yaw:-yaw, drop}], [.75, {yaw:-yaw}]]);
  const launched = up => R(.85, -.3, [[.1, {pitch:-.45, lean:-.5, lift:up, hL:[.5, 1.45, -.1], hR:[-.5, 1.45, -.1], fist:.2}], [.45, {pitch:-.15, lift:0, lean:-.2}]]);
  const felled = fwd => R(1.1, fwd ? .2 : -.2, [[.14, {pitch:fwd ? .5 : -.6, lean:fwd ? .6 : -.4, drop:.3, hL:[.5, .9, fwd ? .3 : -.2], hR:[-.5, .9, fwd ? .3 : -.2], fist:.1}], [.45, {drop:.6, lean:.2, pitch:fwd ? .2 : -.2}], [.85, {drop:.25}]]);
  const reactions = {
    r_wc_chain:snapBack(1.2), r_crane_beak:snapBack(.9), r_tiger_rake:R(.5, -.1, [[.08, {lean:-.2, turn:-.2, pitch:.15, hL:[.2, 1.5, .25], hR:[-.2, 1.5, .25], fist:.2}], [.26, {lean:-.1}]]),
    r_snake_strike:R(.5, -.05, [[.06, {lean:-.15, pitch:-.2, hL:[.1, 1.4, .2], hR:[-.1, 1.38, .2], fist:.3}], [.24, {lean:-.05}]]),
    r_mantis_hooks:snapBack(1.1), r_eagle_talon:snapBack(1), r_drunk_cup:snapBack(.8), r_monkey_flurry:R(.55, -.1, [[.08, {lean:-.15, turn:-.2, tilt:.2, ...guard}], [.2, {turn:.15, tilt:-.15}], [.34, {turn:-.1}]]),
    r_wc_paksau:R(.7, -.35, [[.08, {lean:-.45, turn:-.45, tilt:.15, hL:[.2, 1.0, .2], hR:[-.4, 1.3, -.1], fist:.3, fR:[-.17, .06, -.4]}], [.35, {lean:-.25}]]),
    r_snake_coil:R(.7, -.3, [[.08, {lean:-.4, pitch:-.15, hL:[.45, 1.4, -.1], hR:[-.45, 1.35, -.1], fist:.3}], [.35, {lean:-.2}]]),
    r_mantis_stamp:R(.8, -.05, [[.1, {drop:.35, tilt:.25, lean:.15, fR:[-.25, .15, .2], hL:[.4, 1.2, .1], hR:[-.35, 1.2, 0]}], [.45, {drop:.4, lean:.2, fR:[-.17, 0, .3]}]]),
    r_wc_heelkick:driven(.9, true), r_tiger_double:driven(1.2, false), r_dragon_palm:driven(1.1, false), r_taichi_push:driven(1.6, false), r_drunk_shoulder:driven(1.2, true),
    r_wc_lapsau:turned(3.14), r_crane_wing:turned(1.6), r_mantis_pull:turned(3.14, .1), r_eagle_twist:turned(2.4, .25), r_taichi_whip:turned(1.8), r_drunk_backfist:turned(1.4), r_monkey_hop:R(.85, -.6, [[.1, {lean:.45, drop:.08, hL:[.3, 1.2, .3], hR:[-.3, 1.2, .3], fist:.3}], [.45, {lean:.2, fL:[.13, .06, -.35]}]]),
    r_crane_kick:launched(.25), r_dragon_rise:launched(.4), r_drunk_fallkick:launched(.35), r_monkey_knee:launched(.3),
    r_tiger_pounce:felled(false), r_snake_sweep:felled(false), r_dragon_tail:felled(false), r_eagle_lock:felled(true), r_taichi_throw:felled(true), r_monkey_roll:felled(true),
  };
  return {defs, reactions};
}
