/* THE POD: the first red pill, for a visitor who watched the whole cinematic. Instead of the page resolving out of code,
   you wake up inside a pod. The screen is its membrane: wet, red, lit from the middle by the field outside, veined,
   breathing a little. A word says to push. Each click (or Space / Enter) punches it: it dents where you hit, ripples
   out and shakes; the third punch starts cracks. The fifth cracks it open: the red liquid floods down over everything,
   then washes away, leaving the page: you wake up in the Fields (the head picks that world when the pod is coming),
   and from now on every load of the page resolves out of the code grid (STATE.story.pod).
   Drawn in one WebGL fragment shader (a height field of dents and ripples, lit from behind like skin against a lamp,
   with wet highlights in front); without WebGL, a plain red glow that tears just the same.
   Heard (window.SFX, shared/sfx.js): a heartbeat from inside while you're in it, each punch, the liquid washing out,
   your first breath as you're out.
   window.POD.play() -> Promise, run by the Matrix layer's arrival (matrix/grid.js) when sessionStorage.redpill = 'pod'. */
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const PUNCHES = 5;
  const sound = (name, o) => {
    if (window.SFX) window.SFX.play(name, o);
  };
  const heart = () =>
    window.SFX ? window.SFX.loop("amb_heart", { vol: 0.7 }) : { stop() {} };

  const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const FRAG = `precision highp float;
uniform vec2 uRes; uniform float uTime, uTear, uFlood, uDrain, uShake;   // uTear: the last crack; uFlood: liquid in; uDrain: liquid out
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
  // the liquid: once the membrane cracks it floods down from the top over everything (uFlood), hides it all, then
  // washes away top to bottom (uDrain), leaving thin runs on the glass, and the page is there behind it
  float wob = .012 * sin(uv.x * 17. + uTime * 2.6) + .007 * sin(uv.x * 43. - uTime * 4.1);
  float fingers = pow(fbm(vec2(uv.x * 24., 3.)), 3.) * .12;              // the flood's leading edge runs ahead in fingers
  float front = 1.04 - uFlood * 1.25 + wob - fingers * uFlood * (1. - uFlood) * 4.;
  float surface = 1.04 - uDrain * 1.32 + wob;
  if (uFlood > 0. && uv.y > front && uv.y < surface){
    float flow = fbm(vec2(uv.x * 7., uv.y * 1.6 + uTime * 1.4)), streak = fbm(vec2(uv.x * 40., uv.y * 3. + uTime * 2.2));
    vec3 liq = mix(vec3(.30, .01, .01), vec3(.82, .08, .04), flow) * (.8 + .4 * streak);
    float gloss = smoothstep(.62, .9, streak) * .35 + smoothstep(.025, .0, abs(uv.y - front)) * .45 + smoothstep(.025, .0, abs(uv.y - surface)) * .5;
    gl_FragColor = vec4(liq + vec3(1., .55, .45) * gloss, 1.); return;
  }
  if (uDrain > 0. && uv.y >= surface){
    // behind the washing liquid: the page, with a few runs left on the glass
    float runs = pow(fbm(vec2(uv.x * 26., 3.)), 4.) * 3., behind = uv.y - surface;
    float run = smoothstep(.35, .7, runs) * smoothstep(.06, .0, abs(fract(uv.x * 26.) - .5) - .12) * exp(-behind / (.05 + runs * .25));
    if (run < .02) { gl_FragColor = vec4(0.); return; }
    gl_FragColor = vec4(vec3(.55, .03, .02) * (.7 + .5 * run), run * .85); return;
  }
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
  // the last punch splits it: jagged cracks race out from where it landed, bright where the liquid shows through
  if (uTear > 0.){
    vec2 t = p - uTearAt; float r = length(t), a = atan(t.y, t.x);
    float rays = abs(sin(a * 7. + 2.1 + fbm(vec2(a * 3., r * 6.)) * 3.));
    float split = smoothstep(.07, .0, rays) * smoothstep(uTear * .9, uTear * .2, r) * smoothstep(.0, .015, r);
    col = mix(col, vec3(.08, .0, .0), split * .9);
    col += vec3(1., .5, .3) * smoothstep(.025, .0, rays) * smoothstep(uTear * .9, uTear * .3, r) * .5;
  }
  col *= 1. - smoothstep(.45, 1.15, length((uv - .5) * vec2(1.2, 1.)));   // vignette
  gl_FragColor = vec4(col, 1.);
}`;

  function gl(cv) {
    const g = cv.getContext("webgl", {
      premultipliedAlpha: false,
      alpha: true,
      antialias: false,
    });
    if (!g) return null;
    const sh = (type, src) => {
      const s = g.createShader(type);
      g.shaderSource(s, src);
      g.compileShader(s);
      if (!g.getShaderParameter(s, g.COMPILE_STATUS))
        throw new Error(g.getShaderInfoLog(s));
      return s;
    };
    const pr = g.createProgram();
    g.attachShader(pr, sh(g.VERTEX_SHADER, VERT));
    g.attachShader(pr, sh(g.FRAGMENT_SHADER, FRAG));
    g.linkProgram(pr);
    if (!g.getProgramParameter(pr, g.LINK_STATUS))
      throw new Error(g.getProgramInfoLog(pr));
    g.useProgram(pr);
    const buf = g.createBuffer();
    g.bindBuffer(g.ARRAY_BUFFER, buf);
    g.bufferData(
      g.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      g.STATIC_DRAW,
    );
    const a = g.getAttribLocation(pr, "a");
    g.enableVertexAttribArray(a);
    g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
    const u = (n) => g.getUniformLocation(pr, n);
    return {
      g,
      U: {
        res: u("uRes"),
        time: u("uTime"),
        tear: u("uTear"),
        flood: u("uFlood"),
        drain: u("uDrain"),
        shake: u("uShake"),
        hit: u("uHit"),
        tearAt: u("uTearAt"),
      },
    };
  }

  async function play() {
    const box = document.createElement("div");
    box.className = "pod";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute(
      "aria-label",
      "You are inside a pod. Push to break out: click or press Space five times.",
    );
    box.innerHTML =
      '<canvas aria-hidden="true"></canvas><div class="pod-word" aria-hidden="true"><b>push</b><span></span></div><div class="pod-live" role="status"></div>';
    document.body.appendChild(box);
    const cv = box.querySelector("canvas"),
      word = box.querySelector(".pod-word"),
      count = word.querySelector("span"),
      live = box.querySelector(".pod-live");
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    let W = 0,
      H = 0,
      R = null;
    try {
      R = gl(cv);
    } catch (e) {
      R = null;
      console.warn("pod: drawing the plain membrane", e);
    }
    if (!R) box.classList.add("flat");
    const size = () => {
      W = innerWidth;
      H = innerHeight;
      cv.width = Math.round(W * dpr * (R ? 0.75 : 1));
      cv.height = Math.round(H * dpr * (R ? 0.75 : 1));
    };
    size();
    addEventListener("resize", size);
    const hits = new Float32Array(20),
      t0 = performance.now();
    let n = 0,
      tear = 0,
      flood = 0,
      drain = 0,
      shake = 0,
      done = false,
      frame = 0;
    const now = () => (performance.now() - t0) / 1000;
    (function draw() {
      if (done) return;
      frame = requestAnimationFrame(draw);
      shake *= 0.9;
      if (!R) {
        box.style.setProperty("--drain", drain.toFixed(3));
        box.style.setProperty("--tear", tear.toFixed(3));
        return;
      }
      const { g, U } = R;
      g.viewport(0, 0, cv.width, cv.height);
      g.uniform2f(U.res, cv.width, cv.height);
      g.uniform1f(U.time, now());
      g.uniform1f(U.tear, tear);
      g.uniform1f(U.flood, flood);
      g.uniform1f(U.drain, drain);
      g.uniform1f(U.shake, reduce ? 0 : shake);
      g.uniform4fv(U.hit, hits);
      g.uniform2f(
        U.tearAt,
        hits[(Math.max(1, n) - 1) * 4],
        hits[(Math.max(1, n) - 1) * 4 + 1],
      );
      g.drawArrays(g.TRIANGLES, 0, 3);
    })();
    await wait(reduce ? 0 : 600);
    document.documentElement.classList.remove("redpill"); // the page is under the membrane now, not under black
    box.classList.add("awake");
    const beat = heart(); // (your heart, heard from inside, till you're out)
    // five punches
    await new Promise((res) => {
      const punch = (x, y) => {
        if (n >= PUNCHES) return;
        const px = ((x / W - 0.5) * W) / H + 0.5,
          py = 1 - y / H;
        hits.set([px, py, now(), 0.5 + n * 0.08], n * 4);
        n++;
        shake = 1;
        count.textContent = n < PUNCHES ? "·".repeat(n) : "";
        word.classList.toggle("harder", n >= 2);
        word.querySelector("b").textContent =
          ["push", "harder", "harder", "again", ""][n] || "";
        live.textContent =
          n < PUNCHES
            ? `The membrane gives a little. ${PUNCHES - n} more.`
            : "It tears.";
        box.classList.remove("hit");
        void box.offsetWidth;
        box.classList.add("hit");
        sound("punch", { vol: 0.5 + n * 0.1, rate: 1.05 - n * 0.04 });
        if (n >= PUNCHES) {
          box.removeEventListener("pointerdown", onPtr);
          removeEventListener("keydown", onKey);
          res();
        }
      };
      function onPtr(e) {
        e.preventDefault();
        punch(e.clientX, e.clientY);
      }
      function onKey(e) {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          punch(
            W * (0.4 + Math.random() * 0.2),
            H * (0.4 + Math.random() * 0.2),
          );
        }
      }
      box.addEventListener("pointerdown", onPtr);
      addEventListener("keydown", onKey);
      box.tabIndex = -1;
      box.focus({ preventScroll: true });
    });
    // the last punch cracks it; the liquid floods down over everything and hides it; then it washes away, and the
    // page is there behind it
    word.classList.add("gone");
    sound("wash", { vol: 0.9 }); // (the liquid floods down over everything, and washes away)
    await ramp(
      (v) => {
        tear = v;
      },
      reduce ? 0 : 450,
      (v) => 1 - (1 - v) ** 3,
    );
    await ramp(
      (v) => {
        flood = v;
      },
      reduce ? 0 : 950,
      (v) => v * v,
    );
    await wait(reduce ? 0 : 300);
    beat.stop(1.5);
    sound("gasp", { vol: 0.8 }); // (out: your first breath)
    await ramp(
      (v) => {
        drain = v;
      },
      reduce ? 0 : 1700,
      (v) => v * v * (3 - 2 * v),
    );
    done = true;
    cancelAnimationFrame(frame);
    removeEventListener("resize", size);
    if (R) {
      const ext = R.g.getExtension("WEBGL_lose_context");
      if (ext) ext.loseContext();
    }
    box.remove();
    if (window.STATE)
      window.STATE.story.patch((v) => {
        v.pod = true;
      });
    // you woke up in the Fields: it's already yours, and already where you are (the head set it before the pod played)
    if (window.STATE) window.STATE.themes.unlock("fields");
    // the operator's warning waits for the first Sentinel that finds you here (matrix/hunt.js)
    if (window.STATE)
      window.STATE.story.patch((v) => {
        v.fieldsWarn = true;
      });
  }
  function ramp(set, ms, ease = (v) => v) {
    return new Promise((res) => {
      if (!ms) {
        set(1);
        return res();
      }
      const t0 = performance.now();
      (function step(t) {
        const v = Math.min(1, (t - t0) / ms);
        set(ease(v));
        if (v < 1) requestAnimationFrame(step);
        else res();
      })(t0);
    });
  }
  window.POD = { play };
})();
