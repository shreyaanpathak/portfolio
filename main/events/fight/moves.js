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
import {makeBody, NEUTRAL, LIMB_BONES} from './body.js';
import {bump} from './geom.js';
import {reactions} from './reactions.js';
import {styleAttacks} from './styles.js';

const FPS = 60;   // (the hand-keyed moves, baked: a pose for every frame the screen shows)
// building blocks
const B = {
  stance:{hL:[.14, 1.44, .33], hR:[-.13, 1.39, .24], fL:[.13, 0, .22], fR:[-.17, 0, -.24], drop:.08, lean:.1, turn:.32, tilt:0, fist:1, elbow:1},
  guard:{hL:[.11, 1.47, .32], hR:[-.11, 1.45, .29], fL:[.13, 0, .2], fR:[-.16, 0, -.22], drop:.1, lean:.18, turn:.12, fist:1, elbow:1},
  jab:{hL:[.03, 1.58, .66], hR:[-.13, 1.4, .2], lean:.24, turn:.55, drop:.07, fL:[.14, 0, .3]},
  cross:{hL:[.14, 1.42, .2], hR:[-.02, 1.58, .64], lean:.3, turn:-.45, tilt:-.06, fL:[.14, 0, .3], fR:[-.18, 0, -.22]},
  blockHigh:{hL:[.06, 1.62, .3], hR:[-.07, 1.6, .28], elbow:1.4, fist:1, lean:.04, drop:.1, turn:.1},
  blockLow:{hL:[.12, 1.15, .36], hR:[-.1, 1.12, .34], drop:.16, lean:.22, elbow:1.2},
  windHeavy:{hR:[-.34, 1.36, -.32], hL:[.14, 1.45, .32], turn:.75, drop:.12, lean:.04},
  heavy:{hR:[0, 1.56, .78], hL:[.16, 1.4, .15], lean:.38, turn:-.65, fL:[.15, 0, .38], fR:[-.17, 0, -.18]},
  cannonWind:{hR:[-.38, 1.3, -.45], hL:[.32, 1.48, .36], turn:.95, drop:.22, lean:-.06, fR:[-.2, 0, -.34]},
  cannon:{hR:[0, 1.62, .9], hL:[.2, 1.35, -.05], lean:.45, turn:-.75, drop:.04, fL:[.15, 0, .45], fR:[-.18, 0, -.15]},
  lying:{pitch:-1.5, lift:-.82, fL:[.17, .04, -.08], fR:[-.15, .1, .06], hL:[.45, 1.1, -.3], hR:[-.45, 1.1, -.3], fist:.2, lean:0, turn:0, drop:0},
  gather:{hL:[.16, 1.36, .36], hR:[-.16, 1.14, .44], drop:.16, lean:.15, turn:0, fist:0},
  fly:{pitch:1.45, hR:[-.04, 2.05, .12], hL:[.22, 1.05, .02], fL:[.08, 0, -.05], fR:[-.08, .04, -.08], fist:1, lean:0, turn:0, drop:0},
  rise:{pitch:.1, hL:[.18, .95, .1], hR:[-.18, .95, .1], fL:[.07, 0, 0], fR:[-.07, .15, .12], fist:1, lean:0, turn:0, drop:0},
  dive:{pitch:2.3, hR:[-.06, 2.0, .1], hL:[.06, 2.0, .1], fL:[.06, 0, -.05], fR:[-.06, 0, -.05], fist:1, lean:0, turn:0, drop:0},
};
const P = (base, o = {}) => ({...NEUTRAL, ...(typeof base === 'string' ? B[base] : base), ...o});
export const LYING = P('lying');   // on his back in the road (the crowd's beaten copies lie so too)
const mirror = p => { const m = {...p}; for (const [a, b] of [['hL', 'hR'], ['fL', 'fR'], ['fistL', 'fistR'], ['palmL', 'palmR']]){ const x = p[a], y = p[b]; m[a] = Array.isArray(y) ? [-y[0], y[1], y[2]] : y; m[b] = Array.isArray(x) ? [-x[0], x[1], x[2]] : x; }
  ['turn', 'tilt', 'yaw', 'roll'].forEach(k => { if (m[k]) m[k] = -m[k]; }); return m; };

// the hand-keyed moves: keys [t, pose] (a third entry, once its ease, is no longer used: at() curves through the keys)
const HAND = {
  stance:{kind:'move', loop:true, dur:1.6, keys:[[0, P('stance')], [.8, P('stance', {drop:.1, hL:[.14, 1.42, .32], hR:[-.13, 1.37, .23]})], [1.6, P('stance')]]},
  step_f:{kind:'move', loop:true, dur:.6, keys:[[0, P('stance')], [.3, P('stance', {fL:[.13, .06, .34], fR:[-.17, 0, -.14], drop:.06})], [.6, P('stance')]]},
  step_b:{kind:'move', loop:true, dur:.6, keys:[[0, P('stance')], [.3, P('stance', {fL:[.13, 0, .1], fR:[-.17, .06, -.36], drop:.06})], [.6, P('stance')]]},
  step_l:{kind:'move', loop:true, dur:.6, keys:[[0, P('stance')], [.3, P('stance', {fL:[.26, .06, .22], fR:[-.06, 0, -.24], drop:.06})], [.6, P('stance')]]},
  step_r:{kind:'move', loop:true, dur:.6, keys:[[0, P('stance')], [.3, P('stance', {fL:[.02, 0, .22], fR:[-.3, .06, -.24], drop:.06})], [.6, P('stance')]]},
  // punches
  jab:{kind:'punch', dur:.36, travel:.24, tell:[0, .07], chain:[.16, .36], hits:[{t0:.07, t1:.16, limb:'hL', height:'high', force:1}],
    keys:[[0, P('stance')], [.1, P('stance', B.jab), 'out'], [.2, P('stance', B.jab)], [.36, P('stance')]]},
  cross:{kind:'punch', dur:.42, travel:.27, tell:[0, .1], chain:[.2, .42], hits:[{t0:.1, t1:.2, limb:'hR', height:'high', force:1.4}],
    keys:[[0, P('stance')], [.13, P('stance', B.cross), 'out'], [.24, P('stance', B.cross)], [.42, P('stance')]]},
  hook_l:{kind:'punch', dur:.5, travel:.18, tell:[0, .16], chain:[.27, .5], hits:[{t0:.18, t1:.27, limb:'hL', height:'high', force:1.8}],
    keys:[[0, P('stance')], [.12, P('stance', {hL:[.36, 1.5, .22], turn:.7})], [.24, P('stance', {hL:[-.12, 1.55, .48], turn:-.45, lean:.2}), 'out'], [.32, P('stance', {hL:[-.14, 1.53, .44], turn:-.5, lean:.2})], [.5, P('stance')]]},
  hook_r:{kind:'punch', dur:.5, travel:.18, tell:[0, .16], chain:[.27, .5], hits:[{t0:.18, t1:.27, limb:'hR', height:'high', force:1.8}],
    keys:[[0, P('stance')], [.12, P('stance', {hR:[-.4, 1.45, .1], turn:.55})], [.24, P('stance', {hR:[.2, 1.58, .58], turn:-.55, lean:.2})], [.32, P('stance', {hR:[.22, 1.56, .54], turn:-.6, lean:.2})], [.5, P('stance')]]},   // (reaching out in front of your eyes)
  uppercut:{kind:'punch', dur:.52, travel:.15, tell:[0, .2], chain:[.32, .52], hits:[{t0:.22, t1:.32, limb:'hR', height:'high', force:2, launch:.6}],
    keys:[[0, P('stance')], [.16, P('stance', {hR:[-.14, 1.02, .3], drop:.2, lean:.3, turn:.1})], [.28, P('stance', {hR:[-.03, 1.7, .42], drop:.02, lean:.02, turn:-.35, lift:.04}), 'out'], [.52, P('stance')]]},
  palm:{kind:'punch', dur:.5, travel:.3, tell:[0, .16], chain:[.3, .5], hits:[{t0:.22, t1:.3, limb:'hR', height:'mid', force:2.4, launch:.4}],
    keys:[[0, P('stance')], [.14, P('stance', {hR:[-.25, 1.35, -.05], turn:.5})], [.26, P('stance', {hR:[0, 1.42, .74], fistR:.05, fistL:1, lean:.34, turn:-.55, fL:[.15, 0, .36]}), 'out'], [.5, P('stance', {fistR:1, fistL:1})]]},
  heavy_wind:{kind:'wind', dur:.5, hold:true, tell:[0, .5], keys:[[0, P('stance')], [.5, P('stance', B.windHeavy)]]},
  heavy_hit:{kind:'punch', dur:.45, travel:.25, tell:[0, .05], chain:[.26, .45], hits:[{t0:.08, t1:.18, limb:'hR', height:'high', force:3, guardBreak:true, launch:.5}],
    keys:[[0, P('stance', B.windHeavy)], [.12, P('stance', {...B.heavy, hR:[0, 1.6, .92], lean:.3})], [.26, P('stance', {...B.heavy, hR:[0, 1.6, .92], lean:.3})], [.45, P('stance')]]},   // (out in front of your eyes)
  cannon_wind:{kind:'wind', dur:.8, hold:true, tell:[0, .8], keys:[[0, P('stance')], [.8, P('stance', B.cannonWind)]]},
  cannon_hit:{kind:'special', dur:.6, travel:.5, tell:[0, .04], chain:[.4, .6], hits:[{t0:.1, t1:.22, limb:'hR', height:'high', force:6, unblockable:true, launch:2}],
    keys:[[0, P('stance', B.cannonWind)], [.16, P('stance', B.cannon), 'out'], [.36, P('stance', B.cannon)], [.6, P('stance')]]},
  // guards
  // the tells: the moment before a blow, held while he waits to throw it (which hand or foot, read from the shoulders and the weight)
  tell_hL:{kind:'wind', dur:.2, hold:true, keys:[[0, P('stance')], [.2, P('stance', {hL:[.15, 1.5, .13], turn:.46, drop:.12, lean:.06}), 'out']]},
  tell_hR:{kind:'wind', dur:.2, hold:true, keys:[[0, P('stance')], [.2, P('stance', {hR:[-.24, 1.44, -.04], turn:.64, drop:.12, lean:.06}), 'out']]},
  tell_fL:{kind:'wind', dur:.2, hold:true, keys:[[0, P('stance')], [.2, P('stance', {drop:.17, lean:-.05, turn:.2, fL:[.13, .05, .16], hL:[.15, 1.5, .24]}), 'out']]},
  tell_fR:{kind:'wind', dur:.2, hold:true, keys:[[0, P('stance')], [.2, P('stance', {drop:.17, lean:-.05, turn:.52, fR:[-.18, .05, -.3], hR:[-.15, 1.46, .1]}), 'out']]},
  // the automatic blocks (blocks.js picks one for each blow): kung fu from every style, each about half a second, each
  // with what it answers (straight punches, hooks, blows to the body, low blows, kicks, close blows; long: his long
  // attacks, blocked on the beat), its style and the side of you it covers ('L', 'R', or 'both'); one made for one arm
  // is mirrored (_m) for the other. Posed to happen up
  // in front of your own eyes (hands 40 to 60 cm out, about eye height), each with a shape of its own
  // wing chun: the slap, flat palm down across the centre line
  blk_slap:{kind:'block', does:'block', covers:'R', style:'wingchun', answers:['straight', 'body'], dur:.45, keys:[[0, P('stance')],
    [.1, P('stance', {hR:[-.06, 1.66, .46], fistR:0, palmR:[.4, -.9, 0], turn:.1, lean:.06})],
    [.24, P('stance', {hR:[.06, 1.5, .56], fistR:0, palmR:[.5, -.85, 0], turn:.18, lean:.1, drop:.06})], [.45, P('stance')]]},
  // wing chun: the outward turn, the forearm rolling up and out, palm up
  blk_turn:{kind:'block', does:'block', covers:'L', style:'wingchun', answers:['straight'], dur:.45, keys:[[0, P('stance')],
    [.1, P('stance', {hL:[.04, 1.56, .48], fistL:0, palmL:[0, .9, .3], elbow:.6})],
    [.24, P('stance', {hL:[.08, 1.68, .54], fistL:0, palmL:[.3, .95, 0], elbow:.6, turn:-.12, lean:.04})], [.45, P('stance')]]},
  // wing chun: the low sweep, the arm cutting down and out across the bottom of the view
  blk_low:{kind:'block', does:'block', covers:'R', style:'wingchun', answers:['low', 'body'], dur:.45, keys:[[0, P('stance')],
    [.1, P('stance', {hR:[.06, 1.5, .5], fistR:0, palmR:[-.3, -.95, 0], drop:.1, lean:.12})],
    [.24, P('stance', {hR:[-.22, 1.34, .58], fistR:0, palmR:[-.6, -.8, 0], drop:.16, lean:.2, turn:.1})], [.45, P('stance')]]},
  // crane: the wing, the whole arm sweeping out wide from the middle
  blk_wing:{kind:'block', does:'block', covers:'L', style:'crane', answers:['hook', 'kick'], dur:.45, keys:[[0, P('stance')],
    [.1, P('stance', {hL:[-.04, 1.62, .52], fistL:0, palmL:[.95, 0, -.3], elbow:.3, hR:[-.1, 1.42, .3]})],
    [.24, P('stance', {hL:[.34, 1.6, .5], fistL:0, palmL:[.95, 0, -.3], elbow:.15, turn:.16, lean:.02, hR:[-.1, 1.4, .28]})], [.45, P('stance')]]},
  // crane: on one leg, the knee up, both arms spread like wings, hands hanging
  blk_crane:{kind:'block', does:'block', covers:'L', style:'crane', answers:['low'], dur:.5, keys:[[0, P('stance')],
    [.12, P('stance', {fL:[.13, .45, .26], hL:[.2, 1.58, .5], hR:[-.2, 1.58, .5], fistL:.25, fistR:.25, palmL:[0, -1, 0], palmR:[0, -1, 0], lean:-.02})],
    [.3, P('stance', {fL:[.13, .56, .32], hL:[.28, 1.54, .48], hR:[-.28, 1.54, .48], fistL:.25, fistR:.25, palmL:[0, -1, 0], palmR:[0, -1, 0], lean:-.02, turn:.06})], [.5, P('stance')]]},
  // tiger: the claw raised high, slammed down onto his arm; the other hand chambered at the hip
  blk_claw:{kind:'block', does:'block', covers:'R', style:'tiger', answers:['body', 'straight'], dur:.45, keys:[[0, P('stance')],
    [.1, P('stance', {hR:[-.02, 1.82, .44], fistR:.5, hL:[.18, 1.12, .06], fistL:1})],
    [.24, P('stance', {hR:[0, 1.42, .62], fistR:.55, palmR:[0, -1, 0], hL:[.18, 1.1, .04], fistL:1, drop:.12, lean:.24, turn:-.1})], [.45, P('stance')]]},
  // snake: the arm coiling along his and sliding in, fingers together, to his throat
  blk_snake:{kind:'block', does:'block', covers:'L', style:'snake', answers:['straight'], dur:.45, keys:[[0, P('stance')],
    [.1, P('stance', {hL:[.18, 1.52, .44], fistL:0, palmL:[-.4, -.9, 0], elbow:.7})],
    [.24, P('stance', {hL:[-.04, 1.6, .7], fistL:0, palmL:[-.15, -.95, .2], elbow:.5, turn:-.2, lean:.2, fL:[.15, 0, .34]})], [.45, P('stance')]]},
  // dragon: a big circle of the arm, from high across you, down through the middle and out
  blk_dragon:{kind:'block', does:'block', covers:'L', style:'dragon', answers:['body'], dur:.55, keys:[[0, P('stance')],
    [.1, P('stance', {hL:[-.24, 1.72, .46], fistL:.2, palmL:[-.6, .2, .7], turn:-.2})],
    [.22, P('stance', {hL:[0, 1.36, .58], fistL:0, palmL:[.3, -.9, .2], drop:.16, lean:.14})],
    [.36, P('stance', {hL:[.24, 1.32, .56], fistL:0, palmL:[.9, -.3, -.2], turn:.24, drop:.2, lean:.12, fL:[.18, 0, .3]})], [.55, P('stance')]]},
  // mantis: the hooked hand catching his wrist out in front, and dragging it across and past
  blk_hook:{kind:'block', does:'block', covers:'L', style:'mantis', answers:['straight'], opens:.35, dur:.45, keys:[[0, P('stance')],
    [.1, P('stance', {hL:[.02, 1.62, .6], fistL:.6, palmL:[-.3, -.6, .7], lean:.1})],
    [.25, P('stance', {hL:[.22, 1.46, .44], fistL:.75, turn:.4, lean:-.04, fL:[.18, 0, .12]})], [.45, P('stance')]]},
  // eagle claw: the claw catching his wrist high, then twisting it down and in
  blk_eagle:{kind:'block', does:'block', covers:'L', style:'eagle', answers:['straight', 'close'], dur:.5, keys:[[0, P('stance')],
    [.1, P('stance', {hL:[.06, 1.72, .56], fistL:.55, palmL:[0, -1, 0], lean:.1})],
    [.28, P('stance', {hL:[.02, 1.3, .56], fistL:.75, palmL:[.3, .9, 0], turn:.08, drop:.12, lean:.12})], [.5, P('stance')]]},
  // tai chi: rolling back, both hands following his arm on past you as the waist turns (his long attacks)
  blk_taichi:{kind:'block', does:'block', covers:'L', style:'taichi', answers:['long'], dur:.6, keys:[[0, P('stance')],
    [.14, P('stance', {hL:[.14, 1.6, .54], hR:[-.02, 1.48, .46], fistL:0, fistR:0, palmL:[-.7, 0, .7], palmR:[0, 1, 0], lean:.06})],
    [.36, P('stance', {hL:[-.06, 1.52, .5], hR:[-.24, 1.42, .4], fistL:0, fistR:0, palmL:[-.7, -.3, .6], palmR:[0, .9, .3], turn:-.3, drop:.14, lean:-.04, fR:[-.2, 0, -.34]})], [.6, P('stance')]]},
  // drunken: the cup raised to drink, the forearm lifting his punch up over you
  blk_cup:{kind:'block', does:'block', covers:'L', style:'drunken', answers:['straight'], dur:.5, keys:[[0, P('stance')],
    [.12, P('stance', {hL:[.08, 1.58, .46], fistL:.45, palmL:[-.2, 0, -1], elbow:1.4, hR:[-.2, 1.12, .2], fistR:.45, tilt:.12})],
    [.3, P('stance', {hL:[.04, 1.74, .48], fistL:.45, palmL:[-.2, .3, -.9], elbow:1.4, hR:[-.2, 1.1, .18], fistR:.45, lean:-.14, tilt:.2, drop:.06})], [.5, P('stance')]]},
  // drunken: the sway, leaning far back as it goes by, hands loose out in front
  blk_sway:{kind:'block', does:'block', covers:'L', style:'drunken', answers:['straight', 'hook'], dur:.5, keys:[[0, P('stance')],
    [.12, P('stance', {lean:-.36, tilt:.2, hL:[.18, 1.36, .72], hR:[-.2, 1.24, .66], fistL:.4, fistR:.3, fL:[.15, 0, .32], fR:[-.2, 0, -.36], drop:.04})],
    [.3, P('stance', {lean:-.42, tilt:.24, hL:[.2, 1.32, .74], hR:[-.22, 1.2, .68], fistL:.4, fistR:.3, drop:.06})], [.5, P('stance')]]},
  // drunken: leaning in, shoulder first, smothering it before it's thrown, forearms stacked
  blk_lean:{kind:'block', does:'block', covers:'both', style:'drunken', answers:['close', 'body'], dur:.5, keys:[[0, P('stance')],
    [.12, P('stance', {lean:.3, turn:-.24, tilt:-.14, drop:.12, hL:[.2, 1.4, .56], hR:[-.06, 1.5, .6], fistL:.45, fistR:.45, fL:[.15, 0, .36]})],
    [.3, P('stance', {lean:.36, turn:-.3, tilt:-.18, drop:.14, hL:[.22, 1.36, .58], hR:[-.04, 1.46, .62], fistL:.45, fistR:.45, fL:[.15, 0, .36]})], [.5, P('stance')]]},
  // drunken: the arm draped high over his like a friend's, then him pulled down after it
  blk_drape:{kind:'block', does:'block', covers:'L', style:'drunken', answers:['straight', 'hook'], opens:.3, dur:.5, keys:[[0, P('stance')],
    [.12, P('stance', {hL:[.08, 1.86, .5], fistL:.3, palmL:[0, -1, .1], elbow:1.3, tilt:.14})],
    [.3, P('stance', {hL:[-.14, 1.48, .62], fistL:.4, palmL:[0, -1, .1], elbow:1.1, lean:.24, tilt:.16, drop:.08, turn:-.18})], [.5, P('stance')]]},
  // drunken: the drunk fall, toppling back to the ground under it and kicking up from there (his long attacks)
  blk_drunkfall:{kind:'block', does:'block', covers:'both', style:'drunken', answers:['long'], dur:.9, keys:[[0, P('stance')],
    [.16, P('stance', {drop:.36, lean:-.5, tilt:.2, hL:[.32, 1.5, .4], hR:[-.3, 1.4, .36], fistL:.4, fistR:.4, fL:[.15, 0, .4]})],
    [.36, P('stance', {drop:.62, lean:-.9, hL:[.34, 1.2, .1], hR:[-.34, 1.16, .06], fistL:.4, fistR:.4, fR:[-.1, .95, .72], fL:[.16, .1, .3]})],
    [.56, P('stance', {drop:.6, lean:-.86, hL:[.34, 1.2, .1], hR:[-.34, 1.16, .06], fistL:.4, fistR:.4, fR:[-.1, 1.05, .76], fL:[.16, .1, .3]})], [.9, P('stance')]]},
  // monkey: ducking low, hands up by the face, and coming up inside his guard
  blk_duck:{kind:'block', does:'block', covers:'both', style:'monkey', answers:['hook', 'kick'], dur:.45, keys:[[0, P('stance')],
    [.12, P('stance', {drop:.38, lean:.3, hL:[.12, 1.24, .62], hR:[-.12, 1.22, .6], fist:1})],
    [.3, P('stance', {drop:.16, lean:.24, hL:[.1, 1.56, .54], hR:[-.1, 1.52, .52], fist:1})], [.45, P('stance')]]},
  // monkey: quick flicking slaps, one hand then the other, hunched
  blk_slaps:{kind:'block', does:'block', covers:'both', style:'monkey', answers:['straight', 'hook'], dur:.42, keys:[[0, P('stance')],
    [.08, P('stance', {hL:[.12, 1.42, .62], fistL:0, palmL:[-.3, 0, .95], drop:.18, lean:.28, tilt:.08})],
    [.17, P('stance', {hL:[.18, 1.32, .44], hR:[-.1, 1.4, .62], fistL:.2, fistR:0, palmR:[.3, 0, .95], drop:.2, lean:.3, tilt:-.08})],
    [.26, P('stance', {hL:[.1, 1.42, .64], hR:[-.16, 1.3, .44], fistL:0, fistR:.2, palmL:[-.3, 0, .95], drop:.2, lean:.3, tilt:.08})], [.42, P('stance')]]},
  // monkey: the fingertips plucking his wrist out in front and snatching it down to your side
  blk_pluck:{kind:'block', does:'block', covers:'L', style:'monkey', answers:['straight'], opens:.35, dur:.45, keys:[[0, P('stance')],
    [.1, P('stance', {hL:[.04, 1.52, .66], fistL:.55, palmL:[0, -1, 0], hR:[-.12, 1.22, .3], drop:.14, lean:.26})],
    [.26, P('stance', {hL:[.2, 1.34, .54], fistL:.65, palmL:[0, -1, 0], hR:[-.1, 1.18, .32], drop:.2, lean:.16, turn:.24, tilt:.06})], [.45, P('stance')]]},
  // monkey: crouched small behind both forearms
  blk_cover:{kind:'block', does:'block', covers:'both', style:'monkey', answers:['straight', 'hook', 'body', 'close'], dur:.5, keys:[[0, P('stance')],
    [.1, P('stance', {drop:.34, lean:.42, tilt:.08, hL:[.1, 1.36, .66], hR:[-.1, 1.34, .66], fist:.6, elbow:1.4})],
    [.3, P('stance', {drop:.36, lean:.44, tilt:-.06, hL:[.09, 1.34, .66], hR:[-.09, 1.32, .66], fist:.6, elbow:1.4})], [.5, P('stance')]]},
  // monkey: hop and roll, a hop aside and down, rolling the body away, hands out for the ground (his long attacks)
  blk_hoproll:{kind:'block', does:'block', covers:'L', style:'monkey', answers:['long'], dur:.7, keys:[[0, P('stance')],
    [.14, P('stance', {lift:.28, roll:.35, drop:.1, hL:[.3, 1.5, .5], hR:[-.24, 1.42, .48], fL:[.2, .3, .1], fR:[-.04, .22, -.1], fist:.3})],
    [.36, P('stance', {roll:.7, drop:.46, lean:.3, hL:[.36, 1.0, .5], hR:[-.1, 1.06, .56], fL:[.24, .1, .2], fR:[-.2, .2, -.2], fist:.2})], [.7, P('stance')]]},
  block_high:{kind:'block', dur:.3, hold:true, keys:[[0, P('stance')], [.12, P('stance', B.blockHigh), 'out'], [.3, P('stance', B.blockHigh)]]},
  block_low:{kind:'block', dur:.3, hold:true, keys:[[0, P('stance')], [.12, P('stance', B.blockLow), 'out'], [.3, P('stance', B.blockLow)]]},
  parry_l:{kind:'parry', dur:.3, keys:[[0, P('stance', B.blockHigh)], [.08, P('stance', {...B.blockHigh, hL:[-.16, 1.52, .44], turn:-.3, fistL:.4, fistR:1}), 'out'], [.3, P('stance', {fistL:1, fistR:1})]]},
  parry_r:{kind:'parry', dur:.3, keys:[[0, P('stance', B.blockHigh)], [.08, P('stance', {...B.blockHigh, hR:[.16, 1.52, .44], turn:.6, fistR:.4, fistL:1}), 'out'], [.3, P('stance', {fistL:1, fistR:1})]]},
  // what being hit does
  hit_head_l:{kind:'react', dur:.55, travel:-.12, keys:[[0, P('stance')], [.08, P('stance', {hL:[.4, 1.25, -.12], hR:[-.38, 1.3, -.1], lean:-.4, turn:-.45, tilt:.2, fist:.4, fR:[-.18, 0, -.34]}), 'out'], [.25, P('stance', {hL:[.36, 1.28, -.05], hR:[-.34, 1.32, -.05], lean:-.3, turn:-.35, tilt:.15, fist:.5})], [.55, P('stance')]]},
  hit_head_r:{kind:'react', dur:.55, travel:-.12, keys:[[0, P('stance')], [.08, P('stance', {hL:[.4, 1.25, -.12], hR:[-.38, 1.3, -.1], lean:-.4, turn:.75, tilt:-.2, fist:.4, fR:[-.18, 0, -.34]}), 'out'], [.25, P('stance', {lean:-.3, turn:.65, tilt:-.15, fist:.5})], [.55, P('stance')]]},
  hit_head_back:{kind:'react', dur:.6, travel:-.2, keys:[[0, P('stance')], [.08, P('stance', {lean:-.55, pitch:-.12, hL:[.35, 1.2, -.1], hR:[-.35, 1.2, -.1], fist:.4}), 'out'], [.3, P('stance', {lean:-.35, pitch:-.06})], [.6, P('stance')]]},
  hit_body:{kind:'react', dur:.6, travel:-.15, keys:[[0, P('stance')], [.1, P('stance', {hL:[.12, 1.08, .28], hR:[-.14, 1.06, .26], drop:.18, lean:.65, turn:.1, tilt:-.06, fist:.6}), 'out'], [.35, P('stance', {hL:[.12, 1.12, .28], hR:[-.14, 1.1, .26], drop:.15, lean:.5, fist:.6})], [.6, P('stance')]]},
  // the brawl's clears (combat.js): spun round with both palms out, throwing them off all round (the spokes)
  clr_spokes:{kind:'special', does:'clear', dur:.8, keys:[[0, P('stance')], [.14, P('stance', {drop:.22, lean:.2, turn:.6, hL:[.2, 1.2, .25], hR:[-.2, 1.18, .25], fistL:0, fistR:0})],
    [.38, P('stance', {yaw:3.14, drop:.14, lean:.05, hL:[.62, 1.32, .18], hR:[-.62, 1.32, .18], fistL:0, fistR:0, palmL:[1, 0, 0], palmR:[-1, 0, 0]}), 'lin'],
    [.6, P('stance', {yaw:6.283, drop:.12, hL:[.6, 1.3, .2], hR:[-.6, 1.3, .2], fistL:0, fistR:0, palmL:[1, 0, 0], palmR:[-1, 0, 0]}), 'out'], [.8, P('stance', {yaw:6.283})]]},
  // down low, one leg out, a full circle at their ankles
  clr_sweep:{kind:'special', does:'clear', dur:.8, keys:[[0, P('stance')], [.12, P('stance', {drop:.6, lean:.35, hL:[.25, .7, .35], hR:[-.2, .62, .3], fR:[-.7, .02, .1], fist:.4})],
    [.36, P('stance', {yaw:3.14, drop:.62, lean:.35, hL:[.25, .7, .35], hR:[-.2, .62, .3], fR:[-.75, .02, .05], fist:.4}), 'lin'],
    [.58, P('stance', {yaw:6.283, drop:.6, lean:.3, hL:[.25, .72, .35], hR:[-.2, .64, .3], fR:[-.72, .02, .1], fist:.4}), 'lin'], [.8, P('stance', {yaw:6.283}), 'out']]},
  // up, both legs kicked out to the sides at once (held from both sides)
  clr_split:{kind:'special', does:'clear', dur:.8, keys:[[0, P('stance')], [.1, P('stance', {drop:.3, lean:.15, hL:[.2, 1.1, .2], hR:[-.2, 1.1, .2]})],
    [.25, P('stance', {lift:.55, drop:0, lean:0, fL:[.75, .55, .05], fR:[-.75, .55, .05], hL:[.35, 1.55, .15], hR:[-.35, 1.55, .15], fist:1}), 'out'],
    [.45, P('stance', {lift:.4, fL:[.7, .45, .05], fR:[-.7, .45, .05], hL:[.35, 1.5, .15], hR:[-.35, 1.5, .15], fist:1})], [.8, P('stance', {drop:.2, lean:.1}), 'in']]},
  // the pole (pole.js lies it along the line from your right hand through your left), its moves as the film has them:
  // Snap its jab and the overhead chop; your choices its thrust (Drive), the baseball swing (Turn), batting one up
  // (Lift), the sweep at ankle height (Floor); the clear, spun round it planted; the twirl as you take it up
  pole_jab:{kind:'punch', does:'snap', dur:.4, travel:.2, tell:[0, .07], chain:[.18, .4], hits:[{t0:.08, t1:.18, limb:'pole', height:'high', force:1.6}],
    keys:[[0, P('stance', {hR:[-.12, 1.2, .1], hL:[.06, 1.3, .42]})], [.1, P('stance', {hR:[-.06, 1.26, .3], hL:[.03, 1.32, .66], lean:.18, turn:-.15}), 'out'], [.2, P('stance', {hR:[-.06, 1.26, .3], hL:[.03, 1.32, .66], lean:.18, turn:-.15})], [.4, P('stance', {hR:[-.12, 1.2, .1], hL:[.06, 1.3, .42]})]]},
  pole_thrust:{kind:'special', does:'drive', dur:.6, travel:.35, tell:[0, .12], chain:[.35, .6], hits:[{t0:.14, t1:.28, limb:'pole', height:'mid', force:2.6}],
    keys:[[0, P('stance', {hR:[-.12, 1.2, .1], hL:[.06, 1.3, .42]})], [.1, P('stance', {hR:[-.2, 1.15, -.1], hL:[0, 1.2, .25], turn:.3, drop:.12})],
      [.2, P('stance', {hR:[-.04, 1.22, .45], hL:[.02, 1.26, .86], lean:.35, turn:-.2, drop:.08, fL:[.15, 0, .42]}), 'out'], [.38, P('stance', {hR:[-.04, 1.22, .45], hL:[.02, 1.26, .86], lean:.32, turn:-.2, fL:[.15, 0, .42]})], [.6, P('stance', {hR:[-.12, 1.2, .1], hL:[.06, 1.3, .42]})]]},
  // as the film has it (Reloaded, the pole): the two-handed baseball swing, the footing out to his chest: wound back
  // over your right shoulder, through in front of you, round to your left
  pole_sweep:{kind:'special', does:'turn', dur:.8, tell:[0, .16], chain:[.6, .8], hits:[{t0:.28, t1:.5, limb:'pole', height:'mid', force:2.4}],
    keys:[[0, P('stance', {hR:[-.12, 1.2, .1], hL:[.06, 1.3, .42]})], [.18, P('stance', {hR:[-.25, 1.35, .05], hL:[-.62, 1.4, -.12], turn:.45, drop:.12, lean:-.05}), 'out'],
      [.38, P('stance', {hR:[-.1, 1.25, .25], hL:[-.02, 1.25, .68], drop:.1, lean:.15}), 'lin'], [.55, P('stance', {hR:[.1, 1.3, .2], hL:[.52, 1.32, .35], turn:-.45, lean:.1}), 'out'],
      [.8, P('stance', {hR:[-.12, 1.2, .1], hL:[.06, 1.3, .42]})]]},
  // the overhead chop: up over your head and down onto him
  pole_chop:{kind:'special', does:'snap', dur:.5, travel:.15, tell:[0, .1], chain:[.32, .5], hits:[{t0:.2, t1:.3, limb:'pole', height:'high', force:2}],
    keys:[[0, P('stance', {hR:[-.12, 1.2, .1], hL:[.06, 1.3, .42]})], [.12, P('stance', {hR:[-.1, 1.9, 0], hL:[-.05, 2.15, .35], lean:-.08}), 'out'],
      [.25, P('stance', {hR:[-.08, 1.1, .3], hL:[-.02, .95, .72], lean:.3, drop:.12}), 'in'], [.35, P('stance', {hR:[-.08, 1.1, .3], hL:[-.02, .95, .72], lean:.28, drop:.1})], [.5, P('stance', {hR:[-.12, 1.2, .1], hL:[.06, 1.3, .42]})]]},
  pole_bat:{kind:'special', does:'lift', dur:.7, tell:[0, .14], chain:[.45, .7], hits:[{t0:.22, t1:.32, limb:'pole', height:'high', force:2.6, launch:1.8}],
    keys:[[0, P('stance', {hR:[-.12, 1.2, .1], hL:[.06, 1.3, .42]})], [.14, P('stance', {hR:[-.26, .82, -.08], hL:[-.12, .7, .3], drop:.24, lean:.2, turn:.35})],
      [.3, P('stance', {hR:[-.05, 1.62, .2], hL:[.04, 2.0, .46], drop:.02, lean:-.08, turn:-.25, lift:.04}), 'out'], [.45, P('stance', {hR:[-.05, 1.6, .2], hL:[.04, 1.98, .44], lean:-.06, turn:-.25})], [.7, P('stance', {hR:[-.12, 1.2, .1], hL:[.06, 1.3, .42]})]]},
  pole_low:{kind:'special', does:'floor', dur:.8, tell:[0, .12], chain:[.6, .8], hits:[{t0:.15, t1:.55, limb:'pole', height:'low', force:2}],
    keys:[[0, P('stance', {hR:[-.12, 1.2, .1], hL:[.06, 1.3, .42]})], [.12, P('stance', {drop:.55, lean:.35, hR:[.05, .62, .22], hL:[.48, .4, .28], fR:[-.5, .02, -.1]})],
      [.35, P('stance', {yaw:3.14, drop:.56, lean:.35, hR:[.05, .62, .22], hL:[.5, .38, .26], fR:[-.5, .02, -.1]}), 'lin'], [.58, P('stance', {yaw:6.283, drop:.55, lean:.32, hR:[.05, .62, .22], hL:[.5, .4, .26], fR:[-.5, .02, -.1]}), 'lin'], [.8, P('stance', {yaw:6.283, hR:[-.12, 1.2, .1], hL:[.06, 1.3, .42]}), 'out']]},
  // the clear: the pole planted ahead of you, hands high on it, and you spin round it, legs out, kicking at those round
  // you (its footing on the road: down and forward from your hands)
  pole_vault:{kind:'special', does:'clear', dur:1.1, keys:[[0, P('stance', {hR:[-.12, 1.2, .1], hL:[.06, 1.3, .42]})], [.15, P('stance', {hR:[-.1, 1.7, .1], hL:[-.1, 1.43, .46], drop:.2, lean:.1}), 'out'],
      [.4, P('stance', {yaw:3.14, lift:.45, hR:[-.1, 1.7, .1], hL:[-.1, 1.43, .46], fL:[.55, .55, .15], fR:[-.55, .6, .15], lean:-.15}), 'lin'],
      [.7, P('stance', {yaw:6.283, lift:.45, hR:[-.1, 1.7, .1], hL:[-.1, 1.43, .46], fL:[.55, .55, .15], fR:[-.55, .6, .15], lean:-.15}), 'lin'],
      [.9, P('stance', {yaw:6.283, drop:.15, hR:[-.1, 1.6, .1], hL:[-.1, 1.35, .46]}), 'in'], [1.1, P('stance', {yaw:6.283, hR:[-.12, 1.2, .1], hL:[.06, 1.3, .42]})]]},
  // the twirl: spun overhead, as they close (taken up, it's the first thing you do with it)
  pole_twirl:{kind:'move', dur:1.2, keys:[[0, P('stance', {hR:[-.12, 1.2, .1], hL:[.06, 1.3, .42]})], [.2, P('stance', {hR:[-.15, 1.85, .05], hL:[.2, 1.95, .25]})],
      [.5, P('stance', {hR:[.15, 1.85, .05], hL:[-.2, 1.95, -.15]}), 'lin'], [.8, P('stance', {hR:[-.15, 1.85, .05], hL:[.2, 1.95, .25]}), 'lin'], [1.2, P('stance', {hR:[-.12, 1.2, .1], hL:[.06, 1.3, .42]}), 'out']]},
  // his rage: crouched low, both fists twisted in your lapels, hauling you up; and you, held up limp by your coat
  lapels:{kind:'special', hold:true, dur:.5, keys:[[0, P('stance')], [.3, P('stance', {hL:[.12, 1.32, .44], hR:[-.12, 1.3, .44], fist:1, drop:.32, lean:.28, turn:.05}), 'out'],
    [.5, P('stance', {hL:[.12, 1.36, .42], hR:[-.12, 1.34, .42], fist:1, drop:.3, lean:.22, turn:-.05})]]},
  held_by_lapels:{kind:'react', hold:true, dur:.5, keys:[[0, P('stance')], [.3, P(NEUTRAL, {lean:-.18, hL:[.24, .98, .05], hR:[-.24, .98, .05], fist:.1, fL:[.12, .04, .06], fR:[-.12, 0, -.04]}), 'out'],
    [.5, P(NEUTRAL, {lean:-.22, hL:[.25, .96, .04], hR:[-.25, .96, .04], fist:.1, fL:[.12, .06, .08], fR:[-.12, 0, -.06]})]]},
  // the copy attempt: his hand driven flat into your chest; and you, arms flung out, head back, as the black spreads
  copy_in:{kind:'move', hold:true, dur:.5, keys:[[0, P('stance')], [.25, P('stance', {hR:[0, 1.3, .62], fistR:0, palmR:[0, 0, 1], hL:[.25, 1.15, .1], fistL:.6, lean:.22, turn:-.25, fL:[.15, 0, .36]}), 'out'],
    [.5, P('stance', {hR:[0, 1.3, .6], fistR:.1, palmR:[0, 0, 1], hL:[.25, 1.15, .1], fistL:.6, lean:.24, turn:-.25, fL:[.15, 0, .36]})]]},
  copied:{kind:'react', hold:true, dur:.6, keys:[[0, P('stance')], [.2, P('stance', {lean:-.3, hL:[.5, 1.3, .02], hR:[-.5, 1.3, .02], fist:.2, drop:.04}), 'out'], [.6, P('stance', {lean:-.36, hL:[.55, 1.25, -.02], hR:[-.55, 1.25, -.02], fist:.5, drop:.06})]]},
  // the brawl's grab: both hands locked on you, hauling; and you, held, straining against it
  hold_on:{kind:'move', loop:true, dur:1, keys:[[0, P('stance', {hL:[.13, 1.3, .48], hR:[-.13, 1.28, .48], fist:.75, lean:.18, drop:.1})], [.5, P('stance', {hL:[.15, 1.27, .44], hR:[-.11, 1.3, .46], fist:.8, lean:.12, drop:.12, turn:.08})], [1, P('stance', {hL:[.13, 1.3, .48], hR:[-.13, 1.28, .48], fist:.75, lean:.18, drop:.1})]]},
  held:{kind:'react', loop:true, dur:1, keys:[[0, P('stance', {hL:[.32, 1.22, .12], hR:[-.32, 1.2, .1], fist:.8, lean:-.12, drop:.06})], [.5, P('stance', {hL:[.36, 1.18, .08], hR:[-.3, 1.24, .12], fist:.8, lean:-.06, turn:.12, drop:.08})], [1, P('stance', {hL:[.32, 1.22, .12], hR:[-.32, 1.2, .1], fist:.8, lean:-.12, drop:.06})]]},
  // tumbling end over end in the air (Turn, in the orbit)
  tumble:{kind:'react', dur:.9, air:true, keys:[[0, P('stance')], [.3, P('stance', {pitch:-2.1, hL:[.45, 1.4, .1], hR:[-.45, 1.35, .1], fist:.3, fL:[.13, .3, .2], fR:[-.13, .2, -.1]}), 'lin'],
    [.6, P('stance', {pitch:-4.2, hL:[.4, 1.3, 0], hR:[-.4, 1.3, 0], fist:.3, fL:[.13, .2, .1], fR:[-.13, .35, .2]}), 'lin'], [.9, P('stance', {pitch:-6.283}), 'out']]},
  // lurching on forward, past where you were (the tai chi roll's)
  stumble:{kind:'react', dur:.9, travel:.9, keys:[[0, P('stance')], [.25, P('stance', {lean:.45, drop:.15, hL:[.42, 1.2, .3], hR:[-.4, 1.26, .2], fist:.3, fL:[.13, .05, .45]}), 'out'],
    [.55, P('stance', {lean:.3, drop:.1, hL:[.36, 1.25, .25], hR:[-.36, 1.28, .18], fist:.3, fR:[-.17, .06, .3], fL:[.13, 0, .1]})], [.9, P('stance'), 'in']]},
  spin_away:{kind:'react', dur:.8, travel:-.6, keys:[[0, P('stance')], [.4, P('stance', {yaw:3.14, lift:.25, hL:[.6, 1.3, 0], hR:[-.6, 1.3, 0], fist:.3}), 'lin'], [.8, P('stance', {yaw:6.283}), 'out']]},
  // thrown back (a combo's last blow, his guard broken): the head and chest snap back, the arms swing loose and
  // uneven (one out for balance, one trailing), two stumbling steps back under him (each foot planted where it lands
  // while he drifts back past it: the steps keyed against the travel, so nothing slides), and he catches himself,
  // back in his guard
  stagger_back:{kind:'react', dur:1.1, travel:-1.3, keys:[[0, P('stance')],
    [.12, P('stance', {lean:-.42, turn:.48, drop:.1, hL:[.24, 1.3, .08], hR:[-.3, 1.16, -.04], fist:.5, fL:[.13, 0, .26], fR:[-.17, .1, -.38]})],   // (the arms in and up, covering: a frame held here reads as a flinch)
    [.3, P('stance', {lean:-.35, turn:.36, tilt:.08, drop:.12, hL:[.3, 1.28, .14], hR:[-.36, 1.04, -.2], fist:.35, fL:[.13, 0, .46], fR:[-.18, 0, -.51]})],
    [.43, P('stance', {lean:-.25, turn:.3, drop:.14, hL:[.3, 1.2, .18], hR:[-.4, 1.05, -.2], fist:.35, fL:[.14, .14, -.05], fR:[-.18, 0, -.28]})],
    [.55, P('stance', {lean:-.15, turn:.2, tilt:-.05, drop:.12, hL:[.26, 1.22, .2], hR:[-.34, 1.12, -.08], fist:.45, fL:[.14, 0, -.4], fR:[-.18, 0, -.1]})],
    [.7, P('stance', {lean:-.02, turn:.25, drop:.1, hL:[.2, 1.3, .25], hR:[-.26, 1.22, .05], fist:.6, fL:[.13, 0, -.14], fR:[-.18, .04, .16]})],
    [.8, P('stance', {lean:.06, drop:.1, hL:[.17, 1.38, .3], hR:[-.16, 1.34, .2], fist:.85, fL:[.13, 0, .01], fR:[-.17, .12, -.09]})],
    [.9, P('stance', {lean:.08, fL:[.13, 0, .14], fR:[-.17, 0, -.35]})], [1.1, P('stance')]]},
  // knocked back a step (his guard broken by a heavy blow, a parry, his poise gone): the same, shorter: one step back
  // and the other foot after it, the arms loose, back in his guard
  stagger:{kind:'react', dur:.8, travel:-.45, keys:[[0, P('stance')],
    [.12, P('stance', {lean:-.3, turn:.45, drop:.1, hL:[.22, 1.32, .1], hR:[-.28, 1.2, 0], fist:.55, fL:[.13, 0, .27], fR:[-.17, .1, -.36]})],   // (the arms in and up: a flinch)
    [.35, P('stance', {lean:-.2, turn:.38, drop:.12, hL:[.26, 1.28, .14], hR:[-.3, 1.2, -.02], fist:.5, fL:[.13, 0, .4], fR:[-.17, 0, -.51]})],
    [.6, P('stance', {lean:-.02, drop:.1, hL:[.18, 1.36, .26], hR:[-.18, 1.32, .15], fist:.8, fL:[.13, .1, .37], fR:[-.17, 0, -.31]})],
    [.8, P('stance')]]},
  knockdown:{kind:'react', dur:1, travel:-.6, keys:[[0, P('stance')], [.25, P('stance', {lean:-.4, hL:[.4, 1.3, 0], hR:[-.4, 1.3, 0], fL:[.14, .2, .3]})], [.6, P({...B.lying, pitch:-1.2, lift:-.55, fL:[.14, .3, .5], fR:[-.14, .2, .4], hL:[.5, 1.0, -.2], hR:[-.5, 1.0, -.2]}), 'in'], [1, P('lying'), 'out']]},
  down:{kind:'react', loop:true, dur:2, keys:[[0, P('lying')], [1, P('lying', {lift:-.8})], [2, P('lying')]]},
  get_up:{kind:'move', dur:1, keys:[[0, P('lying')], [.35, P({...B.lying, pitch:-1.9, lift:-.7, fL:[.14, .4, .1], fR:[-.14, .4, .1]})], [.6, P('stance', {pitch:-.3, lift:.25, fL:[.14, .1, .2], fR:[-.14, .1, -.1]}), 'out'], [1, P('stance')]]},
  // the fancy ones
  back_flip:{kind:'move', dur:.9, travel:-1.1, air:true, keys:[[0, P('stance')], [.14, P('stance', {drop:.28, lean:.25})], [.28, P('stance', {lift:.75, pitch:-.8, hL:[.35, 1.75, .1], hR:[-.35, 1.75, .1], fL:[.12, .1, .1], fR:[-.12, .1, .1]}), 'out'],
    [.44, P('stance', {lift:.95, pitch:-3.0, fL:[.12, .55, .25], fR:[-.12, .55, .25], hL:[.35, 1.4, 0], hR:[-.35, 1.4, 0]}), 'lin'], [.62, P('stance', {lift:.5, pitch:-5.0, fL:[.12, .4, .25], fR:[-.12, .4, .25]}), 'lin'],
    [.8, P('stance', {lift:0, pitch:-6.283, drop:.28}), 'out'], [.9, P('stance', {pitch:-6.283})]]},
  beckon:{kind:'move', dur:1.4, keys:[[0, P('stance', {fistR:1})], [.3, P('stance', {hR:[-.05, 1.35, .55], fistR:0, fistL:1, lean:.05, turn:-.1})], [.5, P('stance', {hR:[-.05, 1.36, .5], fistR:.8, fistL:1, lean:.05, turn:-.1})], [.7, P('stance', {hR:[-.05, 1.35, .55], fistR:0, fistL:1, lean:.05, turn:-.1})], [.9, P('stance', {hR:[-.05, 1.36, .5], fistR:.8, fistL:1, lean:.05, turn:-.1})], [1.1, P('stance', {hR:[-.05, 1.35, .55], fistR:0, fistL:1})], [1.4, P('stance', {fistR:1, fistL:1})]]},
  coat_open:{kind:'move', dur:1.1, keys:[[0, P(NEUTRAL)], [.35, P(NEUTRAL, {hL:[.45, 1.05, -.05], hR:[-.45, 1.05, -.05], fist:.2})], [.7, P('stance', {hL:[.3, 1.2, .1], hR:[-.3, 1.2, .1]})], [1.1, P('stance')]]},
  ball_gather:{kind:'special', loop:true, dur:1.2, keys:[[0, P('gather')], [.3, P('gather', {hL:[.18, 1.2, .45], hR:[-.18, 1.3, .36]})], [.6, P('gather', {hL:[.16, 1.12, .38], hR:[-.16, 1.38, .42]})], [.9, P('gather', {hL:[.14, 1.28, .48], hR:[-.14, 1.24, .32]})], [1.2, P('gather')]]},
  ball_slam:{kind:'special', dur:.55, travel:.3, chain:[.35, .55], hits:[{t0:.12, t1:.24, limb:'hR', height:'mid', force:8, unblockable:true, launch:3}],
    keys:[[0, P('gather')], [.16, P('gather', {hL:[.09, 1.3, .78], hR:[-.09, 1.28, .78], lean:.38, fL:[.15, 0, .4], fR:[-.17, 0, -.2], drop:.06}), 'out'], [.35, P('gather', {hL:[.09, 1.3, .76], hR:[-.09, 1.28, .76], lean:.36})], [.55, P('stance')]]},
  throat_lift:{kind:'special', dur:1.2, hold:true, keys:[[0, P('stance')], [.3, P('stance', {hR:[0, 1.55, .55], fistR:.5, lean:.1})], [1.2, P('stance', {hR:[0, 1.95, .5], lean:-.05, fistR:.6})]]},
  held_by_throat:{kind:'react', loop:true, dur:1, keys:[[0, P(NEUTRAL, {lift:.45, hL:[.06, 1.55, .14], hR:[-.06, 1.55, .14], fL:[.12, 0, .05], fR:[-.12, -.05, -.05], fist:.2, lean:-.05})], [.5, P(NEUTRAL, {lift:.45, hL:[.06, 1.55, .14], hR:[-.06, 1.55, .14], fL:[.12, .05, .12], fR:[-.12, -.02, -.08], fist:.2})], [1, P(NEUTRAL, {lift:.45, hL:[.06, 1.55, .14], hR:[-.06, 1.55, .14], fL:[.12, 0, .05], fR:[-.12, -.05, -.05], fist:.2, lean:-.05})]]},
  hammer_spin:{kind:'special', dur:1.4, keys:[[0, P('stance', {hR:[0, 1.4, .6], hL:[.1, 1.4, .6], lean:-.1})], [1.4, P('stance', {yaw:12.566, hR:[0, 1.4, .6], hL:[.1, 1.4, .6], lean:-.2}), 'in']]},
  // taken down (a takedown or a slam on him): he folds over the one driving into his waist, his hands on their back;
  // his feet scooped off the road as he tips back; falling backward, legs up, arms flung out; on his way down onto his
  // back, as the knockdown has him at 0.6 s (combat.js lets go of him at the throw's release, and his knockdown goes on
  // from there)
  taken_down:{kind:'react', dur:1, keys:[[0, P('stance')],
    [.18, P('stance', {lean:.5, drop:.12, hL:[.22, 1.02, .38], hR:[-.22, 1.02, .38], fL:[.14, .02, .12], fR:[-.14, .02, -.1], fist:.1})],
    [.45, P(NEUTRAL, {lift:.02, lean:.15, pitch:-.35, hL:[.42, 1.45, -.05], hR:[-.42, 1.4, -.1], fL:[.14, .2, .3], fR:[-.14, .1, .22], fist:.2})],
    [.75, P(NEUTRAL, {lift:-.28, pitch:-.85, hL:[.5, 1.3, -.25], hR:[-.5, 1.25, -.3], fL:[.14, .35, .42], fR:[-.14, .28, .45], fist:.2})],
    [1, P({...B.lying, pitch:-1.2, lift:-.55, fL:[.14, .3, .5], fR:[-.14, .2, .4], hL:[.5, 1.0, -.2], hR:[-.5, 1.0, -.2]})]]},
  hammer_thrown:{kind:'react', loop:true, dur:1, keys:[[0, P(NEUTRAL, {pitch:-.5, hL:[.5, 1.3, -.1], hR:[-.5, 1.3, -.1], fL:[.14, .2, .2], fR:[-.14, .1, .25], fist:.2})], [1, P(NEUTRAL, {pitch:-.55, hL:[.55, 1.25, -.1], hR:[-.5, 1.32, -.1], fL:[.14, .25, .2], fR:[-.14, .1, .3], fist:.2})]]},
  // flight
  fly:{kind:'move', loop:true, air:true, dur:1.2, keys:[[0, P('fly')], [.6, P('fly', {hR:[-.04, 2.04, .15], fR:[-.08, .08, -.12]})], [1.2, P('fly')]]},
  fly_rise:{kind:'move', loop:true, air:true, dur:1.2, keys:[[0, P('rise')], [.6, P('rise', {fR:[-.07, .18, .14]})], [1.2, P('rise')]]},
  fly_dive:{kind:'move', loop:true, air:true, dur:1, keys:[[0, P('dive')], [.5, P('dive', {fL:[.06, .03, -.08]})], [1, P('dive')]]},
  air_guard:{kind:'block', loop:true, air:true, dur:1, keys:[[0, P('rise', {...B.blockHigh, pitch:.15})], [1, P('rise', {...B.blockHigh, pitch:.2})]]},
  comet:{kind:'special', loop:true, air:true, dur:.8, keys:[[0, P('dive', {pitch:2.6, hL:[.2, 1.4, .45], hR:[-.2, 1.4, .45], fist:.6})], [.8, P('dive', {pitch:2.65, hL:[.2, 1.42, .45], hR:[-.2, 1.38, .45], fist:.6})]]},
  crouch_launch:{kind:'move', dur:.55, keys:[[0, P('stance')], [.3, P('stance', {drop:.45, lean:.45, hL:[.2, .9, .3], hR:[-.2, .9, .3], fist:1})], [.45, P('rise', {lift:.25, lean:-.05}), 'out'], [.55, P('rise', {lift:.5})]]},
  land:{kind:'move', dur:.5, keys:[[0, P('stance', {lift:.2, fL:[.13, .1, .2], fR:[-.17, .1, -.2]})], [.12, P('stance', {drop:.4, lean:.35, hL:[.25, .8, .3], hR:[-.25, .85, .3]}), 'out'], [.5, P('stance')]]},
};
// a block made for one arm (covers 'L' or 'R': the side of you it guards) gets its mirror, for the other
// the blocks held in front of the face (in your view they're right in front of your eyes): a hand raised past the
// chest is brought in toward you (to within FACE.near of its reach, metres forward), toward the middle (FACE.centre of
// how far out to the side it was) and up toward the eyes (FACE.lift of the way to FACE.eye, metres up)
const FACE = {above:1.2, near:.26, keep:.4, centre:.55, eye:1.58, lift:.4};
for (const d of Object.values(HAND)) if (d.kind === 'block') for (const [, pose] of d.keys.slice(1, -1)) for (const k of ['hL', 'hR']){ const h = pose[k]; if (h && h[1] > FACE.above) pose[k] = [h[0] * FACE.centre, h[1] + (FACE.eye - h[1]) * FACE.lift, h[2] > FACE.near ? FACE.near + (h[2] - FACE.near) * FACE.keep : h[2]]; }   // (a new one: poses share their arrays)
for (const n of Object.keys(HAND)) if (HAND[n].kind === 'block' && HAND[n].covers && HAND[n].covers !== 'both') HAND[n + '_m'] = {...HAND[n], covers:HAND[n].covers === 'L' ? 'R' : 'L', keys:HAND[n].keys.map(([t, p, e]) => [t, mirror(p), e])};
// his reaction to each of your attacks (reactions.js), and each one's mirror, for a blow from your left
// the styles' own attacks (styles.js), each mirrored for the other hand or foot, and his reactions to them
const STYLED = styleAttacks(P), swapLimb = l => l[0] + (l[1] === 'L' ? 'R' : 'L');
for (const [n, d] of Object.entries(STYLED.defs)){ HAND[n] = d; HAND[n + '_m'] = {...d, hits:d.hits.map(h => ({...h, limb:swapLimb(h.limb)})), keys:d.keys.map(([t, p, e]) => [t, mirror(p), e])}; }
for (const [n, r] of Object.entries({...reactions(P), ...STYLED.reactions})){ HAND[n] = r; HAND[n + '_m'] = {...r, keys:r.keys.map(([t, p, e]) => [t, mirror(p), e])}; }
// what each move does to the other's body (the spec's categories), and which of his are long: never blocked for you,
// you get out of their way (a move's mirror, _m, does the same)
const DOES = {jab:'snap', cross:'snap', hook_l:'snap', hook_r:'snap', kick_body:'snap', knee:'snap', elbow:'open', palm:'open',
  teep:'drive', kick_front:'drive', kick_side:'drive', kick_back:'drive', kick_round:'turn', kick_spin_heel:'turn', uppercut:'lift', kick_jump_front:'lift',
  sweep:'floor', kick_round_low:'floor', takedown:'floor', takedown_single:'floor', hip_throw:'floor', kick_jump_spin:'finish', kick_axe:'finish'};
const LONG = new Set(['kick_spin_heel', 'kick_jump_spin', 'kick_jump_front', 'kick_axe', 'sweep', 'kick_round_low', 'takedown', 'takedown_single', 'hip_throw', 'slam', 'heavy_hit', 'cannon_hit', 'ball_slam']);
// how far a move has carried its body by clip time t, in its own space ([dx, dz], forward +z): motion capture, its own
// curve scaled; the rest, a distance (a strike steps in before it lands, most of the step at the start; anything else
// eases in and out)
export function travelAt(d, t){
  if (!d) return [0, 0];
  if (d.root){ const r = d.root; let i = 0; while (i < r.length - 2 && r[i + 1][0] <= t) i++; const [t0, x0, z0] = r[i], [t1, x1, z1] = r[Math.min(i + 1, r.length - 1)], u = t1 > t0 ? Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : 1;
    return [(x0 + (x1 - x0) * u) * (d.travel || 0), (z0 + (z1 - z0) * u) * (d.travel || 0)]; }
  if (!d.travel) return [0, 0];
  const u = Math.min(1, t / d.dur), e = d.kind === 'punch' || d.kind === 'special' ? 1 - Math.pow(1 - Math.min(1, u * 2.2), 2) : u * u * (3 - 2 * u);
  return [0, d.travel * e];
}

// a move's main blow (the hit that reaches furthest), when it lands (its window's middle), and where his limb starts
// when he throws a long one: about half a second before
export function mainHit(d){
  if (!d || !d.hits || !d.hits.length) return null;
  const h = d.hits.reduce((a, x) => (x.reach ?? 0) > (a.reach ?? 0) ? x : a, d.hits[0]), land = h.t0 + (h.t1 - h.t0) * .5;
  return {h, land, from:Math.max(0, land - .55)};
}

// the motion capture: [clip name, kind, speed, travel scale, air]
// name: [kind, speed, travel scale, in the air, {release: when a throw lets go, end: where the move ends (clip seconds),
//   strike: {limb, t, height}: its blow, where finding it by the furthest reach gets it wrong (clip seconds; a mirror's
//   limb is the other side's)}]
const MOCAP = {
  kick_front:['kick', 1.5, .4], kick_side:['kick', 1.6, .4], kick_back:['kick', 1.6, .25], kick_round:['kick', 1.5, .5], kick_axe:['kick', 1.5, .3],
  kick_spin_heel:['kick', 1.45, .35], kick_jump_front:['kick', 1.5, .2, true, {strike:{limb:'fL', t:1.24, height:'high'}}], kick_jump_spin:['kick', 1.45, .25, true], kick_body:['kick', 1.5, .6],
  kick_round_low:['kick', 1.5, .5], teep:['kick', 1.5, .5], knee:['kick', 1.3, 1, false, {limbs:['kL', 'kR'], out:.12}], elbow:['punch', 1.3, 1, false, {limbs:['eL', 'eR'], out:.2}], combo_mt:['combo', 1.4, .3],
  guard_mt:['move', 1, 0], sweep:['kick', 1.4, .3], hip_throw:['throw', 1.3, 0, false, {release:2.3, end:3}], takedown:['throw', 1.3, .5, false, {release:1.3, end:2}], takedown_single:['throw', 1.3, .3],
  slam:['throw', 1.2, 0], stand_up:['move', 1.2, 0],
  walk:['move', 1, 0, false, {loop:true}], idle:['move', 1, 0, false, {loop:true}], run:['move', 1, 0, false, {loop:true}], jog:['move', 1, 0, false, {loop:true}],
};
const LIMBS = {hL:'hand_l', hR:'hand_r', fL:'ball_l', fR:'ball_r'};   // (where a blow's looked for, unless a move names its own: LIMB_BONES)

// the pose at t: through every key on a smooth curve (a monotone cubic for each number in the pose: its speed changes
// continuously from key to key, never overshooting a key, at rest at the first and the last), so a move never snaps
// from one pose to the next; it reaches each key's pose at that key's time, as keyed (the keys' eases are no longer used)
function at(keys, t){
  const n = keys.length; if (n === 1) return {...keys[0][1]};
  let i = 0; while (i < n - 2 && keys[i + 1][0] <= t) i++;
  const T = keys.map(k => k[0]), t0 = T[i], t1 = T[i + 1], h = t1 - t0, s = h > 0 ? Math.max(0, Math.min(1, (t - t0) / h)) : 1;
  const h00 = 2 * s * s * s - 3 * s * s + 1, h10 = s * s * s - 2 * s * s + s, h01 = -2 * s * s * s + 3 * s * s, h11 = s * s * s - s * s;
  // each key's value of a number (a key without it keeps the one before; null where it's unset, e.g. a palm left to
  // itself), and the curve's slope there
  const val = (k, key, j) => { for (let q = k; q >= 0; q--){ const v = keys[q][1][key]; if (v !== undefined) return v === null ? null : j < 0 ? v : v[j]; } return null; };
  const slope = (k, key, j) => {
    if (k === 0 || k === n - 1) return 0;
    const ha = T[k] - T[k - 1], hb = T[k + 1] - T[k], va = val(k - 1, key, j), v = val(k, key, j), vb = val(k + 1, key, j);
    if (ha <= 0 || hb <= 0 || va === null || vb === null) return 0;
    const da = (v - va) / ha, db = (vb - v) / hb;
    return da * db <= 0 ? 0 : 3 * (ha + hb) / ((2 * hb + ha) / da + (hb + 2 * ha) / db);
  };
  const one = (key, j) => h00 * val(i, key, j) + h10 * h * slope(i, key, j) + h01 * val(i + 1, key, j) + h11 * h * slope(i + 1, key, j);
  const o = {}, a = keys[i][1], b = keys[i + 1][1];
  for (const key in a){
    const x = a[key], y = b[key] === undefined ? x : b[key];
    if (x === null || y === null) o[key] = s < 1 ? x : y;   // (unset at either end: no curve, it holds)
    else o[key] = Array.isArray(x) ? x.map((_, j) => one(key, j)) : typeof x === 'number' ? one(key, -1) : x;
  }
  return o;
}

// a hand-keyed move baked into a clip: the body posed and solved each frame, every bone's turn and the hips' place kept
function bake(THREE, body, name, def){
  const N = Math.round(def.dur * FPS) + 1, bones = Object.values(body.bones).filter(b => !/^coat_/.test(b.name));
  const tracks = bones.map(b => ({b, v:[]})), pv = [], times = [];
  for (let f = 0; f < N; f++){
    const t = Math.min(def.dur, f / FPS); times.push(t);
    body.pose(at(def.keys, t)); body.solve(0);
    tracks.forEach(x => x.v.push(...x.b.quaternion.toArray()));
    pv.push(...body.bones.pelvis.position.toArray());
  }
  body.rest();
  return new THREE.AnimationClip(name, def.dur, [...tracks.map(x => new THREE.QuaternionKeyframeTrack(`${x.b.name}.quaternion`, times, x.v)), new THREE.VectorKeyframeTrack('pelvis.position', times, pv)]);
}

// where a motion-capture move hits: the frames where a hand or foot is furthest out in front of the hips (model space),
// one hit per peak of 45 cm or more, a quarter second apart (not in the move's last moment: that's it settling, a
// foot stepping down, not a strike)
function strikes(THREE, body, clip, {limbs = Object.keys(LIMBS), out = .45} = {}){   // (limbs: where to look; out: how far in front a peak must be, m)
  const mixer = new THREE.AnimationMixer(body.root), act = mixer.clipAction(clip); act.play();
  const N = 60, v = new THREE.Vector3(), hip = new THREE.Vector3(), ext = Object.fromEntries(limbs.map(k => [k, []])), hgt = Object.fromEntries(limbs.map(k => [k, []]));
  for (let i = 0; i <= N; i++){
    mixer.setTime(clip.duration * i / N); body.root.updateMatrixWorld(true);
    body.bones.pelvis.getWorldPosition(hip);
    for (const k of limbs){ body.bones[LIMB_BONES[k]].getWorldPosition(v); ext[k].push(v.z - hip.z); hgt[k].push(v.y); }
  }
  act.stop(); mixer.uncacheRoot(body.root); body.rest();
  const hits = [];
  for (const k in ext){ const e = ext[k];
    for (let i = 1; i < N; i++) if (e[i] >= out && e[i] >= e[i - 1] && e[i] >= e[i + 1]){
      const t = clip.duration * i / N, y = hgt[k][i];
      if (t + .06 > clip.duration) continue;
      if (hits.some(h => Math.abs(h.t - t) < .25 && h.reach >= e[i])) continue;
      for (let j = hits.length - 1; j >= 0; j--) if (Math.abs(hits[j].t - t) < .25) hits.splice(j, 1);
      hits.push({t, limb:k, reach:+e[i].toFixed(3), height:y > 1.3 ? 'high' : y > (k[0] === 'k' ? .45 : .75) ? 'mid' : 'low'});   // (a knee rising into him is to his body)
    } }
  return hits.sort((a, b) => a.t - b.t).map(h => ({t0:Math.max(0, h.t - .07), t1:h.t + .06, limb:h.limb, reach:h.reach, height:h.height, force:'fk'.includes(h.limb[0]) ? 2.2 : 1.6}));
}

// a kick, chambered: before the blow, the striking leg's knee comes up to the hips' height in front of the body (as in
// proper martial arts), then the captured strike goes on. kneePeak: how high that knee gets before the blow, against
// the hips (in the figure's own space, metres); chamber(): the clip with that leg corrected where it doesn't, from a
// third of the way to the blow (highest at 70%, the capture's own again by the blow itself)
const CHAMBER = {from:.3, peak:.7, ahead:.3, lift:.12, tuck:.42};   // fractions of the way to the blow; metres: knee ahead of and above the hips, foot under the knee
function legOf(hit){ return hit.limb === 'fL' ? 'l' : 'r'; }
function kneePeak(THREE, body, clip, hit){
  const mx = new THREE.AnimationMixer(body.root), act = mx.clipAction(clip), inv = new THREE.Matrix4(), p = new THREE.Vector3(), calf = body.bones['calf_' + legOf(hit)];
  act.play(); let knee = 0, hip = 0;
  for (let i = 0; i <= 30; i++){ mx.setTime(hit.t0 * i / 30); body.root.updateMatrixWorld(true); inv.copy(body.root.matrixWorld).invert();
    const k = calf.getWorldPosition(p).applyMatrix4(inv).y; if (k > knee){ knee = k; hip = body.bones.pelvis.getWorldPosition(p).applyMatrix4(inv).y; } }
  act.stop(); mx.uncacheRoot(body.root); body.rest();
  return {knee, hip};
}
function chamber(THREE, body, clip, hit){
  const s = legOf(hit), thigh = body.bones['thigh_' + s], calf = body.bones['calf_' + s], foot = body.bones['foot_' + s];
  const mx = new THREE.AnimationMixer(body.root), act = mx.clipAction(clip), V = () => new THREE.Vector3();
  const hipW = V(), footW = V(), knee = V(), target = V(), pole = V(), ahead = V(), pq = new THREE.Quaternion();
  const N = Math.round(clip.duration * FPS) + 1, times = [], qt = [], qc = [];
  act.play();
  for (let f = 0; f < N; f++){
    const t = Math.min(clip.duration, f / FPS), w = bump(t / hit.t0, CHAMBER.from, CHAMBER.peak, 1);
    mx.setTime(t); body.root.updateMatrixWorld(true); times.push(t);
    if (w > 0){
      thigh.getWorldPosition(hipW); foot.getWorldPosition(footW);
      ahead.set(0, 0, 1).applyQuaternion(body.bones.pelvis.getWorldQuaternion(pq)).setY(0).normalize();   // (the way the hips face, now)
      knee.copy(hipW).addScaledVector(ahead, CHAMBER.ahead);
      knee.y += CHAMBER.lift; target.copy(knee).addScaledVector(ahead, -.04); target.y -= CHAMBER.tuck;
      body.reachLeg(s, target.lerpVectors(footW, target, w), pole.copy(knee).addScaledVector(ahead, .5).setY(knee.y + .2));
      body.root.updateMatrixWorld(true);
    }
    qt.push(...thigh.quaternion.toArray()); qc.push(...calf.quaternion.toArray());
  }
  act.stop(); mx.uncacheRoot(body.root); body.rest();
  const tracks = clip.tracks.filter(tr => tr.name !== thigh.name + '.quaternion' && tr.name !== calf.name + '.quaternion');
  tracks.push(new THREE.QuaternionKeyframeTrack(thigh.name + '.quaternion', times, qt), new THREE.QuaternionKeyframeTrack(calf.name + '.quaternion', times, qc));
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}

export async function loadMoves(THREE, {you}){
  const {model} = await import('../../models/use.js');
  const [glb, info] = await Promise.all([model('moves'), fetch(new URL('../../models/moves.json', import.meta.url)).then(r => r.json())]);
  const scratch = makeBody(THREE, you, {kind:'you', near:false}), bakeRest = scratch.pelvisRest.clone();
  const defs = {}, clips = {};
  for (const name in HAND){ const d = HAND[name]; clips[name] = bake(THREE, scratch, name, d); defs[name] = {name, speed:1, loop:false, hold:false, hits:[], travel:0, chain:null, tell:null, air:false, ...d, keys:undefined, held:d.keys.length > 2 ? d.keys[d.keys.length - 2][0] : null}; }   // (held: its last key before it lets go)
  for (const anim of glb.animations){
    const base = anim.name.replace(/_m$/, ''), m = MOCAP[base]; if (!m) continue;
    const [kind, speed, travel, air, o = {}] = m, mirroredLimb = l => anim.name.endsWith('_m') ? l[0] + (l[1] === 'L' ? 'R' : 'L') : l;
    const hits = kind === 'move' || kind === 'throw' ? [] : o.strike ? [{t0:o.strike.t - .07, t1:o.strike.t + .06, limb:mirroredLimb(o.strike.limb), reach:1, height:o.strike.height, force:'fk'.includes(o.strike.limb[0]) ? 2.2 : 1.6}] : strikes(THREE, scratch, anim, o.limbs ? {limbs:o.limbs, out:o.out ?? .2} : {});
    const dur = Math.min(anim.duration, o.end ?? anim.duration), last = hits.length ? hits[hits.length - 1].t1 : dur * .5;
    const feet = hits.filter(h => h.limb[0] === 'f'), footHit = kind === 'kick' && base !== 'sweep' && feet.length && feet.reduce((a, h) => h.reach > a.reach ? h : a);   // (its main kick: the foot that reaches furthest)
    const peak = footHit && kneePeak(THREE, scratch, anim, footHit);
    clips[anim.name] = peak && peak.knee < peak.hip - .05 ? chamber(THREE, scratch, anim, footHit) : anim;   // (every kick but the sweep chambers)
    defs[anim.name] = {name:anim.name, kind, dur, speed, loop:base === 'guard_mt' || !!o.loop, pace:info[anim.name]?.pace, hold:false, hits, chain:[last, dur * .85], travel, root:info[anim.name]?.root || null, release:o.release,
      tell:hits.length ? [0, Math.max(0, hits[0].t0)] : null, air:!!air, mirrored:anim.name.endsWith('_m')};
  }
  scratch.dispose();
  for (const name in defs){ const d = defs[name], base = name.replace(/_m$/, '');
    d.does = DOES[base] || d.does || (d.kind === 'block' || d.kind === 'parry' ? 'block' : d.kind === 'react' ? 'react' : d.kind === 'special' ? 'special' : 'move'); d.long = LONG.has(base); }
  // a clip made for one body, fitted to another: the hips' track moved by the difference in where their hips rest
  const fitted = new WeakMap();
  function clip(name, body){
    const c = clips[name]; if (!c) return null;
    let per = fitted.get(body); if (!per) fitted.set(body, per = {});
    if (per[name]) return per[name];
    const out = c.clone(), track = out.tracks.find(t => t.name === 'pelvis.position');
    if (track){ const r = body.pelvisRest, dx = r.x - bakeRest.x, dy = r.y - bakeRest.y, dz = r.z - bakeRest.z;
      for (let i = 0; i < track.values.length; i += 3){ track.values[i] += dx; track.values[i + 1] += dy; track.values[i + 2] += dz; } }
    return per[name] = out;
  }
  return {defs, def:n => defs[n], clip, names:Object.keys(defs)};
}
export {HAND, B, P, mirror};
