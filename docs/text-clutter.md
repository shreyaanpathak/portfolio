# On-screen text clutter: the list

Every piece of text on the site that adds visual clutter, found by going through every world at 1440 by 900 (and the
Tunnels, the White Room and Mobil Ave at phone width), every section and its open states (the chart, an open answer,
the phone picked up, a search), and the intro, terminal, résumé, simulation and 404 pages. Nothing has been removed:
this is the list to decide from. Each row says where the text is, the file that writes it, why it's clutter, and a
suggestion (remove, shorten, or keep).

## Top 10 (what would cut the most)

1. **The hero's latency panel**, in every world: the gauges, "this tab", "requests p95 … ms" (one run showed 5914 ms,
   which reads as "this site is slow"), "600 frames", and Mobil Ave's arrivals board.
2. **The DRAM bank, down to the picture**: drop the four footer readouts, the hex row addresses, "REF row 0x…" and the
   status words; add one hint, "Move the cursor over the name to write to it."
3. **Writing's "Memory hierarchy, this query" panel and its three metric tiles**, the "research · 0.15" over each hit
   and the "read 1" badges on the nodes.
4. **The FAQ's cache**: the 24 "#00 free" ids, the pool header, the three counters, the decode badges and the "block
   table" under the answers.
5. **The location stamps each world adds**: Depth's "Sector 0N", "LOCKER", "RX-0N"; the Fields' "TOWER 07 · RING";
   01's "TOWER 0N"; the Last City's four kinds of "BAY" label and "Q-0N"; Mobil Ave's eight plaques and its strip; the
   White Room's "BAY 01"; and the hex scroll packet ("DECK · 0x00000") and the 7 px chip sub labels.
6. **The write-ahead log's repeated labels**: "LSN 000N" and "fsync ok" six times, each world's version of them
   ("sealed", "departed", "burned in", "grounded", "logged"), "CHECKPOINT", "Replay the log", and Mobil Ave showing the
   years as clock times.
7. **The cistern's and SIMD's labels**: "surface: your lookup starts here", the level sub lines, the cage counters,
   "empty", bucket ids and ∅, the path chips; the hex row, bit ranges, "zmm", "4 × ALU", "+ n", "program / AVX-512";
   and the four long ledes, one sentence each.
8. **The intro**: the raw EXPLAIN plan column, the tree box readouts, the fake system logs, the hex dumps, the
   traceback, the all-caps banners; the skip button as "Skip intro".
9. **Copy rule breaks**: spaced capitals in the kicker style, all of the Last City, the White Room's buttons, the
   chart and the résumé's headings; the terminal's credit that prints the film hero's name.
10. **The White Room and the Source**: the Architect's room off the top of the White Room's page; the Source's labels
    flickering into gold code; the White Room's monitor captions and the blueprint title block.

## 1. The main page: what every world shares

### The nav, the bus, fixed labels

| Text                                                                                                | Where                                     | Source                                                   | Why                                      | Suggestion                               |
| --------------------------------------------------------------------------------------------------- | ----------------------------------------- | -------------------------------------------------------- | ---------------------------------------- | ---------------------------------------- |
| "DECK · 0x00000" (and HOLD, SEWER, DEEP, then the scroll offset in hex)                             | fixed, left edge, 45% down                | main/page/bus.js:351, main/index.html:735                | The scroll position as a byte address    | Remove (keep the glowing dot)            |
| "→ DRAM · DECK"                                                                                     | narrow and phone: the strip under the nav | bus.js:330-334, index.html:739                           | Chip and depth word in capitals          | Remove, or the section's name ("Skills") |
| Chip sub labels "DDR5", "AVX-512", "I/O hub", "SmartNIC", "controller", "NVMe flash", "HBM3", "PHY" | under each chip on the bus                | `data-sub` in index.html, bus.js:94; 7 px in bus.css:230 | Hardware trivia, unreadable at 7 px      | Remove                                   |
| Chip names "DRAM", "CPU", "PCH", …                                                                  | the chip beside each section              | `data-chip`, bus.js:94                                   | The bus's art, and they jump to sections | Keep                                     |

### The hero

| Text                                                                                    | Where                       | Source                                  | Why                                          | Suggestion                                                                             |
| --------------------------------------------------------------------------------------- | --------------------------- | --------------------------------------- | -------------------------------------------- | -------------------------------------------------------------------------------------- |
| "latency, live" / "this tab"                                                            | the panel under the buttons | index.html:178-179                      | The whole panel is the browser's frame time  | Remove the panel                                                                       |
| "MS" in each dial; "p50 p95 p99 max"; "8.3 ms …"                                        | four gauges                 | main/page/latency.js:23-26, 53          | Frame timings                                | Remove with the panel                                                                  |
| "requests p95 718 ms" / "600 frames"                                                    | the panel's foot            | latency.js:145, 153; index.html:186-187 | Readouts; sometimes seconds                  | Remove                                                                                 |
| "REF row 0x00BB", "WR row 0x… col 0x…", "waiting for the bus"; "refreshing" / "leaking" | the DRAM bank's header      | main/page/dram.js:88-94, 345-353        | Hex and status words flipping every frame    | Remove                                                                                 |
| "0x0000 … 0x012C"                                                                       | row addresses in the DRAM   | dram.js:275-281, 319-323                | A column of hex beside the name              | Remove                                                                                 |
| "0x00BB refresh address · 299 bits holding · 33 bits leaking · 64 ms refresh period"    | the DRAM's footer           | index.html:201-206                      | Four live numbers; two lines each on a phone | One hint: "Move the cursor over the name to write to it." (now only in its aria label) |
| "DRAM bank 0"                                                                           | the DRAM's header           | index.html:193                          | A short caption                              | Keep                                                                                   |

### Right now (SIMD)

| Text                                                                                                       | Where                   | Source                                     | Why                                  | Suggestion                                                                                 |
| ---------------------------------------------------------------------------------------------------------- | ----------------------- | ------------------------------------------ | ------------------------------------ | ------------------------------------------------------------------------------------------ |
| The lede, "One vpaddq adds four 64-bit lanes … the real sum."                                              | under the heading       | index.html:225-230                         | Half of it is instruction set detail | "Each lane is a field I work in: what I'm learning plus what I'm building is what I ship." |
| "program" / "AVX-512"                                                                                      | the asm window's header | index.html:234                             | Repeats the chip's sub label         | Remove                                                                                     |
| "lane 3 · systems 255:192" … "lane 0 · caching 63:0"                                                       | the ruler               | main/page/simd.js:28                       | Bit ranges                           | "Systems", "Databases", "LLM memory", "Caching"                                            |
| "646E6120 66726570" (one a lane)                                                                           | above each lane's text  | simd.js:33                                 | Hex the lede then has to explain     | Remove                                                                                     |
| "zmm1 learning", "zmm2 building", "zmm0 shipping"                                                          | row labels              | index.html:244-257                         | The register name doubles the word   | "Learning", "Building", "Shipping"                                                         |
| "4 × ALU", "+ 0" … "+ 3"                                                                                   | the ALU row             | index.html:252, simd.js:38, depth.css:1722 | Hardware labels                      | Remove                                                                                     |
| "4 instructions retired · 4 lanes per add" / "24 instructions retired · 1 lane per add. SIMD did it in 4." | under the panel         | simd.js:92, 131-132, 164-165               | The payoff, in jargon                | "4 instructions. The scalar loop takes 24."                                                |
| The asm lines; "SIMD, one instruction" / "Scalar loop" / "Run"                                             | the panel and controls  | index.html:263-272                         | The joke and the controls            | Keep                                                                                       |

### Projects

| Text                                             | Where                              | Source                                                   | Why                      | Suggestion                                              |
| ------------------------------------------------ | ---------------------------------- | -------------------------------------------------------- | ------------------------ | ------------------------------------------------------- |
| The "Research" kicker, and "research" on 4 cards | over the heading, top of each card | index.html:287, main/page/projects.js:11, shared/data.js | The same word five times | Remove the cards' label; the kicker "Projects", or none |

### Skills (the cistern)

| Text                                                                                        | Where                         | Source                   | Why                                 | Suggestion                                                                   |
| ------------------------------------------------------------------------------------------- | ----------------------------- | ------------------------ | ----------------------------------- | ---------------------------------------------------------------------------- |
| The lede (3 sentences)                                                                      | under the heading             | index.html:306-310       | Explains the metaphor at length     | "Each skill hashes to a slot near the surface; only collisions sink deeper." |
| "pick a skill, or type one" / "Where does it live?" / "Every lookup starts at the surface…" | the result card, at first     | index.html:330-335       | Three lines for one instruction     | "Pick a skill, or type one."                                                 |
| "surface → block 2 → bin 0 → …"                                                             | the result card               | main/page/cistern.js:381 | The sentence under it says the same | Remove                                                                       |
| "surface: your lookup starts here"                                                          | the art, top left             | cistern.js:162           | Repeats the lede                    | Remove                                                                       |
| "Level 1 front yard · 5 blocks × 4 slots" and the other two                                 | beside each level             | cistern.js:23-25         | Repeats the lede line by line       | "Level 1/2/3", or remove                                                     |
| "block 0 · 4/4" … "bin 2 · 1/2"                                                             | over every cage               | cistern.js:210           | Fill counters, 8 of them            | Remove                                                                       |
| "empty"; "b0", "b1", "b2 ∅", "∅"                                                            | empty slots, the buckets      | cistern.js:221, 235, 245 | Ids and null signs                  | Remove                                                                       |
| The phone list "Level 1, front yard · 5 blocks × 4 slots", "b0 → mcp → ∅"                   | at 390 px, instead of the art | cistern.js:263           | The same labels, with arrows and ∅  | "Level 1: python, c++, …"                                                    |

### Experience (the write-ahead log)

| Text                                                                                 | Where                   | Source                 | Why                           | Suggestion                                |
| ------------------------------------------------------------------------------------ | ----------------------- | ---------------------- | ----------------------------- | ----------------------------------------- |
| "LSN 0001 · 2019" …                                                                  | over each record        | main/page/wal.js:9, 25 | Log jargon before the year    | The year only                             |
| "fsync ok" (6 times)                                                                 | under every record      | wal.js:8, 25           | The same status six times     | Remove                                    |
| "LSN 0007 · CHECKPOINT"; "6 records durable. The rest of the log lives on LinkedIn." | the last record         | wal.js:10-12, 28       | Capitals and jargon           | No label line; "The rest is on LinkedIn." |
| "Replay the log"                                                                     | a button under the lede | index.html:359-366     | Replays an entrance animation | Remove                                    |

### Writing (DiskANN)

| Text                                                                                                                        | Where                    | Source                                | Why                                               | Suggestion                                                                   |
| --------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------- |
| The lede (2 sentences)                                                                                                      | under the heading        | index.html:386-387                    | Jargon                                            | "Search my writing the way DiskANN searches vectors: one disk read per hop." |
| "DATABASES", "MACHINE LEARNING", "SYSTEMS"                                                                                  | cluster labels           | writing.js:31                         | Useful, but in capitals                           | Keep, in sentence case                                                       |
| "read 1", "read 2"; "· entry"                                                                                               | on nodes while searching | writing.js:186, writing.css:90        | Step counters                                     | Remove                                                                       |
| "Hops / one SSD read each", "Compared in RAM / compressed vectors", "Query latency / mostly disk", and "1", "3", "100.3 µs" | three tiles              | index.html:410-423                    | Simulated metrics                                 | Remove                                                                       |
| "research · 0.15"                                                                                                           | over each hit            | writing.js:253                        | The kind and a raw distance                       | Remove (keep the title)                                                      |
| The whole "Memory hierarchy, this query" panel (CPU, RAM and SSD rows, buffers, 13 "#00 Write-…" tiles)                     | under the graph          | index.html:427-456; writing.js:55-247 | The densest jargon on the page; repeats the graph | Remove (or one caption)                                                      |
| "Closest matches"; "Nothing close yet. / try "caching" or "gpu memory""                                                     | the sidebar              | index.html:424, writing.js:256        | Needed                                            | Keep, in sentence case (writing.css:201 makes it capitals)                   |

### FAQ (the KV cache)

| Text                                                                                      | Where                        | Source                        | Why                    | Suggestion                                                                            |
| ----------------------------------------------------------------------------------------- | ---------------------------- | ----------------------------- | ---------------------- | ------------------------------------------------------------------------------------- |
| The lede (3 sentences)                                                                    | under the heading            | index.html:474-480            | Mechanism detail       | "Each answer is decoded into a shared cache; the least recently used one is evicted." |
| "KV block pool · 24 blocks × 4 tokens" / "24 free"                                        | the pool's header            | index.html:483-484, faq.js:67 | Readouts               | Remove                                                                                |
| "#00 free" … "#23 free"                                                                   | each of 24 blocks            | faq.js:37, 45-46              | 48 tiny labels         | Remove the ids and "free"                                                             |
| "0 cache hits / 0 tokens reused / 0 evictions"                                            | under the pool               | index.html:488-492            | Counters sitting at 0  | Remove                                                                                |
| "prefill: …", "decode: token 7 of 20, …", "generated 20 tokens · 6 own blocks + 2 shared" | a badge under an open answer | faq.js:176, 200, 212          | Stays there for good   | Remove, or only while decoding                                                        |
| "block table 9 3 14 6 21 0 17 11"                                                         | under an open answer         | faq.js:83                     | Block ids              | Remove                                                                                |
| "evicted (least recently used), recomputes next time"                                     | an evicted answer            | faq.js:104                    | Explains the mechanism | "Evicted. Recomputed next time."                                                      |

### Contact

| Text                             | Where                      | Source           | Why                               | Suggestion                 |
| -------------------------------- | -------------------------- | ---------------- | --------------------------------- | -------------------------- |
| "Connected 00:03. Say hi below." | the caption once picked up | contact.js:66-67 | A ticking timer                   | "Connected. Say hi below." |
| "Résumé, in gold code"           | the links                  | index.html:679   | An in-joke, the third résumé link | "Résumé"                   |
| "HARDLINE"                       | on the phone               | index.html:602   | Art                               | Keep                       |

### The navigation chart (the same in every world)

| Text                                                           | Where                   | Source                                      | Why                       | Suggestion                     |
| -------------------------------------------------------------- | ----------------------- | ------------------------------------------- | ------------------------- | ------------------------------ |
| "operator channel · open"; "operator" / "channel 01"           | the title, the operator | chart.js:282, 284                           | Status captions           | Remove (keep "› Where to?")    |
| "30°", "40°"…; "0.4 km", "2.1 km"; "the storm wall"            | the map's edges         | chart.js:216-242                            | Decoration                | Remove                         |
| "SIGNAL UNKNOWN" plus a colour word (8 times)                  | every locked world      | chart.js:324                                | Eight identical labels    | The colour only, or one legend |
| "you are in ● Broadcast Depth"                                 | the header pill         | chart.css:149                               | The card says it again    | Remove                         |
| "YOU ARE HERE"                                                 | the map, and the card   | chart.js:324, 353                           | Twice                     | Keep one                       |
| "location …", "danger …", "signal broadcast depth"             | the destination card    | chart.js:50-94, 374-376                     | "signal" repeats the name | Remove "signal"                |
| "THE MATRIX", "LIMBO", "THE REAL WORLD"; "1 of 9 worlds found" | the map                 | chart.js:211, 334-335                       | Useful                    | Keep, in sentence case         |
| The chart's small spaced capital labels                        |                         | chart.css:132, 254, 665, 757, 765, 862, 899 | Breaks the copy rule      | Sentence case                  |

### The Architect's room

| Text                                                                                                                                                                   | Where           | Source                  | Why                       | Suggestion                            |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- | ----------------------- | ------------------------- | ------------------------------------- |
| "Cinder · anomaly 0xFF35 / you", "denial", "curiosity", "The Architect / speaking", "no signal / awaiting"                                                             | under each TV   | main/matrix/room.js:508 | Hex tags and status words | Names only; no "no signal / awaiting" |
| "This browser is anomaly 0xFF35, known as Cinder. Visits: 1. First seen today. Deepest chip reached: hero. Screens without a signal are waiting for the next anomaly." | under the doors | room.js:533-534         | A readout                 | "You are Cinder. First seen today."   |
| "leave the room"                                                                                                                                                       | the button      | index.html:695          | Lowercase                 | "Leave the room"                      |

### Moments

| Text                                                                         | Where                         | Source                      | Suggestion                                |
| ---------------------------------------------------------------------------- | ----------------------------- | --------------------------- | ----------------------------------------- |
| "SENTINEL" with "LOCK / SEARCH / NO MATCH / STUNNED / DOWN"                  | a bar under the nav in a hunt | main/matrix/hunt.js:153-172 | Keep the bar, sentence case, fewer states |
| "SIGNAL LOST / A Sentinel found you. / reconnecting at the top of the line…" | the death screen              | hunt.js:289-290             | "A Sentinel found you." only              |
| "ACCESS DENIED"                                                              | the backtick key's flash      | main/matrix/door.js:10      | "Locked"                                  |
| "click it to shoot it"                                                       | follows a Sentinel            | hunt.js:133-134             | Keep (a real instruction)                 |

The kicker style itself is spaced capitals (`.kicker`, base.css:100): keep the kicker words ("Right now", "Iceberg
hashing", "PagedAttention"), in sentence case.

## 2. Each world: only what it adds (the rows above still apply)

**The Tunnels (Broadcast Depth, the default)**

- "Sector 01 · DRAM" … "Sector 08 · NIC", a big faint stencil at the foot of each section (on a phone, under the DRAM
  panel): depth.js:137, depth.css:866-890. Remove.
- "LOCKER 01" … over each project card: depth.css:1870. Remove.
- "RX-01" … "RX-05" before each question: depth.css:2305. Remove.

**The Fields**

- "TOWER 07 · CROWN · STORM LINE", "TOWER 07 · RING 01" … "BASE · FEED TRUNK", a stamp on each section in spaced
  capitals: fields/world.js:22-28, fields.css:217-229. Remove (a third location label after the chip and the packet).
- The packet "CROWN · 0x00000", "RING 03 · 0x00CAD", clipped at the left edge ("NG 03"): fields.js:21-30, 808.
  Remove.
- "Pod field 07", "HARVEST row 0x0064", "harvesting / fading / waiting for the harvest": fields.js:72, 335-340. Keep
  "Pod field", remove the rest; and the footer "harvest row · pods holding · pods fading · harvest period"
  (fields.js:73-76).
- "power draw, live / this tab": fields.js:77-78. Remove with the panel.
- "CROWN · YOUR LOOKUP STARTS HERE", "FEED TRUNK · TOWER 07"; "Ring 1 upper ring · 5 racks × 4 pods" and its
  siblings: fields.js:623-631. Names only.
- "sealed" (6 times, capitals), "· MANIFEST", "6 pods sealed onto the feed. The rest of the manifest is on LinkedIn.",
  "Read the full manifest": fields.js:635-641. No status; "The rest is on LinkedIn."
- "Grid console, this query"; "KV pod rack · 24 pods × 4 tokens"; "pods drained": fields.js:92-97. Remove with those
  panels.
- "Feed attached" over "Unplug.": fields.js:98-99. "Incoming call".

**The Last City**

- Capitals everywhere: the nav, "SEE THE WORK", "WRITE TO ME", "DRAM BANK 0", "CORE REFRESH", "LATENCY, LIVE / THIS
  TAB", "RESEARCH", "PICK UP THE PHONE.", the links, the call caption (lastcity.css:530, 546, 1134, 1143, 1188, 1648,
  1879, 1899, 2391, 2512, 2521). Sentence case, no letter spacing.
- "BAY 01 · HOME" over every heading (lastcity.js:527-539); "BAY 01 · DRAM" plates on the DRAM, SIMD, lookup, DiskANN
  and KV panels (lastcity.js:543-553); "BAY 0N · chip" on each level's girder (lastcity/mount.js:62); "BAY 03-A" … on
  the project cards (lastcity.css:1640); "Q-01" … on the questions (lastcity.css:2239). Remove all of them.
- "core refresh / draining / waiting for the core" (lastcity.js:191-196). Remove.
- "the dock: your lookup starts here"; "THE DOCK level 1 · 5 blocks × 4 slots" and its siblings (lastcity.js:34-38,
  459). "The dock", "The city", "The core".
- "LOGGED · FSYNC OK" (6 times), "CHECKPOINT" (lastcity.js:40). Remove.
- "DOCK COMMS" (6.5 px) under "GATE 3" on the phone (lastcity.js:511-512). Keep "GATE 3" only.
- "dock clearance granted", "gate sealed" on arriving and leaving (lastcity/gate.js:28, 44). Optional.

**Room 303**

- Kana strings round every panel and along the bus, 2.3 to 6.5 px, hundreds of text nodes (room303/scenes.js:657-680,
  room303/fx.js:297). Keep as art, thinner.
- "refresh stream / decaying" (room303.js:295-300); "fsync ok · still" (6 times, room303.js:505). Remove.

**The White Room**

- The Architect's room is the top of the page: its heading, lede, 13 TV captions, speech, doors and note sit above
  the hero; on a phone, about two screens before your name. The biggest issue in this world: put it below the hero, or
  behind a link.
- "DRAM bank 0 · anomaly 0xFF35"; "SWEEP 0x0019"; "vertical sweep / decaying / observing" (white/room.js:171,
  white.js:245-248). "DRAM bank 0" only.
- "test card", "observing", "record", "no signal", 6.5 px on the wall monitors (white/room.js:98-108,
  white/fx.js:320); "median / tail / far tail / worst", "ms" (white.js:254); "program · version 6", "lane 3"
  (white/room.js:264); "PROGRAM · CH 01", "CH 0N · RECORD", "THE ARCHITECT · ON RECORD" (white.css:1013, 1278, 2184);
  "lookup monitor · anomaly 0x…", "version 6 · 0x…" (white/room.js:266, 274). Remove.
- "scale model · 1 : 100", "the floor: every lookup starts at the surface", "in the reflection", "700 units"
  (white.js:487-490). Remove.
- "version" and "sealed · durable" (6 times), "being written" (white.js:496-500). Keep the title sentence only.
- "REPLAY THE VERSIONS", "READ THE REST OF THE RECORD", the nav's "WRITE TO ME" (white.css:150-158). Sentence case; no
  Replay.
- "DRAWING 06 · RETRIEVAL GRAPH", "SCALE 1:1 · UNITS: HOPS", "REV 6" (white.js:529). Remove.
- "INCOMING", "LINE 1", "ANSWER" on the phone monitor (white.js:558). "Answer" only.
- "the left door" / "the right door" (white/room.js:250-252). Remove, or say where each goes.
- The packet "BAY 01 · 0x00335", the strip "→ DRAM · BAY 01" (white.js:703). Remove.

**Mobil Ave**

- "MOBIL AVE / PLATFORM 0N · section", a plaque at the top left of every bay, 8 times (mobil/station.js:12-16). One in
  the hero, or no platform line; and "PLATFORM 03 · PROJECTS" on the strip (mobil/rail.js:132). Remove.
- "Arrivals · frame time", "line / due / status", "ON TIME / DELAYED / CANCELLED" (mobil.js:44, 180-188, 491). Remove
  ("CANCELLED" reads as an error).
- "Departures · DRAM bank 0", "waiting for the train / dimming / tubes striking" (mobil.js:43, 160-165). "Departures"
  only.
- "platform 3 · systems" … on the SIMD ruler (mobil.js:474). The field names only.
- "platform: your lookup starts here", "Platform / Track bed / Under the lip" with level lines that wrap one word a
  line (mobil.js:287-290, 355). Names only.
- "STOP 0001 · 20:19": the years shown as clock times (mobil.js:53-58, 362). Show the year.
- "departed" (6 times), "· END OF THE LINE", "6 stops logged. The line runs on, on LinkedIn.", "Three published
  papers ride with it:" (mobil.js:361-365). No status; "The rest is on LinkedIn."
- "LINE MAP / writing · one hop, one read" (mobil.js:411); "Platforms and depots, this query", "Signal box",
  "Platforms", "Depots", "platform 0…3" (mobil.js:45-51, 485). Remove.
- "Trains only beyond this point" by the contact heading (mobil/station.js:62). Remove.
- "End of the line." / "This line runs in a loop: …" / "Walk through to the top" (mobil/loop.js:15-17). "End of the
  line." and "Back to the top".
- "TELEPHONE", the pillar signs, the graffiti (LIMBO, NOWHERE, NO EXIT). Keep.

**01 (the Machine City)**

- "TOWER 01 · DRAM" … "TOWER 08 · NIC", bottom right of each section (city.js:482). Remove.
- "DRAM bank 0 · the fields" (it names another world), "HARVEST row 0x…", "harvesting / dimming / awaiting the
  harvester"; the footer "harvester row · pods lit · pods dimming · harvest period" (city.js:45-49, 259-266). "DRAM
  bank 0" only.
- "DEUS EX MACHINA" / "LISTENING" under the face over the FAQ (city.js:475, city/face.js:125). Remove.
- "cloud layer: your lookup starts here"; "Upper city / Mid-city / Furnace depths" with level lines (city/parts.js:36,
  city.js:421-425). Names only.
- "grounded · fsync ok" (6 times), "CHECKPOINT · THE GATE", "6 floors lit, each made durable before the next. The
  tower keeps climbing on LinkedIn.", "Climb the rest of the tower" (city.js:428-436). No status; "The rest is on
  LinkedIn."
- "Sky · CPU", "Mid-city · RAM", "Deep vaults · SSD" (city.js:59-64). Remove with the panel.
- "Is there anything else down here?", the sixth question (city.js:67-72). Keep (an easter egg).

**Agent Smith**: adds no labels. "Experience. Inevitable." and "Why do you persist?" (smith.js:15-18) are short: keep.
The rain behind the page spelling SMITH is the world's art: keep.

**The Source**

- Labels flickering into gold code ("DRAM &X01 @", "progra&", "+$\*>+ #"), about 20 kinds (source/glow.js:46-70).
  Remove the flicker.
- "cooling" (source.js:183). Remove.
- "ground: every lookup starts at the gate"; "Level 1 the base · 5 blocks × 4 slots" and its siblings (source.js:498,
  504-506). Names only.
- "fsync · burned in" (6 times), "6 records burned in. …" (source.js:511-513). No status.

## 3. On a phone (390 px)

- **The Tunnels**: the latency panel fills the second screen; the DRAM's footer labels wrap to two lines each;
  "Sector 01 · DRAM" sits under the DRAM panel; the cistern's list prints bucket ids and ∅; the strip shows "→ DRAM ·
  DECK".
- **The White Room**: the Architect's room fills the first two screens; "WRITE TO ME" in capitals; the TV captions
  cut off ("curiosit").
- **Mobil Ave**: the plaque and the strip both say "PLATFORM 01 · HOME"; the arrivals board fills the second screen.

## 4. The other pages

**The intro** (intro/index.html unless noted)

- The connect screen: "skip 30s cinematic →" (1031; the run is about 67 s, and "cinematic" is jargon): "Skip intro",
  in the corner only. "click to connect" (3092): "Click to connect" ("Tap to connect" on touch).
- The query: "-- recorded run (PostgreSQL 18.3, PGlite)" and "EXPLAIN (ANALYZE, BUFFERS)" (1656-1657): remove, keep
  the SQL. About 45 lines of raw plan output (cost, Buffers, I/O Timings, Planning and Execution Time: 1661-1674,
  2566-2612, intro/plan.js), the biggest wall of text, repeating the tree: remove, or keep "Execution time: 3.79 ms".
  The tree boxes' extras (aliases, index names, "B-tree, unique index", "2.25 rows x4, 0.05 ms": 1694-1709): the step
  name and its plain line only (intro.config.js planSays: keep). "Storage, data files / 2 blocks read, 0.038 ms I/O"
  and "Shared buffers, RAM / 47 buffer hits" (1711-1712, 1842-1843): "Disk" and "Memory", no counters. "Client / 1 row
  in 3.79 ms" (1710, 2558) and "37%" under the bar (990, 2369): remove.
- After the glitch: "Connection succeeded." (2670-2674): remove. The traceroute, hop rows, "identity: unknown",
  "signal: unstable" (2739-2746): keep only "External consciousness detected". "kernel: unexpected read at
  0x00007ffe3a1c", "WARN pid 4471 not found", "rerouting through 213.9.0.4" (2763-2767): remove.
- The fall: 52 "tty7 … pid 6376" windows (2213, 2914): about 10, no title bars. Log lines with IPs and hex (1919-1934):
  3 or 4 plain lines. The hex dumps (2132-2144) and the Python traceback (2145-2150): remove. The banners "KERNEL
  PANIC", "0xDEADBEEF", "NO CARRIER", "ACCESS DENIED" (2152-2170): remove, or 1 or 2 in sentence case. The main page's
  fragments bring "LSN 0006" and "pick a skill, or type one" with them: drop `data-intro-fragment` from
  main/index.html:328 and main/page/wal.js:25.
- The end: "replay cinematic" (1014): "Watch again".

**The terminal** (terminal/index.html)

- "BUS0 · TERMINAL" (388): remove. "connected to bus0 as Ada. type help." (982-985): "Hello, Ada. Type help to look
  around."
- Locked: "ACCESS DENIED. / no fault found… / go back and look closer…" (965-971): one line, "This terminal is locked.
  Something on the site is broken: find it." The five unlock lines (1003-1009), which hold the input for about 8 s:
  two lines.
- help: no help or clear rows, no "[DANGER]" (475); plain descriptions instead of "the devices on the bus", "what is
  in the iceberg", "who the system thinks you are" (481, 501, 539); fix the broken cd row (511).
- whoami, "anomaly 0x3FA2 … deepest chip … access: fault" (486-497): "Ada. Visit 3. You've found 1 of 3 secrets."
- ls, "/dev/dram0 …" (503-507): the sections' names only.
- theme's eight "signal unknown" rows (613-620): the worlds found, then "7 more to find."
- The "WARNING:" lines for reset and root (657-665, 749-752, smith.js:38-42): one sentence case line each.
- credits (575-584, main/models/manifest.json:76-110): the character model's credit uses the film hero's name, which
  the copy rules ban, twice: "Character model by coleyboi979797, CC BY 4.0", once; and no "not stated, not stated".
- In Smith's act 4, two welcome lines (smith.js:120-123): keep his.
- "← back to the site" (369): "Back to the site".

**The résumé** (resume/)

- "the résumé, in gold code" (index.html:305): remove.
- "E D U C A T I O N" and the other headings (328, 343, 363, 416): sentence case, and fix the gap bug.
- "SHREYAAN PATHAK" (323): "Shreyaan Pathak".
- The contact line: make email, GitHub and LinkedIn real links.
- The endless flicker in the text (469-480): stop it after the decode.
- The mainframe: "MAINFRAME" (mainframe.js:58) and the "··", "01", "A2" glyphs (92, 103, 293): remove. "the machines
  are out of reach. / not from here. not yet." (105-106): "The machines can't hear you yet." Four hold states (111,
  165-172): keep "press and hold" and "don't let go". "identify yourself" + "anomaly tag" + "0X···" (256, 260): one
  line, "Type the code flickering in the port". The "hire me" echo (370, 376) and "read 13 / 33" (407-461): remove. The
  doubled "go back" (92-94, 393-397): the button only.

**The simulation** (simulation/index.html)

- "THE SIMULATION · LOADING PROGRAM" (224): remove. "It isn't ready to load." (226-229) repeats the heading: cut.
  "loading / construct 0.1" under a bar stuck at 62% (232): remove.

**The 404** (404.html)

- "PLATFORM 1 · NOWHERE" (131): remove. The three sentences (134-138): "Nothing lives at /no/such/page. The train takes
  you back." "Find a terminal" (141) sends people who mistyped an address to a locked terminal: remove, or "Read the
  résumé". "new coordinates: mobil ave. they'll be on your chart." / "you've been here before." (143, 156-158): remove.

## 5. Bugs seen on the way (not clutter, but on screen)

- Writing's memory panel: the RAM buffer slots draw over its heading and the CPU, RAM and SSD labels (the Tunnels, at
  1440 and 390).
- Writing's search: the pre-filled query finds nothing ("Nothing close yet", "re-rank the best 0 … 1 SSD reads", with
  the plural wrong).
- The hero's "requests p95" measured several seconds in some runs.
- Mobil Ave: the train art runs through the Experience heading and the FAQ lede; the cistern's level lines wrap one
  word a line; the KV tiles cut "free" to "f."; the pillar signs are cut at the screen's edges ("BIL VE").
- The packet label is clipped at the left edge in the Fields ("NG 03 · 0X00CAD") and the Source ("DE●K").
- The intro: the skip button stays on the choice screen; "1 buffer hits"; "Profileing profile..." flashes while the
  label is rewritten; the phone's tree text is about 5 px; scattered red lines can collide.
- The résumé: the headings' letters about 25 px apart (`gap` between the `<i>` letters); no links on the card; its
  projects don't match the site's; the Deus's lines overlap while it reads.
- The terminal: the cd row is swallowed as HTML; "?????????red" has no space; root still warns after Smith's beaten.
- The simulation: the horizon line crosses the buttons at 1440.
