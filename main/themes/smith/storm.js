/* AGENT SMITH, the storm (the script's sky: green-black, spitting lightning from every cloud like snakes' tongues):
   bolts that fork on their way down (three r150's LightningStrike, vendored in main/vendor/lightning), sheet flashes
   in the cloud with no bolt to see, and every flash lighting the street, the Smiths, and what the glasses and puddles
   reflect. Thunder comes after its flash, as late as the bolt is far (sound travels 340 m a second): onThunder(fn) hears
   each strike's once, with its strength (the fight plays its clap).
     makeStorm(THREE, scene, {HQ, camera, hemi, hemiBase, light, fogBase}) -> {update(t, dt), strike(opts) -> bolt, level(k),
                                                                 onThunder(fn), flash, bolts}
   strike({at: where it comes down (default: over the towers either side), from (default: high above it),
           power 0..1 (default 1), twin (a second bolt beside it), sheet (no bolt, the cloud lights up)})
   level(k) 0..1: how often it strikes on its own (1: the constant flicker of the script's street).
   All times are the caller's clock t, the one passed to update (it runs slow in bullet time, and so does the storm). */
import { LightningStrike } from "../../vendor/lightning/LightningStrike.js";

// a flash's flicker: a few strokes, the last fading (time in seconds -> 0..1)
const FLICKER = [
  [0, 1],
  [0.04, 0.25],
  [0.08, 0.95],
  [0.13, 0.2],
  [0.2, 0.7],
  [0.3, 0.12],
  [0.42, 0.45],
  [0.6, 0],
];
const flicker = (u) => {
  if (u <= 0 || u >= 0.6) return 0;
  for (let i = 1; i < FLICKER.length; i++)
    if (u < FLICKER[i][0]) {
      const [a, va] = FLICKER[i - 1],
        [b, vb] = FLICKER[i];
      return va + ((vb - va) * (u - a)) / (b - a);
    }
  return 0;
};

export function makeStorm(
  THREE,
  scene,
  { HQ = true, camera, hemi, hemiBase = null, light, fogBase } = {},
) {
  const flashes = [],
    bolts = [],
    thunder = [],
    listeners = [];
  const mat = new THREE.MeshBasicMaterial({
    color: 0xe9fff2,
    transparent: true,
    opacity: 1,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  let now = 0,
    k = 0.35,
    nextBolt = 2 + Math.random() * 3,
    nextSheet = 1 + Math.random() * 2;
  const tmp = new THREE.Vector3(),
    lit = new THREE.Color(0x7aa88c);
  const baseHemi = hemiBase ?? (hemi ? hemi.intensity : 0.35),
    baseEnv = scene.environmentIntensity ?? 1;

  function ray(from, to, power) {
    // the shape of a strike (the parameters three's lightning example uses, at the street's scale)
    return {
      sourceOffset: from.clone(),
      destOffset: to.clone(),
      radius0: 0.45 + power * 0.5,
      radius1: 0.18,
      minRadius: 0.06,
      maxIterations: HQ ? 7 : 6,
      isEternal: false,
      timeScale: 0.65,
      propagationTimeFactor: 0.08,
      vanishingTimeFactor: 0.92,
      subrayPeriod: 3.5,
      subrayDutyCycle: 0.6,
      maxSubrayRecursion: HQ ? 3 : 2,
      ramification: HQ ? 6 : 4,
      recursionProbability: 0.55,
      roughness: 0.88,
      straightness: 0.62,
      birthTime: now,
      deathTime: now + 0.45 + power * 0.25,
    };
  }
  // somewhere it could come down: over the towers either side, or far down the street
  function anywhere() {
    const s = Math.random() < 0.5 ? -1 : 1,
      cz = camera ? camera.position.z : 0;
    return Math.random() < 0.3
      ? new THREE.Vector3(
          (Math.random() - 0.5) * 30,
          0,
          cz - 90 - Math.random() * 60,
        )
      : new THREE.Vector3(
          s * (24 + Math.random() * 30),
          38 + Math.random() * 20,
          cz - 20 - Math.random() * 70,
        );
  }

  function strike({
    at = null,
    from = null,
    power = 1,
    twin = false,
    sheet = false,
  } = {}) {
    const dest = at ? at.clone() : anywhere();
    flashes.push({
      t0: now,
      power: sheet ? 0.35 + power * 0.3 : 0.6 + power * 0.5,
    });
    const d = camera ? camera.position.distanceTo(dest) : 100;
    thunder.push({
      t: now + d / 340,
      strength: Math.max(0.1, Math.min(1, power * (1.15 - d / 420))),
      at: dest,
    });
    if (sheet) return null;
    const src = from
      ? from.clone()
      : dest
          .clone()
          .add(
            tmp.set(
              (Math.random() - 0.5) * 30,
              70 + Math.random() * 30,
              (Math.random() - 0.5) * 20,
            ),
          );
    const make = (a, b) => {
      const geo = new LightningStrike(ray(a, b, power)),
        m = new THREE.Mesh(geo, mat); // (its glow is the bloom's)
      m.frustumCulled = false;
      scene.add(m);
      const bolt = { mesh: m, geo, end: geo.rayParameters.deathTime };
      bolts.push(bolt);
      return bolt;
    };
    const b = make(src, dest);
    if (twin)
      make(
        src
          .clone()
          .add(tmp.set(6 + Math.random() * 6, -4, (Math.random() - 0.5) * 6)),
        dest
          .clone()
          .add(tmp.set(8 + Math.random() * 6, 0, (Math.random() - 0.5) * 6)),
      );
    return b;
  }

  const api = {
    flash: 0,
    bolts,
    strike,
    level(x) {
      k = Math.max(0, Math.min(1, x));
    },
    onThunder(fn) {
      listeners.push(fn);
    },
    update(t) {
      now = t;
      // on its own: bolts, and sheet flashes in between (often, when the storm's at its height)
      if (now > nextBolt) {
        nextBolt = now + (8 - 7 * k) * (0.5 + Math.random());
        strike({ power: 0.5 + Math.random() * 0.5 });
      }
      if (now > nextSheet) {
        nextSheet = now + (6 - 5.6 * k) * (0.4 + Math.random());
        strike({ sheet: true, power: 0.3 + Math.random() * 0.5 });
      }
      // the bolts grow down, fork, and go
      for (let i = bolts.length - 1; i >= 0; i--) {
        const b = bolts[i];
        b.geo.update(now);
        if (now > b.end + 0.05) {
          scene.remove(b.mesh);
          b.geo.dispose?.();
          bolts.splice(i, 1);
        }
      }
      // the light: the strongest of the flashes going on
      let f = 0;
      for (let i = flashes.length - 1; i >= 0; i--) {
        const x = flicker(now - flashes[i].t0) * flashes[i].power;
        f = Math.max(f, x);
        if (now - flashes[i].t0 > 0.7) flashes.splice(i, 1);
      }
      api.flash = Math.min(1.3, f);
      if (light) light.intensity = api.flash * (HQ ? 9 : 6);
      if (hemi) hemi.intensity = baseHemi + api.flash * 1.4;
      scene.environmentIntensity = baseEnv * (1 + api.flash * 6); // in his glasses, in the water
      if (scene.fog && fogBase) {
        scene.fog.color.copy(fogBase).lerp(lit, Math.min(1, api.flash) * 0.6);
        if (scene.background && scene.background.isColor)
          scene.background.copy(scene.fog.color);
      }
      if (HQ && light && light.shadow && api.flash > 0.05)
        light.shadow.needsUpdate = true;
      // thunder, when it arrives
      for (let i = thunder.length - 1; i >= 0; i--)
        if (now >= thunder[i].t) {
          const th = thunder.splice(i, 1)[0];
          listeners.forEach((fn) => fn(th));
        }
    },
  };
  return api;
}
