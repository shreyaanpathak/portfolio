# The film fight, the new Smith, and the siege's opening: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (Shreyaan works single-threaded, no
> subagents) to implement this plan task by task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the click-to-strike fight with a long, controllable, film-faithful fight against the new Smith (the
visitor, first person, with third-person shots), fix the street's puddles and ground, add the storm and the code, and
give the siege bigger latching Sentinels, a third-person default and the digger's opening.

**Architecture:** Two characters share one skeleton (the old Smith rig, bones renamed clean), so one move library
(motion capture baked offline into `moves.glb`, plus hand-keyed moves baked at load by the existing IK) drives both. A
pure-logic combat engine (`combat.js`) owns states, timing windows and hits; thin modules around it render you in first
person, run Smith's AI, cut cinematic shots, and a director (`film.js`) plays the eleven chapters from the script. The
street's road becomes one wet-asphalt shader with water in its dips; the storm and the code are their own modules.

**Tech stack:** three.js 0.169 (import map), static ES modules, no build step; Python Playwright tests in real Chrome
against `localhost:5173`; offline tools run in Chrome via Playwright and gltf-transform 4.5.1 in the scratch `gt` dir.

**Spec:** `docs/superpowers/specs/2026-10-05-film-fight-and-siege-design.md`

## Global constraints

- Never "Neo" or "Mr. Anderson" anywhere a visitor reads or hears: Smith says the visitor's name (`FIGHT.start({name})`).
  Test pages and tests use the name "Shreyaan" as the stand-in.
- No all-caps or letter-spaced UI, no keycap pills: sentence case, normal tracking (siege and fight).
- It's possible to lose a chapter; then you try it again (from its start).
- No em or en dashes in any copy, comments or docs written in this round.
- Modular files, each with a header comment saying what it is and its interface, in the style of the existing files.
- Never break the live page: the new fight runs only behind `?fight=film` until Task 16 switches it over.
- The Motifect raw files stay in `tools/.anim-raw/` (git-ignored); only moves baked onto our skeleton are committed.
- The Sketchfab token (`~/.sketchfab_token`) is only ever sent to api.sketchfab.com by `tools/fetch_models.py`; never
  printed, pasted or committed.
- Keep the burn (`burn.js`) as it is: the new fight hands it the same context (`{root, H, U, scene, camera, ST, FX, ALL,
me, pointer, B, reduce, name}`), where every `ALL` entry has `pos`, `near`, `mode`, `s.burn`, `s.root`, `s.set`,
  `s.punch`, plus the instanced crowd's own burn hook.
- Frame rate: 45 fps or better on the Intel Iris Xe at the default load. A light added or removed mid-fight recompiles
  every material, so lights are kept in the scene and turned up or down.
- Push to `origin main` after each task (Shreyaan's standing preference), with the commit attribution line.

## Libraries (Shreyaan, mid-plan: use existing libraries where they make it more polished)

Loaded from jsDelivr through each page's import map (no build step), each pinned, each credited in the README:

- `postprocessing` 6.39.5 (pmndrs, zlib; three 0.168 to 0.186): the fight's post chain (SMAA, mipmap bloom, chromatic
  aberration kept to the edges, vignette, noise, and the fight's own effect for bullet time, the flash and the gold).
- `@pmndrs/vanilla` 1.25.0 (MIT), single files by path: `MeshReflectorMaterial` + `BlurPass` (the road's water,
  Task 5), `Cloud` (the sky, Task 8), `Trail` with `meshline` (strike trails), `CameraShake`, `Outlines` (the code
  vision). Its `three/examples/jsm/` imports get their own import map entry.
- `@dimforge/rapier3d-compat` 0.21.0 (Apache-2.0, WASM inlined): physics for what breaks and flies (walls, rubble,
  lamp posts, the crater, bodies thrown into walls) and the siege's Sentinels against the hull. Loaded only by the
  fight and the siege.
- three.js r150's `LightningStrike` and `LightningStorm` (MIT, removed from later releases), vendored in
  `main/vendor/lightning/` with their licence: the storm (Task 6).
- GSAP (already used by the intro): the cinematic shots' timing (Task 12).
- three's own `SkeletonUtils.retargetClip`, `BVHLoader`, `GLTFExporter` (Task 3).

## Review focus

1. Input that arrives during a cinematic shot or a hit-stop (clicks queued, keys held): expected to be ignored or
   buffered, never to fire a move after the shot ends unasked.
2. Pointer lock lost (alt-tab, Escape pressed once): the fight pauses with a one-line prompt, and Escape twice still
   abandons.
3. Window resized or DPR changed mid-fight: the reflection and post targets resize with it; no stretched puddles.
4. Both characters at the same point (dash into him, a throw's end): they're pushed apart, never overlapping or NaN.
5. A slow machine dropping to the lowest load mid-chapter: the chapter's goal is still reachable (the crowd thins, the
   moves don't change).

Each has its test added to the task that owns the code (Tasks 9, 10, 5, 9, 7).

---

### Task 1: The rig tool, and Smith on the shared skeleton

**Files:**

- Create: `tools/rig_onto.html`, `tools/rig_onto.py`, `main/models/smith.glb`
- Modify: `main/models/manifest.json` (key `smith`), `README.md` (credit), `.gitignore` (`tools/.models-raw/` covers the
  zip's copy at `tools/.models-raw/smith_zip/`)
- Test: `tests/models.py` (new)

**Interfaces:**

- Produces `smith.glb`: one scene, SkinnedMeshes whose materials keep the OBJ names (`Smith_face`, `Smith_head`,
  `Smith_hair`, `Smith_coat1..3`, `Smith_shirt`, `Smith_tie`, `Smith_armL/R`, `Smith_hands`, `Smith_legL/R`,
  `Smith_shoes`, `Smith_sunglasses`, `Smith_mouth`, `Smith_eyes`, `Smith_earheadset`), all bound to one skeleton whose
  bones are the old rig's with the numeric suffixes stripped (`pelvis`, `spine_01`, `spine_02`, `spine_03`, `neck_01`,
  `head`, `clavicle_l`, `upperarm_l`, `lowerarm_l`, `hand_l`, `index_01_l` ... `thigh_l`, `calf_l`, `foot_l`, `ball_l`,
  right side alike). Rest pose: the old rig's rest pose. Height 1.86 m, feet at y = 0, facing +z.
- `python tools/rig_onto.py smith` rebuilds it from `tools/.models-raw/smith_zip/` and `tools/.models-raw/agent_smith.glb`.

- [ ] **Step 1: Write the failing test** `tests/models.py` part `smith`: loads `smith.glb` through `models/use.js`;
      asserts every name in the clean bone list exists; every mesh is a SkinnedMesh on that skeleton; height within 1.84 to
      1.88; and the stretch check: for the poses `idle`, `guard`, `punchR`, `fly`, `down` (posed by `body.js` in Task 4,
      until then by setting rotations by hand: arms up 90 degrees, a knee bent 100 degrees, spine turned 40 degrees), no
      triangle edge longer than 1.7x its rest length.
- [ ] **Step 2: Run it** `python tests/models.py smith`. Expected: FAIL (no `smith` in the manifest).
- [ ] **Step 3: Build `tools/rig_onto.html` and `tools/rig_onto.py`**: the page loads the source mesh (OBJ + PNGs, or a
      glb) and `agent_smith.glb`; renames the bones; poses the old skeleton to the source's pose (T-pose: upper arms raised
      to the source's arm line, measured shoulder to wrist); scales it to the source's height; moves joints to landmarks
      (wrist: the hands part's nearest point to the sleeve; ankle: the shoes' top centre; elbow and knee halfway; neck and
      head from the collar's top and the skull's centre); transfers weights by nearest old-body vertex in a 2 cm grid, then
      two passes of neighbour smoothing (head parts pinned to `head`); rests the skeleton back to the rest pose so the bind
      is T-pose and rest is the old rest; exports with GLTFExporter (binary) to `tools/.models-raw/smith_rigged.glb`. The
      textures: DDS read with PIL, face, head and hair resized to 1024 (Lanczos, unsharp 1.0/60%/2), the rest to 512.
      The Python driver then packs with `gltf-transform optimize --texture-compress webp --compress meshopt --flatten false
--join false --simplify false` and a WebP quality-90 pass, writes `main/models/smith.glb`, and records the manifest
      entry `{file:'smith.glb', title:'Matrix Agent Smith', author:'not stated', license:'not stated', url:'https://open3dmodel.com/3d-models/matrix-agent-smith_11821.html', bytes}`.
- [ ] **Step 4: Run the test.** Expected: PASS. Render front, three-quarter and side close-ups and the five poses
      (`tests/rig.html` with `?m=smith`), read them, fix creases at shoulders and hips by adjusting the landmark rules.
- [ ] **Step 5: Commit and push** (`feat(fight): the new Smith, rigged onto the shared skeleton`).

### Task 2: You, on the same skeleton

**Files:**

- Create: `main/models/you.glb`, `main/events/fight/coat.js`
- Modify: `tools/rig_onto.py` (target `you`), `README.md`
- Test: `tests/models.py` part `you`

**Interfaces:**

- Produces `you.glb`: the businessman mesh (from `main/models/businessman.glb`, in its bind pose) on the same clean
  skeleton, its suit and shirt black, plus coat panels (back, left and right front, from the waist to just below the
  knees) skinned to extra bones `coat_b_1..3`, `coat_l_1..3`, `coat_r_1..3` parented to `pelvis`.
- `coat.js`: `makeCoat(THREE, root) -> {update(dt, vel)}`: a damped spring per coat bone chain (stiffness 60, damping
  8, gravity, the body's velocity and spin pushing it), so it trails, swings and flares.

- [ ] **Step 1: Test** `tests/models.py you`: as Task 1's, plus the nine coat bones exist and, after 1 s of spinning
      the root at 8 rad/s, the coat's tips have moved outward more than 15 cm.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the `you` target (bind pose source, landmarks from its own parts) and `coat.js`.
- [ ] **Step 4: Run.** Expected: PASS. Render him standing, spinning and mid-kick; read them.
- [ ] **Step 5: Commit and push** (`feat(fight): you, in a long black coat, on the same skeleton`).

### Task 3: The motion capture, baked

**Files:**

- Create: `tools/moves.html`, `tools/moves.py`, `main/models/moves.glb`, `main/models/moves.json`
- Test: `tests/moves.py` (new)

**Interfaces:**

- `moves.glb`: animations only (the skeleton as nodes, no meshes), tracks on the clean bone names. Clip names and their
  sources: `kick_front` (tkd_front_kick_high), `kick_side`, `kick_back`, `kick_round` (tkd_roundhouse_high), `kick_axe`,
  `kick_spin_heel`, `kick_jump_front`, `kick_jump_spin`, `kick_body` (muay_thai_body_kick), `kick_round_low`
  (muay_thai_roundhouse), `teep`, `knee`, `elbow`, `combo_mt` (muay_thai_combination), `guard_mt`, `sweep`
  (judo_ankle_sweep), `hip_throw`, `takedown` (wrestling_double_leg_takedown), `takedown_single`, `slam`, `stand_up`.
- `moves.json`: `{name: {src, trim:[t0, t1], dur, root:[[t, dx, dz, dyaw], ...]}}`: each clip's horizontal hip travel,
  taken out of the clip (the hips keep their height) and given to the game to apply.

- [ ] **Step 1: Test** `tests/moves.py`: every name above loads from `moves.glb` and binds to both `smith.glb` and
      `you.glb` (every track resolves to a bone); playing each clip at 30 steps leaves no NaN in any bone and no bone
      length change over 1%; the hips' horizontal position stays within 2 cm of start (the travel is in `moves.json`).
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** `tools/moves.html` (BVHLoader, the name map `Hips:pelvis, Spine1:spine_01, Spine2:spine_02,
Chest:spine_03, Neck1:neck_01, Head:head, LeftShoulder:clavicle_l, LeftArm:upperarm_l, LeftForeArm:lowerarm_l,
LeftHand:hand_l, LeftLeg:thigh_l, LeftShin:calf_l, LeftFoot:foot_l, LeftToeBase:ball_l`, fingers by number, right side
      alike; `SkeletonUtils.retargetClip` with the hip scaled by the leg-length ratio; trims chosen by looking at each
      clip's filmstrip from `.superpowers/sdd/film/bvh.html`) and `tools/moves.py` (drives it, writes both files, packs the
      glb with meshopt).
- [ ] **Step 4: Run.** Expected: PASS. Filmstrips of six clips on Smith; read them.
- [ ] **Step 5: Commit and push** (`feat(fight): martial-arts motion capture, baked onto the shared skeleton`).

### Task 4: The body, the hand-keyed moves, the move library

**Files:**

- Create: `main/events/fight/body.js` (from `rig.js`), `main/events/fight/moves.js`, `main/events/fight/animator.js`
- Modify: `main/events/fight/rig.js` (becomes a thin wrapper for the old fight until Task 16), `tests/rig.html`
- Test: `tests/moves.py` part `library`

**Interfaces:**

- `body.js`: `makeBody(THREE, gltf, {kind:'smith'|'you', near}) -> {root, bones, burn, pose(keys), solve(), look(at),
hand(side, out), foot(side, out), headPos(out), face(out), hurt:[{bone, r, part}], meshes(), dispose()}`. Keeps the
  IK solver, the burn shader (`burnable`, same uniforms), and the materials (Smith: matte black suit, white shirt,
  dark tie, pale skin, black mirrored lenses; you: black).
- `moves.js`: `loadMoves(THREE) -> {defs, clip(name)}`. Every def: `{name, clip, dur, speed, hits:[{t0, t1, limb,
reach, height:'high'|'mid'|'low', force, launch, unblockable}], chain:[t0, t1], travel, tell:[t0, t1], air, kind}`.
  Hand-keyed (baked by `bake(THREE, body, keys, fps=30)`): `jab`, `cross`, `hook_l`, `hook_r`, `uppercut`, `palm`,
  `heavy_wind`, `heavy_hit`, `cannon_wind`, `cannon_hit`, `block_high`, `block_low`, `parry_l`, `parry_r`, `hit_head_l`,
  `hit_head_r`, `hit_head_back`, `hit_body`, `spin_away`, `stagger`, `knockdown`, `get_up`, `back_flip`, `beckon`,
  `ball_gather`, `ball_slam`, `throat_lift`, `held_by_throat`, `hammer_spin`, `hammer_thrown`, `fly`, `fly_rise`,
  `fly_dive`, `comet`, `stance`, `step_f`, `step_b`, `step_l`, `step_r`, `crouch_launch`, `land`.
- `animator.js`: `makeAnimator(THREE, body, moves) -> {play(name, {fade, speed, at}), current, t, update(dt),
travel(out)}`: an AnimationMixer per body, crossfades, the root travel from `moves.json` or the def, and the
  overlays after the mixer (head and neck looking at the other, fists curling, the hit flinch).

- [ ] **Step 1: Test** `tests/moves.py library`: every def resolves to a clip; every hit window lies inside its clip;
      `jab` lands its hit (the right or left hand within its reach in front of the chest) between `t0` and `t1`; playing
      every move on both bodies passes the NaN and bone-length checks; `tests/rig.html?m=smith&p=<move>@<t>` renders.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the three modules; `rig.js` keeps `makeSmith` for the old fight by wrapping `body.js`.
- [ ] **Step 4: Run** this test and `python tests/fight.py` (the old fight still passes). Expected: PASS both. Contact
      sheet of every hand-keyed move at three times on Smith; read it; fix any that read badly.
- [ ] **Step 5: Commit and push** (`feat(fight): the body, the hand-keyed moves and the move library`).

### Task 5: The road and its puddles, done properly

**Files:**

- Create: `main/themes/smith/road.js`
- Modify: `main/themes/smith/street.js` (the road and Reflector replaced), `main/events/fight/fight.js` (drop the
  every-other-frame reflection hack)
- Test: `tests/street.py` (new)

**Interfaces:**

- `road.js`: `makeRoad(THREE, renderer, scene, camera, {HQ, W, L, z0}) -> {mesh, mirror:{target, camera}, update(t,
rain), resize(w, h), hole(center, r), dispose()}`. `@pmndrs/vanilla`'s MeshReflectorMaterial (blurred, depth-aware
  planar reflection) extended with `onBeforeCompile`: wet asphalt
  (albedo x0.4, roughness x0.35, normals flattened by wetness), a puddle map (canvas noise, 1024 px, repeating 2x7),
  water in the puddles (F0 0.02, Schlick Fresnel, roughness 0.02, flat normal plus ripples), the planar reflection (its
  own mirror camera, half the screen's size, every frame, layer 0 only, sampled with the ripple normal bending the
  lookup by up to 3% of the screen), a drenched margin; the ripple map (a 256 px render target redrawn each frame by a
  shader: rings in four layers at offset phases, density from `rain`). `hole()` cuts the crater out (Task 8).
- `street.js` keeps its return shape (`reflector` becomes `road.mirror`).

- [ ] **Step 1: Test** `tests/street.py`: on `tests/street.html` (the street alone, camera shaking for 60 frames):
      no pixel row in the road's region is darker than 10% of the rows either side over more than 40% of its width (the
      streaks); the reflection is there (the brightest road pixel under a lamp is within 20% of the lamp's own brightness);
      the frame rate on the Intel GPU is no lower than the current street's; resizing the window resizes the mirror target.
- [ ] **Step 2: Run.** Expected: FAIL on the streak or the reflection check (the current road).
- [ ] **Step 3: Implement** `road.js`; replace the road in `street.js`; find what made NaN pixels and fix it there.
- [ ] **Step 4: Run** this test, `tests/fight.py` and `tests/worlds.py smith`. Expected: PASS. Before and after shots.
- [ ] **Step 5: Commit and push** (`fix(street): one wet road with real puddles, and no more glitching`).

### Task 6: The storm and the code

**Files:**

- Create: `main/themes/smith/storm.js`, `main/themes/smith/code.js`
- Modify: `main/themes/smith/street.js` (its single bolt handed to the storm), `main/events/fight/fx.js` (`codeRing`)
- Test: `tests/street.py` parts `storm`, `code`

**Interfaces:**

- `storm.js`: `makeStorm(THREE, scene, {HQ, sky, hemi, env}) -> {update(t, dt, camera), strike({at, near, twin}),
level(k), onThunder(fn), flash}`: branching bolts (the vendored `LightningStrike`, rays with sub-rays), sheet
  flashes in the clouds, the scene lights and the environment's intensity raised with each flash (so it shows in his
  glasses and the puddles), thunder `onThunder({strength})` after `distance / 340` seconds (a rumble through the view;
  no sound yet, listed in `docs/sound-effects.md`). `level(k)` 0..1 sets how often (k = 1: the script's constant
  flicker).
- `code.js`: `makeCode(THREE, rainUniforms) -> {share(k), update(dt)}`: a glyph atlas (canvas, the burn's katakana and
  digits) and the rain shader's `uCode` share of streaks drawn as glyph strips. `fx.codeRing(at, {size, life})`: a ring
  of glyphs spreading across the ground and up walls.

- [ ] **Step 1: Test**: a `strike()` raises the hemisphere light and the environment intensity within one frame and
      calls `onThunder` after the delay for its distance (within 50 ms); `share(.4)` makes about 40% of streaks glyphs (the
      green-channel share of streak pixels on a dark sky region, within 15%); `codeRing` draws.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** with Task 5's and the old fight's tests. Expected: PASS. Shots of a bolt and of code rain.
- [ ] **Step 5: Commit and push** (`feat(street): the storm, and the rain turning to code`).

### Task 7: The Smiths watching

**Files:**

- Create: `main/events/fight/crowd.js`
- Test: `tests/film.py` (new) part `crowd`

**Interfaces:**

- `crowd.js`: `makeCrowd(THREE, scene, smithGltf, {count, windows, towers, budget}) -> {update(dt, target),
thin(level), burnFrame(t, from), stepOut(n) -> [{pos, yaw}], count}`: one standing pose baked to static geometry,
  one InstancedMesh per material (about 18 draw calls for all of them), rows along both pavements turning their heads
  (the whole instance) to watch; window silhouettes (instanced quads, a silhouette rendered from the model) in lit
  window cells; per-instance burn attributes so the burn takes each of them as it takes the near ones.

- [ ] **Step 1: Test** `tests/film.py crowd` (on `?fight=film&only=crowd`): 300 or more watchers on a dedicated GPU and
      120 or more on the Intel one; `thin(0)` halves them; `burnFrame` burns them in order of distance; the frame rate stays
      at 45 fps or better on the Intel GPU.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS. A shot down the street.
- [ ] **Step 5: Commit and push** (`feat(fight): a city of Smiths watching, in the street and the windows`).

### Task 8: The sets: the building, the sky, the crater

**Files:**

- Create: `main/events/fight/physics.js`, `main/events/fight/sets/building.js`, `main/events/fight/sets/sky.js`, `main/events/fight/sets/crater.js`
- Modify: `main/themes/smith/street.js` (lamps as props that can be torn out: `lamps[i].rip(dir, force)`)
- Test: `tests/film.py` parts `building`, `sky`, `crater`

**Interfaces:**

- `physics.js`: `makePhysics(THREE) -> Promise<{world, body(mesh, opts), step(dt), sync()}>`: Rapier, loaded once, fixed
  60 Hz steps, meshes synced from bodies.
- `building.js`: `makeBuilding(THREE, scene, physics, {at, HQ}) -> {group, floor, hole, walls, smash(point, dir, force),
collide(pos, r) -> push, update(dt)}`: an office floor at 12 m inside the tower on the street's left, concrete
  pillars, brick and plaster walls pre-split into blocks (instanced) that fly, tumble and settle when smashed, steel
  beams, the hole in the facade you were thrown through.
- `sky.js`: `makeSky(THREE, scene, {HQ}) -> {show(k), update(t, camera), clouds}`: cloud layers at 150 to 220 m lit from
  inside by the storm, a wider city of instanced lit towers below for when you're high up.
- `crater.js`: `makeCrater(THREE, scene, road, {at, r}) -> {open(), update(dt), rim(n) -> points, wall(dir) ->
point, burst(at)}`: the road cut out (`road.hole`), a torn bowl with chunks of asphalt, broken pipes, sparking
  cables, water pouring in; the wall that buries him and bursts.

- [ ] **Step 1: Test**: `smash` sends blocks flying and they come to rest on the floor within 4 s; `collide` keeps a
      body inside the floor's walls unless a wall is smashed; the crater cuts the road (no road pixels inside the rim) and
      `rim(12)` gives 12 points on its edge; `lamps[0].rip()` throws the lamp; all at 45 fps or better on the Intel GPU.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS. Shots of each set.
- [ ] **Step 5: Commit and push** (`feat(fight): the building, the sky and the crater`).

### Task 9: The combat engine

**Files:**

- Create: `main/events/fight/combat.js`
- Test: `tests/combat.py` (new; pure logic in a page, synthetic fighters and moves)

**Interfaces:**

- `makeCombat({THREE, moves, on}) -> {add(f), update(dt), act(f, action), clock, events}`. Fighter:
  `{id, side, pos, vel, yaw, air, flying, hp, poise, focus, guard, guardT, move, t, stun, down, iframes, scale}`.
  Actions: `punch`, `punch_hold`, `punch_release`, `kick`, `kick_W|S|A|D`, `guard_on`, `guard_off`, `dodge_l`, `dodge_r`,
  `grab`, `jump`, `fly_up`, `fly_down`, `burst`, `focus`, `special_barrage`, `special_cannon`, `special_ball`, and his
  own move names for the AI. Events via `on(type, e)`: `hit`, `block`, `parry`, `perfect_dodge`, `whiff`, `throw`,
  `stagger`, `down`, `up`, `launch`, `focus_on`, `focus_off`.
- Values: parry window 0.15 s before impact; perfect dodge 0.2 s; chain windows from each def; hit-stop light 0.05 s,
  heavy 0.11 s, finisher 0.2 s; bullet time: him x0.25, you x0.5; focus gains parry 0.25, perfect dodge 0.2, clean hit
  0.05; spends 0.12 per second; a parried attacker is open 0.6 s and your counter does double; poise breaks into a
  stagger, then a knockdown; your hp at 0 is a `lost` event (the director offers to try the chapter again) unless the
  chapter has made you unbeatable for a scripted beat (`f.scripted`).
- Hits: during a hit window, the attacking limb's world point against the defender's hurt spheres (head, chest, belly,
  legs); one hit per window per defender.
- Two bodies never overlap: pushed apart to 0.55 m (ground) or 0.7 m (air) every update.

- [ ] **Step 1: Tests** in `tests/combat.py`: his jab into your held guard is a block and costs no hp; your guard
      raised 0.1 s before impact is a parry (slow motion event, him open 0.6 s); raised 0.3 s before, a block; a dodge
      0.15 s before, a perfect dodge and a whiff; three punches inside their chain windows give jab, cross, hook, and one
      late gives jab again; a held punch breaks his guard; a grab within reach throws, out of reach whiffs; in bullet time
      his clock runs at 0.25 and yours at 0.5; your hp at 0 sends `lost` (and with `scripted` set, a knockdown instead); inputs during a hit-stop are
      buffered and play after it (one at most) (review focus 1); two fighters placed at the same point are pushed apart,
      no NaN (review focus 4).
- [ ] **Step 2: Run.** Expected: FAIL (no `combat.js`).
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit and push** (`feat(fight): the combat engine: timing, guards, parries, dodges, throws, bullet time`).

### Task 10: You, in first person

**Files:**

- Create: `main/events/fight/you.js`, `main/events/fight/controls.js`
- Test: `tests/film.py` part `you`

**Interfaces:**

- `you.js`: `makeYou(THREE, scene, gltf, moves, combat, {camera, reduce}) -> {fighter, body, update(dt), view(mode),
lockOn(on), at(pos, yaw)}`: your body from `you.glb` (head bone hidden from your own camera), the camera at your eyes
  following the head bone softened (flips and flight carry it; reduced motion keeps it level), soft lock-on toward his
  head, ground movement circling him, flight (velocity, no gravity while flying, drag, a burst), bounds (street,
  building walls via `building.collide`).
- `controls.js`: `makeControls(root, {touch}) -> {on(fn), lock(), unlock(), locked, hints(name)}`: pointer lock, the
  keys and buttons of the spec mapped to combat actions, touch (tap, two-finger tap, hold, swipe, two buttons), and the
  plain one-line hints taught once each. Losing pointer lock pauses with "Click to keep fighting" (review focus 2).

- [ ] **Step 1: Test** (`?fight=film&only=you`, synthetic input): W moves you toward him and A circles left; left click
      plays `jab`; right click plays `kick_front` and W+right click `kick_jump_front`; Space twice lifts you into flight and
      W flies where you look; Shift then his jab gives a block; the camera's height follows the back flip's arc; reduced
      motion keeps the view level; losing the lock pauses and one click resumes; two Escapes abandon.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS. Shots: guard up, mid-kick (your leg in view), in flight.
- [ ] **Step 5: Commit and push** (`feat(fight): you, in first person: your own body, the controls, flight`).

### Task 11: Smith's side

**Files:**

- Create: `main/events/fight/smith-ai.js`
- Test: `tests/film.py` part `ai`

**Interfaces:**

- `makeSmithAI({combat, him, you, moves}) -> {update(dt), profile(name), busy}`. Profiles: `squall` (fast trades, mirrors
  you, blocks 30%), `air` (dashes, overwhelming, blocks 50%), `building` (wrecking-ball combos, throws you into walls),
  `sky` (savage blows, dives), `crater` (rage, unblockable flurries timed to the storm's bolts), each with its move
  weights, combo lengths, block and counter chances, feints. He reads you: a whiff is countered, a held guard is
  grabbed, distance is closed with a lunge or a dash.

- [ ] **Step 1: Test**: over 30 s of `squall` against a fighter that only guards, he grabs at least once; against one
      that whiffs, he counters within 0.5 s at least half the time; every attack he starts has a tell of 0.2 s or more
      (0.12 s in `crater`); in `air` he closes 6 m within 1.5 s.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit and push** (`feat(fight): Smith fights back: reads you, combos, blocks, grabs, feints`).

### Task 12: The cinematic shots

**Files:**

- Create: `main/events/fight/cine.js`
- Test: `tests/film.py` part `cine`

**Interfaces:**

- `makeCine(THREE, camera, {reduce}) -> {shot(kind, opts) -> Promise, active, update(dt)}`. Kinds: `walk` (behind you
  down the street), `face` (the two of you face to face, low), `orbit`, `replay` (third person, slow, around a
  finisher's impact, 1.2 s), `follow` (a body flying), `hole` (from outside the building at the hole), `crane` (up the
  towers or down into the crater), `over` (over his shoulder onto you). While a shot runs, your body is drawn whole, the
  combat keeps its clock, and input is held (review focus 1). Reduced motion: cuts instead of moves, no slow zooms.

- [ ] **Step 1: Test**: each kind resolves in its time; during a shot your head is drawn and input is ignored; after
      it the first-person view is back where it was.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit and push** (`feat(fight): third-person shots and slow-motion replays`).

### Task 13: Chapters 1 to 3: the street, the squall, the first collision

**Files:**

- Create: `main/events/fight/film.js` (the director: `window.FIGHT = {start, release}` alike, chapters as async
  functions and checkpoints; losing a chapter shows one plain line and a "Try again" button that restarts it;
  `window.__film` for tests: `{chapter, go(n), you, him, combat, cine, ST}`), `main/events/fight/chapters/street.js`
- Modify: `main/events/fight/call.js` (loads `film.js` when the page's URL has `?fight=film`), `main/events/fight/play.html`
  (`?fight=film`, name "Shreyaan")
- Test: `tests/film.py` parts `ch1`, `ch2`, `ch3`

The chapters (the spec's list): 1, the walk down the street between the rows (shot `walk`), the bolt that lights a
group of them, him stepping out, face to face (shot `face`), his welcome by name, your coat opening into the stance;
2, the squall (control: punches and guard taught; lightning strobing; water off every blow; goal: break his guard
three times), then the matched punch (both heavy at once, hit-stop, both thrown back; your back flip and landing, his
landing buckling the road); 3, his crouch and launch (shot `crane`), your jump to meet him (Space taught), the
collision timed by a click at contact (the sphere clearing the rain, the glass of the towers).

- [ ] **Step 1: Test**: `ch1` reaches the stance in under 25 s with no input; in `ch2`, doing nothing while he
      attacks loses (the line and the button show), and the button restarts `ch2` with both at full health; `ch2` with synthetic input (punch, guard,
      heavy) meets its goal and plays the matched punch; `ch3` with a jump and a click at contact plays the sphere (the rain
      push uniform rises) and moves on; reduced motion completes all three.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS. Shots of each chapter's key moment.
- [ ] **Step 5: Commit and push** (`feat(fight): the film fight, chapters 1 to 3`).

### Task 14: Chapters 4 to 6: the air, the building, the second collision

**Files:**

- Create: `main/events/fight/chapters/air.js`, `main/events/fight/chapters/building.js`
- Test: `tests/film.py` parts `ch4`, `ch5`, `ch6`

4, the fight in the air (control in flight; kicks taught; he's stronger; goal: land eight hits), then his blow snapping
your head back, the grab and the hammer throw (shots `follow`, `hole`) into the building's facade; 5, inside: he drives
you through walls (the walls smash), you get up, his taunt, your beckon (a key, taught), the fury (control; throws
taught; walls break when either of you is thrown into them; goal: fill bullet time), the kick barrage (bullet time,
right click held) and the last kick blasting him out (shot `replay`); 6, he stops in the rain and looks back at you in
the hole, lit by a bolt (shot `hole`); he comes back, you dive out, the second collision (click at contact): windows
shatter down the street and the lamps are torn out.

- [ ] **Step 1: Test**: each chapter completes with synthetic input; in `ch5` at least three wall blocks are knocked
      loose; in `ch6` at least four lamps are torn out and the towers' glass flies; reduced motion completes them.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS. Shots.
- [ ] **Step 5: Commit and push** (`feat(fight): the film fight, chapters 4 to 6`).

### Task 15: Chapters 7 to 11: the sky, the crater, the end

**Files:**

- Create: `main/events/fight/chapters/sky.js`, `main/events/fight/chapters/crater.js`, `main/events/fight/chapters/end.js`
- Modify: `main/events/fight/burn.js` (calls `ctx.crowd.burnFrame` too; nothing else changes)
- Test: `tests/film.py` parts `ch7` to `ch11`, `burn`

7, the sky (control in flight above the towers, the storm at full, goal: survive his flurry and land five), his savage
blows, you slipping down, the twin bolts behind him, the thunder, his dive and tackle, the comet past the towers (mash
punch and kick to fight him; shot `follow`); 8, the crater opening, the Smiths at its rim (the crowd steps out to it),
you coming to on your back, his question by name, you getting up (hold Space; three tries), "Because I choose to.";
9, his rush (parry or dodge it), your counterattack (he can't block for 6 s), the cannonball punch (held in bullet time,
the rain shattering in its path, his face knocked loose: a ripple through his head's vertices), the energy ball (both
buttons, gathered, slammed) burying him in the crater's wall; 10, the rumble, the wall bursting, him in the air raging,
the battering (one bolt per blow; block what you can), the throat lift (shot `over`), the punch that sends you
trenching down the street; 11, he freezes; the flashes; "Everything that has a beginning has an end, <name>."; the DRAM
("It ends now, <name>."); Let him in; the burn, unchanged, taking the near Smiths and the crowd.

- [ ] **Step 1: Test**: each chapter completes with synthetic input; `ch8` shows the crater and 12 or more Smiths on its
      rim; the cannonball's hit ripples his head; the fight ends `'won'` through the burn with every Smith gone, then The
      Source (as `tests/fight.py` checks now); reduced motion completes the whole fight.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS. Shots.
- [ ] **Step 5: Commit and push** (`feat(fight): the film fight, chapters 7 to 11 and the end`).

### Task 16: The switch-over

**Files:**

- Modify: `main/events/fight/call.js` (`film.js` by default), `main/events/fight/fight.css` (the HUD restyle: sentence
  case, no tracking, no pills; subtitles), `main/events/fight/hud.js`, `tests/fight.py` (rewritten for the new fight;
  the visitor "Shreyaan"), `main/events/fight/play.html`
- Delete: the old fight's code (`fight.js` beats, `props.js` if unused, `likeness.js`, the old `rig.js` wrapper)
- Test: `tests/fight.py`, `tests/worlds.py`, `tests/takeover.py`, `tests/mainframe.py`

- [ ] **Step 1: Test** `tests/fight.py` rewritten: before the mainframe, no fight; after it, the street comes up and
      chapter 1 runs; a run of the whole fight with synthetic input ends in The Source; Escape abandons and it waits; reduced
      motion and a phone (touch controls) play through; without WebGL, the words, the button, the burn; the HUD has no
      `text-transform: uppercase` and no letter spacing over 0.05em; no visible text says "Neo".
- [ ] **Step 2: Run** against the old default. Expected: FAIL (the new checks).
- [ ] **Step 3: Switch over and restyle**; remove the old code; replace the test stand-in names.
- [ ] **Step 4: Run** the four suites. Expected: PASS. Frame rate logged on the Intel and the RTX.
- [ ] **Step 5: Commit and push** (`feat(fight): the film fight is the fight`).

### Task 17: The siege's Sentinels: bigger, and they latch on

**Files:**

- Modify: `main/events/siege/fleet.js`, `main/events/siege/game.js`, `main/events/siege/pilot.js` (third person by
  default, the hard roll), `main/events/siege/swarm.js` (2x), `main/events/siege/cockpit.js` (latched ones on the glass)
- Create: `main/events/siege/latch.js`
- Test: `tests/siege.py` parts `latch`, `view`

**Interfaces:**

- `latch.js` (Rapier for the hits against the hull): `makeLatch(THREE, ship, {max:4}) -> {try(f, at) -> bool, list, update(dt), shake, free(f), freeAll(),
roll(side)}`: a Sentinel within the ship's hull radius hits it (bounced if four are on), grips at the contact point
  in the ship's own space, its tentacles wrapped (their tips pinned to the hull), shaking the ship (camera and hull,
  0.35 per Sentinel, capped at 1), cutting sparks, draining 0.03 hull a second each. Shooting one frees it (it falls);
  the EMP frees all; a hard roll (A or D twice within 0.3 s) flings the one on that side.

- [ ] **Step 1: Test**: the view starts as `'tp'`; a Sentinel placed on the hull latches (`latch.list.length` 1,
      `shake` > 0) and passes no closer than the hull's radius; the EMP empties the list; a hard roll frees the one on that
      side; the hunters are 2.5x their old size (their bounding box) and aim assist still finds them.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `tests/siege.py` and `tests/lastcity_siege.py`. Expected: PASS. Shots: latched in third person, on
      the glass in first.
- [ ] **Step 5: Commit and push** (`feat(siege): giant Sentinels that grab the ship and shake it`).

### Task 18: The siege's opening: the digger

**Files:**

- Create: `main/events/siege/digger.js`
- Modify: `main/events/siege/game.js` (the opening before the swarm), `main/events/siege/zion.js` (a dock pad on the
  floor, the wall's breach point)
- Test: `tests/siege.py` part `opening`

**Interfaces:**

- `digger.js`: `makeDigger(THREE, scene, zion, {reduce}) -> {play() -> Promise, update(dt), shake}`: the rumble rising
  (view and lights), dust streaming from the dome (particle sheets), rock and sparks falling, the wall splitting, the
  ball of teeth chewing through spitting rock, tipping free, falling through the catwalks into the pipes at the bottom,
  dust settling; resolves when the hole is open and the swarm can pour from it.

- [ ] **Step 1: Test**: the game starts with the ship on the pad and still; `play()` resolves within 20 s (4 s reduced
      motion); then Sentinels come out of the hole; W or a click lifts off only after the operator's go; frame rate 45 fps
      or better on the Intel GPU during the dust.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** both siege suites. Expected: PASS. Shots of the opening.
- [ ] **Step 5: Commit and push** (`feat(siege): it opens with the ship on the ground and the digger breaking in`).

### Task 19: The siege's UI, plain

**Files:**

- Modify: `main/events/siege/hud.css`, `main/events/siege/game.js` (copy), `main/events/siege/budget.js` (the tip's
  copy), `main/events/siege/play.html` (name "Shreyaan")
- Test: `tests/siege.py` part `ui`

- [ ] **Step 1: Test**: no element in `.sg` has `text-transform: uppercase` or letter spacing over 0.05em; no `kbd`;
      the job reads as the operator's line and the count as "n of 14"; the pause is one sentence.
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Restyle.**
- [ ] **Step 4: Run** both siege suites. Expected: PASS. Shot.
- [ ] **Step 5: Commit and push** (`fix(siege): plain words on the glass`).

### Task 20 (if time allows): The Deus ex Machina prologue

A short scene before chapter 1: the swarm forming a face, asking what you want, your answer, being sent in. Reuses the
mainframe's swarm (`resume/mainframe.js`) if it fits. Its own test part `prologue`; skippable with a click.

### Final

Whole-branch self-review (no subagent tool by Shreyaan's preference), every suite green, the report with before and
after shots, the rulings, and the deferred list.
