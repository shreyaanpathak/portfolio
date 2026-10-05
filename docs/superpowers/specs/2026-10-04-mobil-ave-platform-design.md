# Mobil Ave: the platform you walk along (design)

Date: 2026-10-04. Status: built 2026-10-05 (plan docs/superpowers/plans/2026-10-04-mobil-ave-platform.md). Replaces the tile-bay look shipped earlier (themes/mobil.css).

## Revision 2 (2026-10-05): the tiled look, walked sideways

Shrey preferred the original tiled Mobil Ave look and asked for it back, keeping the sideways walk. This revision
replaces the drawn reference station and the glass panels below; the rest of this document (the walk, the trolley's
runs, the Matrix effects following their bays) still holds.

- **The look:** the original tiled bay. Mint tile wall, a recessed housing of strip lights along the top, tiled
  pillars between the bays, the platform's edge with the row of dark alcoves along the foot, the enamel MOBIL AVE
  plaque on each section (platform number and section name). The boards, the adverts, the line map, the payphone and
  the tunnel mouth keep their earlier styles. No glass panels, no drawn reference station.
- **Layers:** the tiled wall, its lights and pillars are the scene behind the page (so the bays slide along it); the
  trolley runs in front of the wall and behind the content; the platform edge with the alcoves is in front of the
  trolley and hides its wheels.
- **The trolley's windows are see-through:** tinted glass with a reflection; through them you see the tiled wall
  behind. The lit inside of the car shows only through its doors when they open.
- **Every bay fits one screen on desktop:** walking is purely sideways. Each section has a layout for a wide, short
  bay (Projects in one row, Experience as a horizontal timeline, Skills and Writing side by side and scaled to fit,
  FAQ in two columns); anything still taller than the bay is scaled down to fit (never below 60%).
- **Panel shuffling, sideways:** now and then the next bay you walk into is a copy of one you already passed, its
  MOBIL sign reading LIMBO; it's gone once you walk on. Phones keep the original vertical swaps.
- Phones still scroll down; the tiled wall stays behind them, drifting sideways.

## What Shrey asked for

- The station is the background, drawn like the reference illustration: mint wall of vertical tiles, ceiling with
  strip lights, square pillars, MOBIL AVE lettered on the wall, benches, the platform edge, the dark green track bed
  with rails along the bottom.
- The page moves sideways, not down: scrolling walks you along the platform, bay to bay. A section taller than the
  screen scrolls down inside its bay before the walk continues.
- The site's content sits on foggy glass panels on top of the scene: the DRAM board and every other component, with
  the train going behind them. (Dropped for a day, then brought back by Shrey on 2026-10-05.)
- The near platform edge, the one you stand on, runs along the bottom of the screen in front of the trolley and
  hides its wheels.
- The train is the Boston Green Line trolley (cream body, green band along the bottom, black window band, rounded cab,
  destination sign), two articulated cars like the real line (four body sections in all; the car count is one
  constant). It is as tall as the screen and runs on the track behind the content: usually it passes through,
  sometimes it stops and opens its doors.

## Layers, back to front

1. **Scene** (`themes/mobil/scene.js`, fixed, full screen): the station. Drawn as SVG in repeating bays (one bay is
   two pillars, a MOBIL AVE sign and a bench), so it can be as long as the page. Bottom ~28% of the screen is the
   track bed and rails. The strip lights flicker now and then (the existing station.js lamp behaviour, moved here).
2. **Trolley** (`themes/mobil/trolley.js`, replaces today's unshipped `cars.js` and `express.js`): runs on the
   track, its full height the height of the screen. Through: about 3 s, shudder. Stop (1 in 3): brakes in, doors
   open, waits about 4 s, closes, pulls out. Every 40 to 80 s through the Matrix scheduler, never while the chart is
   open, never with reduced motion. It replaces the old in-front `train` event (train.js `pass`), which is removed.
3. **Glass** (the sections): each section's content is one frosted panel: `backdrop-filter: blur()`, a light mint
   tint, a bright edge, a soft shadow. The components inside keep their Mobil Ave styles (the dark boards, the
   adverts, the line map, the payphone). The trolley is seen blurred through the glass.
4. **Near edge** (`scene.js`, in front of the trolley, behind the glass): the edge of the platform you stand on,
   along the bottom of the screen from 86% of its height down; the trolley's wheels run behind it.

## Walking sideways (desktop, 1200 px and wider)

`themes/mobil/rail.js`, only in this world.

- The page keeps its native vertical scroll (so the wheel, trackpad, keyboard, scrollbar and every script that reads
  `scrollY` keep working). `<main>` is pinned to the screen and the sections sit side by side, one screen wide each.
- Scroll position maps to a path: for each section, first a sideways move to it (one screen width of scroll), then,
  if its content is taller than the screen, a vertical scroll inside it. The page's height is set to the length of
  that path.
- The scene moves sideways with the sections, so each section stands in its own bay of the platform.
- Links to a section (`#skills`, the nav, the chart) go to that section's place on the path. Tabbing into a section
  off screen brings it into view.
- The vertical bus and its chips are hidden in this world; the platform strip along the top (today's phone `.mbus`)
  shows which platform you're on and how far along you are, on desktop too.
- The last bay is the tunnel mouth with the payphone; past it, the existing tunnel loop brings you back to platform 01.

## Phones and narrow screens (under 1200 px)

The page scrolls down as normal; the scene stays behind it and drifts sideways as you scroll.
Sideways walking on a phone would mean turning vertical swipes into sideways movement, which fights the browser.

## What goes

From today's `mobil.css`: the tiled section backgrounds, per-section strip lights, enamel plaques, edge pillars,
alcove lip, and the section-top light pool. The platform number and section are said by the MOBIL AVE signs in the
scene and by the platform strip along the top.

## Risks to check

- Matrix effects that place things with page coordinates (crack, wrong panel, swaps, glimpse, impossible): each is
  tested in the sideways layout; any that can't work there is switched to screen coordinates or turned off in this
  world.
- Reveal-on-scroll (`.rv`) uses IntersectionObserver, which follows transforms; to be confirmed.
- Text over the scene and the trolley: checked for contrast at every bay, with the trolley passing and stopped.

## Build order (the live page is never broken)

1. scene.js and trolley.js, tested on their own page-free harness.
2. rail.js and the new styles behind a flag (`?rail=1`), tested at 1440 and 375.
3. Switch Mobil Ave over, remove the old tile-bay styles and the old train event, push.

## Testing

Chrome via Playwright at 1440 x 900 and 375 x 812: walk the whole path (wheel and keyboard), every nav link, the
chart's Set course into Mobil Ave, the trolley through and stopping, each Matrix effect, the tunnel loop, the 404
coming back, no horizontal page overflow on phones, frame rate while the trolley passes.
