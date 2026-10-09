/* THE FIGHT, him: Agent Smith's body (main/models/smith.glb) as a fighter in the combat (combat.js), posed each frame
   to the move and moment the combat says, his head on your eyes, a step the way he's going when he walks.
     makeHim(THREE, scene, gltf, moves, combat, {look, id}) -> {fighter, body, anim, pose(dt), at(pos, yaw), dispose()}
   id: the fighter's ('smith', the real one, unless it's one of the brawl's)
   look(): where his eyes go (your eyes); pose(dt): after combat.update. */
import {makeBody} from './body.js';
import {makeAnimator} from './animator.js';

const LIMB = {hL:'hand_l', hR:'hand_r', fL:'ball_l', fR:'ball_r'};

export function makeHim(THREE, scene, gltf, moves, combat, {look = null, id = 'smith'} = {}){
  const body = makeBody(THREE, gltf, {kind:'smith', near:true}); scene.add(body.root);
  const anim = makeAnimator(THREE, body, moves), tmp = new THREE.Vector3(), last = new THREE.Vector3();
  let speed = 0;   // how fast he's going over the ground (m/s, smoothed): what his walk or run is played to
  const fighter = combat.add({id, side:'smith', pos:new THREE.Vector3(), yaw:0,
    body:{limb:(n, out) => body.bones[LIMB[n]].getWorldPosition(out), hurt:out => body.hurt(out), headPos:out => body.headPos(out)}});
  // standing and moving: the step his feet would take, or flight
  function shown(){
    const m = fighter.move; if (!m) return null;
    if (fighter.flying) return m.kind === 'move' || m.name === 'stance' ? (fighter.vel.length() > 4 ? 'fly' : 'fly_rise') : null;
    if (m.name !== 'stance') return null;
    const v = fighter.vel, y = fighter.yaw, f = v.x * Math.sin(y) + v.z * Math.cos(y), r = -v.x * Math.cos(y) + v.z * Math.sin(y);
    if (Math.hypot(f, r) < .5) return null;
    if (Math.abs(f) > Math.abs(r)) return f > 0 ? (f > 7 ? 'run' : f > 3.2 ? 'jog' : 'step_f') : 'step_b';
    return r > 0 ? 'step_r' : 'step_l';
  }
  // the clip standing in for the stance (a step, a run) is kept at least 0.3 s, so a body moving on a diagonal doesn't
  // flip between two steps every frame
  let asNow = null, asFor = 9;
  const steady = c => { if (fighter.move?.name !== 'stance' || fighter.flying){ asNow = c; asFor = 9; return c; }
    if (c !== asNow && asFor >= .3){ asNow = c; asFor = 0; } return asNow; };
  return {
    fighter, body, anim,
    pose(dt){
      body.root.position.copy(fighter.pos); body.root.rotation.set(0, fighter.yaw, 0);
      const moved = Math.hypot(fighter.pos.x - last.x, fighter.pos.z - last.z); last.copy(fighter.pos);
      if (dt > 0 && moved < 1) speed += (moved / dt - speed) * Math.min(1, dt * 8);   // (a jump to a new place isn't speed)
      asFor += dt; if (fighter.move) anim.sync(fighter.move.name, fighter.t, {as:steady(shown()), speed});
      anim.look(look ? look(tmp) : null);
      anim.update(dt);
    },
    at(p, yaw = fighter.yaw){ fighter.pos.copy(p); fighter.yaw = yaw; },
    dispose(){ scene.remove(body.root); body.dispose(); },
  };
}
