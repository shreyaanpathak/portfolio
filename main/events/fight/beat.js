/* THE FIGHT, the beat: the steady tempo every exchange runs to, on the fight's own clock (combat.clock.t, seconds: it
   stops in a hit-stop and slows with bullet time and a telegraph). His blows land on its beats; a press of yours
   counts as on the beat from BEAT.before ahead of one to BEAT.after past it.
     BEAT = {period, before, after}   seconds (one beat every 0.25 s: 240 a minute; on it, a tenth of a second before
                                      to a fortieth after)
     beatAfter(t, lead = 0) -> number   the time of the first beat at or after t + lead
     beatOffset(t) -> number            seconds from the nearest beat to t (negative: before it)
     isOnBeat(t) -> boolean             whether a press at t counts as on the beat
     beatPhase(t) -> number             0..1, how far t is through the beat it's in (1: the next beat) */
export const BEAT = {period:.25, before:.1, after:.025};
export const beatAfter = (t, lead = 0) => Math.ceil((t + lead) / BEAT.period - 1e-9) * BEAT.period;
export const beatOffset = t => t - Math.round(t / BEAT.period) * BEAT.period;
export const isOnBeat = t => { const o = beatOffset(t); return o >= -BEAT.before && o <= BEAT.after; };
export const beatPhase = t => (t / BEAT.period) % 1;
