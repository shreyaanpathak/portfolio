/* THE FIGHT, the last pass over the picture: bloom on the lamps and the bolts, a clamp on the brightest pixels (an
   overflow stays bright, never black), SMAA on the edges, and the grade the fight drives: a white flash, red at the edges when you're
   hurt, colour fringing on a heavy blow, bullet time's drained green, the burn's gold, and the dark.
     makePost(THREE, renderer, scene, camera) -> {U (uFlash, uRed, uAb, uSlow, uDark, uGold), render(), resize(), dispose()} */
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {SMAAPass} from 'three/addons/postprocessing/SMAAPass.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const CLAMP = 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); if (any(isnan(c))) c = vec4(0.); gl_FragColor = min(c, vec4(6.)); }';
const FINAL = `
  uniform sampler2D tDiffuse; uniform float uFlash, uRed, uAb, uSlow, uDark, uGold; varying vec2 vUv;
  void main(){
    vec2 d = vUv - .5; vec3 c;
    float edge = smoothstep(.12, .5, length(d));                           // fringing only toward the edges
    if (uAb * edge > .002){ vec2 o = d * uAb * edge * .035; c = vec3(texture2D(tDiffuse, vUv + o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - o).b); }
    else c = texture2D(tDiffuse, vUv).rgb;
    float l = dot(c, vec3(.299, .587, .114));
    c = mix(c, vec3(l) * vec3(.82, 1.06, .9), uSlow * .65);
    c = mix(c, c * vec3(1.25, 1.0, .62) + vec3(.06, .03, 0.) * l, uGold);
    c *= 1. - .5 * smoothstep(.24, .8, length(d * vec2(1., .82)));
    c += uRed * vec3(.5, .02, 0.) * smoothstep(.08, .5, length(d));
    c = mix(c, vec3(1.), clamp(uFlash, 0., 1.));
    c *= 1. - uDark;
    gl_FragColor = vec4(c, 1.);
  }`;

export function makePost(THREE, renderer, scene, camera){
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new ShaderPass({uniforms:{tDiffuse:{value:null}}, vertexShader:VERT, fragmentShader:CLAMP}));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), .55, .4, .82); composer.addPass(bloom);
  composer.addPass(new OutputPass());
  composer.addPass(new SMAAPass(innerWidth * renderer.getPixelRatio(), innerHeight * renderer.getPixelRatio()));   // the edges smoothed
  const fin = new ShaderPass({uniforms:{tDiffuse:{value:null}, uFlash:{value:0}, uRed:{value:0}, uAb:{value:0}, uSlow:{value:0}, uDark:{value:0}, uGold:{value:0}}, vertexShader:VERT, fragmentShader:FINAL});
  composer.addPass(fin);
  const resize = () => { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight); };   // (the pixel ratio too: it drops on a slow machine)
  resize();
  return {U:fin.uniforms, render(){ composer.render(); }, resize, dispose(){ bloom.dispose(); composer.dispose?.(); }};
}
