/* THE FIGHT, the things in their hands: Smith's sidearm (a Desert Eagle, as in the films: long slab-sided slide,
   triangular barrel, chunky grip), the street-sign pole one of them tears up and swings, and the bullets they fire.
   Built with rounded edges and PBR metal so they hold up close; sizes in metres.
     pistol(THREE) -> Group (grip at the origin, barrel along +z)   sign(THREE) -> Group (held at the origin, along +y)
     bullet(THREE) -> Mesh (along +z) */
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

let shared = null;
function mats(THREE){
  return shared ??= {
    steel:new THREE.MeshPhysicalMaterial({color:0x1a1c1d, metalness:1, roughness:.32, clearcoat:.5, clearcoatRoughness:.25}),
    bright:new THREE.MeshStandardMaterial({color:0x9a9fa3, metalness:1, roughness:.18}),
    grip:new THREE.MeshStandardMaterial({color:0x0c0c0c, metalness:0, roughness:.65}),
    brass:new THREE.MeshStandardMaterial({color:0xc29a4a, metalness:1, roughness:.25}),
    lead:new THREE.MeshStandardMaterial({color:0x8a8478, metalness:.9, roughness:.35}),
    pole:new THREE.MeshPhysicalMaterial({color:0x6e7471, metalness:.9, roughness:.4, clearcoat:.6, clearcoatRoughness:.3}),
  };
}

export function pistol(THREE){
  const M = mats(THREE), g = new THREE.Group();
  const box = (w, h, d, r, m, x, y, z, rx = 0) => { const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = true; g.add(o); return o; };
  box(.034, .042, .27, .006, M.steel, 0, .06, .1);            // the slide
  box(.03, .026, .2, .004, M.steel, 0, .028, .12);            // the frame under it
  box(.026, .006, .13, .002, M.bright, 0, .083, .1);          // the rib along the top
  box(.033, .12, .055, .01, M.grip, 0, -.03, -.005, -.28);    // the grip, raked back
  box(.03, .02, .05, .006, M.steel, 0, .012, .045);           // the trigger guard's bar
  const guard = new THREE.Mesh(new THREE.TorusGeometry(.017, .0035, 8, 20, Math.PI), M.steel); guard.rotation.set(0, Math.PI / 2, Math.PI); guard.position.set(0, .012, .055); g.add(guard);
  const trig = new THREE.Mesh(new RoundedBoxGeometry(.006, .02, .008, 2, .002), M.bright); trig.position.set(0, .015, .05); trig.rotation.x = .3; g.add(trig);
  const bore = new THREE.Mesh(new THREE.CylinderGeometry(.0065, .0065, .01, 16), new THREE.MeshBasicMaterial({color:0x000000})); bore.rotation.x = Math.PI / 2; bore.position.set(0, .062, .236); g.add(bore);
  const ham = new THREE.Mesh(new RoundedBoxGeometry(.012, .02, .014, 2, .003), M.steel); ham.position.set(0, .078, -.035); ham.rotation.x = -.5; g.add(ham);
  g.userData.muzzle = new THREE.Vector3(0, .062, .245);
  return g;
}

export function sign(THREE){
  const M = mats(THREE), g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 3.1, 14), M.pole); pole.position.y = 1.55; pole.castShadow = true; g.add(pole);
  // the sign: a stamped plate with its legend, bolted near the top
  const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = '#e8ece6'; x.fillRect(0, 0, 512, 160); x.fillStyle = '#121412'; x.fillRect(10, 10, 492, 140);
  x.fillStyle = '#e8ece6'; x.font = 'bold 74px Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ONE WAY', 220, 82);
  x.beginPath(); x.moveTo(400, 50); x.lineTo(470, 80); x.lineTo(400, 110); x.closePath(); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const plate = new THREE.Mesh(new RoundedBoxGeometry(.76, .24, .012, 2, .01), [M.pole, M.pole, M.pole, M.pole, new THREE.MeshStandardMaterial({map:t, metalness:.3, roughness:.45}), M.pole]);
  plate.position.set(.4, 2.9, 0); plate.castShadow = true; g.add(plate);
  g.userData.tip = new THREE.Vector3(.4, 2.9, 0);
  return g;
}

export function bullet(THREE){
  const M = mats(THREE), g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(.0062, .0062, .02, 14), M.brass); body.rotation.x = Math.PI / 2; g.add(body);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(.0062, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.lead); tip.rotation.x = Math.PI / 2; tip.position.z = .01; g.add(tip);
  return g;
}
