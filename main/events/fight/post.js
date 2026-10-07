/* THE FIGHT, the last pass over the picture (pmndrs postprocessing): a clamp on the brightest pixels (an overflow stays
   bright, never black), bloom on the lamps and the bolts, the same filmic tone mapping as the street, SMAA on the edges,
   and the grade the fight drives: a white flash, red at the edges when you're hurt, colour fringing on a heavy blow,
   bullet time's drained green, the burn's gold, and the dark.
     makePost(THREE, renderer, scene, camera) -> {U (uFlash, uRed, uAb, uSlow, uDark, uGold), render(), resize(), dispose()} */
import {EffectComposer, RenderPass, EffectPass, Effect, EffectAttribute, BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode, SMAAEffect}
  from 'https://cdn.jsdelivr.net/npm/postprocessing@6.39.5/build/index.js';

const CLAMP = 'void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){ vec4 c = inputColor; if (any(isnan(c))) c = vec4(0.); outputColor = min(c, vec4(6.)); }';
// (the grade works in display colours, as it always has: into them, the grade, and back out for the output)
const GRADE = `
  uniform float uFlash, uRed, uAb, uSlow, uDark, uGold;
  vec3 toS(vec3 c){ c = max(c, 0.); return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
  vec3 toL(vec3 c){ c = max(c, 0.); return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor){
    vec2 d = uv - .5; vec3 c;
    float edge = smoothstep(.12, .5, length(d));                           // fringing only toward the edges
    if (uAb * edge > .002){ vec2 o = d * uAb * edge * .035; c = toS(vec3(texture2D(inputBuffer, uv + o).r, inputColor.g, texture2D(inputBuffer, uv - o).b)); }
    else c = toS(inputColor.rgb);
    float l = dot(c, vec3(.299, .587, .114));
    c = mix(c, vec3(l) * vec3(.82, 1.06, .9), uSlow * .65);
    c = mix(c, c * vec3(1.25, 1.0, .62) + vec3(.06, .03, 0.) * l, uGold);
    c *= 1. - .5 * smoothstep(.24, .8, length(d * vec2(1., .82)));
    c += uRed * vec3(.5, .02, 0.) * smoothstep(.08, .5, length(d));
    c = mix(c, vec3(1.), clamp(uFlash, 0., 1.));
    c *= 1. - uDark;
    outputColor = vec4(toL(clamp(c, 0., 1.)), 1.);
  }`;

export function makePost(THREE, renderer, scene, camera){
  const composer = new EffectComposer(renderer, {frameBufferType:THREE.HalfFloatType});
  const U = Object.fromEntries(['uFlash', 'uRed', 'uAb', 'uSlow', 'uDark', 'uGold'].map(k => [k, new THREE.Uniform(0)]));
  // (matched by eye and by numbers to the glow the street had before: the same threshold, its width from 7 levels)
  const bloom = new BloomEffect({mipmapBlur:true, levels:7, intensity:2, radius:.85, luminanceThreshold:.82, luminanceSmoothing:.01});
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new EffectPass(camera, new Effect('Clamp', CLAMP, {blendFunction:BlendFunction.SRC})));
  composer.addPass(new EffectPass(camera, bloom, new ToneMappingEffect({mode:ToneMappingMode.ACES_FILMIC})));
  composer.addPass(new EffectPass(camera, new SMAAEffect()));
  composer.addPass(new EffectPass(camera, new Effect('Grade', GRADE, {blendFunction:BlendFunction.SRC, attributes:EffectAttribute.CONVOLUTION, uniforms:new Map(Object.entries(U))})));
  const size = new THREE.Vector2();
  // (the renderer's own size and pixel ratio: the fight lowers the pixel ratio on a slow machine, then calls this)
  const resize = () => { renderer.getSize(size); composer.setSize(size.x, size.y, false); };
  resize();
  return {U, bloom, render(){ composer.render(); }, resize, dispose(){ composer.dispose(); }};
}
