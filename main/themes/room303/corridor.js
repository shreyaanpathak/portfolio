/* THE CORRIDOR: the hotel corridor outside room 303, seen as code, drawn behind the whole page in one WebGL2 canvas.
   Walls, floor and ceiling are grids of glyph quads lying on those surfaces, so the code follows the shape of every
   surface: wall streams fall straight down, floor and ceiling streams run away toward the light. The end of the corridor
   is a wall of white-green code with a light on it; scrolling walks you toward it. Doors stand where each section sits
   (the code thickens there), there's a chair rail and a skirting along the walls, a runner on the floor and lamps on the
   ceiling, all as brighter code. Sparks drift toward you. An agent can walk across the far end; the corridor can flex.
   Sharp: the canvas is at device resolution (up to 2x) and every glyph comes from a 128 px atlas with mipmaps and
   anisotropic filtering. Restrained: a 38 degree lens, dim in the middle where the content is. Light: 30 frames a
   second at most, one instanced draw call, paused while the tab is hidden or the Architect's room is open. */
const R3 = window.R3;

const VS = `#version 300 es
precision highp float;
precision highp int;
layout(location=0) in vec4 aI;             // surface, u, v, seed
uniform mat4 uP;
uniform float uTime, uT, uSpan, uG, uGy, uGx, uEnd, uLight, uGain, uAspect, uHW, uFloor, uCeil, uFrame, uAG;
uniform float uDoors[12];
uniform int uND;
uniform vec4 uFlex;                        // ring amplitude, ring radius, ring width, overall bulge
uniform vec4 uAgent;                       // x, distance ahead, walk frame, alpha
uniform float uAgentDir;
uniform vec2 uGrid;                        // wall rows, floor columns
uniform vec2 uAGrid;                       // the agent's columns and rows
uniform sampler2D uMask;
out vec2 vUv;
out float vB, vHot, vMode, vA;
const vec2 C[6] = vec2[6](vec2(-1., -1.), vec2(1., -1.), vec2(1., 1.), vec2(-1., -1.), vec2(1., 1.), vec2(-1., 1.));
uint hsh(uint x){ x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; x ^= x >> 16; return x; }
float rn(uint x){ return float(hsh(x) & 0xffffffu) / 16777216.0; }
void off(){ gl_Position = vec4(2., 2., 2., 1.); vB = 0.; vHot = 0.; vMode = 0.; vA = 0.; vUv = vec2(0.); }
// one stream falling through a column of n cells: how lit is the cell d cells under its head
float stream(uint cs, float t, float spd, float n, float pos, out float hot){
  float L = mix(5., 17., rn(cs + 1u)), P = n + L + mix(0., 16., rn(cs + 2u));
  float d = mod(t * spd + rn(cs + 3u) * P, P) - pos;
  hot = d >= 0. && d < 1. ? 1. : 0.;
  return d >= 0. && d < L ? pow(1. - d / L, 1.6) : 0.;
}
void main(){
  int s = int(aI.x + .5);
  vec2 c = C[gl_VertexID % 6];
  vec3 p, ax = vec3(1., 0., 0.), ay = vec3(0., 1., 0.);
  vec2 sz = vec2(uG, uGy) * 1.2;
  float b = 0., hot = 0., al = 1., rate = .3, lit = 0.;
  uint id = 0u;
  vMode = 0.;
  if (s <= 3){
    bool wall = s <= 1;
    float k = wall ? aI.y : aI.z;
    float ahead = mod(k * uG - uT, uSpan);
    float wd = uT + ahead;                  // distance down the corridor, in the world
    if (wd > uEnd){ off(); return; }        // past the end wall
    float kw = floor(wd / uG + .5);         // the world column: it keeps its code while you walk
    if (wall){
      float side = s == 0 ? -1. : 1., r = aI.z, h = (r + .5) * uGy;
      p = vec3(side * uHW, uFloor + h, -ahead);
      ax = vec3(0., 0., side);
      uint cs = hsh(uint(kw) * 2u + uint(s) + 77u);
      float tr = stream(cs, uTime, mix(2.4, 6.8, rn(cs)) * (s == 0 ? 1. : 1.13), uGrid.x, uGrid.x - 1. - r, hot);
      id = uint(kw) * 977u + uint(r) * 31u + uint(s);
      float base = .085 + .075 * rn(id);
      if (abs(h - .9) < uGy * .55) base = base * 2.1 + .03;        // the chair rail
      if (h < uGy) base *= 1.8;                                     // the skirting
      // the doors: one per section, staggered across the corridor
      float dz = 1e3, sg = 0., o = s == 0 ? 0. : 1.05;
      for (int i = 0; i < 12; i++){ if (i >= uND) break; float e = wd - uDoors[i] - o; if (abs(e) < abs(dz)) dz = e; }
      float ad = abs(dz);
      if (ad < .47 && h < 1.74){
        bool frame = ad > .47 - uG * 1.25 || h > 1.74 - uGy * 1.25;
        bool panel = abs(ad - .2) < uG * .5 && h > .25 && h < 1.5;                // the panel mouldings
        base = frame ? .55 : panel ? .3 : base * 1.7 + .07;
        if (abs(dz * side - .31) < uG * .7 && abs(h - .92) < uGy * .7){ base = .95; hot = 1.; }   // the handle
        if (abs(dz) < uG * 1.6 && abs(h - 1.48) < uGy * .9) base = .62;           // the number plate
        tr *= 1.25;
      }
      b = base + tr * .92;
      rate = .12 + rn(id + 5u) * .45;
    } else {
      float a = aI.y, x = -uHW + (a + .5) * uGx;
      p = vec3(x, s == 2 ? uFloor : uCeil, -ahead);
      ax = vec3(1., 0., 0.); ay = vec3(0., 0., s == 2 ? -1. : 1.);
      sz = vec2(uGx, uG) * 1.2;
      uint cs = hsh(uint(a) * 2u + uint(s) + 991u);
      float L = mix(6., 18., rn(cs + 1u)), P = mix(28., 56., rn(cs + 2u));
      float d = mod(uTime * mix(3., 8.5, rn(cs)) * (s == 2 ? 1. : .82) + rn(cs + 3u) * P - kw, P);
      float tr = d < L ? pow(1. - d / L, 1.6) : 0.; hot = d < 1. ? 1. : 0.;
      id = uint(kw) * 977u + uint(a) * 31u + uint(s) + 5u;
      float base = .075 + .06 * rn(id);
      if (s == 2 && abs(abs(x) - .64) < uGx * .55) base = base * 2.2 + .03;      // the runner's edges
      if (s == 2 && abs(x) < .6) base *= 1.25;
      if (s == 3){ float m = mod(wd + 1.2, 3.6); if (m < .6 && abs(x) < .36){ base = .38 + .1 * rn(id + 2u); lit = 1.; } }   // a lamp
      b = base + tr * .85;
      rate = .12 + rn(id + 5u) * .45;
    }
  } else if (s == 4){                       // the end of the corridor, where the light is
    float a = aI.y, r = aI.z, ahead = uEnd - uT;
    p = vec3(-uHW + (a + .5) * uGx, uFloor + (r + .5) * uGy, -ahead);
    sz = vec2(uGx, uGy) * 1.2;
    uint cs = hsh(uint(a) + 5003u);
    float tr = stream(cs, uTime, mix(2.5, 6., rn(cs)), uGrid.x, uGrid.x - 1. - r, hot);
    id = uint(a) * 31u + uint(r) * 977u + 9001u;
    float rad = length(vec2((a + .5) / uGrid.y - .5, ((r + .5) / uGrid.x - .55) * .8));
    b = .2 + .09 * rn(id) + uLight * (1. - smoothstep(0., .62, rad)) * .8 + tr * .5;
    rate = .3 + rn(id + 5u);
  } else if (s == 5){                       // sparks drifting toward you
    uint q = uint(aI.w);
    float ahead = mod(rn(q) * uSpan - uT - uTime * mix(.7, 2.1, rn(q + 1u)), uSpan);
    p = vec3(mix(-uHW * .92, uHW * .92, rn(q + 2u)), mix(uFloor + .12, uCeil - .12, rn(q + 3u)), -ahead);
    sz = vec2(uG) * .55;
    b = .75; hot = .8; id = q * 13u; rate = 7.;
    al = smoothstep(2.6, 4.6, ahead) * (1. - smoothstep(9., 14., ahead)) * .7;
  } else if (s == 6){                       // an agent, made of denser code, walking across the far end
    if (uAgent.w <= 0.){ off(); return; }
    float col = aI.y, r = aI.z;
    vec2 m = vec2((col + .5) / uAGrid.x, (r + .5) / uAGrid.y);
    if (uAgentDir < 0.) m.x = 1. - m.x;
    if (texture(uMask, vec2((uAgent.z + m.x) / 8., 1. - m.y)).r < .45){ off(); return; }
    p = vec3(uAgent.x + (col - uAGrid.x * .5 + .5) * uAG, uFloor + (r + .5) * uAG, -uAgent.y);
    sz = vec2(uAG) * 1.25;
    uint cs = hsh(uint(col) + 7001u);
    float tr = stream(cs, uTime, mix(9., 16., rn(cs)), uAGrid.y, uAGrid.y - 1. - r, hot);
    id = uint(col) * 31u + uint(r) * 977u + 7777u;
    b = .42 + .12 * rn(id) + tr * .7; rate = 2.;
    al = uAgent.w;
  } else {                                  // the light at the end: one soft quad, no glyph
    float ahead = uEnd - uT;
    p = vec3(0., uFloor + (uCeil - uFloor) * .52, -ahead + .02);
    sz = vec2(uHW * 2. * 2.4, (uCeil - uFloor) * 2.6);
    vMode = 1.; b = uLight * (.55 + .45 * exp(-ahead / 26.));
  }
  float dist = -p.z;
  if (s <= 3){
    float fog = exp(-max(0., dist - 2.) / 8.5);    // the far corridor goes dark, not hazy
    b *= fog; hot *= fog;
    // everything near the light blooms
    b += uLight * .38 * exp(-max(0., uEnd - uT - dist) / 2.4);
    b += lit * .25 * fog;
  } else if (s == 4) b *= mix(.5, 1., exp(-dist / 16.));
  vec3 wp = p + c.x * ax * sz.x * .5 + c.y * ay * sz.y * .5;
  vec4 clip = uP * vec4(wp, 1.);
  if (clip.w > .02){
    vec2 n = clip.xy / clip.w;
    if (uFlex.x != 0. || uFlex.w != 0.){
      float rr = length(n * vec2(uAspect, 1.));
      n *= 1. + uFlex.x * exp(-pow((rr - uFlex.y) / uFlex.z, 2.)) + uFlex.w;
      clip.xy = n * clip.w;
    }
    // the content runs down the middle of the screen: the code there is dimmer, so it frames the page
    if (s <= 3) al *= mix(uFrame, 1., smoothstep(.18, .78, abs(n.x)));
  }
  gl_Position = clip;
  if (vMode > .5){ vUv = c; vB = b * uGain; vHot = 0.; vA = 1.; return; }
  uint gi = hsh(id + uint(floor(uTime * (hot > .5 ? 12. : rate) + rn(id + 9u) * 50.))) & 63u;
  vUv = (vec2(float(gi & 7u), float(gi >> 3u)) + vec2(c.x * .5 + .5, .5 - c.y * .5)) / 8.;
  vB = b * uGain; vHot = hot; vA = al;
}`;

const FS = `#version 300 es
precision mediump float;
in vec2 vUv;
in float vB, vHot, vMode, vA;
uniform sampler2D uAtlas;
out vec4 o;
void main(){
  if (vMode > .5){
    float r2 = dot(vUv, vUv);
    float g = exp(-r2 * 4.5) * .5 + exp(-r2 * 30.) * .65;
    o = vec4(vec3(.66, 1., .78) * g * vB, 1.);
    return;
  }
  vec2 t = texture(uAtlas, vUv).rg;           // r: the glyph, g: its glow
  float b = clamp(vB, 0., 1.5);
  vec3 col = mix(vec3(.03, .32, .12), vec3(.18, 1., .46), smoothstep(.05, .6, b));
  col = mix(col, vec3(.88, 1., .91), max(vHot * .92, smoothstep(.9, 1.35, b)));
  float lum = (.25 + b) * t.r + b * t.g * (.3 + vHot * .9);
  o = vec4(col * lum * vA, 1.);
}`;

// the glyph atlas: 8 x 8 glyphs, 128 px each; red is the glyph, green is its glow
function atlas() {
  const C = 128,
    cv = document.createElement("canvas"),
    c = cv.getContext("2d");
  cv.width = cv.height = C * 8;
  c.fillStyle = "#000";
  c.fillRect(0, 0, cv.width, cv.height);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `${(C * 0.66) | 0}px ${R3.KANA}`;
  const each = (fn) =>
    R3.GL.forEach((ch, i) =>
      fn(ch, (i % 8) * C + C / 2, ((i / 8) | 0) * C + C / 2 + 3),
    );
  c.fillStyle = "rgb(0,255,0)";
  c.shadowColor = "rgb(0,255,0)";
  c.shadowBlur = 16;
  each((ch, x, y) => R3.glyph(c, ch, x, y));
  c.shadowBlur = 0;
  c.globalCompositeOperation = "lighter";
  c.fillStyle = "rgb(255,0,0)";
  each((ch, x, y) => R3.glyph(c, ch, x, y));
  return cv;
}
// an agent walking, in profile: eight frames of a man in a suit, white on black, 32 x 96 each
function walker() {
  const W = 32,
    H = 96,
    cv = document.createElement("canvas"),
    c = cv.getContext("2d");
  cv.width = W * 8;
  cv.height = H;
  c.fillStyle = "#000";
  c.fillRect(0, 0, cv.width, H);
  c.fillStyle = c.strokeStyle = "#fff";
  c.lineCap = "round";
  c.lineJoin = "round";
  const limb = (x, y, a1, l1, a2, l2, w) => {
    const kx = x + Math.sin(a1) * l1,
      ky = y + Math.cos(a1) * l1;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(kx, ky);
    c.lineTo(kx + Math.sin(a2) * l2, ky + Math.cos(a2) * l2);
    c.stroke();
    return [kx + Math.sin(a2) * l2, ky + Math.cos(a2) * l2];
  };
  for (let f = 0; f < 8; f++) {
    const ph = (f / 8) * Math.PI * 2,
      x = f * W + 15,
      sw = Math.sin(ph),
      bob = Math.abs(Math.cos(ph)) * 1.4;
    c.save();
    c.translate(0, bob);
    // legs: the far one first (it is the same white; it only needs the shape)
    [1, -1].forEach((k) => {
      const a = 0.46 * sw * k,
        knee = Math.max(0, -Math.sin(ph + (k > 0 ? 0 : Math.PI))) * 0.7;
      const [fx, fy] = limb(x, 52, a, 21, a - knee, 21, 6.5);
      c.lineWidth = 4.5;
      c.beginPath();
      c.moveTo(fx - 1, fy);
      c.lineTo(fx + 6, fy + 0.5);
      c.stroke(); // a shoe
    });
    // the jacket: shoulders broader than the waist, a little flare at the hem
    c.beginPath();
    c.moveTo(x - 6.5, 22);
    c.lineTo(x + 7, 22);
    c.lineTo(x + 6, 50);
    c.lineTo(x + 7.5, 56);
    c.lineTo(x - 7, 56);
    c.lineTo(x - 5.5, 50);
    c.closePath();
    c.fill();
    // the head, the neck, a hint of the earpiece side
    c.beginPath();
    c.ellipse(x + 1, 10.5, 5.2, 6.4, 0, 0, Math.PI * 2);
    c.fill();
    c.fillRect(x - 2.2, 14, 5, 9);
    // the arms swing against the legs
    [-1, 1].forEach((k) =>
      limb(x, 24, -0.5 * sw * k, 15, -0.5 * sw * k - 0.25, 14, 5),
    );
    c.restore();
  }
  return cv;
}
function program(gl) {
  const sh = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(p));
  return p;
}
function texture(gl, src, mip) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  if (mip) {
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(
      gl.TEXTURE_2D,
      gl.TEXTURE_MIN_FILTER,
      gl.LINEAR_MIPMAP_LINEAR,
    );
    const an = gl.getExtension("EXT_texture_filter_anisotropic");
    if (an)
      gl.texParameterf(
        gl.TEXTURE_2D,
        an.TEXTURE_MAX_ANISOTROPY_EXT,
        Math.min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)),
      );
  } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  return t;
}
const perspective = (fovy, aspect, n, f) => {
  const t = 1 / Math.tan(fovy / 2);
  return new Float32Array([
    t / aspect,
    0,
    0,
    0,
    0,
    t,
    0,
    0,
    0,
    0,
    (f + n) / (n - f),
    -1,
    0,
    0,
    (2 * f * n) / (n - f),
    0,
  ]);
};

// the corridor's proportions (1 unit is about a metre): eye height at 0
const G = 0.085,
  HW = 1.45,
  FLOOR = -1.02,
  CEIL = 1.2,
  SPAN = 34,
  PX = 300,
  AHEAD = 9,
  FOV = (38 * Math.PI) / 180;
const ROWS = Math.round((CEIL - FLOOR) / G),
  ACROSS = Math.round((HW * 2) / G),
  DEPTH = Math.round(SPAN / G);
const AG = [20, 48],
  SPARKS = 34;

export function corridor(cv) {
  const gl = cv.getContext("webgl2", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
    powerPreference: "high-performance",
  });
  if (!gl) return null;
  const prog = program(gl);
  gl.useProgram(prog);
  const U = {};
  [
    "uP",
    "uTime",
    "uT",
    "uSpan",
    "uG",
    "uGy",
    "uGx",
    "uEnd",
    "uLight",
    "uGain",
    "uAspect",
    "uHW",
    "uFloor",
    "uCeil",
    "uFrame",
    "uAG",
    "uDoors",
    "uND",
    "uFlex",
    "uAgent",
    "uAgentDir",
    "uGrid",
    "uAGrid",
    "uMask",
    "uAtlas",
  ].forEach((n) => {
    U[n] = gl.getUniformLocation(prog, n);
  });
  // every glyph in the corridor is one instance: surface, u, v, seed
  const inst = [];
  for (const s of [0, 1])
    for (let k = 0; k < DEPTH; k++)
      for (let r = 0; r < ROWS; r++) inst.push(s, k, r, 0);
  for (const s of [2, 3])
    for (let a = 0; a < ACROSS; a++)
      for (let k = 0; k < DEPTH; k++) inst.push(s, a, k, 0);
  for (let a = 0; a < ACROSS; a++)
    for (let r = 0; r < ROWS; r++) inst.push(4, a, r, 0);
  for (let i = 0; i < SPARKS; i++) inst.push(5, 0, 0, 1000 + i * 7);
  for (let a = 0; a < AG[0]; a++)
    for (let r = 0; r < AG[1]; r++) inst.push(6, a, r, 0);
  inst.push(7, 0, 0, 0);
  const N = inst.length / 4;
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(inst), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(0, 1);
  gl.activeTexture(gl.TEXTURE0);
  texture(gl, atlas(), true);
  gl.uniform1i(U.uAtlas, 0);
  gl.activeTexture(gl.TEXTURE1);
  texture(gl, walker(), false);
  gl.uniform1i(U.uMask, 1);
  gl.uniform1f(U.uSpan, SPAN);
  gl.uniform1f(U.uG, G);
  gl.uniform1f(U.uGy, (CEIL - FLOOR) / ROWS);
  gl.uniform1f(U.uGx, (HW * 2) / ACROSS);
  gl.uniform1f(U.uHW, HW);
  gl.uniform1f(U.uFloor, FLOOR);
  gl.uniform1f(U.uCeil, CEIL);
  gl.uniform1f(U.uAG, 1.86 / AG[1]);
  gl.uniform2f(U.uGrid, ROWS, ACROSS);
  gl.uniform2f(U.uAGrid, AG[0], AG[1]);
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(0, 0, 0, 1);

  let W = 0,
    H = 0,
    aspect = 1;
  function resize() {
    const k = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth;
    H = innerHeight;
    aspect = W / H;
    cv.width = Math.round(W * k);
    cv.height = Math.round(H * k);
    cv.style.width = W + "px";
    cv.style.height = H + "px";
    gl.viewport(0, 0, cv.width, cv.height);
    // on a narrow window the lens widens a little so the walls still frame the page
    const fov = aspect < 1.2 ? FOV * 1.25 : FOV;
    gl.uniformMatrix4fv(U.uP, false, perspective(fov, aspect, 0.05, 80));
    gl.uniform1f(U.uAspect, aspect);
    gl.uniform1f(U.uFrame, aspect < 1.2 ? 0.8 : 0.5);
    measure();
    draw(performance.now(), true);
  }
  // where the sections stand: a door each, passed as the section reaches the middle of the screen
  let maxT = 30,
    end = 39,
    doors = [];
  function measure() {
    const max = Math.max(
      1,
      document.documentElement.scrollHeight - innerHeight,
    );
    maxT = max / PX;
    end = maxT + AHEAD;
    doors = [...document.querySelectorAll("main > section")]
      .map(
        (s) =>
          (s.getBoundingClientRect().top + scrollY + innerHeight * 0.45) / PX +
          2.7,
      )
      .slice(0, 12);
    const arr = new Float32Array(12);
    doors.forEach((d, i) => {
      arr[i] = d;
    });
    gl.uniform1fv(U.uDoors, arr);
    gl.uniform1i(U.uND, doors.length);
    gl.uniform1f(U.uEnd, end);
  }

  /* ---------- state the effects drive ---------- */
  let T = scrollY / PX,
    travel = 0,
    gain = 1,
    gainTo = 1,
    paused = false,
    flare = 0;
  const anims = new Set(); // small tweens: {t0, ms, step(k)}
  const tween = (ms, step) =>
    new Promise((res) => anims.add({ t0: performance.now(), ms, step, res }));
  const ease = (k) => 1 - (1 - k) ** 3;
  let flexV = [0, 0, 0.2, 0],
    agentV = [0, 14, 0, 0],
    agentDir = 1;

  let last = 0,
    frames = 0,
    raf = 0;
  const t0 = performance.now();
  const room = document.getElementById("architect");
  function draw(now, force) {
    const k = Math.min(1, ((now - (last || now)) / 1000) * 9);
    T += (scrollY / PX + travel - T) * (force ? 1 : k);
    gain += (gainTo - gain) * Math.min(1, k * 1.5);
    const p = Math.max(0, Math.min(1, scrollY / PX / maxT));
    const light = 0.3 + 0.7 * Math.pow(p, 2.2) + flare;
    gl.uniform1f(U.uTime, (now - t0) / 1000);
    gl.uniform1f(U.uT, T);
    gl.uniform1f(U.uLight, light);
    gl.uniform1f(U.uGain, gain);
    gl.uniform4fv(U.uFlex, flexV);
    gl.uniform4fv(U.uAgent, agentV);
    gl.uniform1f(U.uAgentDir, agentDir);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, N);
    frames++;
  }
  function loop(now) {
    raf = requestAnimationFrame(loop);
    anims.forEach((a) => {
      const k = Math.min(1, (now - a.t0) / a.ms);
      a.step(k);
      if (k >= 1) {
        anims.delete(a);
        a.res();
      }
    });
    if (paused || document.hidden || (room && !room.hidden)) return;
    if (now - last < 1000 / 30 - 2) return; // 30 frames a second is the most it draws
    draw(now);
    last = now;
  }
  raf = requestAnimationFrame(loop);
  let reT = 0;
  addEventListener("resize", () => {
    clearTimeout(reT);
    reT = setTimeout(resize, 120);
  });
  new ResizeObserver(() => {
    clearTimeout(reT);
    reT = setTimeout(measure, 300);
  }).observe(document.body);
  setInterval(measure, 2500); // sections swap places (the Matrix layer), fonts load, panels open: keep the doors honest
  resize();

  return {
    flat: false,
    el: cv,
    get frames() {
      return frames;
    },
    gain(v) {
      gainTo = v;
    },
    pause(on) {
      paused = on;
    },
    // arriving: the code settles into the corridor; leaving: you rush toward the light
    async travel(from, to, ms, fade) {
      if (fade) {
        gain = fade[0];
        gainTo = fade[1];
      }
      await tween(ms, (k) => {
        travel = from + (to - from) * ease(k);
      });
    },
    async light(v, ms) {
      const a = flare;
      await tween(ms, (k) => {
        flare = a + (v - a) * k;
      });
    },
    // the flex: the whole corridor bulges outward in one ripple from the centre, then snaps back
    async flex(amp = 0.07) {
      await tween(950, (k) => {
        flexV = [
          amp * Math.sin(Math.min(1, k * 1.6) * Math.PI) * (1 - k * 0.3),
          0.05 + k * 1.9,
          0.42,
          amp * 0.9 * Math.sin(k * Math.PI),
        ];
      });
      await tween(420, (k) => {
        flexV = [0, 2, 0.4, -amp * 0.35 * Math.sin(k * Math.PI) * (1 - k)];
      });
      flexV = [0, 0, 0.2, 0];
    },
    // an agent walks across the far end of the corridor; it never comes closer
    async agent() {
      agentDir = Math.random() < 0.5 ? 1 : -1;
      const ahead = Math.min(15, Math.max(6, end - T - 1.2)),
        x0 = -HW - 0.5,
        x1 = HW + 0.5,
        ms = 7600;
      await tween(ms, (k) => {
        const x = agentDir > 0 ? x0 + (x1 - x0) * k : x1 - (x1 - x0) * k;
        agentV = [
          x,
          ahead,
          Math.floor((((((x - x0) / 0.95) * 8 * agentDir) % 8) + 8) % 8),
          Math.min(1, k * 8, (1 - k) * 8),
        ];
      });
      agentV = [0, 14, 0, 0];
    },
    destroy() {
      cancelAnimationFrame(raf);
    },
  };
}
