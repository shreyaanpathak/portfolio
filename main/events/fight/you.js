/* THE FIGHT, you: your own body (main/models/you.glb, in its long black coat), seen from your own eyes. Its head is hidden
   from your camera (layer 2), so you see your fists come up when you guard, your forearms when you block, your foot when
   you kick high, your coat when you spin. The view rides your head as it moves (a flip carries it round, softened);
   with reduced motion it stays level.
     makeYou(THREE, scene, gltf, moves, combat, {camera, controls, reduce, floor, bounds}) -> {fighter, body, update(dt, real),
        pose(), view(mode), lock(target), at(pos, yaw), yaw, pitch, eye(out)}
   update(dt): reads the controls (look, move, flight) into your fighter (combat.js), before combat.update.
   pose(): poses your body to your fighter's move and moment (after combat.update), swings the coat, places the camera.
   lock(target): the fighter your view stays on, his face in the middle of it (the mouse never moves it; with no one,
   the view's where a chapter puts it); view('fp' | 'tp' | 'over') whose eyes:
   yours, the film's (cine.js places the camera), or the brawl's (behind and above you, looking where you look; pulled
   back and widened by over({back, up, fov}), eased).
   perceive(k, at): a moment of perception (his long attack winding up, time slowed): your eyes go to the threat (the
   view turns toward `at`, the middle of the path he's about to take, up to about 26 degrees down) and widen, so the
   whole of it is in sight (k 1); easing back after (k 0). With reduced motion, only the widening is left out.
   hold(weapon): the pole (pole.js) in your hands, or nothing (null).
   kick(point, force, part): a blow that's landed on you knocks your view: away from the side it hit (point: where), up
   for the head and down for the body, a little roll; 6 degrees at force 1 to 15 at 3 and more, at once, settling in about
   a third of a second; with reduced motion, 30% of that. */
import {makeBody} from './body.js';
import {makeAnimator} from './animator.js';
import {makeCoat} from './coat.js';

const EYE = {up:.07, fwd:.1}, WALK = 3.4, FLY = 10, BURST = 22;

export function makeYou(THREE, scene, gltf, moves, combat, {camera, controls, reduce = false, floor = null, bounds = null} = {}){
  const body = makeBody(THREE, gltf, {kind:'you', near:true}); scene.add(body.root);
  body.headMeshes().forEach(m => m.layers.set(2));   // your own head: not drawn for your own eyes
  const anim = makeAnimator(THREE, body, moves), coat = makeCoat(THREE, body.root);
  const LIMB = {hL:'hand_l', hR:'hand_r', fL:'ball_l', fR:'ball_r'};
  let weapon = null;   // (the pole, in the brawl: pole.js)
  const fighter = combat.add({id:'you', side:'you', pos:new THREE.Vector3(), yaw:0, floor,
    body:{limb:(n, out) => n === 'pole' ? (weapon ? weapon.tip(out) : body.bones.hand_r.getWorldPosition(out)) : body.bones[LIMB[n]].getWorldPosition(out),
      seg:(n, a, b) => n === 'pole' && !!weapon && weapon.ends(a, b), hurt:out => body.hurt(out)}});
  let yaw = 0, pitch = 0, target = null, mode = 'fp', t = 0, speed = 0;   // speed: over the ground (m/s, smoothed), for the walk
  const last = new THREE.Vector3();
  let seeing = 0, seeingGoal = 0, fovSet = false, seeAt = null; const FOV = 70, look = {yaw:0, pitch:0};
  const over = {back:3.6, up:1.6, fov:62, tilt:.3}, overGoal = {...over};   // the brawl's view (and where it's easing to)
  // the blows knocking your view: each a direction and a size, rising at once and dying away
  const knocks = [], knock = {yaw:0, pitch:0, roll:0};
  function stepKnocks(dt){
    knock.yaw = knock.pitch = knock.roll = 0;
    for (let i = knocks.length - 1; i >= 0; i--){ const k = knocks[i]; k.t += dt;
      const env = k.t < .05 ? k.t / .05 : Math.exp(-(k.t - .05) / .08); if (k.t > .6){ knocks.splice(i, 1); continue; }
      knock.yaw += k.yaw * env; knock.pitch += k.pitch * env; knock.roll += k.roll * env; }
  }
  const eyeP = new THREE.Vector3(), eyeW = new THREE.Vector3(), headQ = new THREE.Quaternion(), tmp = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3(), camQ = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
  camera.near = .05; camera.updateProjectionMatrix(); camera.layers.disable(2);
  // the head's own frame at rest, in the body's space: what it turns from
  body.rest(); const headRest = body.bones.head.getWorldQuaternion(new THREE.Quaternion()), turnQ = new THREE.Quaternion(), yawQ = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

  function update(dt, real = dt){
    t += real;
    // your view: on his face, always (the mouse doesn't move it)
    if (target){
      const at = target.body && target.body.headPos ? target.body.headPos(tmp) : tmp.set(target.pos.x, target.pos.y + 1.6, target.pos.z);
      let k = Math.atan2(at.x - fighter.pos.x, at.z - fighter.pos.z) - yaw; k = Math.atan2(Math.sin(k), Math.cos(k)); yaw += k * Math.min(1, real * 12);
      const hy = at.y - (fighter.pos.y + 1.62), hd = Math.hypot(at.x - fighter.pos.x, at.z - fighter.pos.z); pitch += (Math.atan2(hy, Math.max(.4, hd)) - pitch) * Math.min(1, real * 10);
    }
    fighter.yaw = yaw;
    // moving: circling him on the ground, or flying where you look
    const h = controls ? controls.held : {}, mx = (h.d ? 1 : 0) - (h.a ? 1 : 0), mz = (h.w ? 1 : 0) - (h.s ? 1 : 0);
    fwd.set(Math.sin(yaw), 0, Math.cos(yaw)); right.set(-Math.cos(yaw), 0, Math.sin(yaw));   // facing +z, your right is -x
    const free_ = !fighter.down && fighter.stun <= 0 && fighter.thrown <= 0;
    if (fighter.flying){
      fwd.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      const sp = h.shift ? BURST : FLY;
      if (mz || mx){ tmp.copy(fwd).multiplyScalar(mz).addScaledVector(right, mx).normalize().multiplyScalar(sp); fighter.vel.lerp(tmp, Math.min(1, dt * 3)); }
      if (h.space) combat.act(fighter, 'fly_up'); if (h.c) combat.act(fighter, 'fly_down');
    } else if (free_ && !fighter.air && (mx || mz) && (!fighter.move || ['move', 'block'].includes(fighter.move.kind))){
      tmp.copy(fwd).multiplyScalar(mz).addScaledVector(right, mx).normalize().multiplyScalar(WALK * (fighter.guard ? .6 : 1));
      fighter.vel.x = tmp.x; fighter.vel.z = tmp.z;
    }
    if (fighter.air && h.space && !fighter.flying && fighter.vel.y < 1) combat.act(fighter, 'jump');   // held at the top of a jump: you fly
  }

  // which clip shows while the move is just standing: a step the way you're going, or flight
  function shown(){
    const m = fighter.move; if (!m) return null;
    if (fighter.flying) return m.kind === 'move' || m.name === 'stance' || m.name === 'fly_rise' ? (fighter.vel.length() > 4 ? 'fly' : 'fly_rise') : null;
    if (m.name !== 'stance') return null;
    const v = fighter.vel, f = v.x * Math.sin(yaw) + v.z * Math.cos(yaw), r = -v.x * Math.cos(yaw) + v.z * Math.sin(yaw);
    if (Math.hypot(f, r) < .6) return null;
    return Math.abs(f) > Math.abs(r) ? (f > 0 ? 'step_f' : 'step_b') : (r > 0 ? 'step_r' : 'step_l');
  }
  function pose(dt = 1 / 60){
    if (bounds) bounds(fighter);
    body.root.position.copy(fighter.pos); body.root.rotation.set(0, fighter.yaw, 0);
    const moved = Math.hypot(fighter.pos.x - last.x, fighter.pos.z - last.z); last.copy(fighter.pos);
    if (dt > 0 && moved < 1) speed += (moved / dt - speed) * Math.min(1, dt * 8);   // (a jump to a new place isn't speed)
    if (fighter.move) anim.sync(fighter.move.name, fighter.t, {as:shown(), speed});
    anim.look(target && target.body.headPos ? target.body.headPos(tmp) : null);
    anim.update(dt);
    coat.update(dt); if (weapon) weapon.update();
    // the camera at your eyes, riding your head (softened, or level with reduced motion)
    body.bones.head.getWorldPosition(eyeP); body.bones.head.getWorldQuaternion(headQ);
    seeing += (seeingGoal - seeing) * Math.min(1, dt * 25);
    // (the threat: how far to turn your eyes to it, from where they are)
    if (seeAt && seeingGoal > 0){ body.bones.head.getWorldPosition(tmp); const dx = seeAt.x - tmp.x, dy = seeAt.y - tmp.y - EYE.up, dz = seeAt.z - tmp.z;
      let dy2 = Math.atan2(dx, dz) - yaw; dy2 = Math.atan2(Math.sin(dy2), Math.cos(dy2)); look.yaw = Math.max(-.5, Math.min(.5, dy2)); look.pitch = Math.max(-.45, Math.min(.1, Math.atan2(dy, Math.hypot(dx, dz)) - pitch)); }
    stepKnocks(dt);
    e.set(pitch + look.pitch * seeing + knock.pitch, yaw + look.yaw * seeing + knock.yaw + Math.PI, knock.roll); camQ.setFromEuler(e);   // a camera looks down its own -z; you face +z
    tmp.set(0, EYE.up, -EYE.fwd).applyQuaternion(camQ); eyeW.copy(eyeP).add(tmp);   // your eyes, whoever's camera is looking
    if (mode === 'fp'){
      camera.position.copy(eyeW);
      if (!reduce && (seeing > 1e-3 || fovSet)){ camera.fov = FOV + 14 * seeing; camera.updateProjectionMatrix(); fovSet = seeing > 1e-3; }
      if (!reduce){
        // a flip or a spin: how far the head has turned from where it rests on the body, in the world; past a little,
        // half of that turn carries the view with it
        yawQ.setFromAxisAngle(UP, fighter.yaw); turnQ.copy(yawQ).multiply(headRest).invert().premultiply(headQ);
        const ang = 2 * Math.acos(Math.min(1, Math.abs(turnQ.w)));
        if (ang > .6){ yawQ.identity().slerp(turnQ, .5 * Math.min(1, (ang - .6) * 1.2)); camQ.premultiply(yawQ); } }
      camera.quaternion.copy(camQ);
    } else if (mode === 'over'){
      for (const k of ['back', 'up', 'fov']) over[k] += (overGoal[k] - over[k]) * Math.min(1, dt * 2);
      tmp.set(0, over.up, -over.back).applyAxisAngle(UP, yaw); camera.position.copy(eyeP).add(tmp);
      e.set(pitch - over.tilt + knock.pitch * .5, yaw + Math.PI + knock.yaw * .5, knock.roll * .5); camera.quaternion.setFromEuler(e);
      if (Math.abs(camera.fov - over.fov) > .01){ camera.fov = over.fov; camera.updateProjectionMatrix(); }
    }
  }
  return {
    fighter, body, anim, coat, update, pose,
    // a weapon in your hands (pole.js), or none: your actions become its moves (combat.js's WEAPONS)
    hold(w){ if (weapon && weapon !== w) weapon.drop(); weapon = w || null; fighter.weapon = w ? 'pole' : null; if (w) w.hold(body); },
    get weapon(){ return weapon; },
    view(m){ mode = m; if (m === 'fp') camera.layers.disable(2); else camera.layers.enable(2); },
    get mode(){ return mode; },
    over(o){ Object.assign(overGoal, o); },
    lock(f){ target = f; },
    get knocked(){ return Math.hypot(knock.yaw, knock.pitch) * 180 / Math.PI; },   // how far a blow has your view now (degrees)
    perceive(k, at = null){ seeingGoal = k; if (at) seeAt = (seeAt || new THREE.Vector3()).copy(at); },
    kick(point, force = 1, part = 'head'){
      const deg = (6 + (Math.min(3, Math.max(1, force)) - 1) * 4.5) * (reduce ? .3 : 1), a = deg * Math.PI / 180;
      // which side it hit: along your right (facing +z, your right is -x)
      const side = point ? Math.max(-1, Math.min(1, ((point.x - fighter.pos.x) * -Math.cos(yaw) + (point.z - fighter.pos.z) * Math.sin(yaw)) / .15)) : 0;
      // the whole of it, split between sideways (away from the side it hit: turning right is the yaw going down, so a
      // blow on your left, side < 0, turns you right) and up (the head) or down (the body)
      const up = part === 'head' ? .55 : -.85, n = Math.hypot(side, up) || 1;
      knocks.push({t:0, yaw:side / n * a, pitch:up / n * a, roll:side * a * .3});
    },
    at(p, y = yaw){ fighter.pos.copy(p); yaw = y; fighter.yaw = y; },
    get yaw(){ return yaw; }, set yaw(v){ yaw = v; }, get pitch(){ return pitch; }, set pitch(v){ pitch = v; },
    eye(out = new THREE.Vector3()){ return out.copy(eyeW); },
    dispose(){ scene.remove(body.root); body.dispose(); },
  };
}
