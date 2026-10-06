# The siege and the fight, second pass (2026-10-05, evening)

Shreyaan's notes after playing them, approved as proposed with additions. Executed inline; each task tested in Chrome
(the RTX 3050 Ti forced for speed checks, the Intel Iris Xe for the floor), pushed when green.

## Tasks

1. **The Nebuchadnezzar, from outside** (`main/models/neb.glb`, `main/events/siege/neb.js`). The Thingiverse model
   Shreyaan sent ("Matrix Nebuchadnezzar" by 863jsarts, CC BY), converted from STL: welded, simplified to ~200k
   triangles, creased normals, meshopt. It has no UVs: worn, riveted PBR steel by triplanar mapping (ambientCG), the
   hover pads' rings glowing cyan (placed by hand on the model), red running lights. Credited.
2. **The Neb from inside** (`main/events/siege/cockpit.js`), after the film, replacing the generic sci-fi cockpit:
   worn riveted steel, pipe and cable bundles, green CRTs showing live radar and code, narrow viewports, two seats.
3. **Controls and HUD** (`pilot.js`, `game.js`, `hud.css`): the pointer is locked and aims (the ship turns to follow),
   gentle aim assist; left click fires; right click or Space for the EMP; W / S speed; A / D strafe; V switches first
   and third person (a chase camera behind the Neb); Esc leaves. A short tutorial, then a decluttered HUD: hull, EMP,
   and one objective line: "Destroy the Sentinels 3 / 14", then "Exit open: fly up through the opening" with a beacon.
4. **Sentinels**: in first person they only come at you from the front (they swing round into view before they lunge).
   Counts follow the machine: a GPU tier from the renderer string and a live frame-rate check set how many hunt you
   (about 24 on a dedicated GPU, 10 on integrated) and how big the swarm is (hundreds of cheap instanced Sentinels
   pouring through the opening and circling the dome).
5. **Zion** (`zion.js`): a smaller dome (radius 200 to 125) so it reads busy; better textures at the right scale; real
   structure on the walls (pipe bundles, girder lattices between the tiers, catwalk supports, cranes, hanging cables,
   grouped lit windows); more ships and traffic.
6. **The GPU**: every renderer asks for the high-performance GPU (the browser decides); on integrated graphics running
   slowly, a one-line tip says how to give Chrome the faster GPU (Windows Graphics settings or
   chrome://flags/#force-high-performance-gpu).
7. **The fight's rain** (`themes/smith/street.js`): soft motion-blurred streaks lit by the lamps instead of 16,000 hard
   one-pixel lines, far fewer, kept out of the puddle reflection, with splashes. 60 fps on the Intel GPU.
8. **Agent Smith's likeness** (`events/fight/rig.js`): no better model exists to download, so the current one is
   restyled toward Hugo Weaving: near-black hair combed back flat (the hair mesh reshaped), paler skin, a slightly
   longer face and jaw, a matte black suit, the earpiece coil into his collar, a tie clip. Before and after shown.

## Tests

`tests/siege.py` grows: pointer lock aims and fires, V switches the camera, first-person attackers are in front, the
objective line counts and then points to the exit, the Sentinel count follows the frame rate; `tests/fight.py` keeps
passing with a frame-rate floor; `tests/worlds.py` and `tests/lastcity_siege.py` stay green.
