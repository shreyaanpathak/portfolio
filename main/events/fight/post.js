/* THE FIGHT, the last pass over the picture (pmndrs postprocessing): a clamp on the brightest pixels (an overflow stays
   bright, never black), bloom on the lamps and the bolts, the same filmic tone mapping as the street, SMAA on the edges,
   and the grade: the films' cool green look (LOOK) under what the fight drives: a white flash, red at the edges when you're hurt, colour fringing on a heavy blow,
   bullet time's drained green (and his telegraph's: the colour drained and the picture dimmed), the burn's gold, the
   dark, and the warp round his fist or foot through a telegraph (a ripple in the air, rings running out from it).
     makePost(THREE, renderer, scene, camera) -> {U (uFlash, uRed, uAb, uSlow, uDark, uGold, uWarp, uWarpC, uWarpT, uAspect),
                                                  render(), resize(), dispose()}
   uWarp: 0..1, how strong; uWarpC: where, in screen uv (0..1, y up); uWarpT: seconds, to run the rings; uAspect: width / height */
import {
  EffectComposer,
  RenderPass,
  EffectPass,
  Effect,
  EffectAttribute,
  BlendFunction,
  BloomEffect,
  ToneMappingEffect,
  ToneMappingMode,
  SMAAEffect,
} from "https://cdn.jsdelivr.net/npm/postprocessing@6.39.5/build/index.js";

// the films' look (Revolutions' last fight, read from the clips: docs/fight-choreography.md, the audit's colour
// numbers): a cool green-cyan cast, oranges pulled back, the blacks lifted a little toward cyan, a touch brighter,
// a gentle vignette. tint: the midtones' multiplier (r, g, b); warmCut: how far an orange is pulled toward the grey
// green (0..1); lift: added to the shadows (display 0..1, fading out by a quarter of the way up); exposure: the
// whole picture's multiplier; vignette: how far the corners darken (0..1)
export const LOOK = {
  tint: [0.84, 1.02, 0.95],
  warmCut: 0.4,
  lift: [0.012, 0.03, 0.026],
  exposure: 1.12,
  vignette: 0.36,
};
const f = (n) => n.toFixed(3),
  v3 = (a) => `vec3(${a.map(f).join(", ")})`;
const CLAMP =
  "void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){ vec4 c = inputColor; if (any(isnan(c))) c = vec4(0.); outputColor = min(c, vec4(6.)); }";
// (the grade works in display colours, as it always has: into them, the grade, and back out for the output)
const GRADE = `
  uniform float uFlash, uRed, uAb, uSlow, uDark, uGold, uWarp, uWarpT, uAspect; uniform vec2 uWarpC;
  vec3 toS(vec3 c){ c = max(c, 0.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
  vec3 toL(vec3 c){ c = max(c, 0.); return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
    vec2 q = uv; vec4 src = inputColor;
    if (uWarp > .001){   // the warp: the picture pulled toward his fist or foot and rippling out from it, fading by about a fifth of the screen off
      vec2 w = (uv - uWarpC) * vec2(uAspect, 1.); float r = length(w), k = uWarp * exp(-r * r * 22.);
      q = uv - (uv - uWarpC) * k * (.16 + .09 * sin(r * 60. - uWarpT * 10.)); src = texture2D(inputBuffer, q);
    }
    vec2 d = q - .5; vec3 c;
    float edge = smoothstep(.12, .5, length(d));                           // fringing only toward the edges
    if (uAb * edge > .002){ vec2 o = d * uAb * edge * .035; c = toS(vec3(texture2D(inputBuffer, q + o).r, src.g, texture2D(inputBuffer, q - o).b)); }
    else c = toS(src.rgb);
    float l = dot(c, vec3(.299, .587, .114));
    // the films' look (LOOK): the cast, the oranges pulled back, the lift, the exposure
    c *= ${v3(LOOK.tint)} * ${f(LOOK.exposure)};
    c = mix(c, vec3(l) * vec3(.92, 1.04, .97), clamp((c.r - c.b) * 2.2, 0., 1.) * ${f(LOOK.warmCut)});
    c += ${v3(LOOK.lift)} * (1. - smoothstep(0., .25, l));
    l = dot(c, vec3(.299, .587, .114));
    c = mix(c, vec3(l) * vec3(.82, 1.06, .9), uSlow * .65); c *= 1. - .28 * uSlow;
    c = mix(c, c * vec3(1.25, 1.0, .62) + vec3(.06, .03, 0.) * l, uGold);
    c *= 1. - ${f(LOOK.vignette)} * smoothstep(.24, .8, length(d * vec2(1., .82)));
    c += uRed * vec3(.5, .02, 0.) * smoothstep(.08, .5, length(d));
    c = mix(c, vec3(1.), clamp(uFlash, 0., 1.));
    c *= 1. - uDark;
    outputColor = vec4(toL(clamp(c, 0., 1.)), 1.);
  }`;

export function makePost(THREE, renderer, scene, camera) {
  const composer = new EffectComposer(renderer, {
    frameBufferType: THREE.HalfFloatType,
  });
  const U = Object.fromEntries(
    [
      "uFlash",
      "uRed",
      "uAb",
      "uSlow",
      "uDark",
      "uGold",
      "uWarp",
      "uWarpT",
      "uAspect",
    ].map((k) => [k, new THREE.Uniform(0)]),
  );
  U.uWarpC = new THREE.Uniform(new THREE.Vector2(0.5, 0.5));
  U.uAspect.value = 1;
  // (the films have little bloom but on the lightning: only the brightest, softly, so the lamps' puddles don't halo the hands)
  const bloom = new BloomEffect({
    mipmapBlur: true,
    levels: 7,
    intensity: 1.3,
    radius: 0.85,
    luminanceThreshold: 0.95,
    luminanceSmoothing: 0.02,
  });
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(
    new EffectPass(
      camera,
      new Effect("Clamp", CLAMP, { blendFunction: BlendFunction.SRC }),
    ),
  );
  composer.addPass(
    new EffectPass(
      camera,
      bloom,
      new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC }),
    ),
  );
  composer.addPass(new EffectPass(camera, new SMAAEffect()));
  composer.addPass(
    new EffectPass(
      camera,
      new Effect("Grade", GRADE, {
        blendFunction: BlendFunction.SRC,
        attributes: EffectAttribute.CONVOLUTION,
        uniforms: new Map(Object.entries(U)),
      }),
    ),
  );
  const size = new THREE.Vector2();
  // (the renderer's own size and pixel ratio: the fight lowers the pixel ratio on a slow machine, then calls this)
  const resize = () => {
    renderer.getSize(size);
    composer.setSize(size.x, size.y, false);
    U.uAspect.value = size.x / Math.max(1, size.y);
  };
  resize();
  return {
    U,
    bloom,
    render() {
      composer.render();
    },
    resize,
    dispose() {
      composer.dispose();
    },
  };
}
