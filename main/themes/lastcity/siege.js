/* THE SIEGE, called in: once root has let Smith in (his act 2 or later), the Last City is under attack until the siege
   is won. A few seconds after you arrive the alarm sounds (alarm.js) and you're at the Nebuchadnezzar's helm in the
   dock (main/events/siege/game.js).
     won        it's remembered (story.siege), 01 Machine City unlocks, and you fly on there: the white of the break-out
                gives way to its storm.
     skipped    a phone or a small screen: the crew got you out. Counted as won.
     lost       the code rain, and you're back in the Last City; the alarm sounds again next time you come.
     aborted    (Escape) the same, without the rain. */
const S = window.STATE;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const name = () =>
  (window.MATRIX && window.MATRIX.me && window.MATRIX.me().name) || "stranger";

// is the Last City under attack?
export function due() {
  if (!S || window.top !== window) return false;
  const st = S.story.load();
  return (
    typeof st.smith.act === "number" && st.smith.act >= 2 && st.siege !== "won"
  );
}

// wait for the world's entrance to finish, then a few seconds of the city as it is, then the alarm and the siege
export async function run(SKIN) {
  if (!due()) return null;
  const html = document.documentElement;
  const game = import("../../events/siege/game.js").then(() => window.SIEGE);
  game.then((G) => G.preload()).catch(() => {}); // the models and textures load while you look round
  for (let i = 0; i < 200 && html.dataset.enter === "running"; i++)
    await wait(100);
  await wait(3200);
  while (document.hidden || document.querySelector("dialog[open]"))
    await wait(500); // not while you're away, or reading the chart
  html.classList.add("no-hunt"); // nothing else comes for you during the siege
  let G;
  try {
    G = await game;
  } catch (e) {
    console.error("lastcity: the siege failed to load", e);
    html.classList.remove("no-hunt");
    return null;
  }
  if (SKIN.alarm) await SKIN.alarm();
  let result;
  try {
    result = await G.start({ name: name() });
  } catch (e) {
    console.error("lastcity: the siege failed", e);
    result = "aborted";
  }
  if (result === "won" || result === "skipped") {
    S.story.patch((v) => {
      v.siege = "won";
    });
    S.themes.unlock("city");
    if (window.THEMES) {
      await window.THEMES.go("city");
      return result;
    }
    if (result === "won") await G.release();
  }
  html.classList.remove("no-hunt");
  return result;
}
