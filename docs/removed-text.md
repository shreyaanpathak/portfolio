# What the cleanup removed, word for word

The cleanup on 11 October (commit 9d1818e) removed everything listed here. **All of it is back now**, except the
items under "Still removed", which are the ones you picked by name. Pick from the rest and I'll remove exactly those.

How to read it:

- Text in `code` is exactly what the page wrote.
- `{like this}` is a part that's filled in live, followed by an example from a real visit.
- "(shown in capitals)" means the page's style printed it in capital letters, even though the code writes it in lower case.

## Still removed (your picks)

### The vectorization panel (every world)

- **The lane ruler** above the registers, four labels, each with its bit range:
  - `lane 3 · systems` `255:192`
  - `lane 2 · databases` `191:128`
  - `lane 1 · LLM memory` `127:64`
  - `lane 0 · caching` `63:0`

  Mobil Ave relabelled them `platform 3 · systems` and so on.

- **The ALU row's label:** `4 × ALU` (shown in capitals in the White Room).
- **The last line of a SIMD run:** `4 instructions retired · 4 lanes per add`. The run now stops on its count, `4 instructions retired`. The scalar loop still ends on `24 instructions retired · 1 lane per add. SIMD did it in 4.`

### The navigation chart (every world)

- **The colour word under each place's name**, shown in capitals:

  | World           | Word              |
  | --------------- | ----------------- |
  | Broadcast Depth | `dirty blue`      |
  | The Fields      | `red`             |
  | Last City       | `amber`           |
  | Room 303        | `green`           |
  | The White Room  | `white`           |
  | Mobil Ave       | `mint`            |
  | 01              | `violet`          |
  | Agent Smith     | `black and green` |
  | The Source      | `gold`            |

  A locked place showed `signal unknown` with its colour word under it (`SIGNAL UNKNOWN` / `RED`). Now it shows `signal unknown` only.

  A place Smith had taken showed `SMITH · ` before its colour (`SMITH · GREEN`). It now shows `SMITH` alone, so his mark stays without the colour.

  The current place still shows `you are here` under its name, as before.

- **Under the title "Navigation":** `operator channel · open` (shown in capitals).
- **Over the operator's lines:** `operator` and `channel 01` (shown in capitals). The same header said `incoming transmission` when a message came in, and `urgent · all ships` on an urgent call.
- **The pill in the header:** `you are in` followed by the world's name, e.g. `you are in ● Broadcast Depth`.
- **Bottom right of the map:** `{found} of 9 worlds found`, e.g. `3 of 9 worlds found` (shown in capitals).
- **The legend, bottom left of the map:** `you are here`, `found`, `signal unknown`.

## Back: the main page in every world

### The hero

- **The latency panel beside the buttons:**
  - Header: `latency, live` and `this tab`.
  - Four gauges named `p50`, `p95`, `p99` and `max`. Each says `MS` and its reading, e.g. `8.3 ms` (`…` before there's a reading).
  - A moving line of frame times under the gauges.
  - Footer: `requests p95 {ms} ms`, e.g. `requests p95 718 ms` (`requests …` at first), and `{n} frames`, e.g. `600 frames`.
  - Its label for screen readers: `Live latency, measured in this tab`.
- **The DRAM bank's header**, beside `DRAM bank 0`:
  - An address line. It reads `REF 0x0000` at first, `REF row {address}` while it refreshes (e.g. `REF row 0x00BB`), `WR row {address} col {column}` under the cursor (e.g. `WR row 0x00BB col 0x2A`), and `waiting for the bus` otherwise.
  - A status word: `refreshing` or `leaking`.
- **Row addresses down the bank's left edge,** every sixth row: `0x0000`, `0x0012`, `0x0024`, and so on.
- **The bank's footer:** `{address}` `refresh address`, `{n}` `bits holding`, `{n}` `bits leaking`, `64 ms` `refresh period`. For example: `0x00BB refresh address · 299 bits holding · 33 bits leaking · 64 ms refresh period`.
- **The bank's label for screen readers** said `... stored as memory cells with row addresses ...`.
- Gone in the cleanup and gone again now: the line I had added under the bank, `Move the cursor over the name to write to it.`

### Projects

- `research` on every card, above its title.

### Skills

- **The lede:** `Every key hashes to one block in the wide front yard. If that block is full it gets two choices in the backyard and takes the emptier bin. Only when both are full does it sink to the chained lists at the very bottom.` (I had shortened it to `Each skill hashes to a slot near the surface; only collisions sink deeper.`)
- **The result card before a lookup:** `pick a skill, or type one` / `Where does it live?` / `Every lookup starts at the surface and sinks only as deep as it has to.`
- **The path while it looks a skill up:** `surface → block 2 → bin 0 → bin 2 → b0 → …`, each step a chip (crossed out where it was full, lit where it was found).
- **In the cistern:**
  - `surface: your lookup starts here`.
  - The levels: `Level 1` / `front yard · 5 blocks × 4 slots`; `Level 2` / `backyard · two choices, emptier bin`; `Level 3` / `chained buckets · rare`.
  - Over each cage and bin: `block {n} · {used}/4` and `bin {n} · {used}/2`, e.g. `block 0 · 4/4`, `bin 2 · 1/2`.
  - In every empty slot: `empty`.
  - The chained buckets `b0`, `b1`, `b2` (`b2 ∅` when empty), and `∅` at the end of each chain.
- **On a phone, the list instead of the picture:** headings like `Level 1, front yard · 5 blocks × 4 slots`, and the chains as `b0 → mcp → ∅`.

### Experience

- **Over each record:** `LSN {number} · {year}`, e.g. `LSN 0001 · 2019`.
- **Under each record:** `fsync ok` (six times).
- **The last record:** `LSN 0007 · CHECKPOINT` over it, and the title `6 records durable. The rest of the log lives on LinkedIn.`
- **Under the lede:** the button `Replay the log`.

### Writing

- **The lede:** `The graph lives on the SSD. Only compressed vectors sit in RAM, so each hop costs one disk read, and the CPU decides where to hop next.`
- **On the graph:** `read 1`, `read 2`, … on each node a search reads, and `· entry` after the starting node's name.
- **Three tiles in the sidebar:**
  - `Hops` / `one SSD read each` / `{n}`
  - `Compared in RAM` / `compressed vectors` / `{n}`
  - `Query latency` / `mostly disk` / `{n} µs`, e.g. `100.3 µs`
- **Over each match:** `{kind} · {distance}`, e.g. `research · 0.15`.
- **The panel under the graph:**
  - Header: `Memory hierarchy, this query`, and its step: `idle`, `start`, `hop 1`, …, `done`.
  - `CPU` / `~1 ns · distance math`, with a running line:
    - `Waiting for a query.`
    - `embed the query, start at the entry point {node}`
    - `read sector #{nn} from SSD: full vector + {n} neighbour ids for {node}`
    - `PQ distances in RAM: {node} {d} · {node} {d} · {node} {d} → hop to {node}` (or `→ no neighbour is closer, stop`)
    - `re-rank the best {n} with exact distances: {n} SSD reads, {n} PQ distances, ≈ {n} µs`
  - `RAM` / `~100 ns · PQ codes + buffer`, with `PQ codes, all 13 nodes, always resident` and four buffers `buffer 0` to `buffer 3`, each `empty` or the title it holds.
  - `SSD` / `~100 µs · one 4 KB sector per node`, with 13 sectors `#00` to `#0C`, each with its title.

### FAQ

- **The lede:** `Opening a question prefills the prompt in one pass, then decodes the answer token by token. Keys and values live in small fixed blocks scattered through memory, the prompt's blocks are shared by every answer, and the least recently used answer is evicted when the pool fills.`
- **Over the blocks:** `KV block pool · 24 blocks × 4 tokens` and `{n} free`, e.g. `24 free`.
- **On each block:** its number `#00` to `#23`, and `free` on an empty one. The owner labels `prompt ×3` and `Q1` stayed through the cleanup.
- **Under the blocks:** `0 cache hits`, `0 tokens reused`, `0 evictions` (counting up).
- **Under an open answer**, a badge:
  - `prefill: {n} prompt tokens in one pass, {n} of them shared from cache`
  - `decode: token {k} of {n}, attends to {n} cached K/V`
  - `generated {n} tokens · {n} own blocks + {n} shared`
  - on a second opening: `cache hit: {n} tokens of K/V already in blocks`
- **Also under it:** `block table` with the block numbers, e.g. `block table 9 3 14 6 21 0 17 11`.
- **An evicted answer:** `evicted (least recently used), recomputes next time`.

### Contact

- **The caption once you pick up:** `Connected {mm}:{ss}. Say hi below.`, counting up, e.g. `Connected 00:03. Say hi below.`
- **The résumé link:** `Résumé, in gold code`.

### The Architect's room

- **Under each screen:**
  - Your own: `{name} · anomaly {tag}` / `you`, e.g. `Cinder · anomaly 0xFF35` / `you`.
  - Another visitor's: `{name}` / `{their reaction}`, e.g. `Kestrel` / `denial`.
  - His: `The Architect` / `speaking`.
  - An empty one: `no signal` / `awaiting`.
- **The note under the doors:** `This browser is anomaly {tag}, known as {name}. Visits: {n}. First seen {today | n days ago}. Deepest chip reached: {chip}. {n} others on record. Screens without a signal are waiting for the next anomaly.`
- **The button:** `leave the room`.

### A Sentinel, and the locked terminal

- **The bar under the nav:** `SENTINEL`, then `LOCK`, `SEARCH`, `NO MATCH`, `STUNNED`, `DOWN` or its countdown.
- **The death screen:** `SIGNAL LOST` / `A Sentinel found you.` / `reconnecting at the top of the line…`
- **The backtick key while the terminal is locked:** `ACCESS DENIED`.

### The navigation chart (the parts you didn't pick)

- Degree marks along the top: `20°`, `40°`, `60°`, `80°`.
- The depth scale on the right: `0 m`, `0.4 km`, `2.1 km`.
- The caption `the storm wall`.
- The card's third line: `signal`, then the world's:

  | World           | Signal            |
  | --------------- | ----------------- |
  | The Fields      | `strong`          |
  | Broadcast Depth | `broadcast depth` |
  | Last City       | `clear`           |
  | 01              | `storm noise`     |
  | Room 303        | `code`            |
  | The White Room  | `perfect`         |
  | Mobil Ave       | `none`            |
  | Agent Smith     | `his`             |
  | The Source      | `gold`            |

- The card's kicker for the world you're in: `you are here`.

### During Agent Smith's takeover

- **The latency panel:**
  - Its gauges named `me`.
  - A heartbeat that flatlines, in place of the frame times.
  - `you’re helping me` in its header while you watch his sections.

## Back: each world's own

### The Tunnels (Broadcast Depth)

Nothing of its own; it only styled the parts above.

### The Fields

- **The bank's footer:** `0x0000 harvest row`, `0 pods holding`, `0 pods fading`, `64 ms harvest period`.
- **The bank's header:**
  - The address line reads `HARVEST row {address}` while it refreshes, and `CLAW row {address} col {column}` under the cursor.
  - The status word is `harvesting`, `fading` or `waiting for the harvest`.
- **The latency panel:** headed `power draw, live` / `this tab`, with four red meters in place of the gauges.
- **Skills lede:** `Every key hashes to one rack in the wide upper ring. If that rack is full it gets two choices in the ring below and takes the emptier one. Only when both are full does it sink to the chained feeds in the core.`
- **Writing lede:** `The graph lives in the silos. Only compressed vectors sit in RAM, so each hop between towers costs one disk read, and the CPU decides where to hop next.`
- **FAQ lede:** `Opening a question prefills the prompt in one pass, then decodes the answer token by token. Keys and values fill small pods scattered through the rack, the prompt's pods are shared by every answer, and the least recently used answer is drained when the rack is full.`
- **Over the blocks:** `KV pod rack · 24 pods × 4 tokens` and `24 free`.
- **Under the blocks:** `cache hits`, `tokens reused`, `pods drained`.
- **The writing panel's header:** `Grid console, this query` and `idle`.
- **The cistern:**
  - The caption `CROWN · YOUR LOOKUP STARTS HERE`.
  - The levels: `Ring 1` / `upper ring · 5 racks × 4 pods`; `Ring 2` / `two choices · the emptier rack`; `Core` / `chained feeds · rare`.
- **The log:**
  - `sealed` under each record.
  - `LSN 0001` and so on over each record.
  - `MANIFEST` on the last record.
  - Its title: `{n} pods sealed onto the feed. The rest of the manifest is on LinkedIn.`
  - The line before the papers: `Three published papers are filed in it too:`
- **Contact:**
  - The heading's caption: `Feed attached`.
  - Once you pick up: `Unplugged {mm}:{ss}. You're awake. Say hi below.`

### 01, the Machine City

- **The bank:**
  - Its name: `DRAM bank 0 · the fields`.
  - Its footer: `0x0000 harvester row`, `0 pods lit`, `0 pods dimming`, `64 ms harvest period`.
  - Its header: `HARVEST row` / `SOW row`, and `harvesting`, `dimming` or `awaiting the harvester`.
- **The latency panel:** four pylons in place of the gauges.
- **Skills lede:** `Every key hashes to one block in the upper city, just under the clouds. If that block is full it gets two choices in the mid-city and takes the emptier bin. Only when both are full does it fall to the chained hooks in the furnace depths.`
- **The result card's line:** `Every lookup starts at the clouds and falls only as deep as it has to.`
- **Writing lede:** `The graph lives on the SSD, down in the deep vaults. Only compressed vectors sit in RAM, in the mid-city, so each hop costs one disk read, and the CPU, up in the sky, decides where to hop next.`
- **The writing panel's rows:** `Sky · CPU` / `~1 ns · distance math`; `Mid-city · RAM` / `~100 ns · PQ codes + buffer`; `Deep vaults · SSD` / `~100 µs · one 4 KB sector per node`.
- **The cistern:**
  - The caption `cloud layer: your lookup starts here`.
  - The levels: `Upper city` / `under the clouds · 5 blocks × 4 slots`; `Mid-city` / `two choices · the emptier bin`; `Furnace depths` / `chained buckets · rare`.
- **The log:**
  - `grounded · fsync ok` under each record.
  - `CHECKPOINT · THE GATE` on the last one.
  - Its title: `{n} floors lit, each made durable before the next. The tower keeps climbing on LinkedIn.`
- **Under the face over the FAQ:** `Deus Ex Machina` and `listening` (`answering` while a question opens).
- **Contact, once you pick up:** `Link open · {mm}:{ss}. Say hi below.`

### Last City

- **The bank's header:** `REF row` / `WR row`, and `core refresh`, `draining` or `waiting for the core`.
- **The latency panel:** brass gauges, each with `MS` and its name.
- **Skills lede:** `Every key hashes to one block on the dock, the wide level at the top. If that block is full it gets two choices in the city below and takes the emptier bin. Only when both are full does it go all the way down, to the chains in the core.`
- **The result card's line:** `Every lookup starts at the dock and goes only as deep as it has to.`
- **The cistern:**
  - The caption `the dock: your lookup starts here`.
  - The levels: `The dock` / `level 1 · 5 blocks × 4 slots`; `The city` / `level 2 · two choices, emptier bin`; `The core` / `level 3 · chained buckets, rare`.
- **The log:** `logged · fsync ok` under each record, and `CHECKPOINT` on the last one.
- **The phone:** `DOCK COMMS` under `GATE 3`.
- **The gate, on arriving and leaving:** `dock clearance granted`, `gate sealed`.

### Mobil Ave

- **The bank:**
  - Its name: `Departures · DRAM bank 0`.
  - Its header: `REF row` / `WR row`, and `tubes striking`, `dimming` or `waiting for the train`.
- **The latency panel, as an arrivals board:**
  - Headed `Arrivals · frame time`.
  - Columns `line` / `due` / `status`.
  - Each row's status: `BOARDING`, `ON TIME`, `DELAYED` or `CANCELLED`.
- **Skills lede:** `Every key hashes to one bay on the platform. If that bay is full it gets two choices down on the track bed and takes the emptier siding. Only when both are full does it sink into the dark alcoves under the lip.`
- **The writing panel:**
  - Header: `Platforms and depots, this query`.
  - Rows: `Signal box` / `CPU · ~1 ns · distance math`; `Platforms` / `RAM · ~100 ns · PQ codes + buffer`; `Depots` / `SSD · ~100 µs · one 4 KB sector per node`.
  - Its buffers: `platform 0` to `platform 3`.
- **The cistern:**
  - The caption `platform: your lookup starts here`.
  - The levels: `Platform` / `level 1 · 5 bays × 4 seats`; `Track bed` / `level 2 · two choices, the emptier siding`; `Under the lip` / `level 3 · the dark alcoves · rare`.
- **The log:**
  - `STOP {number} · {year as a time}` over each record, e.g. `STOP 0001 · 20:19` for 2019.
  - `departed` under each record.
  - `END OF THE LINE` on the last one.
  - Its title: `{n} stops logged. The line runs on, on LinkedIn.`
- **The writing map's key:** `LINE MAP` / `writing · one hop, one read`.
- **By the contact heading:** `Trains only beyond this point`.
- **After the last bay:** `End of the line. This line runs in a loop: the tunnel comes out at the top of the same platform.` and the link `Walk through to the top`.

### Room 303

- **The bank's header:** `REF row` / `WR row`, and `refresh stream`, `decaying` or `waiting for the bus`.
- **The bank's own hex row addresses**, drawn down its edge.
- **The latency panel:** four green columns in place of the gauges.
- **The log:** `fsync ok · still` under each record.
- **The cistern:** `surface: every lookup starts here`.

### The White Room

- **The bank:**
  - Its name: `DRAM bank 0 · anomaly {tag}`, e.g. `DRAM bank 0 · anomaly 0xFF35`.
  - Its header: `SWEEP {address}` / `WRITE {address} col {column}`, and `vertical sweep`, `decaying` or `observing`.
- **The latency panel:** four monitors captioned `median`, `tail`, `far tail` and `worst`.
- **The vectorization panel:**
  - Its program header: `program · version 6`.
  - Its lane monitors: `lane 0` to `lane 3`.
- **Skills lede:** `Every key hashes to one block in the wide front yard. If that block is full it gets two choices in the backyard and takes the emptier bin. Only when both are full does it sink to the chained lists at the very bottom. Only the tip of the model stands above the floor; the levels are in its reflection.`
- **The cistern:** `scale model · 1 : 100`, `the floor: every lookup starts at the surface`, `in the reflection` and `700 units`.
- **The result card's monitor:** `lookup monitor · anomaly {tag}`.
- **The log:**
  - `version` / `{n}` over each record.
  - `sealed · durable` under each.
  - `being written` on the last.
  - Its title: `The seventh version is being written.`
  - The button: `Replay the versions` (shown in capitals).
- **The writing blueprint:** `DRAWING 06 · RETRIEVAL GRAPH`, `SCALE 1:1 · UNITS: HOPS`, `REV 6`.
- **The writing panel's monitors:** `monitor 1 · cpu`, `monitor 2 · ram`, `monitor 3 · ssd`.
- **The FAQ's monitor:** `version 6 · {tag}`.
- **The phone:** `INCOMING` (`LINE OPEN` once answered), `LINE 1`, `ANSWER`.
- **Contact, once you pick up:** `Line open {mm}:{ss}. The left door is yours.`
- **Under the doors:** `the left door`, `the right door`.
- **The wall's monitors:**
  - Captions: the visitor's tag, and `observing`, `test card`, `record` or `no signal`.
  - Bezels: `PROGRAM · CH 01`, `CH 0{n} · RECORD`, `THE ARCHITECT · ON RECORD`.
- **Its effects:** a frozen frame captioned `FRAME {nnnn} · {tag}`, and a watching screen captioned `observing · {tag}`.

### The Source

- **The bank's header:** `REF row` / `WR row`, and `refreshing`, `cooling` or `waiting for the bus`.
- **The latency panel:** four columns of light in place of the gauges.
- **Skills lede:** `Every key hashes to one block in the broad base of the tower. If that block is full it gets two choices higher up and takes the emptier bin. Only when both are full does it climb to the chained lists at the tip of the spire.`
- **The result card's line:** `Every lookup starts at the base and climbs only as high as it has to.`
- **The cistern:**
  - The caption `ground: every lookup starts at the gate`.
  - The levels: `Level 1` / `the base · 5 blocks × 4 slots`; `Level 2` / `the middle · two choices, emptier bin`; `Level 3` / `the spire · chained keys, rare`.
- **The log:** `fsync · burned in` under each record, and its title `{n} records burned in. The rest of the log lives on LinkedIn.`
- **The labels:** they flicker into gold code for a moment, then settle.

### Agent Smith

Nothing of his own.

## Changed, not removed (all back as they were)

- **Capitals:**
  - Every section's small label: `Right now`, `Research`, `Iceberg hashing`, `PagedAttention`.
  - The writing clusters: `DATABASES`, `MACHINE LEARNING`, `SYSTEMS`.
  - `Closest matches`.
  - The chart's region names: `THE MATRIX`, `LIMBO`, `THE REAL WORLD`, `SURFACE`.
  - Last City's nav, buttons and labels.
  - The White Room's buttons.

  All of these are back in capitals.

- **The other ledes:** all back to their full length.
- **Text I had written in place of what I removed:** gone again. That was:
  - `Move the cursor over the name to write to it.`
  - `Pick a skill, or type one.`
  - `The rest is on LinkedIn.`
  - `Evicted. Recomputed next time.`
  - `Connected. Say hi below.`
  - `You are {name}. First seen today.`
  - `Leave the room`
  - `Locked`
  - The level names `Front yard`, `Backyard`, `Chained buckets`.

## Kept from the cleanup (none of it text)

- **The writing search:** the pre-filled one found nothing. It now finds 3 matches.
- **The scroll packet's label:** it no longer clips at the left edge of the screen.
- **The papers list on the last log record:** it now has its own spacing.
- **The Tunnels:** the papers on the clipboard are dark text, so they can be read.
- **Mobil Ave:** the text stays readable while a train passes behind it.
- **Sound:** nothing is fetched before the first press (pushed separately).
