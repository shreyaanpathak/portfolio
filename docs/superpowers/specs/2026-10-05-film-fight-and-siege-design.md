# The film fight, the new Smith, and the siege's opening: design

Date: 2026-10-05. For Shreyaan's portfolio (`main/events/fight`, `main/events/siege`, `main/themes/smith/street.js`).

## What was asked

- Smith looks low resolution, and his forehead is too big: use the model from `5192_open3dmodel.zip` instead.
  (Compared side by side in the street; chosen: the zip model, rigged.)
- The fight: like the films, with a whole reimagined combat system. Matrix code effects and lightning. The ground
  sometimes renders glitchy.
- The siege: much bigger Sentinels that physically latch onto the ship and shake it; third person by default; it opens
  with the ship on the ground, the ceiling shaking, dust and debris falling, then the swarm pouring in.
- No all-caps, letter-spaced "AI coded" UI (keycap pills, tracked labels) in the siege and the fight.

Decisions already made with Shreyaan: the zip model, rigged; the original Sketchfab model re-downloaded (done; its
textures are 1024 px at most); the fight's camera is mixed (first person while fighting, third-person shots for the
set pieces); the UI restyle covers the siege and the fight now, the rest of the site is listed for later.

## Part A: the new Smith

**The model.** `Agent_Smith.obj` from the zip: 2,233 vertices, 3,822 triangles, 18 parts (face, head, hair, coat x3,
shirt, tie, arms, hands, legs, shoes, sunglasses, mouth, eyes, earheadset), DDS textures of 32 to 512 px (the face
256 px), standing in a T-pose, no skeleton, no licence file. It already has its own earpiece and tie bar, so the kit
from `likeness.js` is dropped for it; `shapeHead` and `slickHair` are dropped too (they fit the old model).

**Rigging, done once, offline** (`tools/smith_rig.html` driven by `tools/smith_rig.py`, in Chrome, reproducible):
1. Load the zip's OBJ and textures, and the old rigged model (`agent_smith.glb`) for its skeleton.
2. Fit the skeleton to the new body: scale to 1.86 m; raise the old skeleton's arms into the zip's T-pose; move the
   joints (shoulders, elbows, wrists, hips, knees, ankles, neck, head) onto the new body's landmarks, measured from
   its parts (where the hands meet the arms, the shoes meet the legs, and so on).
3. Skin weights: each new vertex takes the weights of the nearest vertex of the old body in the same pose (a 2 cm grid
   search), then the weights are smoothed over the new mesh's neighbours so the joints bend without creases. Head
   parts (face, head, hair, mouth, eyes, sunglasses, earheadset) go wholly to the head bone; the hands keep their
   finger weights.
4. Export the skinned result with three's GLTFExporter (in the page) to `tools/.models-raw/smith_zip.glb`, then pack
   it like the others (WebP, meshopt) into `main/models/smith.glb`.

The textures: the face, head and hair go up to 1024 px offline (Lanczos, then a light unsharp mask), the rest to
512 px. That doesn't add detail, but it's smoother up close than the GPU stretching 256 px.

**In the fight.** `rig.js` loads `smith.glb` (same bone names, so the posing code stays); its material setup is
rewritten for the new parts (matte black suit, white shirt, dark tie, pale skin, black mirrored lenses). The old
`agent_smith.glb` stays only for the Agent Smith world's background agents until they're moved over (later).
**Credits:** `manifest.json` records it under `smith` with its source page on open3dmodel.com and "licence not
stated"; the README credit line says the same. Nothing is claimed that the source doesn't say.

**Sharper image** (the other half of "low resolution"):
- Antialiasing: the post chain renders into a multisampled target (4x) on dedicated GPUs, SMAA on integrated ones.
- The adaptive resolution never goes below 75%; when the frame rate drops, bloom resolution and the colour fringe go
  first.
- The colour fringe and grain stay off his face: they're kept to the frame's edges.

## Part B: the fight's world

**The glitchy ground.** Find the cause by capturing frames and testing each candidate: the road plane lies exactly on
the mirror plane (same height); the mirror is 768 px for a full-screen street; it's re-rendered every other frame,
so it lags when the view shakes; the post chain turns NaN pixels black (dark streaks across the street). Fix at the
cause; the likely fix is a mirror at half the screen's resolution, rendered every frame, the road lifted clear of it,
and the NaN's source fixed rather than masked.

**Lightning.** The street has a bolt every 3 to 8 seconds already; in the fight it becomes part of the storm: branching
bolts in the clouds, flashes that light Smith and the crowd from above, thunder a moment later (its delay from the
flash's distance), and strikes timed to the set pieces (the midair clash, the crater).

**Matrix code** (the film's own touch: many of the raindrops in that fight are lines of code):
- A share of the rain falls as green code streaks, more as the fight goes on.
- Big impacts send a ring of code across the wet street and up the nearest walls.
- In focus (bullet time), the world tints toward code: Smith's outline traced in green glyphs, his next strike's path
  drawn faintly.
- Copies stepping out of the crowd resolve out of falling code.

## Part C: the combat

**The camera.** First person while fighting: your own black sleeves and fists in view, blocking and striking. The set
pieces cut to third-person shots of you (a figure in Neo's long black coat, the rigged businessman model restyled) and
Smith, then cut back.

**Your moves** (mouse and keyboard; touch below):
- Left click: a straight punch where you aim (head or body). Hold and release: a heavy blow that breaks his guard.
  Clicks in rhythm chain into combos (jab, cross, hook, finishing kick).
- Right mouse, held: guard. Your forearms come up where the cursor is; a strike that lands on your guard is blocked.
  Raise the guard within 0.15 s before a strike lands: a parry. Time slows, he's open, and a counter lands
  harder.
- A / D: sidestep. Timed to a strike, he misses and is open.
- Space: focus (bullet time). A meter filled by parries and clean hits; time drops to a quarter, the rain hangs, his
  tells are traced in code.

**His moves**, each with a readable wind-up (which hand, high or low, the rain pushing back from it): jab-cross
combinations, a hook, a crescent kick (the one that broke his glasses on the subway), a body blow, a throat grab you
break by striking his elbow. He blocks your strikes too, and later he feints.

**The beats**, in film order, each playable:
1. The street: third person, you walk down the middle between rows of Smiths in the rain; he waits; lightning.
2. The guns (the subway): you run at each other firing; bullet time; dodge or stop the rounds; it ends with both guns
   empty at each other's heads.
3. The exchange: the core loop above, rounds of his patterns. Each time he goes down, two more step out of the crowd
   and watch.
4. The flurry: a fast chain of his strikes, one cue each; block every one, then the counter.
5. The hooks: both throw a right at once; time yours to his; both are thrown down the street.
6. The air: you leap; the midair clash (aim and time the blow at contact), the shockwave blows the rain out; up into the
   storm, lightning all around, trading blows as you rise.
7. The slow punch: in bullet time, land one blow on his face; the rain ripples out from it.
8. The crater: he drives you down; the street caves in and fills with water; on your back, he asks why you persist; you
   get up, again ("Because I choose to").
9. The end: "Everything that has a beginning has an end." Let him in (the existing button), and the burn.

There's no losing: beaten down, you get up, and the fight goes on (as Neo does). Escape still abandons it.
**Touch:** tap to strike, hold to guard, swipe left or right to sidestep, two-finger tap for focus.
**Reduced motion:** no camera shake, no slow zooms; every beat still plays through.
**Without WebGL:** unchanged (his words, the button, the burn of the page).

## Part D: the siege

- **Bigger Sentinels:** the hunters about 2.5x their size now, the swarm's about 2x, collision and aim assist scaled to
  match.
- **They latch on:** a Sentinel that reaches the ship hits the hull (it no longer passes through), grips it where it hit,
  tentacles wrapped round, and rides it. Up to four at once. Each one shakes the ship (camera and hull, more with
  more of them), cuts sparks and drains the hull. In third person you see them on it; in first person they're on the
  cockpit glass, eye glowing in. They come off when shot, all at once with the EMP, or one at a time with a hard roll
  (double-tap A or D).
- **Third person by default.** V still switches.
- **The opening:** the Neb sits on a dock pad on the floor, engines idling, crew lines on the radio. The ceiling starts
  to shake: a rumble, the view trembling more and more, dust streaming from the dome, rocks and sparks falling to the
  floor, the lights flickering. The roof at the top breaks open (a digger's head pushing through, rock falling) and the
  swarm pours in. You lift off (W, or a click) when the operator says go.
- **The UI:** sentence case, normal letter spacing, no keycap pills. The job is a line from the operator ("Fourteen of
  them and we can get out"), a small count ("3 of 14"), two thin bars for the hull and the EMP, the keys as one plain
  line for the first few seconds, and the pause screen as one short sentence.

## Part E: the fight's UI

Same rules: sentence case, no tracked caps, no pills. The help line and the count are plain; the DRAM's line becomes
"It ends now, <name>." The new moves are taught once, in plain words, the first time each is needed.

## Testing

Each part has Playwright tests in real Chrome (as now), and the existing siege, fight, Last City and worlds tests keep
passing:
- A: the model loads with the skeleton the rig expects; every pose renders without stretched vertices (bone-length
  check); the credit is in the manifest.
- B: no black streak rows on the street over 60 frames of a shaken camera; a lightning flash and its thunder happen;
  code rain is drawn.
- C: block, parry, sidestep, counter and focus each change the fight's state as described; every beat is reached; the
  fight ends in the burn; touch and reduced motion play through.
- D: the opening reaches the swarm; a Sentinel that touches the ship latches (attached, shaking) and the EMP frees it;
  the view starts in third person; the HUD has no uppercase transforms or wide letter spacing.

## Out of scope this round

The fight through the building's interior (needs a new set); the rest of the site's caps labels (listed for later);
moving the Agent Smith world's background agents to the new model.

## Risks

- The zip model's licence is unknown and it may be a game asset; Shreyaan chose it knowing that.
- Fitting the old skeleton to the new body may crease at the shoulders and hips; the bone-length test and pose renders
  catch it, and the weights can be painted per part if needed.
- The combat is the largest piece; it's built so each beat works before the next is added, and the old click-to-strike
  fight stays live until the new one passes its tests.
