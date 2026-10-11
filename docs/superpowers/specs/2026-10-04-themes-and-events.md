# Themes and events: decisions and checklist

Date: 2026-10-04 · Status: approved by the user (answers to 19 questions); source brief: ThemesAndSmithEvent.docx

**Superseded in part (2026-10-05):** the story order, the Smith takeover, the siege, the mainframe, names and the
remaining work are decided in `2026-10-05-remaining-work.md`, which wins where the two differ.

This is the agreed reading of the brief, with every contradiction resolved. It doubles as the final checklist:
every line marked `[ ]` is verified in the browser before the work is called done.

## The theme system

- [ ] Themes are looks for the **main page** (`main/`). One is active at a time; the choice is remembered.
      Exception: The Source (gold) also reaches the résumé.
- [ ] **Default for everyone: Broadcast Depth** (today's Sewers), with a **dirtier blue and less light**.
- [ ] The black-and-blue "silicon" look is not a theme of its own (01 is its evolution). "The Source" means only
      the gold theme.
- [ ] **Nav switcher** lists every theme. Unlocked ones are selectable. Locked ones show their colour and a
      **mysterious** hint.
- [ ] **On unlock**: a themed coordinates pop-up (e.g. "new coordinates received: zion" / "signal traced" /
      "dock clearance granted: zion, gate 3") with **Go there** or **Stay**.
- [ ] State lives in this browser (`themes.v1`); the terminal's `reset` clears it.

| Theme (name chosen) | Brief's name               | Colour      | Unlocked by                                        |
| ------------------- | -------------------------- | ----------- | -------------------------------------------------- |
| Broadcast Depth     | Sewers                     | dirty blue  | default                                            |
| The Fields          | Human Farm / Compute Farms | red         | breaking out of the pod after the first red pill   |
| Last City           | Zion                       | amber       | killing a Sentinel                                 |
| Room 303            | Source Code                | green       | opening a crack                                    |
| The White Room      | Architect                  | white       | following the white rabbit                         |
| Mobil Ave           | Mobil Avenue / 404 (Limbo) | mint        | visiting any 404 page                              |
| 01                  | Machine City               | violet      | surviving the siege of the Last City               |
| The Source          | Seraph's Angel (Mainframe) | gold        | connecting to the mainframe and defeating Smith    |
| Agent Smith         | Smith theme                | black-green | typing root (it becomes active when he takes over) |

Each theme is the brief's **deeper version**: palette, light, texture, type, ambient motion, **every component
redrawn** as listed in its section of the brief, and the Matrix effects re-skinned as listed there.

- [ ] **Sentinels** (owner, later on 2026-10-04): they appear only in Broadcast Depth, The Fields and Last City, and only
      when one hunts you (no Sentinels as scenery: no eyes in the sewers' drains, no swarm over 01 or The Source). The
      first of a visit comes on the usual pace; after it they come far less often (about 30 s apart at the bottom of the
      page, 80 s at the top), except in The Fields, where they keep coming (`SKIN.huntOften`). The siege keeps its own.
- [ ] **The Fields**: red is the main colour, with a unique identity; the look follows the owner's reference still (the
      pod tower up close: pods glowing ember red from inside, black cable masses, cold blue-grey mist behind).

## Events

### The pod (The Fields)

- [ ] First red pill, cinematic watched: instead of the code grid, the screen is a red membrane lit from the
      middle. A prompt says to click. Each click punches it (it dents and ripples). After 5 punches it tears and red
      liquid drains down the screen. The Fields unlocks.
- [ ] Skipped the cinematic: no pod. Watching the intro later still earns it.
- [ ] Every later load of the main page plays the green code-grid reveal (not only after the red pill).

### The siege of the Last City → 01

- [ ] Prerequisites: The White Room found, Smith released (root typed), Last City unlocked.
- [ ] Trigger: while in the Last City theme with all three, an alarm sounds after a few seconds and it begins.
- [ ] You're suddenly inside the Nebuchadnezzar: a fully 3D, textured, high-detail interior built in three.js
      from the reference (cable masses, CRT banks, chairs, grated floor, fluorescent tubes). Not low-poly.
- [ ] Too many Sentinels: an accessible shooting section, waves of Sentinels that take 3 hits each here, plus a
      chargeable ship-wide EMP.
- [ ] The escape: **physical buttons and switches on the interior model** you press (no nav-console UI) to set
      the Machine City as the destination, quickly, while they attack.
- [ ] Success: you break through the storm into the Machine City and 01 unlocks. Killed: matrix rain, back in
      the Last City to try again.
- [ ] More cool things in the event (the brief asks for them): hull breach alarms, lights cutting out, the
      operator's voice lines, the ship's EMP charge-up.
- [ ] In 01, a hint tells you to go to the résumé to connect to the mainframe.

### Smith (Agent Smith → The Source)

- [ ] **Act 1, contact**: `root` → warning → `are you sure? [y/N]` → y → monitor quiet → `Hello, <name>.` → the
      green turns sickly → sunglasses reflect in the glass → "You shouldn't have done that…" → screen shuts off →
      back to the main page. The Agent Smith theme becomes active.
- [ ] **Act 2, the spread**: the >_ button turns black with an earpiece coil. Black pulses edged in green run
      down the bus; each chip reached is overwritten (sunglasses in the die, label SMITH). About one chip every
      45 to 60 s idle; scrolling into infected sections speeds it ("you're helping me" in the latency panel).
- [ ] **Act 3, copies**: infected sections come back as Smith (table below). Suits line the margins, one more per
      section taken. Thin rain behind everything.
- [ ] **Act 4, you**: the Architect's monitors show Smith; your name is crossed out to Smith; the terminal prompt
      is `smith@matrix:~$`, `whoami` answers "Smith. Obviously.", `help` lists only `smith`. Hint: "there is one
      program I cannot read. gold. go and look at it while you still can."
- [ ] **Act 5, the last light**: everything black and Smith except the résumé links, which stay gold.
- [ ] Look while infected: blue drains section by section to black, white, dark regimented green and gold. The
      copy-wave (glossy black liquid with green code inside) on every infection. Rain light at first, heavy by
      Act 5, with lightning. Colder type. Earpiece coil on the cursor, sunglasses reflections on glass, page title
      and favicon "Smith · Smith". **All text replaced with Smith.**
- [ ] Components copied: bus (black pulses), chips (SMITH + sunglasses), scroll packet (a suited figure that
      turns to you when you stop), DRAM (SMITH, then SMITH SMITH SMITH; refresh restores him), latency (p50 me …
      max me; heartbeat flatlines), SIMD (all lanes SMITH; vpaddq adds him to himself), projects (rain-soaked
      silhouettes; "This was always mine."), cistern (every skill is smith; chain of him), WAL (every record
      Smith · Smith, today), DiskANN (every node Smith; found in one hop), FAQ/KV (every answer Smith; never
      evicted), phone (rings and won't stop; "No one is coming, <name>.").
- [ ] Matrix effects hijacked: rabbit in a suit ("not this time"), cracks leak black ooze (one leaks gold in
      Act 5), swaps always slide in a Smith copy, wrong-place strip is his face, the Penrose loop fills with suits,
      the red-pill grid resolves into Smith faces.
- [ ] **Act 6, the mainframe (résumé)**, available once 01 is reached: ooze pressed against the gold card; click
      the gold name, the card splits and shows a gold port; press and hold about 4 s while black drops fall and
      letting go drains it; type your anomaly tag spelled out by the gold flicker; the Deus Ex Machina (gold and
      blue particles) asks "what do you want?" peace / nothing / remove him; remove him → "we cannot reach him.
      you can. go back. let him take you." → go back. Before 01: the port says the machines are out of reach.
- [ ] **Act 7, the surge (main page)**: DRAM spells IT ENDS NOW, <name>; one button, Let him in; the copy-wave
      covers everything, cursor included; black; gold light cracks out where the cursor was, runs up the bus chip
      by chip, each copy-wave plays backwards in gold; the suits burst into light; rain stops; colour returns.
      Afterwards: a permanent thin gold trace on the bus, `whoami` reports access: fault, follower, root. found 3
      of 3., the terminal prints "it is done". The Source unlocks and is applied at once; Smith copies burn away to
      dust revealing gold components.
- [ ] Persistence: the infection survives reloads and pauses while you're away. No `unplug` escape: the gold
      résumé can't be corrupted, and he must be let in willingly.

## Content

- [ ] LinkedIn: https://www.linkedin.com/in/shreyaanpathak/ everywhere.
- [ ] Projects: research leads; each research bullet point is its own project (from the LinkedIn profile).
- [ ] "Right now": in-memory Bε-trees for better caching.
