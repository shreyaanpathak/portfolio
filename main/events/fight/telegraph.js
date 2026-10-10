/* THE FIGHT, the telegraph: his big attacks, wound up slow for you to read. It lasts TELL.real seconds of real time;
   through its first TELL.bell time eases down to TELL.slowest (at the middle of that) and back up, then it runs at its
   own pace to the strike.
     TELL = {real, bell, slowest}   seconds of real time; the fraction of it the slowdown spans; the pace at its slowest
                                    (1: time's own pace)
     tellPace(u) -> number          the pace of time u (0..1, real time) of the way through the telegraph
     TELL_FIGHT                     the fight's seconds a telegraph covers (through the bell the pace averages halfway
                                    between TELL.slowest and 1) */
import {bump} from './geom.js';

export const TELL = {real:3.5, bell:.8, slowest:.15};
export const tellPace = u => 1 - (1 - TELL.slowest) * bump(u / TELL.bell, 0, .5, 1);
export const TELL_FIGHT = TELL.real * (TELL.bell * (1 + TELL.slowest) / 2 + 1 - TELL.bell);
