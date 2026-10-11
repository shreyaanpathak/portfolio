/* THE FIGHT, the sky (the script: oblivious to the height, they rise up beyond the city's glass towers until they are
   amidst the flashing electric tongues of lightning, the city a distant pattern of light beneath them).
     makeSky(THREE, scene, {HQ, around}) -> {group, show(k), tint(flash), update(t, dt, camera), clouds, city, dispose()}
   Banks of cloud from 150 to 220 m up (pmndrs' Clouds, lit by the scene's lights, so every bolt lights them from inside),
   and far below, the city at night: towers out to the horizon, black but for their lit windows (one instanced mesh),
   their tops well under you (CITY), and between them the streets, a carpet of lights (CARPET).
   show(k) 0..1 fades them in as you climb (they're hidden at street level), thins the fog so they can be seen, and
   darkens it to the night above the city (NIGHT_FOG).
   around: the point the city centres on. */
import {
  Clouds,
  Cloud,
} from "https://cdn.jsdelivr.net/npm/@pmndrs/vanilla@1.25.0/core/Cloud.js";

// a soft puff for the clouds, drawn here (not fetched)
function puff(THREE) {
  const S = 256,
    c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d");
  for (let i = 0; i < 26; i++) {
    const px = S / 2 + (Math.random() - 0.5) * S * 0.45,
      py = S / 2 + (Math.random() - 0.5) * S * 0.3,
      r = S * (0.12 + Math.random() * 0.2);
    const g = x.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, "rgba(255,255,255,.22)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, S, S);
  }
  const t = new THREE.CanvasTexture(c);
  return t;
}
// lit windows, as the street's towers have them
function lights(THREE, seed) {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const x = c.getContext("2d");
  x.fillStyle = "#000";
  x.fillRect(0, 0, 128, 256);
  let s = seed;
  const r = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  for (let row = 0; row < 32; row++)
    for (let col = 0; col < 8; col++)
      if (r() < 0.13) {
        x.fillStyle =
          r() < 0.5
            ? `rgba(190,230,190,${0.5 + r() * 0.5})`
            : `rgba(255,214,150,${0.4 + r() * 0.5})`;
        x.fillRect(col * 16 + 3, row * 8 + 2, 10, 4);
      }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// the towers below: how many (HQ or not), their spread (m), their heights (m: most low, a few tall, all under you),
// widths and depths (m)
const CITY = {
  n: [900, 420],
  spread: 900,
  h: [14, 58],
  w: [10, 22],
  d: [10, 22],
};
// the streets between them seen from far above: a grid of blocks (CARPET.block m), each street a line of lamps, the
// blocks dotted with windows; the whole CARPET.size m across, under the street's own ground
const CARPET = { size: 2600, block: 34, blocks: 8, y: -1 };
const NIGHT_FOG = 0x08110d; // (the fog up here: the dark of the storm over the city, not the street's grey)
function carpet(THREE, seed) {
  const S = 1024,
    B = S / CARPET.blocks,
    c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d");
  x.fillStyle = "#000";
  x.fillRect(0, 0, S, S);
  let s = seed;
  const r = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  const lamp = (a) =>
    r() < 0.6 ? `rgba(255,196,120,${a})` : `rgba(200,236,214,${a})`;
  for (let i = 0; i < CARPET.blocks; i++) {
    // (the streets: lamps along each line of the grid, both ways)
    const at = i * B + B * 0.04,
      bright = 0.55 + r() * 0.4;
    for (let u = 0; u < S; u += 5 + r() * 4) {
      x.fillStyle = lamp(bright * (0.6 + r() * 0.4));
      x.fillRect(u, at, 3, 3);
      x.fillRect(at, u, 3, 3);
    }
  }
  for (let i = 0; i < 1400; i++) {
    // (the blocks: their windows, dimmer, clustered)
    const bx = Math.floor(r() * CARPET.blocks),
      by = Math.floor(r() * CARPET.blocks);
    x.fillStyle = lamp(0.2 + r() * 0.35);
    x.fillRect(
      bx * B + B * (0.15 + r() * 0.75),
      by * B + B * (0.15 + r() * 0.75),
      2,
      2,
    );
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.setScalar(CARPET.size / (CARPET.block * CARPET.blocks));
  t.anisotropy = 8;
  return t;
}
const pickIn = ([a, b], k) => a + k * (b - a);

export function makeSky(
  THREE,
  scene,
  { HQ = true, around = new THREE.Vector3() } = {},
) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  // the clouds
  const clouds = new Clouds({
    texture: puff(THREE),
    limit: HQ ? 260 : 140,
    material: THREE.MeshLambertMaterial,
  });
  clouds.cloudMaterial.color = new THREE.Color(0x6f8c78);
  clouds.cloudMaterial.emissive = new THREE.Color(0x13261a);
  clouds.cloudMaterial.fog = true; // (lit faintly from below by the city, and by every bolt)
  const banks = [];
  for (let i = 0; i < (HQ ? 9 : 6); i++) {
    const c = new Cloud({
      segments: HQ ? 26 : 18,
      bounds: new THREE.Vector3(90, 8, 90),
      volume: 60,
      growth: 6,
      speed: 0.08,
      opacity: 0.85,
      fade: 40,
      color: new THREE.Color().setHSL(0.38, 0.12, 0.3 + Math.random() * 0.12),
    });
    c.position.set(
      around.x + (Math.random() - 0.5) * 360,
      150 + Math.random() * 70,
      around.z + (Math.random() - 0.5) * 360,
    );
    clouds.add(c);
    banks.push(c);
  }
  group.add(clouds);
  // the city below: towers out to the horizon, black but for their lit windows
  const N = CITY.n[HQ ? 0 : 1],
    geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(0, 0.5, 0);
  const tex = lights(THREE, 17);
  tex.repeat.set(2, 4);
  const city = new THREE.InstancedMesh(
    geo,
    new THREE.MeshStandardMaterial({
      color: 0x020302,
      roughness: 0.9,
      metalness: 0,
      envMapIntensity: 0,
      emissive: 0xffffff,
      emissiveMap: tex,
      emissiveIntensity: 1,
      fog: true,
    }),
    N,
  );
  // the streets between them: the carpet of lights
  const ground = carpet(THREE, 23);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(CARPET.size, CARPET.size),
    new THREE.MeshBasicMaterial({ map: ground, fog: true }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(around.x, CARPET.y, around.z);
  group.add(floor);
  const M = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    p = new THREE.Vector3(),
    s = new THREE.Vector3();
  let k = 0;
  for (let i = 0; i < N * 3 && k < N; i++) {
    const x = around.x + (Math.random() - 0.5) * CITY.spread,
      z = around.z + (Math.random() - 0.5) * CITY.spread;
    if (Math.abs(x - around.x) < 40 && Math.abs(z - around.z) < 90) continue; // the street's own towers are there
    const w = pickIn(CITY.w, Math.random()),
      h = pickIn(CITY.h, Math.pow(Math.random(), 2.2));
    M.compose(
      p.set(x, 0, z),
      q.setFromAxisAngle(
        s.set(0, 1, 0),
        (Math.floor(Math.random() * 4) * Math.PI) / 2,
      ),
      s.set(w, h, pickIn(CITY.d, Math.random())),
    );
    city.setMatrixAt(k++, M);
  }
  city.count = k;
  city.frustumCulled = false;
  group.add(city);
  let shown = 0;
  const fog0 = scene.fog && scene.fog.density; // the street's fog, thick at street level, thinned up here
  const night = new THREE.Color(NIGHT_FOG);
  return {
    group,
    clouds,
    city,
    banks,
    show(x) {
      shown = Math.max(0, Math.min(1, x));
      group.visible = shown > 0.01;
      clouds.cloudMaterial.opacity = shown;
      if (fog0) scene.fog.density = fog0 + (0.0028 - fog0) * shown;
    },
    // the fog's colour, darkened to the night up here, but for a bolt's flash (flash: the storm's, 0..1; called after
    // the storm has set the fog's colour, each frame)
    tint(flash = 0) {
      if (shown > 0.01 && scene.fog) {
        scene.fog.color.lerp(night, shown * 0.85 * (1 - Math.min(1, flash)));
        if (scene.background && scene.background.isColor)
          scene.background.copy(scene.fog.color);
      }
    },
    update(t, dt, camera) {
      if (group.visible) clouds.update(camera, t, dt);
    },
    dispose() {
      scene.remove(group);
      city.geometry.dispose();
      city.material.dispose();
      tex.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      ground.dispose();
      clouds.cloudMaterial.map?.dispose();
      clouds.cloudMaterial.dispose();
    },
  };
}
