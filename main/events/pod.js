/* THE POD: the first red pill, for a visitor who watched the whole cinematic. Instead of the page resolving out of code,
   you wake up inside a pod. The screen is its membrane: wet, red, lit from the middle by the field outside, veined,
   breathing a little. A word says to push. Each click (or Space / Enter) punches it: it dents where you hit, ripples
   out and shakes; the third punch starts cracks. The fifth tears it open, and the red liquid floods down the screen
   and drains away, leaving the page: you wake up in the Fields (the head picks that world when the pod is coming),
   and from now on every load of the page resolves out of the code grid (STATE.story.pod).
   Drawn in one WebGL fragment shader (a height field of dents and ripples, lit from behind like skin against a lamp,
   with wet highlights in front); without WebGL, a plain red glow that tears just the same.
   window.POD.play() -> Promise, run by the Matrix layer's arrival (matrix/grid.js) when sessionStorage.redpill = 'pod'. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const PUNCHES = 5;

  const VERT = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAG = `precision highp float;
uniform vec2 uRes; uniform float uTime, uTear, uDrain, uShake;   // uDrain: how far the torn skin has fallen
uniform vec4 uHit[5];            // x, y (aspect-corrected 0..1), time of the hit, strength
uniform vec2 uTearAt;
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a * noise(p); p = p * 2.03 + 17.1; a *= .5; } return v; }
// the membrane's surface: slow breathing folds, plus a dent and a ripple for every punch
float height(vec2 p){
  float h = fbm(p * 2.6 + vec2(0., uTime * .02)) * .05 + sin(uTime * 1.1) * .012 * (1. - length(p - .5));
  for (int i = 0; i < 5; i++){
    vec4 H = uHit[i]; if (H.w <= 0.) continue;
    float age = uTime - H.z; if (age < 0.) continue;
    float r = length(p - H.xy);
    h -= H.w * exp(-r * r * 30.) * (.35 + .65 * exp(-age * 2.2));             // the dent, relaxing but never quite gone
    h += H.w * .06 * sin(r * 70. - age * 16.) * exp(-age * 1.6) * exp(-r * 3.5);   // the ripple running out
  }
  return h;
}
// cracks: dark jagged lines out from each punch from the third on
float cracks(vec2 p){
  float c = 0.;
  for (int i = 2; i < 5; i++){
    vec4 H = uHit[i]; if (H.w <= 0.) continue;
    vec2 d = p - H.xy; float r = length(d), a = atan(d.y, d.x);
    float k = float(i) * 3.7, rays = abs(sin(a * (5. + float(i)) + k + fbm(vec2(a * 3., r * 8.)) * 2.));
    float reach = .07 + .05 * float(i - 1);
    c = max(c, smoothstep(.06, .0, rays) * smoothstep(reach, reach * .3, r) * smoothstep(.0, .01, r));
  }
  return c;
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = vec2((uv.x - .5) * uRes.x / uRes.y + .5, uv.y) + vec2(uShake * .004 * sin(uTime * 90.), uShake * .004 * cos(uTime * 77.));
  // falling away: once it's torn open, the skin sags and slides down off the screen under its own weight (uDrain is
  // how far it has fallen), so everything below is drawn in the skin's own frame, shifted down
  float fall = uDrain * uDrain * 1.35;
  p.y += fall;
  float topEdge = 1.02 + .03 * fbm(vec2(p.x * 9., 1.)) - .02;   // its upper edge, ragged where it tore loose
  if (p.y > topEdge) { gl_FragColor = vec4(0.); return; }
  float e = 1.5 / uRes.y;
  float h = height(p), hx = height(p + vec2(e, 0.)), hy = height(p + vec2(0., e));
  vec3 n = normalize(vec3((h - hx) / e * .9, (h - hy) / e * .9, 1.));
  float d = length(p - vec2(.5, .54));
  // light through the skin: hot ember at the middle, blood toward the edges, thicker where it folds
  float thick = .55 + clamp(h, -.25, .25) * 1.8 + fbm(p * 5.) * .35;
  vec3 hot = vec3(1., .5, .2), mid = vec3(.86, .12, .05), deep = vec3(.24, .01, .01);
  vec3 col = mix(hot, mid, smoothstep(.0, .32, d)); col = mix(col, deep, smoothstep(.25, .85, d));
  col *= 1.25 - thick * .55;
  // veins and capillaries
  float v1 = abs(fbm(p * 3.2 + 3.1) - .5), v2 = abs(fbm(p * 8. + 9.7) - .5);
  col *= 1. - smoothstep(.05, .0, v1) * .42 - smoothstep(.018, .0, v2) * smoothstep(.55, .35, fbm(p * 2. + 1.)) * .14;
  // the field outside, a blur of pod lights through the membrane
  for (int i = 0; i < 7; i++){ vec2 q = vec2(hash(vec2(float(i), 1.)), .25 + .5 * hash(vec2(float(i), 7.))); col += vec3(1., .35, .15) * .05 * exp(-length(p - q) * 9.); }
  // wet highlights from a soft light in front
  vec3 L = normalize(vec3(-.4, .6, .9)); float spec = pow(max(dot(reflect(-L, n), vec3(0., 0., 1.)), 0.), 40.);
  col += vec3(1., .85, .75) * spec * .55 + vec3(.6, .1, .05) * max(dot(n, L), 0.) * .12;
  col *= 1. - cracks(p) * .85;
  // the tear: a ragged rip spreading from the last punch, longer than it is wide, its lips thick and wet; strands
  // of membrane stretch across it and snap as it opens
  if (uTear > 0.){
    vec2 t = (p - uTearAt) * vec2(1.7, .75);
    float ang = atan(t.y, t.x), jag = fbm(vec2(ang * 2.2, 4.)) * .09 + fbm(vec2(ang * 9., 7.)) * .03;
    float open = uTear * (.36 + uDrain * .25), edge = length(t) - open - jag * uTear;
    if (edge < 0.){
      // strands across the hole, thinning as they stretch, gone by the time it's fully open
      float sx = fract(p.x * 34. + hash(vec2(floor(p.x * 34.), 2.)) * 3.), keep = step(hash(vec2(floor(p.x * 34.), 9.)), .3) * smoothstep(.85, .45, uTear);
      float strand = keep * smoothstep(.18, .0, abs(sx - .5) - .02) * smoothstep(-.1, .0, edge);
      if (strand < .05) { gl_FragColor = vec4(0.); return; }
      gl_FragColor = vec4(vec3(.62, .07, .04) * (.7 + .6 * strand), strand * .8); return;
    }
    col = mix(col, vec3(.16, .0, .0), smoothstep(.03, .0, edge) * .7);        // the lip curls under, dark and thick
    col = mix(col, vec3(1., .62, .42), smoothstep(.012, .0, abs(edge - .006)) * .85);   // and catches the light
  }
  // as it falls, fluid runs off its lower edge in streams
  if (uDrain > 0.){
    float run = smoothstep(.75, .95, fbm(vec2(p.x * 22., 5.))) * smoothstep(.0, .25, uDrain); col = mix(col, vec3(.5, .02, .01), run * .6);
    col = mix(col, vec3(.16, .0, .0), smoothstep(.035, .0, topEdge - p.y) * .6);                   // its torn upper edge, thick
    col = mix(col, vec3(1., .62, .42), smoothstep(.008, .0, abs(topEdge - p.y - .006)) * .7);   // and wet
  }
  col *= 1. - smoothstep(.45, 1.15, length((uv - .5) * vec2(1.2, 1.)));   // vignette
  gl_FragColor = vec4(col, 1.);
}`;

  function gl(cv){
    const g = cv.getContext('webgl', {premultipliedAlpha:false, alpha:true, antialias:false});
    if (!g) return null;
    const sh = (type, src) => { const s = g.createShader(type); g.shaderSource(s, src); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s)); return s; };
    const pr = g.createProgram(); g.attachShader(pr, sh(g.VERTEX_SHADER, VERT)); g.attachShader(pr, sh(g.FRAGMENT_SHADER, FRAG)); g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(pr));
    g.useProgram(pr);
    const buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
    const a = g.getAttribLocation(pr, 'a'); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    const u = n => g.getUniformLocation(pr, n);
    return {g, U:{res:u('uRes'), time:u('uTime'), tear:u('uTear'), drain:u('uDrain'), shake:u('uShake'), hit:u('uHit'), tearAt:u('uTearAt')}};
  }

  async function play(){
    const box = document.createElement('div'); box.className = 'pod'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'You are inside a pod. Push to break out: click or press Space five times.');
    box.innerHTML = '<canvas aria-hidden="true"></canvas><div class="pod-word" aria-hidden="true"><b>push</b><span></span></div><div class="pod-live" role="status"></div>';
    document.body.appendChild(box);
    const cv = box.querySelector('canvas'), word = box.querySelector('.pod-word'), count = word.querySelector('span'), live = box.querySelector('.pod-live');
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    let W = 0, H = 0, R = null;
    try { R = gl(cv); } catch (e) { R = null; console.warn('pod: drawing the plain membrane', e); }
    if (!R) box.classList.add('flat');
    const size = () => { W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr * (R ? .75 : 1)); cv.height = Math.round(H * dpr * (R ? .75 : 1)); };
    size(); addEventListener('resize', size);
    const hits = new Float32Array(20), t0 = performance.now();
    let n = 0, tear = 0, drain = 0, shake = 0, done = false, frame = 0;
    const now = () => (performance.now() - t0) / 1000;
    (function draw(){
      if (done) return;
      frame = requestAnimationFrame(draw);
      shake *= .9;
      if (!R){ box.style.setProperty('--drain', drain.toFixed(3)); box.style.setProperty('--tear', tear.toFixed(3)); return; }
      const {g, U} = R;
      g.viewport(0, 0, cv.width, cv.height);
      g.uniform2f(U.res, cv.width, cv.height); g.uniform1f(U.time, now()); g.uniform1f(U.tear, tear); g.uniform1f(U.drain, drain); g.uniform1f(U.shake, reduce ? 0 : shake);
      g.uniform4fv(U.hit, hits); g.uniform2f(U.tearAt, hits[(Math.max(1, n) - 1) * 4], hits[(Math.max(1, n) - 1) * 4 + 1]);
      g.drawArrays(g.TRIANGLES, 0, 3);
    })();
    await wait(reduce ? 0 : 600);
    document.documentElement.classList.remove('redpill');   // the page is under the membrane now, not under black
    box.classList.add('awake');
    // five punches
    await new Promise(res => {
      const punch = (x, y) => {
        if (n >= PUNCHES) return;
        const px = (x / W - .5) * W / H + .5, py = 1 - y / H;
        hits.set([px, py, now(), .5 + n * .08], n * 4); n++; shake = 1;
        count.textContent = n < PUNCHES ? '·'.repeat(n) : '';
        word.classList.toggle('harder', n >= 2);
        word.querySelector('b').textContent = ['push', 'harder', 'harder', 'again', ''][n] || '';
        live.textContent = n < PUNCHES ? `The membrane gives a little. ${PUNCHES - n} more.` : 'It tears.';
        box.classList.remove('hit'); void box.offsetWidth; box.classList.add('hit');
        if (n >= PUNCHES){ box.removeEventListener('pointerdown', onPtr); removeEventListener('keydown', onKey); res(); }
      };
      const onPtr = e => { e.preventDefault(); punch(e.clientX, e.clientY); };
      const onKey = e => { if (e.key === ' ' || e.key === 'Enter'){ e.preventDefault(); punch(W * (.4 + Math.random() * .2), H * (.4 + Math.random() * .2)); } };
      box.addEventListener('pointerdown', onPtr); addEventListener('keydown', onKey);
      box.tabIndex = -1; box.focus({preventScroll:true});
    });
    // it rips open from the last punch, hangs for a beat, then the torn skin falls away (the shader squares the fall:
    // it starts slow and drops faster, like something heavy and wet)
    word.classList.add('gone');
    await ramp(v => { tear = v; }, reduce ? 0 : 1100, v => 1 - (1 - v) ** 3);
    await wait(reduce ? 0 : 450);
    await ramp(v => { drain = v; }, reduce ? 0 : 1500);
    done = true; cancelAnimationFrame(frame); removeEventListener('resize', size);
    if (R){ const ext = R.g.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); }
    box.remove();
    if (window.STATE) STATE.story.patch(v => { v.pod = true; });
    // you woke up in the Fields: it's already yours, and already where you are (the head set it before the pod played)
    if (window.STATE) STATE.themes.unlock('fields');
    // and the operator finds you: the harvest is coming; get to the tunnels (or stay, if you dare)
    setTimeout(() => window.THEMES && THEMES.navigate({to:'depth', lines:['you’re awake. you’re in the fields.', 'a harvester sweeps this row in minutes. this place is very dangerous.', 'get to the tunnels. now.']}), 2600);
  }
  function ramp(set, ms, ease = v => v){
    return new Promise(res => {
      if (!ms){ set(1); return res(); }
      const t0 = performance.now();
      (function step(t){ const v = Math.min(1, (t - t0) / ms); set(ease(v)); if (v < 1) requestAnimationFrame(step); else res(); })(t0);
    });
  }
  window.POD = {play};
})();
