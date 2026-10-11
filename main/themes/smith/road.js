/* AGENT SMITH, the road: one soaked surface, done the way games do wet streets (Sebastien Lagarde, "Water drop 2b:
   dynamic rain and its effects"): not a see-through road over a mirror (two planes at one height, which flickered).
     makeRoad(THREE, renderer, scene, camera, {HQ, W, L, z0, tex, gpu}) -> {mesh, mirror:{target, camera}, reflector,
                                                                      update(t, rain), resize(), hole(x, z, r), dispose()}
   - wet asphalt everywhere: its colour darkened to about 40%, its roughness down to a third, its bumps flattened,
     reflecting the street blurred (the mirror, blurred by pmndrs' BlurPass);
   - standing water where the road dips (the puddle map): a layer of water on top, its reflectance 0.02 straight on and
     rising to the grazing angle (Schlick's Fresnel), smooth (roughness near zero), flat, mirroring the street sharp,
     the mirror's image bent by the ripples; a drenched rim round each puddle;
   - the ripples: rings spreading from where drops land, in four layers at their own rates, drawn each frame into a
     small tiling normal map (only the water shows them);
   - the mirror: three's Reflector, rendered every frame at half the view's size (a third on integrated graphics),
     only layer 0 (rain, haze cones and splashes stay out of it);
   - nothing it lights can overflow a half-float target (that was the black streaks: a grazing highlight past 65504
     became infinity, and the post chain blacked it out).
   hole(x, z, r) cuts a disc out of it (the crater), r = 0 to close it. */
import { Reflector } from "three/addons/objects/Reflector.js";
import { BlurPass } from "https://cdn.jsdelivr.net/npm/@pmndrs/vanilla@1.25.0/materials/BlurPass.js";

// the puddles: soft-edged blobs of standing water (white is road, black is water)
// how flooded the road is (0: puddles in its dips; 1: one sheet of water): the films' street is ankle deep, end to end
const FLOOD = 0.85;
// the double yellow line down the road's middle (x = 0), as in the films (it runs under them where they meet): the gap
// between its two stripes and each stripe's width (m), its paint (linear rgb), and how worn it is (0: fresh; 1: gone
// in patches), its wear in blotches LINE.wearSize m across, and how much of the asphalt it covers (k)
const LINE = {
  gap: 0.09,
  width: 0.11,
  paint: [0.48, 0.36, 0.08],
  wear: 0.55,
  wearSize: 1.6,
  k: 0.75,
};
const glsl = (n) => n.toFixed(4);
// the flood's sheen: its colour (a pale grey, barely blue), how much of it (1: the sky's whole reflection, milky), and
// the rain's white where it strikes
const SHEEN = { colour: [0.32, 0.36, 0.35], k: 0.35, speckle: 0.18 };
function puddleMask(THREE, seed = 7) {
  const S = 512,
    c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d");
  x.fillStyle = "#fff";
  x.fillRect(0, 0, S, S);
  let s = seed;
  const r = () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
  for (let i = 0; i < 26; i++) {
    const px = r() * S,
      py = r() * S,
      R = 20 + r() * 70;
    for (const [dx, dy] of [
      [0, 0],
      [S, 0],
      [-S, 0],
      [0, S],
      [0, -S],
    ]) {
      // drawn wrapped, so it tiles
      const g = x.createRadialGradient(
        px + dx,
        py + dy,
        0,
        px + dx,
        py + dy,
        R,
      );
      g.addColorStop(0, "rgba(40,40,40,.95)");
      g.addColorStop(0.55, "rgba(70,70,70,.8)");
      g.addColorStop(1, "rgba(120,120,120,0)");
      x.fillStyle = g;
      x.save();
      x.translate(px + dx, py + dy);
      x.scale(1, 0.45 + r() * 0.55);
      x.translate(-px - dx, -py - dy);
      x.beginPath();
      x.arc(px + dx, py + dy, R, 0, 7);
      x.fill();
      x.restore();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// the ripples' normal map: each layer a grid of cells, a drop landing somewhere in each at its own moment, a ring
// running out from it and fading; the height's slope is what's stored (xy, as colour)
const RIPPLE_F = `
  uniform float uT, uRain; varying vec2 vUv;
  vec2 hash(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
  vec2 layer(vec2 uv, float n, float rate, float seed){
    vec2 g = uv * n, c = floor(g), f = fract(g), s = vec2(0.);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){
      vec2 d = vec2(float(x), float(y)), cell = mod(c + d, n), o = hash(cell + seed);
      float ph = fract(uT * rate * (.7 + .6 * o.x) + o.y);
      vec2 p = d + .15 + .7 * o - f; float dist = length(p) + 1e-4, r = ph * .9;
      float env = smoothstep(.16, 0., abs(dist - r)) * (1. - ph) * (1. - ph);
      s += p / dist * cos((dist - r) * 34.) * env;
    }
    return s;
  }
  void main(){
    vec2 s = layer(vUv, 7., .9, 1.) + layer(vUv, 11., 1.1, 7.) * .8 + layer(vUv, 16., 1.3, 13.) * .6 + layer(vUv, 23., 1.6, 29.) * .4;
    s *= uRain * .5;
    gl_FragColor = vec4(s * .5 + .5, 0., 1.);
  }`;

export function makeRoad(
  THREE,
  renderer,
  scene,
  camera,
  { HQ = true, W = 14, L = 140, z0 = 0, tex, gpu = null } = {},
) {
  const size = new THREE.Vector2(),
    share = gpu && gpu.integrated ? 1 / 3 : 0.5;
  const mirrorSize = () => {
    renderer.getDrawingBufferSize(size);
    return [
      Math.max(64, Math.round(size.x * share)),
      Math.max(64, Math.round(size.y * share)),
    ];
  };
  const [mw, mh] = mirrorSize();
  const reflector = new Reflector(new THREE.PlaneGeometry(W * 2.5, L), {
    textureWidth: mw,
    textureHeight: mh,
    clipBias: 0.003,
  });
  reflector.rotation.x = -Math.PI / 2;
  reflector.position.set(0, 0, z0);
  reflector.updateMatrixWorld(true);
  const target = reflector.getRenderTarget();
  const blur = new BlurPass({
    gl: renderer,
    resolution: HQ ? 384 : 256,
    width: mw,
    height: mh,
  });
  const blurred = new THREE.WebGLRenderTarget(HQ ? 384 : 256, HQ ? 384 : 256, {
    type: THREE.HalfFloatType,
  });
  // the ripples
  const ripT = new THREE.WebGLRenderTarget(256, 256, {
    type: THREE.HalfFloatType,
    wrapS: THREE.RepeatWrapping,
    wrapT: THREE.RepeatWrapping,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: false,
  });
  ripT.texture.wrapS = ripT.texture.wrapT = THREE.RepeatWrapping;
  const ripU = { uT: { value: 0 }, uRain: { value: 1 } };
  const ripScene = new THREE.Scene(),
    ripCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  ripScene.add(
    new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: ripU,
        vertexShader:
          "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
        fragmentShader: RIPPLE_F,
        depthTest: false,
        depthWrite: false,
      }),
    ),
  );

  // the surface
  const U = {
    tMirror: { value: target.texture },
    tMirrorBlur: { value: blurred.texture },
    uTexMatrix: reflector.material.uniforms.textureMatrix,
    tPuddle: { value: puddleMask(THREE) },
    tRipple: { value: ripT.texture },
    uHole: { value: new THREE.Vector4(0, 0, 0, 0) },
    uWet: { value: 1 },
    uFlood: { value: FLOOD },
  };
  const mat = new THREE.MeshStandardMaterial({
    map: tex("road_c.jpg", [3, 12], true),
    normalMap: tex("road_n.jpg", [3, 12]),
    roughnessMap: tex("road_r.jpg", [3, 12]),
    roughness: 0.75,
    metalness: 0,
    color: 0x3a4a40,
    envMapIntensity: 0.35,
    normalScale: new THREE.Vector2(0.9, 0.9),
  });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader =
      "uniform mat4 uTexMatrix; varying vec4 vMirror; varying vec3 vWorld;\n" +
      sh.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
      vMirror = uTexMatrix * vec4(position, 1.0); vWorld = (modelMatrix * vec4(position, 1.0)).xyz;`,
      );
    sh.fragmentShader =
      `uniform sampler2D tMirror, tMirrorBlur, tPuddle, tRipple; uniform vec4 uHole; uniform float uWet, uFlood; varying vec4 vMirror; varying vec3 vWorld; float puddle, rim; vec2 rip;
` +
      sh.fragmentShader
        .replace(
          "#include <clipping_planes_fragment>",
          `#include <clipping_planes_fragment>
        if (uHole.w > 0. && distance(vWorld.xz, uHole.xy) < uHole.z) discard;
        float pm = 1. - texture2D(tPuddle, vWorld.xz * vec2(.071, .05)).r; puddle = max(smoothstep(.34, .8, pm), uFlood * (.75 + .25 * pm)); rim = max(smoothstep(.12, .45, pm), uFlood);   // (flooded, as the films' street: water nearly everywhere, deepest in the dips)
        rip = (texture2D(tRipple, vWorld.xz * .45).rg * 2. - 1.) + (texture2D(tRipple, vWorld.xz * .27 + .37).rg * 2. - 1.) * .6;`,
        )
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
        // the double yellow line: two stripes either side of the middle, worn in blotches, under the water like the rest
        float ax = abs(vWorld.x), aa = fwidth(ax);
        float paint = smoothstep(${glsl(LINE.gap)} - aa, ${glsl(LINE.gap)} + aa, ax) * (1. - smoothstep(${glsl(LINE.gap + LINE.width)} - aa, ${glsl(LINE.gap + LINE.width)} + aa, ax));
        paint *= 1. - ${glsl(LINE.wear)} * smoothstep(.45, .8, 1. - texture2D(tPuddle, vWorld.xz / ${glsl(LINE.wearSize)}).r);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${LINE.paint.map(glsl).join(", ")}), paint * ${glsl(LINE.k)});
        diffuseColor.rgb *= mix(1., .42, uWet) * mix(1., .8, rim) * mix(1., .78, puddle);   // soaked: darker; drenched round the water, darker still under it`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          `#include <roughnessmap_fragment>
        roughnessFactor = mix(mix(roughnessFactor * mix(1., .34, uWet), roughnessFactor * .2, rim), .03, puddle);`,
        )
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
        // the water lies flat over the asphalt's bumps, and the ripples run across it
        vec3 tx = normalize((viewMatrix * vec4(1., 0., 0., 0.)).xyz), tz = normalize((viewMatrix * vec4(0., 0., 1., 0.)).xyz);
        normal = normalize(mix(normal, nonPerturbedNormal, puddle * .9 + uWet * .2) + (tx * rip.x + tz * rip.y) * (.08 + .5 * puddle));`,
        )
        .replace(
          "#include <opaque_fragment>",
          `
        // the mirror: sharp in the water, blurred on the wet asphalt, bent by the ripples; as much as Fresnel says
        vec4 mu = vMirror; mu.xy += rip * mu.w * (.008 + .03 * puddle);
        vec3 refl = mix(texture2DProj(tMirrorBlur, mu).rgb, texture2DProj(tMirror, mu).rgb, max(puddle, rim * .5));
        float nv = clamp(dot(normal, normalize(vViewPosition)), 0., 1.), f0 = mix(.04, .02, puddle);
        float fres = f0 + (1. - f0) * pow(1. - nv, 5.);
        outgoingLight += refl * fres * mix(.6 * uWet, 1., max(puddle, rim * .6));
        // the flood: clear (the asphalt seen through it), with a slight pale sheen off the overcast sky it reflects,
        // and a little white where the rain strikes it (the ripples' peaks)
        outgoingLight += vec3(${SHEEN.colour.map(glsl).join(", ")}) * (.25 + fres) * puddle * uFlood * ${glsl(SHEEN.k)};
        outgoingLight += vec3(.55, .6, .58) * smoothstep(.55, 1.25, length(rip)) * ${glsl(SHEEN.speckle)} * uFlood;
        outgoingLight = min(outgoingLight, vec3(48.));   // never past what a half-float target holds
        #include <opaque_fragment>`,
        );
  };
  mat.customProgramCacheKey = () => "wet-road";
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W * 2.5, L), mat);
  mesh.rotation.copy(reflector.rotation);
  mesh.position.copy(reflector.position);
  mesh.receiveShadow = true;
  // the mirror and its blur are drawn just before the road is (and never while the mirror itself is drawing)
  let busy = false;
  mesh.onBeforeRender = (r, s, cam) => {
    if (busy || cam !== camera) return;
    busy = true;
    mesh.visible = false;
    const prev = r.getRenderTarget();
    reflector.onBeforeRender(r, s, cam);
    blur.render(r, target, blurred); // (it leaves its own target bound: put back the one being drawn into)
    r.setRenderTarget(prev);
    mesh.visible = true;
    busy = false;
  };
  scene.add(mesh);
  function update(t, rain = 1) {
    ripU.uT.value = t;
    ripU.uRain.value = rain;
    const prev = renderer.getRenderTarget();
    renderer.setRenderTarget(ripT);
    renderer.render(ripScene, ripCam);
    renderer.setRenderTarget(prev);
  }
  function resize() {
    const [w, h] = mirrorSize();
    target.setSize(w, h);
    blur.convolutionMaterial.setTexelSize(1 / w, 1 / h);
    blur.convolutionMaterial.setResolution(new THREE.Vector2(w, h));
  }
  return {
    mesh,
    reflector,
    mirror: { target, camera: reflector, share },
    update,
    resize,
    hole(x, z, r) {
      U.uHole.value.set(x, z, r, r > 0 ? 1 : 0);
    },
    dispose() {
      target.dispose();
      blurred.dispose();
      ripT.dispose();
      blur.renderTargetA.dispose();
      blur.renderTargetB.dispose();
      mat.dispose();
      mesh.geometry.dispose();
      reflector.geometry.dispose();
      reflector.material.dispose();
    },
  };
}
