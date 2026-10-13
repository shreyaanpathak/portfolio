/* THE FIGHT, the beat: the tempo every exchange runs to, on the fight's own clock (combat.clock.t, seconds: it stops
   in a hit-stop and slows with bullet time and a telegraph). His blows land on its beats, and the heartbeat plays on
   them. Without the music's beat map, the tempo changes every BEAT.every seconds, to a
   period in BEAT.range (2 to 3 beats a second), so the rhythm keeps switching; a change is set a beat or more ahead
   (BEAT.ahead), on a beat, so what's planned to land on the old beats still does.
     BEAT = {period, range, every, ahead}   seconds (period: the first tempo's)
     beatAfter(t, lead = 0, div = 1) -> number   the time of the first beat at or after t + lead (div: each beat cut in
                                       that many, the half beats too at 2)
     beatIndex(t) -> integer            which beat t is in, counted from the start
     resetTempo()                       back to the first tempo (a fight starting)
     stepTempo(t, rand)                 called each frame: when it's time, the next tempo, set a beat or more ahead
   Locked to the music: lockBeats(beats, dur) takes its beat map (the track's seconds, tools/beatmap.py; dur: its
   length, it loops) and the beats are the music's from then on (no tempo of their own); syncBeats(t, trackT) each
   frame says where the track is against the fight's clock (they drift apart in a hit-stop, the music playing on). */
export const BEAT = {
  period: 0.4,
  range: [1 / 3, 0.5],
  every: [5, 10],
  ahead: 1,
};

// the tempo's stretches: from t0 (a beat), one every `period`; i0 the index of the beat at t0
let SEG = [{ t0: 0, period: BEAT.period, i0: 0 }],
  nextChange = 0,
  MAP = null;
const seg = (t) => {
  for (let i = SEG.length - 1; i > 0; i--) if (t >= SEG[i].t0 - 1e-9) return i;
  return 0;
};
// the beats either side of t: the one at or before it, and the next
function around(t) {
  if (MAP) return aroundMusic(t);
  const i = seg(t),
    s = SEG[i],
    end = SEG[i + 1] ? SEG[i + 1].t0 : Infinity;
  const k = Math.floor((t - s.t0) / s.period + 1e-9),
    prev = s.t0 + k * s.period;
  return { prev, next: Math.min(prev + s.period, end), index: s.i0 + k };
}

// the music's: its beats, looping, shifted onto the fight's clock
function aroundMusic(t) {
  const { beats, dur, shift } = MAP,
    n = beats.length,
    m = t - shift,
    loop = Math.floor(m / dur),
    r = m - loop * dur;
  let lo = 0,
    hi = n - 1;
  if (r < beats[0]) {
    lo = -1;
  } else {
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (beats[mid] <= r + 1e-9) lo = mid;
      else hi = mid - 1;
    }
  }
  const at = (i) =>
    (i < 0 ? beats[n + i] - dur : i >= n ? beats[i - n] + dur : beats[i]) +
    loop * dur +
    shift;
  return { prev: at(lo), next: at(lo + 1), index: loop * n + lo };
}
export function lockBeats(beats, dur) {
  MAP = { beats, dur, shift: 0 };
}
export function syncBeats(t, trackT) {
  if (!MAP) return;
  const want = t - trackT,
    d = want - MAP.shift;
  MAP.shift = Math.abs(d) > 0.25 ? want : MAP.shift + d * 0.2;
} // (eased, but a jump taken at once)
export const beatAfter = (t, lead = 0, div = 1) => {
  const x = t + lead,
    b = around(x);
  if (b.prev >= x - 1e-9) return b.prev;
  const step = (b.next - b.prev) / div;
  for (let k = 1; k < div; k++)
    if (b.prev + k * step >= x - 1e-9) return b.prev + k * step;
  return b.next;
};
export const beatIndex = (t) => around(t).index;

export function resetTempo() {
  SEG = [{ t0: 0, period: BEAT.period, i0: 0 }];
  nextChange = 0;
}
export function stepTempo(t, rand = Math.random) {
  if (MAP) return; // (the music's tempo)
  if (!nextChange) {
    nextChange = t + BEAT.every[0] + rand() * (BEAT.every[1] - BEAT.every[0]);
    return;
  }
  if (t < nextChange) return;
  const at = beatAfter(t, BEAT.ahead),
    b = around(at),
    [lo, hi] = BEAT.range;
  let period = lo + rand() * (hi - lo);
  const was = SEG[seg(at)].period;
  if (Math.abs(period - was) < 0.05)
    period = was < (lo + hi) / 2 ? hi - rand() * 0.08 : lo + rand() * 0.08; // (a change you can feel)
  SEG = [...SEG.slice(-63), { t0: at, period, i0: b.index }]; // (the latest 64: plenty behind the clock)
  nextChange = at + BEAT.every[0] + rand() * (BEAT.every[1] - BEAT.every[0]);
}
