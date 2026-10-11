# The remaining work: decisions (2026-10-05)

Status: agreed with Shrey in conversation on 2026-10-05, for review before hand-off. Where this differs from
`2026-10-04-themes-and-events.md`, this document wins (that one is updated to point here). Work is done in the order
of the groups below; each group is built, tested in Chrome at 1440 x 900 and 375 x 812, and pushed before the next.
Standing rules: no em or en dashes; modular files; the live page never broken (new code behind a flag, switch last);
film-faithful looks.

## Names and the map

- "01" is shown as **01 Machine City** everywhere (chart, copy, terminal).
- **Agent Smith** is Smith's own world: green, heavy rain and lightning, Matrix code reading SMITH everywhere (the
  reference: the final fight in the rain). Look at my discretion (creative liberty). It is the one infected world;
  after he is beaten it stays on the map as the only place his remains are left.
- The name is **Shreyaan Pathak** everywhere (title, nav, hero, meta, terminal, résumé); the email is unchanged.

## The story, end to end

1. Intro, red pill. Watched the cinematic: the pod, wake in The Fields. Skipped it: wake in the tunnels (later the
   blue/skip path will wake in the simulation instead; not part of this work).
2. Side worlds as now: a crack → Room 303 and the terminal; the white rabbit → The White Room; any address that
   doesn't exist → Mobil Ave (the 404; visitors find it by typing a URL that doesn't exist, no link to it).
3. **Last City** unlocks by bringing down a Sentinel. In the tunnels a Sentinel only scans and leaves, but it can be
   shot while it scans (it never attacks; it falls to the usual hits).
4. Typing **root** in the terminal (Act 1 as now) returns you to the **tunnels**, where you watch the page being
   corrupted, section after section, until about 80% of it is his. Then the navigation chart's transmission comes:
   urgent, help needed at the Last City.
5. **The takeover:** every world is infected except Mobil Ave, Last City and 01 Machine City. It spreads slowly and
   ramps up (the existing Acts 2 to 5 pacing: copies, suits, rain heavier over time), persists across reloads, and
   stays until he is beaten. You can still travel.
6. **The siege** (in Last City, after root): alarms, then the 3D game below. Lost: Matrix rain, back in Last City,
   and the alarm sounds again on the next visit. Won: **01 Machine City unlocks**; there the résumé button glows
   yellow and a hint says to go there.
7. **The mainframe** (the résumé, Act 6). The résumé is fully gold and glowing brightly throughout the takeover; Smith's
   ooze presses at its edges. Click the gold name, the card splits to a gold port, hold about 4 s while black drops
   fall (letting go drains it), type the anomaly tag spelled by the gold flicker (as specified before). Then the
   Deus Ex Machina: a face of thousands of gold and blue particles (real 3D particles with bloom, after the Machine
   City references; not low-poly) asks "what do you want?". There is one answer: **hire me**. The face leans in and
   reads you: each line of the résumé lifts off the page as streams of glowing glyphs and pours into its eyes; the
   particles rush into a gold beam and the port lights: connected. "…accepted. we cannot reach him. you can. go
   back. let him take you." → "go back" takes you to the **Agent Smith world** for Act 7.
8. **The fight and the surge** (Act 7, in the Agent Smith world: the rain and lightning of the final fight).
   Because you connected to the mainframe, the machines can reach him through you.
   - **It is 3D** (three.js, full screen over the page): realistic and high quality, real PBR textures (wet asphalt,
     puddles reflecting the lightning, a suited Smith with sunglasses, heavy rain streaks, lightning that lights the
     scene, mist); not low-poly. Desktop gets the full scene; phones get the same scene at lower detail.
   - **The fight:** Smith stands in the rain. Click him to strike: each hit staggers him (rain spray, a shockwave
     ripple); between your clicks he hits back (the screen shakes, the glass cracks). Each time he goes down, two more
     copies step out of the rain. After about ten hits there are Smiths everywhere, closing in.
   - **The choice:** the DRAM spells IT ENDS NOW, Shreyaan; one button, **Let him in**.
   - **He takes you:** his copy-wave covers everything, cursor included; black.
   - **Everything burns:** gold light cracks out where the cursor was; every Smith ignites from the inside and burns
     away like paper, embers and ash rising through the rain; the rain turns to gold sparks, then stops; the Smith skin
     burns off every component, revealing gold. Smith beaten: the infection is cured everywhere, **The Source** unlocks
     and is applied, the Agent Smith world stays with his remains.

## Group 1: quick fixes

- Remove the footer's "© 2026 Shrey Pathak" entirely (the footer element goes; nothing replaces it).
- Shrey → Shreyaan everywhere (see Names).
- Bug: the active theme bleeds into the intro (the wake-up and the scenes after). The intro always shows its own
  look, whatever world is current.
- Packets arriving at a component: the component lights up on every packet, the first included, and only the
  component: its box if it has one, otherwise its heading. Never the panel around it, the bus, or a neighbour.
- Remove the Matrix's one-effect-at-a-time rule: effects schedule independently.
- Résumé in the nav (all worlds); during the takeover it glows gold.
- The Navigate button shows the current world's icon (the chart's mark) instead of the colour square.

## Group 2: Mobil Ave polish

- The trolley's wheels are hidden below the track: its bottom looks like it slides along the ground at the platform
  edge. Nothing else about the trolley changes.
- A bench on the platform behind the train, and more detail on the walls (in the original station's spirit: signs,
  fittings, grime, a clock, a map case).
- A cork board behind each section's components, for readability. Order, back to front: wall, cork board, trolley,
  content. (So the trolley passes between the cork and the text.)
- The 404 matches the tiled Mobil Ave look.
- Finish the outstanding full test run and the review of the Mobil Ave rebuild.

## Group 3: main page features

- DRAM: Shreyaan's photo (to be uploaded) drawn in the DRAM's lit cells, dithered, replacing the name; until the
  photo arrives it reads SHREYAAN / PATHAK on two lines.
- DRAM: cells the visitor paints light only faintly and fade back to the default picture within a few seconds.
- Sentinel hints: in The Fields the "get out, get to the tunnels" transmission comes when the first Sentinel
  appears (not right after the pod). "Click it to shoot it" appears on every Sentinel, in any world, until the
  visitor has shot one once.

## Group 4: the Architect's room

- The room the white rabbit leads to, dressed in The White Room look. Two doors:
  - one returns to The White Room's main page;
  - the other goes to a black screen: "There is no portfolio." (the spoon boy, themed), then a portal of falling
    Matrix code with "Free your mind"; clicking it opens https://tilakpatell.com in a new tab.

## Group 5: entrance transitions

Every load of a world plays that world's entrance (it replaces the green code reveal). Leaving a world is a short
fade, then the destination's entrance.

| World                     | Entrance                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------- |
| The White Room            | blinding white light that slowly fades until the room is seen                         |
| Mobil Ave                 | a large subway train sweeps across the whole screen, very fast                        |
| Broadcast Depth (tunnels) | total darkness; the hovercraft's searchlight sweeps and the page is found in its beam |
| The Fields                | black, then the pod towers light row by row in red until the page is lit              |
| Last City                 | the dock gate's halves part and amber light pours through                             |
| Room 303                  | the corridor resolves out of falling green code                                       |
| 01 Machine City           | breaking through the storm clouds with lightning                                      |
| The Source                | a gold door opens and light spills across the page                                    |
| Agent Smith               | rain and darkness; a lightning flash reveals the page                                 |

## Group 6: worlds

- **01 Machine City**: more detailed and dramatic, to The Fields' level, after the references (the platform among
  cable masses looking out over the spire city under a lightning sky; the Deus Ex Machina's chamber of blue light).
- **Agent Smith**: the full look (see Names), plus how infected worlds look: each infected section in his look.

## Group 7: events

- The Smith takeover rework (story steps 4, 5, 8): spread to all worlds but Mobil Ave, Last City and 01 Machine
  City; slow ramp; root returns to the tunnels at ~80% corruption, then the transmission; cure on victory.
- **The siege, rebuilt** (desktop only; phones get a short message and skip it): a full first-person 3D game. You are
  inside the Nebuchadnezzar, piloting through a 3D Zion dock after the references: the great dome with the beam of
  light at its top, the radial platforms and walkways, the towers, the hoverships with their glowing rings, steam,
  lights, scale. Sentinels pour in through the hole in the top of the dome and come at you; you shoot them (they are
  weaker here); you escape by flying out through that hole. Highly detailed, high-quality textures, not low-poly.
- The mainframe (story step 7) and the surge (step 8); the unlock order above.
- **The fight, from the film** (added 2026-10-05 at Shreyaan's request: "epic, with guns and crazy martial arts
  moves", researched from the final fight in Revolutions and the Reloaded fights). The beats, in order:
  1. The crowd: Smiths line both pavements in the downpour, watching; he waits in the middle of the street and
     walks to you ("Welcome back. We missed you.").
  2. The duel: click him to strike; he hits back between your blows; catch his windup and you're faster.
  3. The flurry: strike and block too fast to follow, water bursting off every impact.
  4. The simultaneous right hooks: a hit-stop on the face punch, both thrown back down the street, his heels
     gouging the asphalt; he goes down and two of the crowd step out.
  5. The guns (Reloaded's lobby and bullet time): they draw and fire, time all but stops, the rounds crawl at you
     through the hanging rain with rippling wakes; click to stop them in the air (or bend back under them).
  6. The words: "Why, <name>? Why do you persist?" "Because I choose to."
  7. The air: both leap; the midair clash stops time again, its shockwave blows the rain back and the windows in.
  8. The crater: you fall into the road and lie in the crater while the Smiths gather at its rim.
  9. The Burly Brawl: Smiths everywhere closing in; one tears up a sign pole and swings it.
  10. The end: they surround you; the DRAM; Let him in; the burn.

## Group 8: sound effects list

A document listing every sound the site would use (what it is, where it plays, what to search for online). No audio
is wired until the files are found.

## Assets

Allowed: CC0 textures and HDRIs from Poly Haven and ambientCG, downloaded directly; models drawn or generated here.
Sketchfab needs a signed-in account, which Claude can't use. Every model is first built here to a high standard (not
low-poly: real silhouettes, bevels, detail, PBR materials), and a list of Sketchfab candidates (links, licences, what
each would replace) is left in `docs/assets-to-download.md` for Shreyaan to download; they are swapped in only where
they're better. Every non-CC0 asset is credited in the README and the terminal's `credits`.

## Not in this work

The simulation (blue pill) page; audio files; the real résumé file (to be sent); phones for the siege.
