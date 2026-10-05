/* AGENT SMITH, the street (three.js): the rain fight's city at night. A wide wet street running away between glass
   and brick towers, lit windows, street lamps in the downpour; the asphalt is soaked and its puddles mirror
   everything (a planar reflection under the road, shown through the puddles); heavy rain with splashes on the road;
   green-black fog; lightning that lights the whole street and the clouds; and agents standing in the rain.
     createStreet({canvas, quality, agents}) -> {renderer, scene, camera, update(t, dt, draw), strike(), resize(), dispose(),
                                                  agents:[{root, pose, ...}], setCamera(x, y, z, tx, ty, tz), ready,
                                                  rain (its uniforms: push, gold, alpha), towers, lamps, splash}
   quality 'low' is the world's backdrop behind the page; 'high' is the fight. */
import * as THREE from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {RGBELoader} from 'three/addons/loaders/RGBELoader.js';
import {agent} from './agent.js';

const TEX = new URL('./tex/', import.meta.url).href;

// the puddles: soft-edged blobs of standing water, as a mask (white is road, black is water)
function puddleMask(seed = 7){
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, S, S);
  let s = seed; const r = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  for (let i = 0; i < 26; i++){
    const px = r() * S, py = r() * S, R = 20 + r() * 70, g = x.createRadialGradient(px, py, 0, px, py, R);
    g.addColorStop(0, 'rgba(70,70,70,.95)'); g.addColorStop(.6, 'rgba(90,90,90,.7)'); g.addColorStop(1, 'rgba(120,120,120,0)');
    x.fillStyle = g; x.save(); x.translate(px, py); x.scale(1, .4 + r() * .6); x.translate(-px, -py); x.beginPath(); x.arc(px, py, R, 0, 7); x.fill(); x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
// lit windows for the towers: a random few warm and green-white, most dark
function windowLights(seed){
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, 256, 512);
  let s = seed; const r = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  for (let row = 0; row < 32; row++) for (let col = 0; col < 8; col++) if (r() < .16){
    const v = r(); x.fillStyle = v < .5 ? `rgba(190,230,190,${.4 + r() * .5})` : `rgba(255,214,150,${.3 + r() * .5})`;
    x.fillRect(col * 32 + 5, row * 16 + 3, 22, 10);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createStreet({canvas, quality = 'low', agents = 4} = {}){
  const HQ = quality === 'high';
  const renderer = new THREE.WebGLRenderer({canvas, antialias:HQ, powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, HQ ? 1.5 : .85));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = HQ ? 1.05 : .95;
  renderer.shadowMap.enabled = HQ; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const FOG = new THREE.Color(0x061209);
  scene.background = FOG.clone(); scene.fog = new THREE.FogExp2(FOG.clone(), HQ ? .03 : .036);
  const camera = new THREE.PerspectiveCamera(50, 1, .1, 400);
  camera.position.set(0, 1.7, 9); camera.lookAt(0, 1.6, -20);
  camera.layers.enable(1);   // layer 1: seen, but not in the puddles (the reflection's camera sees layer 0 only)
  const loader = new THREE.TextureLoader(), maxAniso = renderer.capabilities.getMaxAnisotropy();
  const tex = (n, rep = [1, 1], srgb = false) => { const t = loader.load(TEX + n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = maxAniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

  // the night: the HDRI lights reflections (lamps and windows in the wet), not the scene
  const ready = new Promise(res => {
    new RGBELoader().load(TEX + 'night.hdr', hdr => {
      const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromEquirectangular(hdr).texture; hdr.dispose(); pm.dispose(); res();
    }, undefined, () => res());
  });
  scene.environmentIntensity = .16;   // the HDRI is a warm street: only a little of it, so the street stays his green

  // light: a sick green sky, the street lamps, a cold rim from far down the street; lightning on top
  const hemi = new THREE.HemisphereLight(0x3a6a48, 0x020403, .5); scene.add(hemi);
  const rim = new THREE.DirectionalLight(0x9fd4ae, .6); rim.position.set(-6, 10, -30); scene.add(rim);
  const bolt = new THREE.DirectionalLight(0xe8fff0, 0); bolt.position.set(10, 30, -10); scene.add(bolt);
  // (the lightning's shadows are only drawn while it's lit: the map is kept, so nothing recompiles)
  if (HQ){ bolt.castShadow = true; bolt.shadow.mapSize.set(1024, 1024); bolt.shadow.autoUpdate = false; Object.assign(bolt.shadow.camera, {left:-12, right:12, top:12, bottom:-12, far:80}); }

  /* ---------- the street ---------- */
  const W = 14, L = 140;
  const reflector = new Reflector(new THREE.PlaneGeometry(W * 2.5, L), {textureWidth:HQ ? 768 : 512, textureHeight:HQ ? 768 : 512, color:0x58665c, clipBias:.003});
  reflector.rotation.x = -Math.PI / 2; reflector.position.set(0, -.002, -L / 2 + 15); scene.add(reflector);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(W * 2.5, L), new THREE.MeshStandardMaterial({
    map:tex('road_c.jpg', [3, 12], true), normalMap:tex('road_n.jpg', [3, 12]), roughnessMap:tex('road_r.jpg', [3, 12]),
    roughness:.5, metalness:.0, color:0x2c3a31, transparent:true, alphaMap:puddleMask(), envMapIntensity:.25, normalScale:new THREE.Vector2(.9, .9)}));
  road.material.alphaMap.repeat.set(2, 7);
  road.rotation.x = -Math.PI / 2; road.position.copy(reflector.position); road.receiveShadow = true; scene.add(road);
  // pavements either side, raised a kerb's height
  const kerbMat = new THREE.MeshStandardMaterial({color:0x1c241f, roughness:.45, metalness:.1, map:tex('road_c.jpg', [1, 18], true), envMapIntensity:.25});
  [-1, 1].forEach(s => { const k = new THREE.Mesh(new THREE.BoxGeometry(5, .16, L), kerbMat); k.position.set(s * (W + 2.5), .08, -L / 2 + 15); k.receiveShadow = true; scene.add(k); });

  /* ---------- the towers ---------- */
  const glassC = tex('glass_c.jpg', [1, 1], true), glassN = tex('glass_n.jpg'), brickC = tex('brick_c.jpg', [1, 1], true), brickN = tex('brick_n.jpg');
  let rs = 11; const R = () => { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return (rs >>> 0) / 4294967296; };
  const towers = new THREE.Group(); scene.add(towers);
  for (const s of [-1, 1]) for (let z = 12, i = 0; z > -L + 20; i++){
    const d = 8 + R() * 10, h = 22 + R() * 60, w = 9 + R() * 8, brick = R() < .45;
    const c = (brick ? brickC : glassC).clone(), n = (brick ? brickN : glassN).clone(); [c, n].forEach(t => t.repeat.set(d / 8, h / 10));   // clones share the image: it updates them when it loads
    const e = windowLights(i * 31 + (s > 0 ? 7 : 3)); e.wrapS = e.wrapT = THREE.RepeatWrapping; e.repeat.set(d / 16, h / 30);
    const m = new THREE.MeshStandardMaterial({map:c, normalMap:n, roughness:brick ? .8 : .18, metalness:brick ? 0 : .7, emissive:0xffffff, emissiveMap:e, emissiveIntensity:brick ? .4 : .55, color:brick ? 0x3a403b : 0x3b4a41, envMapIntensity:brick ? .15 : .5});
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(s * (W + 5 + w / 2 + R() * 3), h / 2, z - d / 2); b.receiveShadow = true; towers.add(b);
    z -= d + .5 + R() * 3;
  }
  // far off, the city's dark mass closing the street
  const far = new THREE.Mesh(new THREE.PlaneGeometry(240, 120), new THREE.MeshBasicMaterial({color:0x030806, fog:true}));
  far.position.set(0, 50, -L + 10); scene.add(far);

  /* ---------- the lamps ---------- */
  const lampMat = new THREE.MeshStandardMaterial({color:0x111412, roughness:.4, metalness:.8});
  const bulbMat = new THREE.MeshBasicMaterial({color:0xe9ffe0});
  const cone = new THREE.ShaderMaterial({transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide, uniforms:{uC:{value:new THREE.Color(0xcfe8c0)}, uK:{value:HQ ? .22 : .17}},
    vertexShader:'varying float vY; varying float vF; void main(){ vY = uv.y; vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
    fragmentShader:'uniform vec3 uC; uniform float uK; varying float vY; varying float vF; void main(){ float a = uK * pow(vY, 1.6) * pow(vF, 2.2); gl_FragColor = vec4(uC * a, a); }'});
  const lamps = [];
  for (let k = 0; k < 6; k++){
    const s = k % 2 ? 1 : -1, z = 4 - k * 11, g = new THREE.Group(); g.position.set(s * (W + .6), 0, z); scene.add(g);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.07, .1, 7.5, 10), lampMat); pole.position.y = 3.75; pole.castShadow = HQ; g.add(pole);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 2.2, 8), lampMat); arm.rotation.z = Math.PI / 2; arm.position.set(-s * 1.05, 7.4, 0); g.add(arm);
    const head = new THREE.Mesh(new THREE.BoxGeometry(.7, .14, .32), lampMat); head.position.set(-s * 2, 7.35, 0); g.add(head);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(.55, .03, .22), bulbMat); bulb.position.set(-s * 2, 7.27, 0); g.add(bulb);
    const light = new THREE.SpotLight(0xd8f0c8, HQ ? 60 : 40, 22, .62, .55, 1.6); light.position.set(-s * 2, 7.2, 0); light.target.position.set(-s * 3, 0, 0);
    if (HQ && k < 2){ light.castShadow = true; light.shadow.mapSize.set(1024, 1024); }
    g.add(light, light.target);
    const c = new THREE.Mesh(new THREE.ConeGeometry(3.4, 7.1, 48, 1, true), cone); c.position.set(-s * 2.4, 3.65, 0); c.layers.set(1); g.add(c);   // (a cone of haze has no reflection)
    lamps.push({light, base:light.intensity});
  }

  /* ---------- the rain ---------- */
  const N = HQ ? 16000 : innerWidth < 700 ? 2600 : 6000, BOX = {x:26, y:20, z:46};
  const pos = new Float32Array(N * 6), seed = new Float32Array(N * 2);
  for (let i = 0; i < N; i++){
    const x = (Math.random() - .5) * BOX.x, y = Math.random() * BOX.y, z = 10 - Math.random() * BOX.z, len = .35 + Math.random() * .5;
    pos.set([x, y, z, x - .06, y + len, z], i * 6); seed[i * 2] = seed[i * 2 + 1] = Math.random();
  }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); rg.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const rainMat = new THREE.ShaderMaterial({
    uniforms:{uT:{value:0}, uH:{value:BOX.y}, uFlash:{value:0}, uCam:{value:new THREE.Vector3()}, uPushC:{value:new THREE.Vector3()}, uPushR:{value:0}, uPushK:{value:0}, uGold:{value:0}, uAlpha:{value:1}},
    vertexShader:`attribute float aSeed; uniform float uT, uH, uPushR, uPushK; uniform vec3 uCam, uPushC; varying float vA;
      void main(){ vec3 p = position; float fall = uT * (16.0 + aSeed * 8.0);
        p.y = mod(p.y - fall, uH); p.x += mod(p.y, 3.0) * 0.0; p.z += uCam.z - 9.0; p.x += uCam.x;
        vA = (0.25 + aSeed * 0.5) * smoothstep(0.0, 1.2, p.y);
        // a shockwave blows the rain back: a ring of it pushed outward as the wave passes
        vec3 d = p - uPushC; float L = length(d); p += d / max(L, 0.001) * uPushK * exp(-(L - uPushR) * (L - uPushR) * 0.12);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader:`uniform float uFlash, uGold, uAlpha; varying float vA; void main(){ vec3 c = mix(mix(vec3(0.62, 0.78, 0.68), vec3(1.0), uFlash), vec3(1.0, 0.72, 0.28) * 1.6, uGold); gl_FragColor = vec4(c, vA * (0.5 + uFlash + uGold) * uAlpha); }`,
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
  });
  const rain = new THREE.LineSegments(rg, rainMat); rain.frustumCulled = false; scene.add(rain);
  // splashes: rings opening on the road where drops land
  const SPL = HQ ? 500 : 180, splash = new THREE.InstancedMesh(new THREE.RingGeometry(.02, .05, 12), new THREE.MeshBasicMaterial({color:0xbfe8cc, transparent:true, opacity:.35, depthWrite:false, blending:THREE.AdditiveBlending}), SPL);
  splash.rotation.x = 0; const sp = Array.from({length:SPL}, () => ({x:0, z:0, t:Math.random()}));
  scene.add(splash);
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), v3 = new THREE.Vector3(), sc3 = new THREE.Vector3();

  /* ---------- the agents ---------- */
  const people = [];
  const spots = HQ ? [[0, 0, 0]] : [[-2.4, 0, -6], [3.1, 0, -11], [-.6, 0, -17], [5.5, 0, -24], [-5, 0, -30], [1.6, 0, -38]];
  spots.slice(0, Math.max(0, agents)).forEach(([x, y, z], i) => { const a = agent(THREE, {wet:1, seed:i + 1}); a.root.position.set(x, y, z); a.root.rotation.y = Math.atan2(camera.position.x - x, camera.position.z - z); a.root.traverse(o => { if (o.isMesh) o.castShadow = HQ; }); scene.add(a.root); people.push(a); });

  /* ---------- lightning ---------- */
  const boltLine = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({color:0xf2fff6, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false, fog:false}));
  scene.add(boltLine);
  let flash = 0, flashT = -9, next = 3 + Math.random() * 5;
  const CURVE = [[0, 1], [.05, .3], [.1, 1], [.16, .25], [.24, .75], [.36, .1], [.7, 0]];
  const curve = u => { if (u <= 0 || u >= .7) return 0; for (let i = 1; i < CURVE.length; i++) if (u < CURVE[i][0]){ const [a, va] = CURVE[i - 1], [b, vb] = CURVE[i]; return va + (vb - va) * (u - a) / (b - a); } return 0; };
  function strike(at){
    flashT = performance.now() / 1000;
    const x0 = (Math.random() - .5) * 80, z0 = -60 - Math.random() * 40, pts = [new THREE.Vector3(x0, 90, z0)];
    let p = pts[0].clone(); for (let i = 0; i < 18; i++){ p = p.clone().add(new THREE.Vector3((Math.random() - .5) * 9, -5 - Math.random() * 2, (Math.random() - .5) * 4)); pts.push(p); }
    boltLine.geometry.dispose(); boltLine.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, .35, 4);
  }

  function resize(){ const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  resize();

  function update(t, dt, draw = true){
    if (t > next){ next = t + 6 + Math.random() * 9; strike(); }
    flash = curve(t - flashT);
    bolt.intensity = flash * (HQ ? 9 : 6); boltLine.material.opacity = flash > .2 ? Math.min(1, flash * 1.4) : 0;
    if (HQ && flash > .05) bolt.shadow.needsUpdate = true;
    scene.fog.color.copy(FOG).lerp(new THREE.Color(0x6f9a80), flash * .6); scene.background.copy(scene.fog.color);
    hemi.intensity = .35 + flash * 1.4;
    lamps.forEach((l, i) => { l.light.intensity = l.base * (Math.sin(t * 37 + i * 3) > .985 ? .4 : 1); });   // a lamp buzzes now and then
    rainMat.uniforms.uT.value = t; rainMat.uniforms.uFlash.value = flash; rainMat.uniforms.uCam.value.copy(camera.position);
    sp.forEach((s, i) => {
      s.t += dt * 2.6; if (s.t > 1){ s.t = 0; s.x = camera.position.x + (Math.random() - .5) * 18; s.z = camera.position.z - 2 - Math.random() * 22; }
      const k = .4 + s.t * 3.2; v3.set(s.x, .01, s.z); sc3.set(k, k, k); mtx.compose(v3, q, sc3); splash.setMatrixAt(i, mtx);
    });
    splash.instanceMatrix.needsUpdate = true; splash.material.opacity = .35 * (1 - .5 * flash);
    people.forEach(a => a.update(t, dt));
    if (draw) renderer.render(scene, camera);
  }
  function setCamera(x, y, z, tx, ty, tz){ camera.position.set(x, y, z); camera.lookAt(tx, ty, tz); }
  function dispose(){ renderer.dispose(); scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material){ [].concat(o.material).forEach(m => { Object.values(m).forEach(v => v && v.isTexture && v.dispose()); m.dispose(); }); } }); }
  return {renderer, scene, camera, update, strike, resize, dispose, agents:people, setCamera, ready, flash:() => flash, rain:rainMat.uniforms, towers, lamps, splash, reflector, bolt};
}
