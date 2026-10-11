// What every Matrix effect shares: the rates, the flags that keep effects from overlapping, and small helpers.
export const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const $ = (s) => document.querySelector(s);
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (a) => a[(Math.random() * a.length) | 0];
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// seconds between events, [min, max] (sentinel: seconds apart at the bottom of the page, and at the top)
export const FX = {
  glitch: [12, 20],
  wrongPanel: [20, 35],
  impossible: [45, 75],
  crack: [35, 60],
  rabbit: [10, 20],
  sentinel: [2, 20],
  emp: [120, 240],
};

// busy: an effect is running (only one at a time); awakening: the page is turning to code on the way to the terminal;
// roomOpen: the Architect's room is open; hunter: the Sentinel that's out ('coming' while its model loads)
export const mx = {
  busy: false,
  awakening: false,
  roomOpen: false,
  hunter: null,
  announce: null,
};

// the active world's hooks (themes/<id>.js): SKIN.fx overrides effects, SKIN.scene is its lights
export const skin = () => window.SKIN || {};
export const fx = () => skin().fx || {};
export const scene = () => skin().scene || window.SEWERS || null;
