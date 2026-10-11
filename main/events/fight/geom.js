/* THE FIGHT, shared geometry and easing: the small sums every part of the fight does, done once.
   Conventions (the fight's world, three.js): metres; y up; a figure's own space faces +z, its left is +x; yaw is the
   turn about y in radians, 0 facing +z; angles in radians unless a name says otherwise.
     smoothstep01(u) -> number   u in 0..1 (clamped) eased in and out: 0 at 0, 1 at 1, still at both ends
     bump(u, rise, peak, fall) -> number   0 up to `rise`, easing up to 1 at `peak`, easing back down to 0 by `fall`
       (fractions of whatever u runs over), 0 after */
export const smoothstep01 = (u) => {
  const x = Math.min(1, Math.max(0, u));
  return x * x * (3 - 2 * x);
};
export const bump = (u, rise, peak, fall) =>
  u <= rise || u >= fall
    ? 0
    : u < peak
      ? smoothstep01((u - rise) / (peak - rise))
      : 1 - smoothstep01((u - peak) / (fall - peak));
