/* THE FIGHT, called in: in the Agent Smith world, once you've connected to the mainframe (story.mainframe), he's
   waiting. A few seconds after you arrive the street comes up over the page and it starts (film.js).
   Won (you let him in, and he burned): he's beaten. The infection is gone from every world (story.smith.act 'done',
   no worlds left his), the page's copies burn back to gold, The Source unlocks and you're taken there (applied).
   His own world keeps what's left of him. Abandoned (Escape): he waits for next time. */
const S = window.STATE,
  html = document.documentElement;
const ORDER = () =>
  (window.SMITH && window.SMITH.ORDER) || [
    "hero",
    "now",
    "projects",
    "skills",
    "experience",
    "writing",
    "faq",
    "contact",
  ];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const name = () =>
  (window.MATRIX && window.MATRIX.me && window.MATRIX.me().name) || "stranger";

export function due() {
  if (!S || window.top !== window) return false;
  const st = S.story.load();
  return st.mainframe === "done" && st.smith.act !== "done";
}

export async function run() {
  if (!due()) return null;
  for (let i = 0; i < 120 && html.dataset.enter === "running"; i++)
    await wait(100);
  await wait(2400);
  while (document.hidden || document.querySelector("dialog[open]"))
    await wait(500);
  html.classList.add("no-hunt");
  window.SMITH_STREET_PAUSE = true;
  let r = "aborted";
  let from;
  try {
    const f = sessionStorage.getItem("fight.from");
    if (f) from = +f;
    sessionStorage.removeItem("fight.from");
  } catch {
    /* storage is blocked (a private window): go on without it */
  } // (a test can start it further in; otherwise the checkpoint's)
  try {
    await import("./film.js");
    r = await window.FIGHT.start({ name: name(), from });
  } catch (e) {
    console.error("fight: failed to start", e);
    if (window.SFX) window.SFX.hold(false); // (the page's own sound back: film.js held it)
  }
  if (r === "won") {
    await cure();
    return r;
  }
  window.SMITH_STREET_PAUSE = false;
  html.classList.remove("no-hunt");
  return r;
}

// he's beaten: everything he took comes back, gold first
async function cure() {
  S.story.patch((v) => {
    v.smith.act = "done";
    v.smith.worlds = {};
    v.smith.taken = [];
    v.fight = "won";
    v.scar = true;
  }); // (scar: where he was, for good: smith/early.js)
  S.themes.unlock("source");
  S.themes.set("source"); // (a reload from here on lands in The Source)
  try {
    const { copyWave, restoreSection } = await import("../smith/copy.js");
    ORDER().forEach((id, i) => {
      const sec = document.getElementById(id);
      if (sec)
        setTimeout(
          () =>
            copyWave(sec, {
              gold: true,
              ms: 1400,
              mid: () => restoreSection(sec),
            }),
          500 + i * 180,
        );
    });
  } catch (e) {
    console.warn("fight: the page could not burn back", e);
  }
  await window.FIGHT.release();
  html.classList.add("sm-cured");
  await wait(2600);
  if (window.THEMES && window.THEMES.go) window.THEMES.go("source");
  else {
    S.themes.set("source");
    location.reload();
  }
}
