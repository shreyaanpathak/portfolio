/* THE SIEGE, the place: the dock of the Last City (Zion), after the references. A great dome carved out of the rock,
   two hundred metres high, its wall braced by giant ribs that climb to the opening at the top; tiers of balconies run
   round it, their arches and thousands of windows lit warm; a tower in the middle of the floor throws a beam of white
   light straight up and out through the opening; walkways run out from the tower like spokes to the docking pads,
   where hoverships wait on their glowing pads; steam rises off the floor; the air is hazy and cold-lit from above.
   The Sentinels come in through the opening at the top, which is also the only way out.
     buildZion(THREE, {tex, ships, reduce}) -> {group, R, HOLE, top, beam, vents:[{pos}], update(dt, t), collide(pos, r)}
   Units are metres; the floor is y = 0 and the dome's centre is at the origin. */
export const R = 200, HOLE = 24;

export function buildZion(THREE, {tex, ships = [], reduce = false} = {}){
  const group = new THREE.Group();
  const loader = new THREE.TextureLoader(), base = new URL('./tex/', import.meta.url).href;
  const T = (n, rep, srgb) => { const t = loader.load(base + n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const mat = (name, rep, o = {}) => new THREE.MeshStandardMaterial(Object.assign({map:T(name + '_c.jpg', rep, true), normalMap:T(name + '_n.jpg', rep), roughnessMap:T(name + '_r.jpg', rep)}, o));
  let s = 1999; const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
  const rr = (a, b) => a + rnd() * (b - a);
  const wallAt = y => Math.sqrt(Math.max(0, R * R - y * y));   // the dome's radius at a height

  /* ---------- the dome ---------- */
  const th0 = Math.asin(HOLE / R);
  const domeG = new THREE.SphereGeometry(R, 192, 96, 0, Math.PI * 2, th0, Math.PI / 2 - th0);
  // the rock isn't smooth: push the surface in and out a little, more near the floor
  const p = domeG.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++){
    v.fromBufferAttribute(p, i); const k = 1 - v.y / R;
    const n = Math.sin(v.x * .07 + v.y * .05) * Math.cos(v.z * .06 - v.y * .04) + .5 * Math.sin(v.x * .19 - v.z * .17);
    v.multiplyScalar(1 + n * .012 * (.4 + k)); p.setXYZ(i, v.x, v.y, v.z);
  }
  domeG.computeVertexNormals();
  // the wall is lit by the whole city at once: it carries a glow of its own (the rock's colour), so the lamps can stay
  // low enough that a ship flying past them isn't blown white
  const rockM = mat('rock', [24, 10], {side:THREE.BackSide, color:0xb4b0aa, roughness:1, normalScale:new THREE.Vector2(1.6, 1.6), emissive:0xb4b6ba, emissiveIntensity:1.7});
  rockM.emissiveMap = rockM.map;
  const dome = new THREE.Mesh(domeG, rockM);
  group.add(dome);
  // the opening's lip, and the cold daylight of the surface showing through it
  const lip = new THREE.Mesh(new THREE.TorusGeometry(HOLE + 1.5, 3.2, 16, 96), mat('plates', [24, 1], {color:0x7a7f84, metalness:.6, roughness:.5}));
  lip.rotation.x = Math.PI / 2; lip.position.y = Math.sqrt(R * R - HOLE * HOLE) - .5; group.add(lip);
  const sky = new THREE.Mesh(new THREE.CircleGeometry(HOLE * 1.2, 48), new THREE.MeshBasicMaterial({color:0xcfe4ff, fog:false}));
  sky.rotation.x = Math.PI / 2; sky.position.y = lip.position.y + 40; group.add(sky);
  const top = new THREE.Vector3(0, lip.position.y, 0);

  /* ---------- the ribs, and the rings that tie them ---------- */
  const steel = mat('plates', [1, 12], {color:0x6c7177, metalness:.55, roughness:.55});
  const ribs = 24, ribGeos = [];
  for (let k = 0; k < ribs; k++){
    const a = k / ribs * Math.PI * 2, pts = [];
    for (let j = 0; j <= 40; j++){ const t = th0 + 0.04 + (Math.PI / 2 - th0 - .04) * j / 40, rad = R - 3; pts.push(new THREE.Vector3(Math.cos(a) * Math.sin(t) * rad, Math.cos(t) * rad, Math.sin(a) * Math.sin(t) * rad)); }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, k % 3 ? 2.2 : 3.4, 8);
    const m = new THREE.Mesh(g, steel); group.add(m); ribGeos.push(g);
  }
  [32, 70, 108, 146].forEach(y => { const ring = new THREE.Mesh(new THREE.TorusGeometry(wallAt(y) - 4, 1.6, 10, 160), steel); ring.rotation.x = Math.PI / 2; ring.position.y = y; group.add(ring); });

  /* ---------- the tiers: balconies round the wall, arches lit warm, windows by the thousand ---------- */
  const tread = mat('tread', [40, 2], {color:0x8a8f94, metalness:.7, roughness:.45});
  const archMat = new THREE.MeshStandardMaterial({color:0x1a1612, emissive:0xffa24a, emissiveIntensity:.0, roughness:.8});
  const glowMat = new THREE.MeshBasicMaterial({color:0xffb366, toneMapped:false, side:THREE.DoubleSide});
  [24, 62, 100].forEach((y, tier) => {
    const r0 = wallAt(y) - 4, r1 = r0 - 9;
    const deck = new THREE.Mesh(new THREE.RingGeometry(r1, r0, 160, 1), tread); deck.rotation.x = -Math.PI / 2; deck.position.y = y; group.add(deck);
    const edge = new THREE.Mesh(new THREE.CylinderGeometry(r1, r1, 1.4, 160, 1, true), steel); edge.position.y = y - .7; group.add(edge);
    const rail = new THREE.Mesh(new THREE.TorusGeometry(r1 + .3, .12, 6, 200), steel); rail.rotation.x = Math.PI / 2; rail.position.y = y + 1.1; group.add(rail);
    // arches into the rock, each with its light inside
    const n = 64 - tier * 10, archG = new THREE.BoxGeometry(5, 7, .6), lightG = new THREE.PlaneGeometry(3.6, 5.6);
    const arches = new THREE.InstancedMesh(archG, archMat, n), lights = new THREE.InstancedMesh(lightG, glowMat, n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3();
    for (let i = 0; i < n; i++){
      const a = i / n * Math.PI * 2, rr0 = r0 + 1.2;
      at.set(Math.cos(a) * rr0, y + 3.6, Math.sin(a) * rr0); q.setFromEuler(new THREE.Euler(0, -a + Math.PI / 2, 0));
      m4.compose(at, q, sc); arches.setMatrixAt(i, m4);
      at.set(Math.cos(a) * (rr0 - .35), y + 3.6, Math.sin(a) * (rr0 - .35)); sc.set(1, rnd() < .25 ? .001 : 1, 1); m4.compose(at, q, sc); lights.setMatrixAt(i, m4); sc.set(1, 1, 1);
    }
    group.add(arches, lights);
  });
  // windows: small warm lights pricking the rock all the way up
  {
    const N = reduce ? 900 : 2600, g = new THREE.PlaneGeometry(1.1, 1.6), w = new THREE.InstancedMesh(g, glowMat, N);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), at = new THREE.Vector3();
    for (let i = 0; i < N; i++){
      const y = 8 + Math.pow(rnd(), 1.35) * (top.y - 30), a = rnd() * Math.PI * 2, r = wallAt(y) - 1.4;
      at.set(Math.cos(a) * r, y, Math.sin(a) * r); q.setFromEuler(new THREE.Euler(0, -a + Math.PI / 2, 0));
      const k = .6 + rnd() * .9; sc.set(k, k * (rnd() < .3 ? 2.2 : 1), 1); m4.compose(at, q, sc); w.setMatrixAt(i, m4);
      w.setColorAt(i, new THREE.Color().setHSL(.07 + rnd() * .04, .9, .45 + rnd() * .35));
    }
    group.add(w);
  }

  /* ---------- the floor, the tower, the beam ---------- */
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 128), mat('floor', [40, 40], {color:0x5c5e60, roughness:.9}));
  floor.rotation.x = -Math.PI / 2; group.add(floor);
  const hub = new THREE.Group(); group.add(hub);
  const plates = mat('plates', [8, 3], {color:0x787d82, metalness:.55, roughness:.5});
  [[26, 26, 10, 0], [20, 22, 16, 10], [14, 16, 12, 26], [9, 10, 8, 38]].forEach(([rt, rb, h, y]) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 64, 1), plates); c.position.y = y + h / 2; hub.add(c);
    const band = new THREE.Mesh(new THREE.TorusGeometry(rt + .4, .5, 8, 96), new THREE.MeshStandardMaterial({color:0x222, emissive:0x9fd0ff, emissiveIntensity:.6})); band.rotation.x = Math.PI / 2; band.position.y = y + h; hub.add(band);
  });
  // pipes climbing the tower
  for (let k = 0; k < 18; k++){ const a = k / 18 * Math.PI * 2, pipe = new THREE.Mesh(new THREE.CylinderGeometry(.7, .7, 26, 10), steel); pipe.position.set(Math.cos(a) * 21.5, 13 + 10, Math.sin(a) * 21.5); hub.add(pipe); }
  // the beam: a hard white core and a soft glow round it, from the tower's crown to the sky
  const beamH = top.y + 40 - 46, beamG = new THREE.Group(); beamG.position.y = 46 + beamH / 2; group.add(beamG);
  const coreM = new THREE.MeshBasicMaterial({color:0xf4f9ff, toneMapped:false, transparent:true, opacity:.95});
  beamG.add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, beamH, 24, 1, true), coreM));
  const glowB = new THREE.ShaderMaterial({transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide, uniforms:{uK:{value:.5}},
    vertexShader:'varying float vF; void main(){ vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
    fragmentShader:'uniform float uK; varying float vF; void main(){ float a = uK * pow(vF, 3.0); gl_FragColor = vec4(vec3(.75, .86, 1.0) * a, a); }'});
  beamG.add(new THREE.Mesh(new THREE.CylinderGeometry(7, 9, beamH, 32, 1, true), glowB));
  const beamLight = new THREE.PointLight(0xdfeaff, 2400, 160, 2); beamLight.position.y = 60; group.add(beamLight);

  /* ---------- the spokes and the docks ---------- */
  const dockR = 132, docks = [];
  for (let k = 0; k < 8; k++){
    const a = k / 8 * Math.PI * 2 + Math.PI / 8, len = dockR - 26, mid = 26 + len / 2;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(len, 1.2, 7), tread); deck.position.set(Math.cos(a) * mid, 9, Math.sin(a) * mid); deck.rotation.y = -a; group.add(deck);
    [-1, 1].forEach(sd => { const rail = new THREE.Mesh(new THREE.BoxGeometry(len, .2, .2), steel); rail.position.copy(deck.position).add(new THREE.Vector3(-Math.sin(a) * sd * 3.4, 1.4, Math.cos(a) * sd * 3.4)); rail.rotation.y = -a; group.add(rail); });
    // the pad at the end: a ring of light under a hovership
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(16, 17, 2, 48), plates); pad.position.set(Math.cos(a) * (dockR + 12), 8.5, Math.sin(a) * (dockR + 12)); group.add(pad);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(14, .45, 8, 96), new THREE.MeshBasicMaterial({color:0x9fd6ff, toneMapped:false})); ring.rotation.x = Math.PI / 2; ring.position.copy(pad.position).add(new THREE.Vector3(0, 1.1, 0)); group.add(ring);
    docks.push({pos:pad.position.clone(), a});
  }
  // hoverships waiting on the pads (any the caller passes in; the fleet, siege/fleet.js, brings its own dropships)
  ships.forEach((ship, i) => {
    const d = docks[(i * 3) % docks.length]; ship.position.copy(d.pos).add(new THREE.Vector3(0, 7 + i % 2, 0)); ship.rotation.y = -d.a + Math.PI / 2; ship.scale.setScalar(.7); group.add(ship);
  });

  /* ---------- light and air ---------- */
  const hemi = new THREE.HemisphereLight(0xb4c8dc, 0x2a2420, 1.4); group.add(hemi);
  group.add(new THREE.AmbientLight(0x56606c, .9));
  const sun = new THREE.DirectionalLight(0xe4eeff, 2.4); sun.position.set(30, 320, 60); group.add(sun, sun.target);
  // fill from the floor's own lamps, so the lower wall reads
  [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, z]) => { const L = new THREE.PointLight(0xcfdcec, 2600, 260, 2); L.position.set(x * 90, 30, z * 90); group.add(L); });
  const warm = [];
  for (let k = 0; k < 6; k++){ const a = k / 6 * Math.PI * 2, y = [24, 62, 100][k % 3], r = wallAt(y) - 14, L = new THREE.PointLight(0xff9a4a, 2200, 120, 1.7); L.position.set(Math.cos(a) * r, y + 6, Math.sin(a) * r); group.add(L); warm.push(L); }
  const vents = Array.from({length:10}, (_, i) => { const a = i / 10 * Math.PI * 2 + .3, r = 40 + rnd() * 70; return {pos:new THREE.Vector3(Math.cos(a) * r, 1, Math.sin(a) * r)}; });

  // the dome keeps you in: a position r metres from anything solid is pushed back (and says how hard it hit)
  function collide(pos, r = 6){
    let hit = 0;
    const d = pos.length(), hr = Math.hypot(pos.x, pos.z);
    // (the opening is a hole in the wall: inside its column you can fly on up and out)
    if (d > R - r - 4 && pos.y < top.y - 4 && hr > HOLE - r){ const k = (d - (R - r - 4)); pos.multiplyScalar((R - r - 4) / d); hit = Math.max(hit, k); }
    if (pos.y < r + 1){ hit = Math.max(hit, r + 1 - pos.y); pos.y = r + 1; }
    // the tower
    const towerTop = pos.y < 46 ? (pos.y < 10 ? 27 : pos.y < 26 ? 23 : pos.y < 38 ? 17 : 11) : 0;
    if (towerTop && hr < towerTop + r){ const k = (towerTop + r) / Math.max(.01, hr); pos.x *= k; pos.z *= k; hit = Math.max(hit, towerTop + r - hr); }
    return hit;
  }
  function update(dt, t){
    glowB.uniforms.uK.value = .45 + .08 * Math.sin(t * 1.7);
    warm.forEach((L, i) => { L.intensity = 2200 * (Math.sin(t * 23 + i * 7) > .992 ? .5 : 1); });
  }
  return {group, R, HOLE, top, docks, vents, update, collide, sun, hemi};
}
