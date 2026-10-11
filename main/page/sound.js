/* THE PAGE'S SOUND: the speaker in the nav (sound on or off, remembered: shared/sfx.js), the world under the page
   (SKIN.sound: its ambience, how loud, the sound of arriving in it) and the data's hum beneath everything, unless the
   world has none.
     SKIN.sound = {bed:'amb_depth', vol:.5, enter:'hatch', hum:true}   (each part optional)
   init() receives the page's shared context from page/main.js. */
import { sfx } from "../shared/sfx.js";

export const HUM = { name: "hum_data", vol: 0.22 };
const BED_VOL = 0.5;

export default function init({ $, SKIN }) {
  $(".nav-r").insertBefore(sfx.button("con-btn"), $("#conBtn"));
  const world = SKIN.sound || {};
  if (world.hum !== false) sfx.bed(HUM.name, { vol: HUM.vol });
  if (world.bed) sfx.bed(world.bed, { vol: world.vol ?? BED_VOL });
  if (world.enter) sfx.play(world.enter, { vol: 0.7 }); // (heard only if audio's already allowed: arriving from another world)
}
