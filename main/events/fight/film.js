/* THE FIGHT, the film: the last fight of the trilogy, you against him in the rain, chapter by chapter (the spec's eleven
   beats). It runs full screen over the Agent Smith world, in the street from the world behind the page
   (themes/smith/street.js), first person while you fight and third-person shots for the set pieces (cine.js).
     you         your body, your controls (you.js, controls.js)
     him         his body (him.js) and his side of it (smith-ai.js)
     the combat  combat.js keeps the clock and says what lands; this draws what it says: water off every blow, a ring
                 of code through the rain, the view knocked, the glass cracking, the lightning
     chapters    async functions (chapters/*.js), each its own checkpoint: lose one (your health gone) and one plain
                 line and a "Try again" button start it again, both of you whole
   window.FIGHT = {start({name, from}) -> Promise<'won' | 'aborted'>, release()}. Escape, then Escape again, abandons it
   (it waits for you next time). window.__film: the director's state, for the tests.
   Without WebGL there's no street: his words, the button, and the burn of the page itself. */
import * as THREE from "three";
import { makePost } from "./post.js";
import { makeHUD } from "./hud.js";
import { makeFX } from "./fx.js";
import { loadMoves } from "./moves.js";
import { makeCombat, RULES } from "./combat.js";
import { makeAutoBlock } from "./blocks.js";
import { store } from "../../matrix/visitor.js";
import {
  beatIndex,
  resetTempo,
  stepTempo,
  lockBeats,
  syncBeats,
} from "./beat.js";
import { createDuel } from "./duel.js";
import { moveName } from "./names.js";
import { makeCodeBar } from "./bars.js";
import { makeVitals } from "./vitals.js";
import { makeSound } from "../../shared/sound.js";
import { useSatoshi } from "../../shared/fonts.js";
// the kinds of move that are blows (their swing is heard as they start)
const ATTACK_KINDS = new Set(["punch", "kick", "special", "combo"]);
// the street's lamps that light the bodies: those round where the fight is (z, m; the others keep their glow)
const LIT = [-42, -12];
import { makeYou } from "./you.js";
import { makeHim } from "./him.js";
import { makeSmithAI } from "./smith-ai.js";
import { makeControls } from "./controls.js";
import { makeCine } from "./cine.js";
import { makeCrowd } from "./crowd.js";
import { makeBrawl, CROWD } from "./brawl.js";
import { makePole } from "./pole.js";
import { makeOrbit } from "./orbit.js";
import { makeGyro } from "./gyro.js";
import { CHAPTERS as STREET } from "./chapters/street.js";
import { CHAPTERS as AIR } from "./chapters/air.js";
import { CHAPTERS as BUILDING } from "./chapters/building.js";
import { CHAPTERS as SKY } from "./chapters/sky.js";
import { CHAPTERS as CRATER } from "./chapters/crater.js";
import { CHAPTERS as END } from "./chapters/end.js";
import { hisAt, toughAt } from "./chapters/health.js";

// 1 the walk, 2 the squall, 3 the launch, 4 the air, 5 the building, 6 the second collision, 7 the sky,
// 8 the crater, 9 the counterattack, 10 his rage, 11 the end
const CHAPTERS = [...STREET, ...AIR, ...BUILDING, ...SKY, ...CRATER, ...END];
// checkpoints across visits (browser storage, guarded: it may be unavailable): the furthest chapter begun, and those won
const SAVE = "fight.v1";
const saved = {
  load() {
    try {
      const v = JSON.parse(localStorage.getItem(SAVE) || "null") || {};
      return {
        reached: v.reached || 1,
        won: Array.isArray(v.won) ? v.won : [],
      };
    } catch {
      return { reached: 1, won: [] };
    }
  },
  put(v) {
    try {
      localStorage.setItem(SAVE, JSON.stringify(v));
    } catch {
      /* storage is blocked (a private window): go on without it */
    }
  },
};
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const webgl = () => {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
};
const STOP = Symbol("stop");
// a chapter cut short (lost, given up, skipped) unwinds by rejecting its waits with STOP; one nobody was awaiting yet
// (a shot begun, to be awaited later) isn't an error
const quiet = (e) => {
  if (e.reason === STOP) e.preventDefault();
};
// the glass cracks when you're knocked down or thrown a long way (a set piece's throw), or when one of his big
// wound-up attacks lands because you didn't get out of its way: never for an ordinary blow, you're too strong for that
const THROWN = new Set(["knockdown", "hammer_thrown"]),
  LONG = new Set([
    "heavy_hit",
    "kick_spin_heel",
    "kick_jump_spin",
    "kick_jump_front",
    "kick_axe",
    "cannon_hit",
    "ball_slam",
  ]);
// what you press that the combat hears (the rest the chapters or the director take)
const ACTS = new Set(["punch", "kick", "drive", "turn", "lift", "floor"]);
function css() {
  useSatoshi();
  const href = new URL("./fight.css", import.meta.url).href;
  if (![...document.styleSheets].some((s) => s.href === href)) {
    const l = document.createElement("link");
    l.rel = "stylesheet";
    l.href = href;
    document.head.appendChild(l);
  }
}

export async function start({ name = "stranger", from } = {}) {
  // (from: a chapter to start at; left out, the checkpoint's)
  addEventListener("unhandledrejection", quiet);
  css();
  // start-up, timed: each step's milliseconds (BOOT.steps: [name, ms]), for the tests and for finding what's slow
  const BOOT = { t0: performance.now(), last: performance.now(), steps: [] },
    boot = (label) => {
      const n = performance.now();
      BOOT.steps.push([label, Math.round(n - BOOT.last)]);
      BOOT.last = n;
    };
  const small = matchMedia("(max-width: 700px), (pointer: coarse)").matches;
  const root = document.createElement("div");
  root.setAttribute("role", "application");
  root.setAttribute("aria-label", "The fight with Agent Smith.");
  root.className = "ff ff-cut"; // (ff-cut: no HUD while it loads and until the fight's begun)
  root.innerHTML = `<canvas class="ff-cv"></canvas><canvas class="ff-crack"></canvas><canvas class="ff-burn"></canvas><i class="ff-red"></i><i class="ff-flash"></i>
    <div class="ff-hud"><div class="ff-help" role="status"></div><div class="ff-count" aria-hidden="true"></div><canvas class="ff-dram" role="img"></canvas><div class="ff-say" role="status" aria-live="polite"></div>
    <button type="button" class="ff-let" disabled>Let him in</button></div>
    <div class="fx-bars" aria-hidden="true"><div class="fx-bar you"><svg class="fx-panel" viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M 5 0 L 100 0 L 100 32 L 95 40 L 0 40 L 0 8 Z"/></svg><em class="fx-pct">100</em><div class="fx-bar-in"><span></span><canvas class="fx-code"></canvas></div></div><div class="fx-bar him"><svg class="fx-panel" viewBox="0 0 100 40" preserveAspectRatio="none"><path d="M 0 0 L 95 0 L 100 8 L 100 40 L 5 40 L 0 32 Z"/></svg><div class="fx-bar-in"><span>Smith</span><canvas class="fx-code"></canvas></div><em class="fx-pct">100</em></div></div>
    <p class="fx-goal" role="status"></p>
    <div class="fx-lost" role="alertdialog" aria-label="You lost this round"><p>He beat you this time.</p><button type="button">Try again</button></div>
    <div class="fx-lost fx-resume" role="dialog" aria-label="Carry on"><p></p><div><button type="button" class="on-carry">Carry on</button> <button type="button" class="on-start">From the start</button></div></div>
    <button type="button" class="fx-skip" aria-label="Skip this part">Skip</button>`;
  document.body.appendChild(root);
  document.documentElement.classList.add("ff-on");
  requestAnimationFrame(() => root.classList.add("on"));
  const H = makeHUD(root, { reduce });
  const vitals = makeVitals(root); // (your body in the chair, bottom left: vitals.js)
  // you: the visitor, by the name the site gave them (passed in; or as this browser keeps it; or a stranger)
  const NAME =
    name !== "stranger" ? name : (store.load() || {}).name || "stranger";
  root.querySelector(".fx-bar.you span").textContent =
    NAME.charAt(0).toUpperCase() + NAME.slice(1); // (your name, as a name: sentence case, no spaced capitals)
  const $ = (s) => root.querySelector(s);
  let smithG = null,
    youG = null;
  if (webgl()) {
    try {
      const { model } = await import("../../models/use.js");
      [smithG, youG] = await Promise.all([model("smith"), model("you")]);
    } catch (e) {
      console.warn("fight: no models", e);
    }
  }
  if (!smithG || !youG) return plain(root, H, NAME);
  boot("models");

  /* ---------- the street, the post, the crowd ---------- */
  const { createStreet } = await import("../../themes/smith/street.js"),
    { makeCodeRing } = await import("../../themes/smith/code.js"),
    { gpu } = await import("../siege/budget.js");
  const ST = createStreet({
    canvas: $(".ff-cv"),
    quality: small ? "low" : "high",
    agents: 0,
    lit: LIT,
  });
  const { renderer, scene, camera } = ST;
  camera.fov = 90;
  camera.far = 300;
  camera.updateProjectionMatrix(); // (your eyes: you.js)
  boot("street");
  await Promise.race([ST.ready, new Promise((r) => setTimeout(r, 3000))]);
  boot("street ready");
  const post = makePost(THREE, renderer, scene, camera),
    U = post.U;
  // the sound (shared/sound.js: main/sound/'s clips): the rain always, the blows and the set pieces' moments as they come;
  // every sound slows with the fight's slowdowns, and muffles deep in a slow-mo (slowSound)
  const SND = makeSound({
    base: new URL("../../sound/", import.meta.url).href,
    only: (n) => !n.startsWith("amb_"),
  }); // (not the worlds' ambiences)
  const SILENCED = !!window.STATE && window.STATE.sound.on() === false; // (the visitor turned sound off: shared/sfx.js's speaker)
  if (window.SFX) window.SFX.hold(true); // (the page's beds and music wait till the fight's over: start.cleanup)
  // the music, the whole film through (looping), from when the scene's loaded and the film begins; the beat locked to
  // its beat map (tools/beatmap.py)
  const MUSIC = new URL("../../sound/music/neodammerung", import.meta.url).href;
  let music = null;
  fetch(MUSIC + ".json")
    .then((r) => r.json())
    .then((m) => lockBeats(m.beats, m.dur))
    .catch(() => {}); // (none: the beat keeps its own tempo)
  const MARK_SOUNDS = {
    copy: "slime",
    burst: "burst",
    pole: "tear",
    wall: "masonry",
    thrown: "fall",
    landed: "boom",
    collision: "boom",
    hole: "masonry",
    blast: "masonry",
    window: "glass",
    crater: "boom",
    comet: "boom",
    tackle: "fall",
    buried: "masonry",
    battering: "masonry",
    kick: "kick",
    punch: "punch_heavy",
    uppercut: "punch_heavy",
    snap: "kick",
    skyward: "kick",
    cannon: "glass",
  }; // (the cannonball shattering the rain)
  const RAIN_VOL = 0.22; // (the rain's loudness: under the music and the blows)
  // the downpour over the rain where the film's heaviest (by chapter: its share of DOWNPOUR.vol), and the rain on the roof
  // indoors (ROOF_VOL, as the street's rain fades out)
  const DOWNPOUR = {
      vol: 0.16,
      by: { 2: 1, 3: 1, 6: 1, 7: 0.8, 9: 0.8, 10: 1 },
    },
    ROOF_VOL = 0.2;
  const COAT_VOL = 0.12; // (the rain on your coat, close, under the street's)
  let rainLoop = null,
    heavyLoop = null,
    roofLoop = null,
    coatLoop = null,
    droneLoop = null,
    warbleLoop = null,
    windLoop = null,
    lastBeat = -1;
  let running = false;
  ST.onThunder((th) => {
    if (running) SND.play("thunder", { vol: 0.3 + 0.5 * th.strength });
  }); // (one clap a strike, as late and as loud as it's near: storm.js)
  // the sonic boom (there's no recording of one free to use): a low boom, an explosion slowed down, and the air rushing
  const SONIC = new Set(["leap", "dive", "rush"]);
  function sonic() {
    SND.play("boom", { vol: 1 });
    SND.play("explode", { vol: 0.7, rate: 0.55 });
    SND.play("wind", { vol: 0.8, rate: 1.4 });
  }
  // the coat in a spin: a turning move of yours or his
  const SPINS =
    /spin|whirl|vault|round|wing|tail|backfist|hop|lapsau|pull|twist|whip|sweep/;
  const resize = () => {
    ST.resize();
    post.resize();
  };
  addEventListener("resize", resize);
  resize();
  // the fight's effects in a group of their own (the orbit's tumble turns them with the bodies: gyro.js)
  const fxRoot = new THREE.Group();
  scene.add(fxRoot);
  const FX = makeFX(THREE, fxRoot, { reduce }),
    rings = makeCodeRing(THREE, fxRoot);
  const Z0 = -26,
    G = gpu(renderer);
  const crowd = makeCrowd(THREE, scene, smithG, {
    count: small ? 90 : G.integrated ? 140 : 360,
    W: 14,
    z0: Z0 + 30,
    z1: Z0 - 56,
  });

  /* ---------- the two of you, and the fight between you ---------- */
  boot("crowd");
  const moves = await loadMoves(THREE, { smith: smithG, you: youG });
  boot("moves");
  const events = [],
    marks = [],
    ear = [];
  let ai = null,
    brawl = null,
    orbit = null,
    gyro = null,
    duel = null,
    ctx = null,
    ft = 0,
    rt = 0; // (the fight's clock and the real one; see below)
  const W0 = performance.now() / 1000;
  let wLast = 0; // (the street, the rain with it, runs on the fight's clock: it slows with it)
  const combat = makeCombat({
    THREE,
    moves,
    on: (type, e) => {
      events.push({ type, ...e, t: ft });
      if (ai) ai.hear(type, e);
      if (brawl) brawl.hear(type, e);
      if (orbit) orbit.hear(type, e);
      if (duel) duel.hear(type, e);
      react(type, e);
      ear.slice().forEach((x) => x.type === type && x.fn(e));
    },
  });
  const controls = makeControls(root, { touch: small });
  const STREETB = (f) => {
    f.pos.x = Math.max(-12.5, Math.min(12.5, f.pos.x));
    f.pos.z = Math.max(Z0 - 40, Math.min(Z0 + 32, f.pos.z));
    if (f.flying) f.pos.y = Math.max(1, Math.min(40, f.pos.y));
  };
  const you = makeYou(THREE, scene, youG, moves, combat, {
    camera,
    controls,
    reduce,
    bounds: (f) => ctx.bounds && ctx.bounds(f),
  });
  you.fighter.autoBlock = makeAutoBlock({ moves, chance: RULES.autoBlock }); // most of his ordinary blows, blocked for you (kung fu)
  you.fighter.stepIn = true; // and your blows step you in to him (freeflow)
  you.fighter.cats = true; // and a right click is your choice: drive, turn, lift, take him down
  resetTempo(); // (the beat's own tempo, till the music's beat map is in)
  const him = makeHim(THREE, scene, smithG, moves, combat, {
    look: (out) => you.eye(out),
  });
  ai = makeSmithAI({
    combat,
    him: him.fighter,
    you: you.fighter,
    moves,
    on: (type, e) => {
      events.push({ type, ...e, t: ft });
      if (type === "punish") sayPunish(e.why);
      if (duel) duel.hear(type, e);
      ear.slice().forEach((x) => x.type === type && x.fn(e));
    },
  });
  duel = createDuel({
    you: you.fighter,
    him: him.fighter,
    combat,
    ai,
    hud: H,
    moves,
    onTaken: () => {
      FX.badgePop();
      SND.play("code_sweep", { vol: 0.6 }); // (the gold code bursting out, heard sweeping past)
    },
  }); // (one on one: Snaps, plates, bullet time's combo; the lexicon: docs/fight-lexicon.md)
  ai.stop();
  you.lock(him.fighter);
  const cine = makeCine(THREE, camera, { reduce, you, controls });
  const pole = makePole(THREE, scene);
  orbit = makeOrbit({ combat, a: you.fighter, b: him.fighter }); // (an exchange in the air: the chapters turn it on)
  gyro = makeGyro(THREE, { reduce }); // (the orbit tumbling every way up: the air turns it on)   // (the lamp post you tear out of the road in the brawl)
  // the brawl's Smiths (chapter 2's crowd): their bodies, their AIs, the director's turns
  brawl = makeBrawl(THREE, scene, smithG, moves, combat, crowd, {
    look: (out) => you.eye(out),
    you,
    hp: 0.05,
    max: CROWD.max,
    turns: CROWD.turns,
    ai: (f) =>
      makeSmithAI({
        combat,
        him: f,
        you: you.fighter,
        moves,
        on: (type, e) => {
          events.push({ type, ...e, t: ft });
          if (type === "punish") sayPunish(e.why);
        },
      }),
  });

  /* ---------- time: the fight's clock (slowed, for bullet time and the set pieces) and the chapters' waits ---------- */
  let slowK = 1,
    slowGoal = 1,
    slowRate = 4,
    shakeK = 0,
    pushT = -1;
  const pushC = new THREE.Vector3(),
    timers = [],
    tickers = [];
  let token = null,
    chapter = 0,
    runs = 0,
    result = null,
    aborted = false,
    abortFn = null,
    skipFn = null;
  const alive = (t) => {
    if (!t || t.dead) throw STOP;
  };
  function wait(s, { real = false } = {}) {
    const t = token;
    alive(t);
    return new Promise((resolve, reject) =>
      timers.push({ at: (real ? rt : ft) + s, real, resolve, reject, t }),
    );
  }
  async function until(pred, { timeout = Infinity, step = 0 } = {}) {
    const t = token,
      end = rt + timeout;
    while (!pred()) {
      alive(t);
      if (rt >= end) return false;
      await new Promise((res, rej) =>
        timers.push({
          at: rt + step,
          real: true,
          resolve: res,
          reject: rej,
          t,
        }),
      );
    }
    alive(t);
    return true;
  }
  const waiters = [];
  function input(names, { timeout = Infinity } = {}) {
    const t = token;
    alive(t);
    return new Promise((resolve, reject) => {
      const w = { names: new Set(names), resolve, reject, t };
      waiters.push(w);
      if (timeout < Infinity)
        timers.push({
          at: rt + timeout,
          real: true,
          resolve: () => {
            const i = waiters.indexOf(w);
            if (i >= 0) {
              waiters.splice(i, 1);
              resolve(null);
            }
          },
          reject,
          t,
        });
    });
  }

  /* ---------- what you press ---------- */
  let fading = false; // (V: the view's fade under way)
  let taunting = 0; // he's down: when (real seconds) you taunt him, by yourself (TAUNT_AFTER on)
  function press(a) {
    const w = waiters.filter((x) => x.names.has(a));
    w.forEach((x) => {
      waiters.splice(waiters.indexOf(x), 1);
      x.resolve(a);
    });
    if (a === "abort") {
      aborted = true;
      if (abortFn) abortFn();
      return;
    }
    if (a === "skip") {
      if (skipFn) skipFn();
      return;
    }
    if (a === "view") {
      if (!cine.active && !fading) {
        fading = true;
        H.fade(() => {
          if (!cine.active) you.switchView();
        }).then(() => {
          fading = false;
        });
      }
      return;
    }
    if (!ctx.free || !running) return;
    const f = you.fighter,
      focus = combat.clock.focus && combat.clock.focusBy === f;
    if (focus && a === "punch_hold") {
      combat.act(f, "special_cannon");
      return;
    }
    if (a === "punch_release" && f.special) {
      combat.act(f, "special_release");
      return;
    }
    if (taunting) return; // (him down: you taunt him yourself, a moment on; nothing else counts till then)
    if (duel.press(a)) return; // (his telegraph's combo)
    if (ACTS.has(a)) combat.act(f, a);
  }
  controls.on((a) => press(a));

  /* ---------- what the blows look like ---------- */
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
    tmp = V(),
    up = V(0, 1, 0);
  const towers = ST.towers.children.filter(
    (t) => Math.abs(t.position.z - Z0) < 40,
  );
  const shown = {}; // how many times each state's hint has been said
  // his punishment, explained in his voice: what he says when he punishes your Snapping on with a plate up, or the
  // wrong key on it (the lines taken in turn; the first always said, then at most one every PUNISH_SAY.gap real seconds, never
  // over a cinematic)
  const PUNISH_SAY = {
    gap: 10,
    ms: 1500,
    lines: {
      snaps: [
        `You're predictable, ${NAME}.`,
        "Again? I saw that one coming.",
        "The same blow, over and over. How human.",
      ],
      plate: ["Wrong one.", `Not that, ${NAME}.`, "You read me wrong."],
    },
  };
  const punishSaid = { at: -Infinity, n: { snaps: 0, plate: 0 } };
  function sayPunish(why = "snaps") {
    const lines = PUNISH_SAY.lines[why];
    if (!lines || cine.active || rt - punishSaid.at < PUNISH_SAY.gap) return;
    punishSaid.at = rt;
    H.say(lines[punishSaid.n[why]++ % lines.length], { ms: PUNISH_SAY.ms });
  }
  let fought = false; // (you've been free to fight at least once: before that, the opening and the loading, no HUD)
  const TAUNT_AFTER = 0.9;
  // a blow landing on him in slow motion: his body takes it at its own speed for a moment (IMPACT.real seconds), then
  // the rest of it carries on slowed, easing back over IMPACT.ease (only while time's slowed past IMPACT.below)
  const IMPACT = { real: 0.16, ease: 0.25, below: 0.8 };
  let stateHint = false; // (a hint of the fight's showing: the strong next for the state he's in)
  let impact = null,
    paceNow = 1; // (the real second the blow landed; the fight's pace this frame, every slowdown in it)
  let broken = null,
    gold = 0; // (gold: golden blasts shown, for the tests)
  function stepImpact() {
    if (impact === null) return;
    const hf = him.fighter,
      since = rt - impact,
      full = 1 / Math.max(0.05, paceNow);
    if (since > IMPACT.real + IMPACT.ease) {
      hf.scale = 1;
      impact = null;
      return;
    }
    const u = since <= IMPACT.real ? 0 : (since - IMPACT.real) / IMPACT.ease;
    hf.scale = full + (1 - full) * u * u;
  }
  function stepTaunt() {
    if (!taunting || rt < taunting || !combat.free(you.fighter)) return;
    taunting = 0; // (you finish what you're doing first)
    const g = him.fighter;
    g.down = 1.1;
    g.state = { name: "ground", until: combat.clock.t + 2 };
    combat.beckon(you.fighter);
  }
  function crack() {
    if (you.mode !== "fp") return;
    const r = Math.min(innerWidth, innerHeight) * 0.3;
    H.crack(
      innerWidth / 2 + (Math.random() * 2 - 1) * r,
      innerHeight / 2 + (Math.random() * 2 - 1) * r * 0.7,
    );
  }
  // what each blow sounds like: a hit by its kind and weight, a block, a parry, yours stopped, the beat's answer, a miss
  function hear(type, e) {
    if (type === "hit") {
      const m = moves.def(String(e.move)),
        heavy = (e.force || 1) >= 2,
        onYou = e.to === you.fighter.id; // (his landing on you: the getting-hit ones; heavy, the heavy)
      SND.play(
        onYou
          ? heavy
            ? "punch_heavy"
            : "hurt"
          : m && m.kind === "kick"
            ? "kick"
            : heavy
              ? "punch_heavy"
              : "punch",
        { vol: heavy || onYou ? 1 : 0.85, rate: 0.93 + Math.random() * 0.14 },
      );
    } else if (type === "block") {
      SND.play(
        e.beat
          ? "deflect"
          : e.broken
            ? "guard_break"
            : e.from === "you"
              ? "blocked"
              : "block",
        { vol: 0.8 },
      );
      if (e.broken) SND.play("shimmer", { vol: 0.6 });
    } else if (type === "parry") SND.play("parry");
    else if (type === "guard_break") {
      SND.play("guard_break");
      SND.play("shimmer", { vol: 0.6 });
    } else if (type === "whiff") SND.play("swing", { vol: 0.5 });
    else if (type === "start") {
      const m = moves.def(String(e.move));
      if (m && ATTACK_KINDS.has(m.kind))
        SND.play("swing", { vol: 0.35, rate: m.kind === "kick" ? 0.8 : 1.1 });
      if (
        m &&
        (e.f === "you" || e.f === "smith") &&
        (m.kind === "kick" || SPINS.test(String(e.move)))
      )
        SND.play("cloth", { vol: 0.45 });
    } else if (type === "down") SND.play("fall", { vol: 0.9 });
    else if (type === "escape" || type === "clear")
      SND.play("burst", { vol: 0.6 });
  }
  function react(type, e) {
    hear(type, e);
    markYours(type, e);
    if (type === "start" && e.f === "you") vitals.strike(); // (your breath quickens; by id, as the sounds do: this can hear you before you exist)
    if (type === "hit") {
      if (e.to === him.fighter.id && paceNow < IMPACT.below) impact = rt; // (in slow motion: he takes it at full speed a moment)
      const p = e.point || him.body.chest(V()),
        k = Math.sqrt(e.force || 1);
      FX.spray(
        p,
        tmp
          .copy(e.dir || up)
          .add(V(0, 0.45, 0))
          .normalize(),
        Math.round((small ? 60 : 120) * k),
      );
      if (e.to === you.fighter.id) {
        hitArc(e);
        vitals.hurt(k);
        H.red(Math.min(1, 0.45 + k * 0.25), 520);
        U.uAb.value = Math.max(U.uAb.value, 0.8 + k * 0.3);
        shake(0.5 + k * 0.3);
        you.kick(e.point, e.force, e.part);
        if (LONG.has(String(e.move).replace(/_m$/, ""))) crack();
      } else {
        U.uAb.value = Math.max(U.uAb.value, 0.35 * k);
        shake(0.15 * k);
      }
    } else if (type === "block") {
      const p = e.point || him.body.chest(V());
      FX.spray(p, up, small ? 25 : 50);
      if (e.broken) guardBroken(e);
    } else if (type === "parry") {
      slow(0.35, 3);
      setTimeout(() => slow(1, 3), reduce ? 200 : 520);
    } else if (type === "guard_break") {
      guardBroken(e);
    } else if (
      type === "state" &&
      e.f === him.fighter.id &&
      e.name === "ground" &&
      ctx.free &&
      running
    ) {
      taunting = rt + TAUNT_AFTER;
      him.fighter.down = 1e9; // (down: he stays there till you taunt him)
    } else if (type === "state" && e.f === foe.fighter.id) {
      if (e.from === you.fighter.id) special();
      const n = "st_" + e.name;
      shown[n] = (shown[n] || 0) + 1;
      if (shown[n] <= 3) {
        controls.hint(n, true);
        stateHint = true;
      } // the strong next, said three times at most
    } else if (type === "open") {
      const g = e.to === foe.fighter.id ? foe : null;
      if (g) rings.ring(g.body.chest(V()), { size: 1.1, life: 0.45 });
      H.flash(0.18, 220);
      if (!broken) {
        slow(0.5, 10);
        setTimeout(() => slow(1, 4), reduce ? 150 : 300);
      } // (a guard broken has its own slowdown, after the stagger)
    } else if (type === "perfect_dodge") {
      slow(0.3, 3);
      setTimeout(() => slow(1, 3), reduce ? 200 : 600);
    } else if (type === "finished" && e.f === him.fighter.id) {
      if (!ctx.finishes)
        setTimeout(() => {
          if (him.fighter.out && running) combat.revive(him.fighter);
        }, 3000);
    } else if (type === "down") {
      const f = e.f === you.fighter.id ? you.fighter : him.fighter;
      FX.dust(V(f.pos.x, 0.1, f.pos.z));
      FX.spray(V(f.pos.x, 0.2, f.pos.z), up, 90);
    } else if (type === "focus_on") {
      U.uSlow.value = 1;
    } else if (type === "focus_off") {
      U.uSlow.value = 0;
    } else if (type === "start" && e.f === "you" && THROWN.has(e.move)) crack(); // (by id: this hears your first moves before you exist)
  }
  function slow(k, rate = 4) {
    slowGoal = k;
    slowRate = rate;
  }
  // his guard broken: a golden blast where it broke, he staggers back (combat.js), and when he's done staggering,
  // BROKEN.for seconds (real) at BROKEN.pace
  const BROKEN = { for: 1.5, pace: 0.3, gold: 0xffcf5a };
  function guardBroken(e) {
    if (broken && broken.at === combat.clock.t) return; // (a guard break is heard twice: as itself and as a block)
    const p = e.point || foe.body.chest(V());
    gold++;
    FX.ring(p, {
      size: 3.2,
      color: BROKEN.gold,
      life: 0.6,
      opacity: 0.95,
    }).lookAt(camera.position);
    FX.ring(p, { size: 1.6, color: 0xfff1c4, life: 0.35, thin: true }).lookAt(
      camera.position,
    );
    FX.ring(V(p.x, 0.05, p.z), {
      flat: true,
      size: 4,
      color: BROKEN.gold,
      life: 0.7,
      opacity: 0.6,
    });
    FX.sparks(p, tmp.copy(up), small ? 40 : 90);
    shake(0.25);
    broken = { at: combat.clock.t, phase: "stagger", until: 0 };
  }
  // bullet time, charged by your focus (never yours to call): your blows, parries and dodges fill it (combat.js's
  // focusGain); once it's full, the next quiet moment of a fight of your own slows the whole fight (everything together,
  // so the beat, the rain and the ring keep in step), the matrix ring bursts out between you (the matched punch's, as
  // big), and it empties. One on one, its combo (duel.js) runs in it, you at your own pace, till it's done or broken
  // (BULLET.max real seconds at most); in the brawl, it lasts BULLET.for. RING: the matrix ring's size and life
  const BULLET = { for: 2.5, max: 12, pace: 0.35 },
    RING = { size: 3.4, life: 0.65 };
  const bullet = { until: 0, on: false };
  function stepBullet() {
    if (bullet.on) {
      if (duel.comboOver || rt >= bullet.until) {
        bullet.on = false;
        duel.stopCombo();
        slow(1, 8);
      }
      return;
    }
    if (you.fighter.focus < 1 || !running || !ctx.free || cine.active || broken)
      return; // (full: it waits for a quiet moment)
    const combo = duel.startCombo();
    bullet.on = true;
    bullet.until = rt + (combo ? BULLET.max : BULLET.for);
    slow(BULLET.pace, 12);
    you.fighter.focus = 0;
    SND.play("slow_in");
    rings.ring(
      V()
        .addVectors(you.body.chest(V()), foe.body.chest(V()))
        .multiplyScalar(0.5),
      RING,
    ); // (the matrix ring, between you)
  }
  // a special landed (a category, strong: him into its state): a ripple through the air from him, and a moment of slow
  // motion (mild: SPECIAL), while the move itself knocks him back
  const SPECIAL = { ripple: 0.55, for: 0.45, pace: 0.5 };
  let ripple = 0;
  function special() {
    ripple = 1;
    if (broken) return;
    slow(SPECIAL.pace, 14);
    setTimeout(() => {
      if (!bullet.on && !broken) slow(1, 8);
    }, SPECIAL.for * 1000);
  }
  function stepRipple(real) {
    if (ripple <= 0) return;
    ripple = Math.max(0, ripple - real / SPECIAL.ripple);
    U.uWarp.value = ripple * 0.8 * (reduce ? 0.3 : 1);
    U.uWarpT.value += real;
    const p = foe.body.chest(tmp).project(camera);
    U.uWarpC.value.set((p.x + 1) / 2, (p.y + 1) / 2);
    if (p.z > 1 || ripple <= 0) U.uWarp.value = 0;
  }
  // footsteps: everyone on their feet, a step (and a splash, out in the rain) every STRIDE metres they cover, quieter
  // the further off; at most STEPS_AT_ONCE in any tenth of a second (a crowd is many feet, not a roar)
  const STRIDE = 0.75,
    STEPS_AT_ONCE = 4,
    feet = new Map(),
    footAt = new THREE.Vector3();
  let stepBudget = STEPS_AT_ONCE,
    stepT = 0;
  function stepFeet(real) {
    stepT += real;
    if (stepT > 0.1) {
      stepT = 0;
      stepBudget = STEPS_AT_ONCE;
    }
    const out = ST.rain.uAlpha.value > 0.5,
      eye = camera.position;
    for (const f of combat.fighters) {
      if (!f.body || f.air || f.out || f.alive === false) continue;
      let k = feet.get(f);
      if (!k) {
        feet.set(f, (k = { x: f.pos.x, z: f.pos.z, d: 0, left: false }));
        continue;
      }
      k.d += Math.hypot(f.pos.x - k.x, f.pos.z - k.z);
      k.x = f.pos.x;
      k.z = f.pos.z;
      if (k.d < STRIDE) continue;
      k.d = 0;
      if (stepBudget <= 0) continue;
      stepBudget--;
      const vol = 0.7 / (1 + Math.hypot(f.pos.x - eye.x, f.pos.z - eye.z) / 4);
      SND.play("step", { vol, rate: 0.9 + Math.random() * 0.2 });
      if (!out) continue;
      SND.play("splash", { vol: vol * 0.8, rate: 0.9 + Math.random() * 0.2 }); // (in the street's flood: the splash, heard and seen at the foot coming down)
      k.left = !k.left;
      if (f.pos.y < 0.3 && f.body.limb)
        FX.splash(f.body.limb(k.left ? "fL" : "fR", footAt));
    }
  }
  let physics = null,
    building = null,
    sky = null,
    crater = null;
  function stepSound() {
    const k = controls.paused ? 1 : slowK * cine.scale;
    SND.pace(k);
    SND.mute(controls.paused || SILENCED);
    if (running) {
      const out = ST.rain.uAlpha.value; // (the street's rain: none indoors)
      rainLoop ??= SND.loop("rain", { vol: RAIN_VOL });
      rainLoop.set({ vol: RAIN_VOL * out });
      heavyLoop ??= SND.loop("rain_heavy", { vol: 0 });
      heavyLoop.set({ vol: DOWNPOUR.vol * (DOWNPOUR.by[chapter] || 0) * out });
      coatLoop ??= SND.loop("coat_rain", { vol: 0 });
      coatLoop.set({ vol: COAT_VOL * out });
      const roof = building && building.inside(camera.position) ? 1 - out : 0; // (in the building: the rain on its roof, as the street's fades)
      roofLoop ??= SND.loop("rain_roof", { vol: 0 });
      roofLoop.set({ vol: ROOF_VOL * roof });
    }
    const b = beatIndex(combat.clock.t);
    if (running && ctx.free && b !== lastBeat) {
      lastBeat = b;
      SND.play("heartbeat", { vol: 0.6 });
    } // (the beat: a heartbeat, on every one)
    if (running) stepFeet(controls.paused ? 0 : 1 / 60);
    const air = running && chapter === 4;
    if (air && !windLoop) windLoop = SND.loop("wind", { vol: 0.6 });
    else if (!air && windLoop) {
      windLoop.stop(0.6);
      windLoop = null;
    }
  }
  function stepBroken() {
    if (!broken) return;
    if (broken.phase === "stagger") {
      const m = him.fighter.move;
      if (!m || m.name !== "stagger_back") {
        broken.phase = "slow";
        broken.until = rt + BROKEN.for;
        slow(BROKEN.pace, 30);
      }
    } else if (rt >= broken.until) {
      slow(1, 10);
      broken = null;
    }
  }
  // the keys of his opening's plate
  const KEY = {
    drive: ["W", "Drive"],
    turn: ["A", "Turn"],
    lift: ["D", "Lift"],
    floor: ["S", "Floor"],
  };
  // bullet time's combo under way (duel.js): you at your own pace in the slowed fight, each move of yours landing in slow
  // motion (his body taking it at full speed a moment: the impact)
  let comboSlow = false;
  function stepCombo() {
    const yf = you.fighter;
    if (duel.combo) {
      comboSlow = true;
      yf.scale = 1 / Math.max(0.05, slowK);
      return;
    }
    if (comboSlow) {
      comboSlow = false;
      yf.scale = 1;
    }
  }
  // where a blow on you came from: radians from your straight ahead, clockwise (the HUD's arcs)
  function blowAngle(e) {
    const g = combat.fighters.find((f) => f.id === e.from) || him.fighter,
      y = you.fighter;
    const a = Math.atan2(g.pos.x - y.pos.x, g.pos.z - y.pos.z) - y.yaw;
    return -Math.atan2(Math.sin(a), Math.cos(a));
  }
  function hitArc(e) {
    H.hitFrom(blowAngle(e), Math.min(1, (e.force || 1) / 3));
  }
  // what your move did (one on one): landed, its name in green, popping in; missed or stopped, red, shaking; one of his
  // blows your block turned aside, its block's name in blue, fading in (a block that fails says nothing)
  function markYours(type, e) {
    if (!duel || !duel.on) return; // (one on one, a fight of your own; and nothing before the fight's begun)
    const show = (how, m) => {
      const n = moveName(m, moves.def(String(m)));
      if (n) H.mark(how, n.name, n.style);
    };
    if (type === "hit" && e.from === you.fighter.id) {
      const taken = duel.taking;
      show(taken ? "gold" : "hit", e.move);
      if (!taken) FX.codeBurst(e.point || foe.body.chest(V()));
    } // (a plate taken: gold, its pop the gold code; else green, with green code)
    else if (type === "whiff" && e.f === you.fighter.id) show("miss", e.move);
    else if (type === "block" && e.from === you.fighter.id && !e.broken)
      show("miss", e.move);
    else if (type === "block" && e.to === you.fighter.id && e.name)
      show("block", e.name);
  }
  // the duel and the beat: the duel's rules on (duel.js) in a fight of your own, on him one on one, and in the brawl on
  // whichever of them you're on (foe: his fighter, body and AI); the beat where the music is
  let foe = him;
  function stepDuel() {
    const yf = you.fighter,
      mine = yf.crowd ? brawl.himOf(yf.target) : him;
    if (mine && mine !== foe) foe = mine;
    duel.aim(foe.fighter, foe === him ? ai : foe.ai, foe !== him);
    const one =
      running &&
      ctx.free &&
      !cine.active &&
      (!yf.crowd || (!!mine && !mine.fighter.out));
    if (!one && stateHint) {
      stateHint = false;
      controls.hide();
    } // (the fight of your own over: its hint goes with it)
    duel.on = one;
    if (yf.autoBlock) yf.autoBlock.chance = RULES.autoBlock;
    duel.update();
    if (one) stepTempo(combat.clock.t);
    if (running && !music) music = SND.music(MUSIC + ".m4a"); // (the film begun: its music)
    if (music && !music.el.paused) syncBeats(combat.clock.t, music.time); // (the beat, where the music is)
  }
  // his opening (the duel's): on him, the key that takes it on a gold plate, glowing (fx.js's badge)
  function stepOpening(real) {
    const open = duel.opening,
      b = open && foe.body.bones[open.bone];
    if (!b) {
      FX.badge(null);
      return null;
    }
    FX.badge(
      b.getWorldPosition(tmp),
      ...KEY[open.cat],
      real,
      (open.until - combat.clock.t) / Math.max(0.01, open.until - open.from),
    );
    return open; // (left: the circle draining)
  }
  // every slow-mo the same look as bullet time's (the colour drained, the picture dimmed): bullet time's, and any other
  // slowing of the fight (an impact, the Open strike's moment, a special), by how slow it is
  const slowLook = () =>
    Math.max(
      bullet.on ? 1 : 0,
      Math.min(1, Math.max(0, (1 - slowK) / (1 - BULLET.pace))),
    );
  // and the same sound: deep in it (SLOW_SOUND.on), the drone and the warp's warble under the fight, the rest muffled
  // by how slow it is; out of it (below SLOW_SOUND.off), gone
  const SLOW_SOUND = { on: 0.6, off: 0.2 };
  function slowSound(look) {
    if (look >= SLOW_SOUND.on && !droneLoop) {
      droneLoop = SND.loop("drone", { vol: 0.6 });
      warbleLoop = SND.loop("warble", { vol: 0.35 });
    }
    if (droneLoop && look < SLOW_SOUND.off) {
      droneLoop.stop(0.2);
      warbleLoop?.stop(0.2);
      droneLoop = warbleLoop = null;
    }
    SND.dull(droneLoop ? look * 0.85 : 0);
  }
  function shake(k) {
    if (!reduce) shakeK = Math.min(1.6, Math.max(shakeK, k));
  }
  function push(at, { r = 36, k = 4 } = {}) {
    pushC.copy(at);
    pushT = 0;
    push.r = r;
    push.k = k;
  }
  function bolt(o = {}) {
    const b = ST.storm.strike(o);
    ai.bolt();
    return b;
  }

  /* ---------- the sets, made when a chapter first needs them: Rapier, the building ---------- */
  const getPhysics = async () => {
    if (!physics) {
      const { makePhysics } = await import("./physics.js");
      physics = await makePhysics(THREE);
      physics.ground(0);
    }
    return physics;
  };
  async function getBuilding() {
    if (building) return building;
    const { makeBuilding } = await import("./sets/building.js"),
      ph = await getPhysics();
    const tower = ST.towers.children
      .filter((t) => t.position.x < 0 && t.geometry.parameters.depth > 12)
      .sort(
        (a, b) =>
          Math.abs(a.position.z - (Z0 - 8)) - Math.abs(b.position.z - (Z0 - 8)),
      )[0];
    building = makeBuilding(THREE, scene, ph, { tower, HQ: !small });
    try {
      await renderer.compileAsync(scene, camera);
    } catch {
      /* not warmed up: the first frame is just slower */
    }
    return building;
  }

  async function getSky() {
    if (sky) return sky;
    const { makeSky } = await import("./sets/sky.js");
    sky = makeSky(THREE, scene, { HQ: !small, around: V(0, 0, Z0) });
    try {
      await renderer.compileAsync(scene, camera);
    } catch {
      /* not warmed up: the first frame is just slower */
    }
    return sky;
  }
  async function getCrater() {
    if (crater) return crater;
    const { makeCrater } = await import("./sets/crater.js"),
      ph = await getPhysics();
    crater = makeCrater(THREE, scene, ST.road, ph, {
      at: V(0, 0, Z0),
      r: 7,
      fx: FX,
    });
    try {
      await renderer.compileAsync(scene, camera);
    } catch {
      /* not warmed up: the first frame is just slower */
    }
    return crater;
  }
  // where the cursor is (the burn starts there)
  const pointer = { x: innerWidth / 2, y: innerHeight / 2 };
  root.addEventListener("pointermove", (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  });

  /* ---------- the chapters' world ---------- */
  const bars = {
    el: $(".fx-bars"),
    you: makeCodeBar($(".fx-bar.you canvas"), { ink: [150, 255, 190] }),
    him: makeCodeBar($(".fx-bar.him canvas"), {
      ink: [90, 200, 130],
      rtl: true,
    }), // (the health in code, bars.js)
    pct: { you: $(".fx-bar.you .fx-pct"), him: $(".fx-bar.him .fx-pct") },
  }; // (each health as a number)
  // a health's number, ticking down with it (a flash as it drops)
  function readout(el, frac) {
    const n = Math.max(0, Math.round(frac * 100));
    if (+el.textContent === n) return;
    if (n < +el.textContent) {
      el.classList.remove("drop");
      void el.offsetWidth;
      el.classList.add("drop");
    }
    el.textContent = n;
  }
  ctx = {
    THREE,
    ST,
    scene,
    camera,
    renderer,
    reduce,
    small,
    name: NAME,
    Z0,
    V,
    combat,
    moves,
    you,
    him,
    ai,
    brawl,
    pole,
    orbit,
    gyro,
    cine,
    controls,
    H,
    FX,
    rings,
    crowd,
    U,
    towers,
    free: true,
    bounds: STREETB,
    streetBounds: STREETB,
    physics: getPhysics,
    building: getBuilding,
    sky: getSky,
    crater: getCrater,
    pointer,
    root,
    burnB: null,
    sets: {
      get building() {
        return building;
      },
      get sky() {
        return sky;
      },
      get crater() {
        return crater;
      },
    },
    wait,
    until,
    input,
    real: (s) => wait(s, { real: true }),
    on(type, fn) {
      const t = token,
        x = {
          type,
          fn: (e) => {
            if (!t.dead) fn(e);
          },
        };
      ear.push(x);
      t.ears.push(x);
    },
    tick(fn) {
      const t = token,
        x = { fn, t };
      tickers.push(x);
      return () => {
        const i = tickers.indexOf(x);
        if (i >= 0) tickers.splice(i, 1);
      };
    },
    // a free part of the film: it goes on till you've taken his health down to `mark` (0..1 of his bar; 0: you finish
    // him), never finishing him short of it; then his bar rests at the mark, and 'worn' is marked (chapters/health.js;
    // ctx.worn: the chapter, the mark, and his health as it ended, for the tests)
    async wear(mark) {
      const hf = him.fighter;
      ctx.finishes = true;
      await until(() => hf.out || hf.hp <= mark + 1e-6);
      ctx.finishes = false;
      if (mark > 0) {
        if (hf.out) combat.revive(hf);
        hf.hp = mark;
      }
      ctx.worn = { n: chapter, mark, hp: hf.hp };
      ctx.mark("worn");
    },
    mark(n) {
      marks.push({ name: n, t: rt });
      if (MARK_SOUNDS[n]) SND.play(MARK_SOUNDS[n], { vol: 0.9 });
      if (SONIC.has(n)) sonic();
    },
    sound: { play: (n, o) => SND.play(n, o), loop: (n, o) => SND.loop(n, o) }, // (a chapter's own sounds: the crater's sparks, the burn's fire)
    shot(kind, o) {
      alive(token);
      const t = token;
      return cine.shot(kind, o).then(() => alive(t));
    },
    cut() {
      cine.cut();
    }, // (the shot under way ended now, the view back in your eyes)
    say(text, o) {
      alive(token);
      const t = token;
      return H.say(text, o).then(() => alive(t));
    },
    hint: (n, force) => controls.hint(n, force),
    unhint: () => controls.hide(), // (the hint showing gone: its moment's passed)
    goal(text) {
      const g = $(".fx-goal");
      g.textContent = text || "";
      g.classList.toggle("on", !!text);
    },
    bars(on) {
      bars.el.classList.toggle("on", on);
      vitals.show(on);
    },
    slow,
    shake,
    push,
    bolt,
    flash: (k, ms) => H.flash(k, ms),
    // both of you whole again, standing, nothing in hand
    reset() {
      for (const f of [you.fighter, him.fighter]) {
        Object.assign(f, {
          hp: f.maxHp ?? 1,
          poise: 1,
          down: 0,
          stun: 0,
          thrown: 0,
          iframes: 0,
          counter: 0,
          guard: false,
          queue: null,
          air: false,
          flying: false,
          rage: false,
          tell: null,
          special: null,
          barrage: null,
          scripted: false,
          lift: 0,
          burst: 0,
          floor: null,
          scale: 1,
          out: false,
          state: null,
          snaps: 0,
          openAt: null,
        });
        f.vel.set(0, 0, 0);
        combat.start(f, "stance");
      }
      combat.clock.focus = false;
      combat.clock.focusBy = null;
      combat.clock.stop = 0;
      you.fighter.focus = 0;
      U.uSlow.value = 0;
      U.uRed.value = 0;
      U.uDark.value = 0;
      U.uAb.value = 0;
      slowK = slowGoal = 1;
      shakeK = 0;
      broken = null;
      bullet.on = false;
      ctx.free = true;
      ctx.finishes = false;
      ctx.bounds = STREETB;
      ctx.goal(null);
      // (the brawl over: its Smiths gone, the real one back, you back in your own eyes)
      brawl.clear();
      you.hold(null);
      orbit.on = false;
      orbit.fall = 0;
      gyro.reset();
      him.fighter.alive = true;
      him.body.root.visible = true;
      Object.assign(you.fighter, {
        crowd: false,
        pressure: 0,
        heldBy: null,
        target: null,
      });
      if (you.mode === "over") you.view("fp");
    },
  };

  /* ---------- each frame ---------- */
  let last = performance.now(),
    live = true;
  // a slow machine: fewer of them watching first, then fewer pixels (never below three quarters); the fight itself
  // (the moves, the chapters' goals) never changes
  const LOAD = {
    avg: 1 / 60,
    slow: 0,
    crowd: 1,
    px0: renderer.getPixelRatio(),
    px: renderer.getPixelRatio(),
    t: 0,
  };
  function pace(real) {
    LOAD.t += real;
    if (LOAD.t < 3) return; // (not while the first frames settle)
    LOAD.avg += (real - LOAD.avg) * 0.05;
    LOAD.slow = LOAD.avg > 1 / 40 ? LOAD.slow + real : 0;
    if (LOAD.slow < 1.5) return;
    LOAD.slow = 0;
    LOAD.avg = 1 / 50;
    if (LOAD.crowd > 0) {
      LOAD.crowd = Math.max(0, LOAD.crowd - 0.5);
      crowd.thin(LOAD.crowd);
    } else if (LOAD.px > LOAD.px0 * 0.75 + 1e-3) {
      LOAD.px = Math.max(LOAD.px0 * 0.75, LOAD.px - LOAD.px0 * 0.125);
      renderer.setPixelRatio(LOAD.px);
      resize();
    }
  }
  // where each frame's time goes (ms, averaged): window.__film.prof
  const PROF = {
      think: 0,
      combat: 0,
      pose: 0,
      resolve: 0,
      ticks: 0,
      world: 0,
      street: 0,
      render: 0,
      cpu: 0,
      frame: 0,
    },
    pt = { t: 0 };
  const lap = (k) => {
    const t = performance.now();
    PROF[k] += (t - pt.t - PROF[k]) * 0.05;
    pt.t = t;
  };
  function frame(now) {
    if (!live) return;
    const t0 = (pt.t = performance.now());
    PROF.frame += (Math.min(250, now - last) - PROF.frame) * 0.05;
    const real = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now; // (a frame's stamp can be earlier than the first `last`)
    if (!controls.paused) {
      rt += real;
      pace(real);
      slowK +=
        (slowGoal - slowK) * Math.min(1, real * slowRate * (reduce ? 3 : 1));
      stepBroken();
      stepBullet();
      const k = slowK * cine.scale,
        dt = real * k;
      paceNow = k;
      ft += dt;
      U.uSlow.value = slowLook();
      slowSound(U.uSlow.value);
      stepRipple(real);
      for (let i = timers.length - 1; i >= 0; i--) {
        const x = timers[i];
        if (x.t && x.t.dead) {
          timers.splice(i, 1);
          x.reject(STOP);
          continue;
        }
        if ((x.real ? rt : ft) >= x.at) {
          timers.splice(i, 1);
          x.resolve();
        }
      }
      if (running) {
        ai.update(dt);
        brawl.think(dt);
        orbit.update(dt);
        gyro.update(dt);
        if (ctx.free) you.update(dt, real);
        lap("think");
        combat.update(dt, real);
        lap("combat");
        if (ctx.bounds) ctx.bounds(him.fighter);
        const pdt = combat.clock.dt; // (posed on the fight's own time: frozen in a hit-stop, easing back after it)
        him.pose(pdt);
        brawl.update(pdt);
        you.pose(pdt);
        lap("pose");
        combat.resolve();
        lap("resolve");
      }
      tickers.slice().forEach((x) => {
        if (x.t.dead) tickers.splice(tickers.indexOf(x), 1);
        else x.fn(dt, real);
      });
      cine.update(real);
      lap("ticks");
      // the view knocked about (first person only)
      if (shakeK > 0) {
        shakeK = Math.max(0, shakeK - real * 2.4);
        if (you.mode === "fp" && !cine.active) {
          const s = shakeK * shakeK;
          camera.position.x += (Math.random() - 0.5) * s * 0.07;
          camera.position.y += (Math.random() - 0.5) * s * 0.06;
          camera.rotateZ((Math.random() - 0.5) * s * 0.05);
        }
      }
      U.uAb.value *= Math.exp(-real * 5);
      // the shockwave pushing the rain back
      if (pushT >= 0) {
        pushT += real;
        const u = pushT / 1.2;
        ST.rain.uPushC.value.copy(pushC);
        ST.rain.uPushR.value = u * push.r;
        ST.rain.uPushK.value = push.k * (1 - u);
        if (u >= 1) {
          pushT = -1;
          ST.rain.uPushK.value = 0;
        }
      }
      towers.forEach((t) => {
        if (t.userData.flash) {
          t.userData.flash = Math.max(0, t.userData.flash - real * 1.5);
          t.material.emissiveIntensity =
            t.userData.base * (1 + t.userData.flash * 5);
        }
      });
      if (physics) physics.step(dt);
      if (building) building.update(dt, rt);
      if (sky) sky.update(rt, real, camera);
      if (crater) crater.update(dt, rt);
      if (ctx.burnB && ctx.burnB.burnFrame) ctx.burnB.burnFrame(real);
      {
        const inside = building && building.inside(camera.position) ? 0 : 1;
        ST.rain.uAlpha.value +=
          (inside - ST.rain.uAlpha.value) * Math.min(1, real * 8);
      } // no rain indoors
      FX.update(dt || real * 0.02, camera);
      rings.update(real);
      crowd.update(real, camera.position);
      // the bars
      if (bars.el.classList.contains("on")) {
        bars.you.set(you.fighter.hp);
        bars.him.set(him.fighter.hp / (him.fighter.maxHp || 1));
        bars.you.update(real);
        bars.him.update(real);
        readout(bars.pct.you, Math.min(1, you.fighter.hp));
        readout(
          bars.pct.him,
          Math.min(1, him.fighter.hp / (him.fighter.maxHp || 1)),
        );
        vitals.update(real, {
          hp: you.fighter.hp,
          focus: you.fighter.focus,
          slow: 1 - Math.min(1, paceNow),
        });
      }
    }
    if (ctx.free && running) fought = true; // (the fight's begun: the HUD comes on, and stays but for the shots)
    root.classList.toggle("ff-cut", !fought || cine.active); // (the HUD off: before the fight has begun, and while a shot runs)
    stepDuel();
    stepCombo();
    stepTaunt();
    stepImpact();
    H.wave(
      running &&
        !ctx.free &&
        !cine.active &&
        waiters.some((w) => w.names.has("punch") || w.names.has("punch_hold")),
    ); // (a set piece waiting for your click: the rings)
    {
      const open = stepOpening(real);
      controls.suggest(open ? open.cat : null);
    } // (the key that lands strong on him now, pulsing)
    lap("world");
    ST.update(W0 + ft, ft - wLast, false);
    wLast = ft;
    if (sky) sky.tint(ST.flash());
    lap("street"); // (the sky's night over the storm's fog)
    stepSound();
    gyro.apply([you.body.root, him.body.root, fxRoot, camera], orbit.centre); // (the orbit's tumble: the fight's frame turned against the world, for the drawing only)
    post.render();
    gyro.restore();
    lap("render");
    PROF.cpu += (performance.now() - t0 - PROF.cpu) * 0.05;
    requestAnimationFrame(frame);
  }
  // every shader built before the fight starts: compiled, then drawn for real through the post chain from a few places
  // (the puddles' mirror and the shadows need their own versions of every material, which only a real frame makes)
  async function warm() {
    const p0 = camera.position.clone(),
      q0 = camera.quaternion.clone();
    camera.layers.enable(2);
    renderer.setRenderTarget(null);
    try {
      await renderer.compileAsync(scene, camera);
    } catch {
      try {
        renderer.compile(scene, camera);
      } catch {
        /* not warmed up: the first frame is just slower */
      }
    }
    you.at(V(0, 0, Z0 + 3), Math.PI);
    him.at(V(0, 0, Z0), 0);
    you.pose(0);
    him.pose(0);
    FX.spray(V(0, 1.5, Z0 + 1), up, 4);
    rings.ring(V(0, 1.5, Z0 + 1), { size: 0.3, life: 0.05 });
    for (const [p, l] of [
      [V(0, 1.7, Z0 + 3.2), V(0, 1.5, Z0)],
      [V(3.5, 1.2, Z0 + 1.5), V(0, 1.3, Z0 + 1.5)],
      [V(0, 13, Z0 + 9), V(0, 9, Z0 - 8)],
    ]) {
      camera.position.copy(p);
      camera.lookAt(l);
      camera.updateMatrixWorld();
      FX.update(1 / 60, camera);
      rings.update(1 / 60);
      crowd.update(1 / 60, camera.position);
      ST.update(performance.now() / 1000, 1 / 60, false);
      post.render();
      await new Promise((r) => setTimeout(r, 0));
    }
    camera.layers.disable(2);
    camera.position.copy(p0);
    camera.quaternion.copy(q0);
  }
  boot("set up");
  await warm();
  boot("warm");
  requestAnimationFrame(frame);

  /* ---------- the chapters, one after another ---------- */
  const lostEl = $(".fx-lost"),
    lostBtn = lostEl.querySelector("button");
  function lose() {
    return new Promise((resolve) => {
      ai.stop();
      cine.cut();
      controls.hold(true);
      ctx.bars(false);
      ctx.goal(null);
      U.uDark.value = 0.35;
      try {
        if (document.pointerLockElement) document.exitPointerLock();
      } catch {
        /* the pointer wasn't locked: nothing to undo */
      }
      lostEl.classList.add("on");
      setTimeout(() => lostBtn.focus(), 50);
      lostBtn.onclick = () => {
        lostEl.classList.remove("on");
        controls.hold(false);
        U.uDark.value = 0;
        resolve();
      };
      abortFn = () => {
        lostEl.classList.remove("on");
        resolve();
      }; // (Escape twice gives up here too)
      if (aborted) abortFn();
    });
  }
  // coming back: carry on from the furthest chapter you'd begun, or start again
  const resumeEl = $(".fx-resume"),
    skipEl = $(".fx-skip");
  function resume() {
    const v = saved.load();
    if (v.reached <= 1 || v.reached > CHAPTERS.length)
      return Promise.resolve(1);
    return new Promise((resolve) => {
      controls.hold(true);
      resumeEl.querySelector("p").textContent =
        `You got as far as ${CHAPTERS[v.reached - 1].name}.`;
      resumeEl.classList.add("on");
      setTimeout(() => resumeEl.querySelector(".on-carry").focus(), 50);
      const done = (n) => {
        resumeEl.classList.remove("on");
        controls.hold(false);
        resolve(n);
      };
      resumeEl.querySelector(".on-carry").onclick = () => done(v.reached);
      resumeEl.querySelector(".on-start").onclick = () => done(1);
      abortFn = () => {
        resumeEl.classList.remove("on");
        resolve(1);
      };
    });
  }
  async function play(n) {
    const ch = CHAPTERS[n - 1];
    const t = (token = { dead: false, n, ears: [] });
    chapter = n;
    runs++;
    running = false;
    {
      const v = saved.load();
      if (n > v.reached) {
        v.reached = n;
        saved.put(v);
      }
    }
    ctx.reset();
    cine.cut();
    him.fighter.hp = hisAt(n);
    duel.tough = toughAt(n); // (his health where the film's left it: chapters/health.js)
    await ch.setup(ctx);
    boot("chapter " + n);
    running = true;
    let lostR;
    const lost = new Promise((r) => {
      lostR = r;
    });
    ctx.on("lost", () => lostR("lost"));
    const abort = new Promise((r) => {
      abortFn = () => r("aborted");
      if (aborted) r("aborted");
    });
    // a chapter you've won before can be skipped (the button in the corner)
    const seen = saved.load().won.includes(n);
    const skip = new Promise((r) => {
      skipFn = seen ? () => r("done") : null;
    });
    skipEl.classList.toggle("on", seen);
    skipEl.onclick = () => {
      if (skipFn) skipFn();
    };
    if (seen) controls.hint("skip", true);
    const playing = ch.play(ctx).then(
      () => "done",
      (e) => {
        if (e === STOP) return "stopped";
        console.error("fight: chapter", n, e);
        return "done";
      },
    );
    const out = await Promise.race([playing, lost, abort, skip]);
    t.dead = true;
    running = out === "done";
    skipFn = null;
    skipEl.classList.remove("on");
    t.ears.forEach((x) => {
      const i = ear.indexOf(x);
      if (i >= 0) ear.splice(i, 1);
    });
    waiters.splice(0).forEach((w) => w.reject(STOP));
    return out;
  }
  async function run() {
    if (from === undefined) from = await resume();
    if (aborted) return "aborted";
    for (
      let n = Math.max(1, Math.min(CHAPTERS.length, from));
      n <= CHAPTERS.length;
      n++
    ) {
      while (true) {
        const r = await play(n);
        if (r === "aborted") return "aborted";
        if (r === "done") {
          const v = saved.load();
          if (!v.won.includes(n)) v.won.push(n);
          saved.put(v);
          break;
        }
        await lose();
        if (aborted) return "aborted";
      }
    }
    chapter = CHAPTERS.length + 1;
    result = "won";
    {
      const v = saved.load();
      v.reached = 1;
      saved.put(v);
    } // (all of it won: next time from the start, the won ones skippable)
    return "won";
  }
  window.__film = {
    get chapter() {
      return chapter;
    },
    get running() {
      return running;
    },
    get runs() {
      return runs;
    },
    get result() {
      return result;
    },
    get building() {
      return building;
    },
    get gold() {
      return gold;
    },
    get rt() {
      return rt;
    },
    bullet,
    boot: BOOT,
    load: LOAD,
    prof: PROF,
    post,
    rings,
    hud: H,
    vitals,
    events,
    marks,
    ctx,
    you,
    him,
    ai,
    brawl,
    duel,
    combat,
    cine,
    gyro,
    controls,
    ST,
    U,
    crowd,
    sound: SND,
    fx: FX,
    input: press,
    ready: true,
  };
  let out;
  try {
    out = await run();
  } catch (e) {
    console.error("fight: failed", e);
    out = "aborted";
  }
  live = out === "won";
  if (!live) {
    SND.mute(true);
    if (music) music.stop();
  } // (the film's over: its sound with it)
  removeEventListener("resize", resize);
  removeEventListener("unhandledrejection", quiet);
  start.cleanup = () => {
    live = false;
    if (music) music.stop();
    try {
      controls.dispose();
      crowd.dispose();
      you.dispose();
      him.dispose();
      post.dispose();
      ST.dispose();
      H.dispose();
    } catch {
      /* already torn down */
    }
    root.remove();
    document.documentElement.classList.remove("ff-on");
    if (window.SFX) window.SFX.hold(false);
  };
  if (out !== "won") start.cleanup();
  return out;
}

// no WebGL: no street, but his words, the button, and the page burns all the same
async function plain(root, H, NAME) {
  root.insertAdjacentHTML(
    "beforeend",
    `<p class="ff-msg">He's here, ${NAME}. This machine can't draw the street, but it doesn't need to.</p>`,
  );
  await new Promise((r) => setTimeout(r, reduce ? 200 : 1600));
  H.dram(`It ends now, ${NAME}.`); // (as the film's own: chapters/end.js)
  await H.say(`Everything that has a beginning has an end, ${NAME}.`, {
    ms: 900,
  });
  await H.letIn();
  const { burn } = await import("./burn.js");
  await burn({
    root,
    H,
    reduce,
    plain: true,
    pointer: { x: innerWidth / 2, y: innerHeight / 2 },
    name: NAME,
  });
  start.cleanup = () => {
    root.remove();
    document.documentElement.classList.remove("ff-on");
  };
  return "won";
}
async function release() {
  const r = document.querySelector(".ff");
  document.documentElement.classList.remove("ff-on");
  if (r) {
    r.classList.remove("on");
    await new Promise((x) => setTimeout(x, 900));
  }
  if (start.cleanup) start.cleanup();
  start.cleanup = null;
}

window.FIGHT = { start, release };
export { release };
