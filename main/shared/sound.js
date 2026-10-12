/* THE SOUNDS (Web Audio): the clips in main/sound/ (tools/sounds.py; CC0, CREDITS.txt), played once or looped, all of
   them through one master that the fight slows and muffles: a slowdown plays every sound slower and lower (pace), and
   its bell muffles them (dull). Browsers start audio only after a press, so it waits for the first.
     makeSound({base, only, defer}) -> {play(name, {vol, rate, delay}), loop(name, {vol, rate}) -> {set({vol, rate}),
                           stop(fade)}, music(src) -> {time, stop()}, pace(k), dull(k), mute(on), want(name) -> Promise,
                           load() -> Promise, ready: Promise, loaded (clips decoded)}
   music(src): a track streamed (an <audio> element, looping), through the same master: it slows with a slowdown (its
   pitch with it) and muffles with the bell; time: where it's at (seconds). MIX: the music's level against the clips'.
   base: the folder (main/sound/); its names.json: {name: how many clips (1: <name>.ogg; n: <name>_1.ogg ..
   <name>_n.ogg, one at random each time)}; only: the names this page loads (an array, or a test of a name), all of them
   when left out; want(name) loads one more later. defer: nothing is fetched until load() (or a want): the engine can
   be made early, its audio context waiting, and fetch only once it's needed; ready resolves once they're in (asking
   for it loads them). A loop asked for before its clip is decoded, or before the first press, starts as soon as it can.
   vol: 0..1 (gain); rate: playback rate (1: as recorded); pace(k): every sound's rate times k (0.15..1); dull(k): 0..1,
   the master's low-pass closing from 20 kHz to about 500 Hz. Nothing plays in a hidden tab. */
const DULL = { open: 20000, shut: 500 },
  MIX = { music: 0.5 };

export function makeSound({ base, only = null, defer = false }) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC)
    return {
      play() {},
      loop() {
        return { set() {}, stop() {} };
      },
      music() {
        return { time: 0, stop() {} };
      },
      pace() {},
      dull() {},
      mute() {},
      want: () => Promise.resolve(),
      load: () => Promise.resolve(),
      ready: Promise.resolve(),
      loaded: 0,
    };
  const ctx = new AC(),
    master = ctx.createGain(),
    lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = DULL.open;
  master.connect(lp);
  lp.connect(ctx.destination);
  const bufs = {},
    live = new Set(),
    waiting = new Set();
  let k = 1; // (waiting: loops asked for that couldn't start yet)
  const wanted =
    typeof only === "function"
      ? only
      : only
        ? (n) => only.includes(n)
        : () => true;
  let track = null; // (the music, while one plays)
  const unlock = () => {
    if (ctx.state !== "running") ctx.resume();
    if (track && track.el.paused && !document.hidden)
      track.el.play().catch(() => {});
  };
  const late = () => {
    for (const start of [...waiting]) start();
  };
  ctx.addEventListener("statechange", () => {
    if (ctx.state === "running") late();
  });
  addEventListener("pointerdown", unlock, true);
  addEventListener("keydown", unlock, true);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      ctx.suspend();
      if (track) track.el.pause();
    } else {
      ctx.resume();
      if (track) track.el.play().catch(() => {});
    }
  });
  const file = (n, c, i) => base + (c > 1 ? `${n}_${i}.ogg` : `${n}.ogg`);
  let names = null; // (the clips' index, fetched when it's first needed)
  const index = () =>
      (names ||= fetch(base + "names.json")
        .then((r) => r.json())
        .catch(() => ({}))),
    asked = {};
  // a name's clips fetched and decoded, once (a loop waiting on them starts when they're in)
  const want = (n) =>
    (asked[n] ||= index()
      .then((all) =>
        Promise.all(
          Array.from({ length: all[n] || 0 }, (_, i) =>
            fetch(file(n, all[n], i + 1))
              .then((r) => r.arrayBuffer())
              .then((a) => ctx.decodeAudioData(a))
              .then((b) => {
                (bufs[n] ||= []).push(b);
              })
              .catch(() => {}),
          ),
        ),
      )
      .then(late));
  // the page's clips (only), fetched and decoded: now, or at load() when deferred
  let loading = null;
  const load = () =>
    (loading ||= index().then((all) =>
      Promise.all(Object.keys(all).filter(wanted).map(want)),
    ));
  if (!defer) load();
  const pick = (n) => {
    const b = bufs[n];
    return b && b.length ? b[Math.floor(Math.random() * b.length)] : null;
  };
  function voice(n, { vol = 1, rate = 1, loop = false, delay = 0 } = {}) {
    const buf = pick(n);
    if (!buf || ctx.state !== "running") return null;
    const src = ctx.createBufferSource(),
      g = ctx.createGain();
    src.buffer = buf;
    src.loop = loop;
    g.gain.value = vol;
    const v = { src, g, rate };
    src.playbackRate.value = rate * k;
    src.connect(g);
    g.connect(master);
    src.onended = () => live.delete(v);
    live.add(v);
    src.start(ctx.currentTime + delay);
    return v;
  }
  return {
    get ready() {
      return load();
    },
    load,
    want,
    get loaded() {
      return Object.values(bufs).reduce((a, b) => a + b.length, 0);
    },
    play(n, o = {}) {
      voice(n, o);
    },
    loop(n, o = {}) {
      const aim = { vol: o.vol ?? 1, rate: o.rate ?? 1 };
      let v = voice(n, { ...o, loop: true });
      // not started (its clip not decoded yet, or audio not running): it starts as soon as it can
      const start = () => {
        if (!v) v = voice(n, { ...aim, loop: true });
        if (v) waiting.delete(start);
      };
      if (!v) waiting.add(start);
      return {
        set({ vol, rate } = {}) {
          if (vol !== undefined) aim.vol = vol;
          if (rate !== undefined) aim.rate = rate;
          if (!v) {
            start();
            return;
          }
          v.g.gain.setTargetAtTime(aim.vol, ctx.currentTime, 0.05);
          v.rate = aim.rate;
          v.src.playbackRate.setTargetAtTime(
            aim.rate * k,
            ctx.currentTime,
            0.05,
          );
        },
        stop(fade = 0.3) {
          waiting.delete(start);
          if (!v) return;
          const x = v;
          v = null;
          x.g.gain.setTargetAtTime(0, ctx.currentTime, fade / 3);
          x.src.stop(ctx.currentTime + fade);
        },
      };
    },
    music(src) {
      if (track) track.stop();
      const el = new Audio(src),
        g = ctx.createGain();
      el.loop = true;
      el.preservesPitch = false;
      el.mozPreservesPitch = false;
      el.playbackRate = k;
      g.gain.value = MIX.music;
      ctx.createMediaElementSource(el).connect(g);
      g.connect(master);
      const t = {
        el,
        get time() {
          return el.currentTime;
        },
        stop() {
          el.pause();
          g.disconnect();
          if (track === t) track = null;
        },
      };
      track = t;
      if (ctx.state === "running" && !document.hidden)
        el.play().catch(() => {});
      return t;
    },
    pace(p) {
      k = Math.max(0.15, Math.min(1, p));
      for (const v of live)
        v.src.playbackRate.setTargetAtTime(v.rate * k, ctx.currentTime, 0.03);
      if (track && Math.abs(track.el.playbackRate - k) > 0.01)
        track.el.playbackRate = k;
    }, // (only when it changes: each change is a small glitch)
    dull(d) {
      lp.frequency.setTargetAtTime(
        DULL.open *
          Math.pow(DULL.shut / DULL.open, Math.max(0, Math.min(1, d))),
        ctx.currentTime,
        0.05,
      );
    },
    mute(on) {
      master.gain.setTargetAtTime(on ? 0 : 1, ctx.currentTime, 0.05);
    },
  };
}
