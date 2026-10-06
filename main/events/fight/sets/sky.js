/* THE FIGHT, the sky (the script: oblivious to the height, they rise up beyond the city's glass towers until they are
   amidst the flashing electric tongues of lightning, the city a distant pattern of light beneath them).
     makeSky(THREE, scene, {HQ, around}) -> {group, show(k), update(t, dt, camera), clouds, city}
   Banks of cloud from 120 to 220 m up (pmndrs' Clouds, lit by the scene's lights, so every bolt lights them from inside),
   and below, a city of lit towers out to the horizon (one instanced mesh) for when you're high enough to see it.
   show(k) 0..1 fades them in as you climb (they're hidden at street level) and thins the fog so they can be seen.
   around: the point the city centres on. */
import {Clouds, Cloud} from 'https://cdn.jsdelivr.net/npm/@pmndrs/vanilla@1.25.0/core/Cloud.js';

// a soft puff for the clouds, drawn here (not fetched)
function puff(THREE){
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  for (let i = 0; i < 26; i++){
    const px = S / 2 + (Math.random() - .5) * S * .45, py = S / 2 + (Math.random() - .5) * S * .3, r = S * (.12 + Math.random() * .2);
    const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, S, S);
  }
  const t = new THREE.CanvasTexture(c); return t;
}
// lit windows, as the street's towers have them
function lights(THREE, seed){
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 128, 256);
  let s = seed; const r = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  for (let row = 0; row < 32; row++) for (let col = 0; col < 8; col++) if (r() < .22){ x.fillStyle = r() < .5 ? `rgba(190,230,190,${.5 + r() * .5})` : `rgba(255,214,150,${.4 + r() * .5})`; x.fillRect(col * 16 + 3, row * 8 + 2, 10, 4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function makeSky(THREE, scene, {HQ = true, around = new THREE.Vector3()} = {}){
  const group = new THREE.Group(); group.visible = false; scene.add(group);
  // the clouds
  const clouds = new Clouds({texture:puff(THREE), limit:HQ ? 260 : 140, material:THREE.MeshLambertMaterial});
  clouds.cloudMaterial.color = new THREE.Color(0x6f8c78); clouds.cloudMaterial.emissive = new THREE.Color(0x13261a); clouds.cloudMaterial.fog = true;   // (lit faintly from below by the city, and by every bolt)
  const banks = [];
  for (let i = 0; i < (HQ ? 9 : 6); i++){
    const c = new Cloud({segments:HQ ? 26 : 18, bounds:new THREE.Vector3(90, 8, 90), volume:60, growth:6, speed:.08, opacity:.85, fade:40, color:new THREE.Color().setHSL(.38, .12, .3 + Math.random() * .12)});
    c.position.set(around.x + (Math.random() - .5) * 360, 150 + Math.random() * 70, around.z + (Math.random() - .5) * 360); clouds.add(c); banks.push(c);
  }
  group.add(clouds);
  // the city below: towers out to the horizon, lit windows on all of them
  const N = HQ ? 900 : 420, geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, .5, 0);
  const tex = lights(THREE, 17); tex.repeat.set(2, 4);
  const city = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({color:0x101512, roughness:.7, metalness:.3, emissive:0xffffff, emissiveMap:tex, emissiveIntensity:.9, fog:true}), N);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  let k = 0;
  for (let i = 0; i < N * 3 && k < N; i++){
    const x = around.x + (Math.random() - .5) * 900, z = around.z + (Math.random() - .5) * 900;
    if (Math.abs(x - around.x) < 40 && Math.abs(z - around.z) < 90) continue;   // the street's own towers are there
    const w = 10 + Math.random() * 22, h = 25 + Math.pow(Math.random(), 2) * 140;
    M.compose(p.set(x, 0, z), q.setFromAxisAngle(s.set(0, 1, 0), Math.floor(Math.random() * 4) * Math.PI / 2), s.set(w, h, 10 + Math.random() * 22)); city.setMatrixAt(k++, M);
  }
  city.count = k; city.frustumCulled = false; group.add(city);
  let shown = 0; const fog0 = scene.fog && scene.fog.density;   // the street's fog, thick at street level, thinned up here
  return {
    group, clouds, city, banks,
    show(x){ shown = Math.max(0, Math.min(1, x)); group.visible = shown > .01; clouds.cloudMaterial.opacity = shown; if (fog0) scene.fog.density = fog0 + (.0028 - fog0) * shown; },
    update(t, dt, camera){ if (group.visible) clouds.update(camera, t, dt); },
    dispose(){ scene.remove(group); city.geometry.dispose(); city.material.dispose(); tex.dispose(); clouds.cloudMaterial.map?.dispose(); clouds.cloudMaterial.dispose(); },
  };
}
