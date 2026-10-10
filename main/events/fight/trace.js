/* THE FIGHT, the code trace: before one of his long attacks, the path his hand or foot is about to take, written in
   his world's code, so you see it coming and which way it goes (the way you start to see the code).
     makeTrace(THREE, scene, {reduce}) -> {show(points, {grow, life, bold, follow}) -> trace, update(dt), clear(), dispose()}
   follow: it trails the limb instead (a streak behind it, FOLLOW of the path long): trace.follow(p) each frame with
   where the limb is; nothing shows ahead of it, and once it's through, consume(dur) lets it fade after dur.
   bold: his telegraph's: twice as wide, its code brighter and its glow stronger (BOLD), to be seen at a glance.
     trace: {consume(dur), fade(dur), follow(p), done}
   points: the path in the world, from where the limb is now to where it lands (moves.js samples it from the move
   itself, so his limb goes on to sweep through it). The path is smoothed and evenly spaced, then drawn as a ribbon that
   always faces the camera, fine where it leaves the limb, soft at its edges, its head always round: a column of glyphs flowing toward
   where the blow lands, over a little glow. It's a streak, not a tube: its head runs out of the limb along the
   path over `grow` seconds, brightest at the head like the leading glyph of falling code, and its tail fades away
   behind it, breaking up cell by cell as code does; while he holds the wind-up the fading goes on from the limb's
   end, so where the blow lands stays brightest; consume(dur) fades the rest away just ahead of the limb as the blow
   comes through; fade(dur) lets it go if the blow never comes. A few glyphs drift off it and fall.
   With reduced motion the glyphs hold still (no flow, no flicker, nothing falling); the trace itself still shows. */
import {LIMB_BONES} from './body.js';
const GL = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789';
// his world's code (main/themes/smith.js): a darker, regimented green; the head near white
const INK = {head:[.86, 1, .9], body:[.31, .75, .43], glow:[.24, .54, .34]};
const N = 120;   // points along a trace
const STREAK = .7, HELD = .5, FOLLOW = .4;   // the streak's length (of the path) while it grows; how much of it fades while he holds
const BOLD = {width:2, cell:1.5, gain:1.9, glow:2.6, flow:.5, near:[.12, .4]};   // a bold trace against a plain one: its width, its glyphs' size, its brightness, its glow,
// its glyphs' flow (slower: steadier), and the distance (m) from your eyes it fades over; held whole, never fading as he holds

// the glyphs, white on clear, eight by eight, with mipmaps so they stay smooth far off; each sits well inside its
// square with a faint glow that ends long before the square's edge, so no square ever shows
function atlas(THREE){
  const S = 64, c = document.createElement('canvas'); c.width = c.height = S * 8;
  const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
  x.font = `${S * .58 | 0}px "IBM Plex Mono", "MS Gothic", ui-monospace, monospace`;
  for (let i = 0; i < 64; i++){
    const cx = (i % 8) * S + S / 2, cy = (i / 8 | 0) * S + S / 2;
    x.save(); x.beginPath(); x.rect(cx - S / 2 + 6, cy - S / 2 + 6, S - 12, S - 12); x.clip();   // nothing near the edges
    x.translate(cx, cy); x.scale(-1, 1);   // mirrored, as in the film
    x.shadowColor = 'rgba(255,255,255,.35)'; x.shadowBlur = 3; x.fillText(GL[i % GL.length], 0, 2); x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8;
  return t;
}

const VERT = `
  attribute vec3 aTan; attribute float aS, aSide; uniform float uWidth, uLen, uCell, uHead, uTail;
  varying vec2 vUV; varying float vS, vRun, vProf, vW, vNear;
  void main(){
    vec3 p = (modelMatrix * vec4(position, 1.)).xyz, t = normalize(mat3(modelMatrix) * aTan);
    vec3 side = cross(t, normalize(cameraPosition - p)); float sl = length(side); side = sl > 1e-4 ? side / sl : vec3(0., 1., 0.);
    float prof = pow(sin(1.5708 * clamp(aS / .18, 0., 1.)), .55);   // fine where it leaves the limb, then full to the end
    p += side * uWidth * prof * aSide;
    vUV = vec2(aS * uLen / uCell, aSide); vS = aS; vRun = clamp((aS - uTail) / max(uHead - uTail, .001), 0., 1.); vProf = prof; vW = uWidth * prof; vNear = distance(p, cameraPosition);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`;
const FRAG = `
  uniform sampler2D uAtlas; uniform float uHead, uTail, uAlpha, uTime, uFlow, uSeed, uLen, uGhost, uGain, uGlowK; uniform vec2 uNear; uniform vec3 uInk, uHeadInk, uGlow;
  varying vec2 vUV; varying float vS, vRun, vProf, vW, vNear;
  float h1(float n){ return fract(sin(n * 12.9898 + uSeed * 78.233) * 43758.5453); }
  void main(){
    if (vS > uHead || vS < uTail) discard;
    float across = abs(vUV.y);
    // the glyphs: one column down the middle, flowing toward where the blow lands, each changing now and then; upright
    // in their column as in falling code (the column runs along the path, its top toward the limb)
    float x = vUV.x - uTime * uFlow, cell = floor(x), f = fract(x);
    float id = mod(floor(h1(cell) * 64. + floor(uTime * (1.5 + h1(cell + 7.) * 5.)) * step(.5, uFlow)), 64.);
    vec2 g = vec2(mod(id, 8.), 7. - floor(id / 8.));
    float lane = vUV.y * .5 / .8 + .5;
    vec2 q = .1 + vec2(clamp(lane, 0., 1.), 1. - f) * .8;
    // (sampled with the slope of the unbroken coordinates: where one glyph's square meets the next, fract() jumps, and
    // left to itself the GPU would read the whole sheet blurred there, a faint line at every seam)
    vec2 cont = vec2(lane, -x) * .8 / 8.;
    float glyph = textureGrad(uAtlas, (g + q) / 8., dFdx(cont), dFdy(cont)).a * step(abs(lane - .5), .5) * (1. - smoothstep(.6, .8, across)) * smoothstep(.12, .4, vProf);
    // only a little glow under them, so the code itself is what you see
    float glow = (exp(-across * across * 6.) * .2 + exp(-across * across * 50.) * .12) * uGlowK;
    // brightest at the head, fading away to nothing at the tail, its glyph cells dropping out one by one
    float n = h1(cell * 3.1 + 11.);
    // (only the glyphs drop out cell by cell: the glow under them fades smoothly, or each gap would show as a dark box)
    float body = pow(vRun, 1.1), cells = body * smoothstep(n * .35, n * .35 + .18, vRun);
    float head = smoothstep(uHead - .08, uHead, vS);   // the head: white-hot, as the leading glyph of falling code is
    vec3 col = uInk * glyph * 2.1 * cells + (uInk + uGlow * .5) * glow * body;
    col += uHeadInk * head * (glyph * 1.7 + glow * .9 + (1. - across) * .1);
    // the head is round: within a half-width of it, only what's inside the circle there shows
    float da = (uHead - vS) * uLen, R = max(vW, 1e-4), cap = 1.;
    if (da < R) cap = 1. - smoothstep(.78, 1., length(vec2(R - da, across * vW)) / R);
    // gone before it reaches your eyes: a blow that ends on you would otherwise end in a glare across the view
    float a = uAlpha * uGhost * (1. - smoothstep(.8, 1., across)) * cap * smoothstep(uNear.x, uNear.y, vNear);
    gl_FragColor = vec4(col * a * uGain, a); }`;

// the glyphs that fall off it
const MVERT = `attribute float aG, aA; uniform float uPx; varying float vG, vA;
  void main(){ vG = aG; vec4 mv = modelViewMatrix * vec4(position, 1.); vA = aA * smoothstep(.35, .95, -mv.z); gl_Position = projectionMatrix * mv; gl_PointSize = min(uPx * .06 / max(.3, -mv.z), 56.); }`;
const MFRAG = `uniform sampler2D uAtlas; uniform vec3 uInk; varying float vG, vA;
  void main(){ vec2 g = vec2(mod(vG, 8.), 7. - floor(vG / 8.)); float a = texture2D(uAtlas, (g + .1 + vec2(gl_PointCoord.x, 1. - gl_PointCoord.y) * .8) / 8.).a * vA; if (a < .01) discard; gl_FragColor = vec4(uInk * a, a); }`;

export function makeTrace(THREE, scene, {reduce = false} = {}){
  const tex = atlas(THREE), live = [];
  // the falling glyphs, shared by every trace
  const M = 160, mpos = new Float32Array(M * 3), mg = new Float32Array(M), ma = new Float32Array(M), mv = Array.from({length:M}, () => ({life:0, max:1, vy:0, vx:0, vz:0}));
  const mgeo = new THREE.BufferGeometry(); mgeo.setAttribute('position', new THREE.BufferAttribute(mpos, 3)); mgeo.setAttribute('aG', new THREE.BufferAttribute(mg, 1)); mgeo.setAttribute('aA', new THREE.BufferAttribute(ma, 1));
  const mmat = new THREE.ShaderMaterial({uniforms:{uAtlas:{value:tex}, uInk:{value:new THREE.Color(...INK.body)}, uPx:{value:innerHeight}}, vertexShader:MVERT, fragmentShader:MFRAG,
    transparent:true, depthWrite:false, blending:THREE.AdditiveBlending});
  const motes = new THREE.Points(mgeo, mmat); motes.frustumCulled = false; scene.add(motes);
  let mNext = 0, mLive = false;
  function mote(p){
    const i = mNext; mNext = (mNext + 1) % M; const m = mv[i]; m.life = m.max = .7 + Math.random() * .6;
    m.vy = -.25 - Math.random() * .35; m.vx = (Math.random() - .5) * .06; m.vz = (Math.random() - .5) * .06;
    mpos.set([p.x, p.y, p.z], i * 3); mg[i] = Math.random() * 64 | 0; ma[i] = .9; mLive = true;
  }

  function show(points, {grow = .35, life = 3, bold = false, follow = false} = {}){
    // smoothed (centripetal, so it never loops or overshoots) and evenly spaced
    const curve = new THREE.CatmullRomCurve3(points.map(p => p.clone()), false, 'centripetal');
    const P = curve.getSpacedPoints(N - 1), len = curve.getLength();
    const pos = new Float32Array(N * 2 * 3), tan = new Float32Array(N * 2 * 3), s = new Float32Array(N * 2), side = new Float32Array(N * 2), idx = [];
    for (let i = 0; i < N; i++){
      const t = curve.getTangentAt(i / (N - 1));
      for (let k = 0; k < 2; k++){ const j = i * 2 + k; pos.set([P[i].x, P[i].y, P[i].z], j * 3); tan.set([t.x, t.y, t.z], j * 3); s[j] = i / (N - 1); side[j] = k ? 1 : -1; }
      if (i < N - 1){ const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aTan', new THREE.BufferAttribute(tan, 3));
    geo.setAttribute('aS', new THREE.BufferAttribute(s, 1)); geo.setAttribute('aSide', new THREE.BufferAttribute(side, 1)); geo.setIndex(idx);
    const U = {uAtlas:{value:tex}, uWidth:{value:.08 * (bold ? BOLD.width : 1)}, uLen:{value:len}, uCell:{value:.11 * (bold ? BOLD.cell : 1)}, uGain:{value:bold ? BOLD.gain : 1}, uGlowK:{value:bold ? BOLD.glow : 1}, uNear:{value:new THREE.Vector2(...(bold ? BOLD.near : [.35, .95]))}, uHead:{value:0}, uTail:{value:0}, uAlpha:{value:1}, uTime:{value:0},
      uFlow:{value:reduce ? 0 : bold ? BOLD.flow : 1.6}, uSeed:{value:Math.random()}, uInk:{value:new THREE.Color(...INK.body)}, uHeadInk:{value:new THREE.Color(...INK.head)}, uGlow:{value:new THREE.Color(...INK.glow)}};
    const mat = o => new THREE.ShaderMaterial({uniforms:{...U, uGhost:{value:o.ghost}}, vertexShader:VERT, fragmentShader:FRAG, transparent:true, depthWrite:false, depthTest:o.depth, side:THREE.DoubleSide, blending:THREE.AdditiveBlending});
    const mesh = new THREE.Mesh(geo, mat({ghost:1, depth:true}));
    // and again, faint, through whatever's in front of it (his own body, when the path runs behind him): you see the code
    mesh.add(new THREE.Mesh(geo, mat({ghost:.32, depth:false})));
    mesh.children[0].frustumCulled = false; mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.children[0].renderOrder = 4; scene.add(mesh);
    const tr = {mesh, U, P, t:0, grow, life, bold, follow, head:0, cut:null, fadeOut:null, done:false, shed:0,
      consume(dur = .25){ if (follow){ tr.ending ??= Math.max(.05, dur); return; } if (!tr.cut) tr.cut = {t:0, dur:Math.max(.05, dur)}; },
      follow(p){ let best = 0, bd = Infinity; for (let i = 0; i < N; i++){ const d = P[i].distanceToSquared(p); if (d < bd){ bd = d; best = i; } } tr.head = Math.max(tr.head, best / (N - 1)); },
      fade(dur = .25){ if (!tr.fadeOut) tr.fadeOut = {t:0, dur:Math.max(.05, dur)}; }};
    live.push(tr);
    return tr;
  }

  const ease = u => 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3);
  function update(dt){
    for (let i = live.length - 1; i >= 0; i--){
      const tr = live[i], U = tr.U; tr.t += dt; U.uTime.value += dt;
      // the head runs out along the path; the tail follows it, fading, a streak's length behind; held, the fading goes
      // on from the limb's end (up to half way), so where the blow lands stays brightest; the blow fades the rest
      U.uHead.value = tr.follow ? tr.head : ease(tr.t / tr.grow);
      let tail = tr.follow ? Math.max(0, tr.head - FOLLOW) : tr.bold ? 0 : Math.max(0, U.uHead.value - STREAK);   // (bold: whole, from his limb to where it lands, till the blow; following: just behind the limb)
      if (tr.ending != null && (tr.ending -= dt) <= 0){ tr.ending = null; tr.fade(.3); }
      if (tr.t > tr.grow && !tr.bold && !tr.follow) tail = Math.min(HELD, tail + (tr.t - tr.grow) * .45);
      if (tr.cut){ tr.cut.t += dt; tr.cutFrom ??= U.uTail.value; tail = tr.cutFrom + (1.02 - tr.cutFrom) * Math.min(1, tr.cut.t / tr.cut.dur); if (tail >= 1.02) tr.done = true; }
      U.uTail.value = Math.max(U.uTail.value, tail);
      if (tr.fadeOut){ tr.fadeOut.t += dt; U.uAlpha.value = 1 - tr.fadeOut.t / tr.fadeOut.dur; if (U.uAlpha.value <= 0) tr.done = true; }
      if (tr.t > tr.life && !tr.cut && !tr.fadeOut) tr.fade(.3);
      // glyphs falling off what's showing (none while it's being consumed past them)
      if (!reduce && !tr.done){ tr.shed += dt * 26; while (tr.shed >= 1){ tr.shed--; const s = U.uTail.value + Math.random() * (U.uHead.value - U.uTail.value); mote(tr.P[Math.min(N - 1, Math.round(s * (N - 1)))]); } }
      if (tr.done){ tr.mesh.removeFromParent(); tr.mesh.geometry.dispose(); tr.mesh.material.dispose(); tr.mesh.children[0].material.dispose(); live.splice(i, 1); }
    }
    if (mLive){
      let any = false;
      for (let i = 0; i < M; i++){ const m = mv[i]; if (m.life <= 0){ ma[i] = 0; continue; } any = true; m.life -= dt;
        mpos[i * 3] += m.vx * dt; mpos[i * 3 + 1] += m.vy * dt; mpos[i * 3 + 2] += m.vz * dt; ma[i] = Math.max(0, m.life / m.max) * .8;
        if (Math.random() < dt * 3) mg[i] = Math.random() * 64 | 0; }
      mgeo.attributes.position.needsUpdate = mgeo.attributes.aA.needsUpdate = mgeo.attributes.aG.needsUpdate = true; mLive = any;
    }
  }
  function clear(){ live.forEach(tr => { tr.done = true; }); update(0); }
  return {show, update, clear, dispose(){ clear(); scene.remove(motes); mgeo.dispose(); mmat.dispose(); tex.dispose(); }, get count(){ return live.length; }};
}

// the path a move's hand or foot takes, from its start to where it lands, in the body's own space (forward +z): sampled
// from the clip on a body, `travel` the move's own carry over the ground (combat.js's), so it ends where the blow will be
export function pathOf(THREE, body, clip, limb, t1, {from = 0, steps = 24, travel = null} = {}){
  const bone = body.bones[LIMB_BONES[limb]];
  const mixer = new THREE.AnimationMixer(body.root), act = mixer.clipAction(clip); act.play();
  const saved = {p:body.root.position.clone(), q:body.root.quaternion.clone()}; body.root.position.set(0, 0, 0); body.root.quaternion.identity();
  const out = [], v = new THREE.Vector3();
  for (let i = 0; i <= steps; i++){
    const t = from + (t1 - from) * i / steps; mixer.setTime(t); body.root.updateMatrixWorld(true);
    bone.getWorldPosition(v); if (travel){ const [dx, dz] = travel(t); v.x += dx; v.z += dz; } out.push(v.clone());
  }
  act.stop(); mixer.uncacheRoot(body.root); body.root.position.copy(saved.p); body.root.quaternion.copy(saved.q); body.rest(); body.root.updateMatrixWorld(true);
  return out;
}
