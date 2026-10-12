/* THE SITE'S SOUND: the effects and ambiences of every page but the games (the fight and the siege keep their own:
   events/fight/film.js, events/siege/game.js), through one makeSound (sound.js). On unless the visitor turns it off
   with a speaker button (STATE.sound, remembered in sound.v1). Nothing is fetched while it's off, or before the
   visitor's first press (wake): nothing can be heard before that, and the page's own files come first on the way in.
   Inside a frame (the intro reads the main page in one) it never makes a sound. window.SFX is the same, for the pages' classic scripts.
     play(name, {vol, rate, delay})   a one shot (nothing while sound is off)
     bed(name, {vol}) -> {stop()}      a loop the page wants under it: playing whenever sound is on, until it's stopped
     loop(name, {vol, rate}) -> {set({vol, rate}), stop(fade)}   a loop for a moment (a charge rising): only if sound
                                       is on as it starts
     music(name) -> {stop()}           a track of the score (main/sound/music/<name>.m4a), looping under the page while
                                       sound is on; one at a time (a new one takes over)
     hold(on)                          a game has the sound (the fight, the siege: their own): the page's beds and
                                       music wait till it's done
     button(cls) -> <button>           a speaker that turns sound on and off (each page puts one where it suits; cls:
                                       the page's own button class)
     on                                whether sound is on
   SHORT: the one shots loaded as soon as sound can be made, so the first of each is on time; anything else (the ambiences,
   the longer loops) is loaded when it's first asked for. */
import { makeSound } from "./sound.js";

const SHORT = [
  "tick",
  "glitch",
  "deja",
  "crack",
  "rabbit",
  "slime",
  "ring",
  "pickup",
  "hangup",
  "key",
  "crt_on",
  "crt_off",
  "static",
  "transmit",
  "click",
  "hatch",
  "gate",
  "klaxon",
  "thunder",
  "tram_pass",
  "tram_in",
  "tram_out",
  "doors_open",
  "doors_close",
  "tram_bell",
  "part",
  "drop",
  "accept",
  "refuse",
  "press",
  "typewriter",
  "pulse",
  "screen_glitch",
  "fail",
  "error_glitch",
  "hop",
  "pop",
  "punch",
];
const BASE = new URL("../sound/", import.meta.url).href;
const MUSIC = BASE + "music/";
const FADE = 0.8; // (s: a bed fading out when sound is turned off)
const ICON = {
  on: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/>',
  off: '<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>',
};

const framed = window.top !== window;
const isOn = () =>
  !framed && !!window.STATE && window.STATE.sound.on() !== false; // (not chosen yet: on)
let engine = null;
const sound = () =>
  (engine ||= makeSound({ base: BASE, only: SHORT, defer: true })); // (fetches nothing until wake: load)
const beds = new Set(),
  buttons = new Set();
let wanted = null, // the track the page wants, and the one playing
  track = null,
  held = false, // (a game has the sound)
  awake = false; // (the visitor has pressed something: until then nothing is fetched)
const ready = () => isOn() && awake; // (sound can be made)
const live = () => ready() && !held; // (the page's beds and music play)
function playMusic() {
  if (wanted && !track && live())
    track = sound().music(MUSIC + wanted + ".m4a");
}
function stopMusic() {
  if (track) track.stop();
  track = null;
}

// a loop the page wants: running while sound is on
function makeBed(name, opts) {
  let loop = null;
  return {
    start() {
      if (!loop) {
        sound().want(name);
        loop = sound().loop(name, opts);
      }
    },
    halt() {
      if (loop) {
        loop.stop(FADE);
        loop = null;
      }
    },
  };
}

// the speaker's look: its waves, or a cross, and what it says it does
function show(btn) {
  const on = isOn();
  btn.setAttribute("aria-pressed", String(on));
  btn.title = on ? "Turn sound off" : "Turn sound on";
  btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[on ? "on" : "off"]}</svg>`;
}

// the visitor's first press: what the page has asked for so far starts (and is fetched) now
function wake() {
  if (awake) return;
  awake = true;
  removeEventListener("pointerdown", wake, true);
  removeEventListener("keydown", wake, true);
  if (ready()) sound().load();
  if (live()) {
    beds.forEach((b) => b.start());
    playMusic();
  }
}
addEventListener("pointerdown", wake, true);
addEventListener("keydown", wake, true);
// made now, while the page loads (its audio context waiting for the press, nothing fetched): made inside the press,
// the context starting up takes the first frames of whatever that press sets moving
if (isOn()) sound();

// sound on (everything the page wants starts) or off (its beds fade out; one shots stop being played)
function turn(on) {
  if (framed || !window.STATE) return;
  window.STATE.sound.set(on);
  if (on && ready()) {
    sound().mute(false);
    if (!held) beds.forEach((b) => b.start());
    playMusic();
  } else if (!on) {
    beds.forEach((b) => b.halt());
    stopMusic();
  }
  buttons.forEach(show);
}

export const sfx = {
  get on() {
    return isOn();
  },
  play(name, opts) {
    if (ready())
      sound()
        .want(name)
        .then(() => sound().play(name, opts));
  },
  loop(name, opts) {
    if (!ready()) return { set() {}, stop() {} };
    sound().want(name);
    return sound().loop(name, opts);
  },
  hold(on) {
    held = !!on;
    if (held) {
      beds.forEach((b) => b.halt());
      stopMusic();
    } else if (live()) {
      beds.forEach((b) => b.start());
      playMusic();
    }
  },
  music(name) {
    stopMusic();
    wanted = name;
    playMusic();
    return {
      stop() {
        if (wanted !== name) return;
        wanted = null;
        stopMusic();
      },
    };
  },
  bed(name, opts = {}) {
    const b = makeBed(name, opts);
    beds.add(b);
    if (live()) b.start();
    return {
      stop() {
        b.halt();
        beds.delete(b);
      },
    };
  },
  button(cls = "") {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `snd-btn ${cls}`.trim();
    btn.setAttribute("aria-label", "Sound");
    show(btn);
    buttons.add(btn);
    btn.addEventListener("click", () => turn(!isOn()));
    return btn;
  },
};

// turned on or off in another tab: this one follows
addEventListener("storage", (e) => {
  if (e.key === "sound.v1") turn(isOn());
});
window.SFX = sfx;
dispatchEvent(new Event("sfx:ready")); // (a page's classic script waiting on the sound hears it's here)
