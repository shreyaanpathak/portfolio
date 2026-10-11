# 01, the Machine City: modules and images

What `city.js` loads once the page is up (`sky.js`, `parts.js`, `face.js`, `events.js` and `fx.js` together;
`CITY.ready` resolves with them), and the images the sky uses. `sky.js` draws with `towers.js` and `fore.js`. Where
the cloud images came from isn't recorded.

| File                             | What it is                                                                                                                                                                                                |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sky.js`                         | The sky behind the page: one fixed canvas, from the storm-lit sky and lightning through the far city to the near spires and the dark shapes at the edges, each layer at its own parallax; at most 30 fps. |
| `towers.js`                      | The city's architecture, drawn once per screen width: spires (a top over a body tile that repeats down), the far city, the edge shapes, and `goldify()` for their gold twins.                             |
| `fore.js`                        | The depth of the view, drawn by `sky.js` in its order: glows round the spires, the horizon's light and mist, ember lights, the cable masses framing the view, the platform under your feet.               |
| `parts.js`                       | The dressing on the page: the great spire behind the skills, and bolts arcing from each section's tower into its component when a burst arrives.                                                          |
| `face.js`                        | The swarm: the Deus Ex Machina's face of points over the FAQ, and the contact phone as a sphere of the same swarm.                                                                                        |
| `events.js`                      | The world's own events: lightning strikes (thunder after each), and, rarely, the gold sight that shows where the mainframe's door is.                                                                     |
| `fx.js`                          | The Matrix effects here: interference for a glitch, cracks like frozen lightning, a rabbit seen only in a flash, arcs on the Penrose loop, the arrival through the storm.                                 |
| `clouds.webp`, `clouds-lit.webp` | The cloud bank, plain and lit by lightning (`sky.js`, and the storm in `city.css`).                                                                                                                       |
