# The film fight, the new Smith, and the siege's opening: design

Date: 2026-10-05 (revised the same day). For Shreyaan's portfolio (`main/events/fight`, `main/events/siege`,
`main/themes/smith/street.js`).

## What was asked

- Smith looks low resolution and his forehead is too big: use the model from `5192_open3dmodel.zip`. (Compared side by
  side in the street; chosen: the zip model, rigged.)
- The fight: like the film's last fight, which is very elaborate; more detailed and longer; real control over it, fancy
  martial-arts moves, flying, "a bunch of crazy shit". Lightning. Matrix code effects. The rain puddles look weird: do
  them the correct way. The ground sometimes renders glitchy.
- Only the fight between the visitor and Smith (no Architect, Oracle, Morpheus); the Deus ex Machina only if it fits.
- Keep how Smith's clones are destroyed now (the burn, `burn.js`).
- Never "Neo" (or "Mr. Anderson"): the hero is the visitor, addressed by the name they gave.
- It should be possible to lose; then you try again.
- The siege: much bigger Sentinels that physically latch onto the ship and shake it; third person by default; it opens
  with the ship on the ground, the ceiling shaking, dust and debris, then the swarm pouring in.
- No all-caps, letter-spaced "AI coded" UI (tracked labels, keycap pills) in the siege and the fight.

Decided with Shreyaan: the zip model, rigged; the Sketchfab original re-downloaded (its textures are 1024 px at most);
the Motifect martial-arts pack downloaded for motion; the camera is mixed: first person while you fight, third-person
shots for the set pieces and the big finishers; the UI restyle covers the siege and the fight now.

## The film's fight, as the script has it (the order the chapters follow)

1. A green-black sky, lightning everywhere. You walk down the middle of a rain-soaked street lined with Smiths, more of
   them as silhouettes in the towers' windows; a flash lights a group of them, all smiling. One steps into the street
   and you stand face to face. He welcomes you back. You open your coat and settle into a stance.
2. The first exchange: a squall of blows, lightning strobing, water exploding off every one. Neither gains ground until
   both see the same opening: two punches land at once and throw you both back. You flip and land; he smashes down,
   the concrete buckling under him.
3. He crouches and fires himself up through the rain; you leap to meet him. The collision high above the street throws
   out a sphere that clears the rain like a globe of glass until it breaks on the buildings.
4. In the air, punching and kicking; he's overwhelmingly strong. A blow snaps your head back; he grabs you, spins like a
   hammer thrower and hurls you into the side of a building, the facade shattering after the impact like thunder.
5. Inside: he barrels in and drives you through walls of concrete, brick and steel. He taunts you as you get up. You
   beckon him on. Another fury, ending with you unloading a barrage of kicks into bullet time and a last kick that blasts
   him out of the building into the rain.
6. He stops himself in the air and looks back at the hole, where you stand lit by lightning. He comes back at you; you
   dive into the open air; the second collision is stronger: windows shatter, lamp posts are ripped out of the concrete.
7. In the air again, rising above the towers into the lightning. His blows stun you; you slip down, twisting; above you
   twin bolts strike behind him; with the thunder he dives, tackles you and drives you down like a comet past the
   mirrored towers while you fight to get free.
8. The impact craters the street; buildings buckle; then only the rain. The Smiths line the crater's edge. Broken pipes,
   sparking cables. You come to. He stands over you and asks why you keep getting up. You rise: because you choose to.
9. He hurls himself at you; you take it, catch him off balance, and fire back until he can't defend; a punch loaded like
   a cannonball, in bullet time, shatters the rain on its way and lands, knocking his face loose; you gather a ball of
   energy and slam him into the crater's wall, burying him.
10. The ground rumbles; the wall explodes and he bursts out, hanging in the air, raging that this is his world. He
    batters you, every blow with a bolt of lightning, lifts you by the throat and punches you away down the street.
11. He's about to finish it and freezes: he's seen this. Everything that has a beginning has an end. You let him in,
    and the burn takes every Smith (as now).

(Shown in the game: short lines only, adapted to the visitor's name; no long speeches.)

## Part A: the characters

**One skeleton for both.** The old model's skeleton (`agent_smith.glb`: `pelvis`, `spine_01..03`, `neck_01`, `head`,
`clavicle_l`, `upperarm_l`, `lowerarm_l`, `hand_l`, fingers, `thigh_l`, `calf_l`, `foot_l`, `ball_l`, and the right side),
so every move plays on Smith and on you.

**Rigging, once, offline** (`tools/rig_onto.html` + `tools/rig_onto.py`, in Chrome, reproducible):

1. Load the new mesh and the old rigged model (for its skeleton and weights).
2. Pose the old skeleton into the new mesh's pose (the zip model stands in a T-pose), scale it to the mesh, and move the
   joints onto the mesh's landmarks (wrists where the hands meet the sleeves, ankles where the shoes meet the trousers,
   knees and elbows halfway, the neck and head from the collar and the skull).
3. Each new vertex takes the weights of the nearest vertex of the old body in that pose (a 2 cm grid search), smoothed
   over its neighbours; head parts wholly to the head bone.
4. Export the skinned result (three's GLTFExporter, in the page), then pack it (WebP, meshopt) into `main/models/`.

**Smith** (`main/models/smith.glb`): the zip's `Agent_Smith.obj` (3,822 triangles, its own earpiece and tie bar). Its
textures go to 1024 px offline (Lanczos, a light unsharp mask) for the face, head and hair, 512 px for the rest. His
sunglasses are their own part, so a kick can knock them off. Credited in `manifest.json` and the README as "Matrix Agent
Smith, from open3dmodel.com; author and licence not stated".

**You** (`main/models/you.glb`): the rigged businessman (CC BY, already credited) on the same skeleton, dressed black
(shirt, suit), a long black coat added (skinned panels that swing and flare when you spin or fly), no sunglasses.

**Sharper image:** a multisampled post target (4x) on dedicated GPUs, SMAA on integrated ones; the adaptive resolution
never below 75% (bloom resolution and the colour fringe go first); the colour fringe kept to the frame's edges.

## Part B: the moves

**Motion capture** from the Motifect pack (free for use in games; the raw files are never committed or published, only
the moves baked onto our skeleton): retargeted offline (`tools/moves.html` + `tools/moves.py`, three's BVHLoader and
SkeletonUtils.retargetClip, a name map from the pack's `Hips/Spine1/.../LeftShin/LeftFoot` to ours), each trimmed to the
move, its root travel split off as a separate curve the game applies, and exported as `main/models/moves.glb`
(animations only). Used: the taekwondo kicks (front high, side, back, roundhouse high, axe, spinning heel, jump front,
jump spinning), Muay Thai (body kick, roundhouse, teep, knee, elbow, combination, guard), judo (ankle sweep, hip throw),
wrestling (takedowns, slam).

**Made by hand** (`moves.js`, keyed poses solved by the existing IK in `rig.js` and baked to clips): jab, cross, hooks,
uppercut, palm strike, the cannonball punch (wind-up, release), blocks high and low, parry slaps, hit reactions (head
snaps three ways, doubling over, spinning away), stagger, knockdown and getting up, the back flip landing, the beckon,
the energy ball (gathering, slamming), the throat lift, the hammer throw, flight (rising, flying, diving, the comet),
the stance and moving in it.

Each move carries what the fight needs: its clip, length, hit windows (which limb, reach, high/mid/low, force, launch),
when the next move can follow, how far it travels, and its tell (the part of it the other can read).

## Part C: the fight's world

**The road and its puddles, done properly** (Lagarde's method, as games do it): one road surface, not a see-through road
over a mirror (that pair sits at the same height, which is the glitch).

- Wet asphalt everywhere: darker (albedo down to about 40%), much glossier (roughness about a third), its bumps
  flattened, reflecting the night's environment.
- Standing water where the road dips (a puddle map): a separate water layer (water's reflectance, 0.02 at normal
  incidence, Fresnel rising to the grazing angle; roughness near zero; a flat normal) that reflects the street in a
  planar reflection rendered at half the screen's resolution every frame, bent by the ripples. A drenched margin at the
  edges.
- Ripples: an animated ripple normal map (rings of many sizes in four layers at offset phases, as dense as the rain),
  only in the water; splashes stay.
- The NaN pixels are fixed at their source, so the post chain no longer blacks them out.

**The storm** (the script's sky): branching bolts in the clouds and down to the towers, sheet flashes lighting the
clouds from inside, every flash lighting the street, the Smiths and the reflection in his glasses; the thunder a moment
later (its delay from the bolt's distance) as a rumble through the view (the site has no sound yet). Constant flicker,
and bolts timed to the chapters (the strobe in the squall, the twin bolts behind him in the sky, one per blow in the
battering).

**Matrix code:** a share of the rain falls as green code (the film's own detail), more as the fight goes on; big
impacts throw a ring of code across the wet street and up the walls; bullet time tints the world toward code and traces
his outline and his next strike in glyphs; new copies resolve out of falling code.

**The Smiths watching:** rows of them along both pavements and silhouettes in the lit windows, instanced (one baked
standing pose, many copies), turning to watch.

**The sets:** the street (as now, longer); the building (a dark office floor: concrete pillars, brick and plaster walls
that break into pieces, steel beams, the hole you came in through); the sky (cloud layers above the towers, the city's
lights below); the crater (the road torn open, broken pipes, sparking cables, water pouring in, the rim lined with
Smiths).

## Part D: the combat

**The camera.** First person: your body is there (head hidden), so you see your fists, your forearms when you block,
your feet when you kick high, the coat when you spin; flips and flight carry the view with them, softened. Third-person
shots cut in for the set pieces and replay a big finisher in slow motion for a moment, then cut back.

**Your controls** (taught one at a time, in plain words, the first time each is needed):

- Mouse: look; you stay softly locked on him (Tab frees the view). WASD: move, circling him.
- Left click: punches, chaining in rhythm (jab, cross, hook, uppercut). Hold and release: a heavy, guard-breaking blow.
- Right click: kicks, chaining (front kick, roundhouse, spinning heel kick). With W: a jump kick; with S: a sweep;
  with A or D: a side or back kick.
- Shift held: guard; tapped within 0.15 s of his blow landing: a parry (time slows, he's open, your counter lands
  double).
- Q / E: dodge left / right; within 0.2 s of his blow: a perfect dodge (slow motion, counter window).
- F: grab or throw when he's close (hip throw, sweep, slam).
- Space: jump; hold in the air: fly. In flight W goes where you look, Space up, C down, Shift a burst.
- R: bullet time, from a meter filled by parries, perfect dodges and clean hits; time drops to a quarter for him and
  half for you.
- Specials, when the chapter gives them: the kick barrage (R then right click held), the cannonball punch (left click
  held in bullet time), the energy ball (both buttons held, then released).
- Touch: tap punch, two-finger tap kick, hold guard, swipe dodge, a jump/fly button, a bullet-time button.

**His side:** every move has a readable tell (which hand or foot, high or low, the rain pushing back from it); he chains
combinations, blocks your strikes more as the fight goes on, counters your misses, grabs and throws, feints later, and in
the air dashes and dives. Hits have weight: hit-stop, the view knocked, water bursting off the suit, a ring through the
rain, the glass cracking when he lands on you.

**You can lose.** Your health runs out in a chapter where you're fighting him for real, and you go down for good: the
street (or the building, or the sky) goes still, a plain line says so, and one button tries again from the start of
that chapter (each chapter is a checkpoint; what came before isn't replayed). The knockdowns the script asks for
(the hammer throw, the comet, the crater, the throat) are scripted, not losses, and you get up from those as the
story says. Each chapter has its goal (knock him down, land the finisher, break free) and ends with its set piece.
Escape still abandons the fight (it waits for you next time). **Reduced motion:** no shake, no flips of the view, no slow zooms; every chapter still plays through. **Without WebGL:**
his words, the button and the burn of the page, as now.

**The Deus ex Machina** (if time allows, last): a short prologue, its face of swarming machines asking what you want,
before you're sent in.

## Part E: the siege

- **Bigger Sentinels:** the hunters about 2.5x, the swarm about 2x, collision and aim assist to match.
- **They latch on:** a Sentinel that reaches the ship hits the hull (never passes through), grips where it hit,
  tentacles round it, and rides it; up to four at once. Each shakes the ship (camera and hull, more with more of them),
  cuts sparks and drains the hull. In first person they're on the cockpit glass, eye glowing in. Off when shot, all at
  once with the EMP, or one at a time with a hard roll (double-tap A or D).
- **Third person by default.** V still switches.
- **The opening** (the script's own): the ship sits on a dock pad, engines idling, crew on the radio. The city starts to
  shake: a rumble, the view trembling more, dust streaming from the dome, rock and sparks falling, lights flickering.
  The wall splits and a ball of metal teeth chews through it, spitting rock; it tips free and falls, smashing through
  catwalks into the pipes at the bottom; dust hangs over everything; then the Sentinels pour out of the hole. You lift
  off (W, or a click) when the operator says go.
- **The UI:** sentence case, normal spacing, no keycap pills: the job as the operator's line, a small count ("3 of 14"),
  two thin bars, the keys as one plain line for the first seconds, the pause as one sentence.

## Part F: the fight's UI

Same rules. The DRAM's line becomes "It ends now, <name>." Subtitles for both of you, short.

## Testing

Playwright in real Chrome, as now; the existing siege, Last City and worlds tests keep passing, and the fight's are
rewritten for the new fight.

- A: both models load with the skeleton the moves expect; every move plays on both without a stretched bone (a
  bone-length check over every frame) or a NaN; the credits are in the manifest.
- B: every clip in `moves.glb` resolves on both; root travel is applied once.
- C: no black streak rows on the road over 60 frames of a shaken camera; puddles reflect (bright pixels mirrored under a
  lamp); a bolt and its thunder happen; code rain is drawn.
- D: block, parry, dodge, perfect dodge, combos, throws, flight and bullet time each change the fight's state as
  described (driven by synthetic input); every chapter is reached and its goal can be met; losing a chapter offers to try again and restarts it; the fight ends in the burn;
  touch and reduced motion play through.
- E: the opening reaches the swarm; a Sentinel touching the ship latches (attached, shaking) and the EMP frees it; the
  view starts in third person; the HUD has no uppercase transforms or wide letter spacing.
- Frame rate: 45 fps or better on the Intel Iris Xe at the default load, logged for the RTX.

## Out of scope this round

The rest of the site's caps labels (listed for later); the Agent Smith world's background agents moving to the new
model; sound.

## Risks

- The zip model's licence is unknown and it may be a game asset; Shreyaan chose it knowing that.
- The pack's motions were generated by AI: some clips may need trimming or replacing with hand-made ones.
- Fitting one skeleton to two bodies may crease at shoulders and hips; the bone-length test and pose renders catch it.
- Scale: this is the largest piece of work on the site. It's built in order and pushed piece by piece; the current fight
  stays the live one until the new one passes its tests (the new one runs behind `?fight=film` until then).
