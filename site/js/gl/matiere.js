// Shared light, haze and cloth shading. Colours are display-referred (sRGB in, sRGB out)
// so that photographs keep exactly the grading they were given.
import { ShaderMaterial, Vector3, Color, DoubleSide, Vector2 } from 'three';

export const c = (hex) => { const n = parseInt(hex.slice(1), 16); return new Vector3((n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255); };

export const U = {
  uT: { value: 0 },
  uSoleil: { value: new Vector3(-0.46, 0.72, 0.52).normalize() },
  uHaut: { value: c('#d2b79f') },      // the studio sand, at the top of the sky
  uHor: { value: c('#ecdac6') },       // and in the light of the horizon
  uDens: { value: 0.0155 },
  uSouris: { value: new Vector2(0, 0) },
  uVent: { value: 0 },
};

export const COMMUN = /* glsl */`
uniform float uT, uDens, uVent; uniform vec3 uSoleil, uHaut, uHor;
vec3 ciel(vec3 d){
  float h = clamp(d.y * 1.35 + .04, 0., 1.);
  vec3 k = mix(uHor, uHaut, pow(h, .62));
  float s = max(dot(normalize(d), normalize(vec3(-.32, .2, -1.))), 0.);
  return k + vec3(1., .94, .85) * (pow(s, 5.) * .035 + pow(s, 42.) * .055);
}
vec3 brume(vec3 col, vec3 wp){
  vec3 d = wp - cameraPosition; float l = length(d);
  float f = 1. - exp(-pow(l * uDens, 1.7));
  return mix(col, ciel(d / l), f);
}
float gris(vec3 v){ return dot(v, vec3(.299, .587, .114)); }
// Woven cloth: wrapped diffuse, light through the thread, sheen, and a weave that fades before it can shimmer.
vec3 etoffe(vec3 alb, vec3 N, vec3 V, vec2 fil, float satin){
  float nl = dot(N, uSoleil);
  float w = clamp(nl * .5 + .5, 0., 1.);
  vec3 amb = mix(vec3(.90, .83, .78), vec3(1.02, 1., .98), N.y * .5 + .5);
  float dif = mix(.50, 1.13, smoothstep(.12, .95, w));
  vec2 g = fwidth(fil); float fin = 1. - smoothstep(.25, 1.1, max(g.x, g.y));
  float tis = (sin(fil.x * 6.2832) * sin(fil.y * 6.2832)) * mix(.07, .015, smoothstep(.2, .7, satin)) * fin;
  vec3 H = normalize(uSoleil + V); float nh = max(dot(N, H), 0.);
  float rim = pow(1. - clamp(abs(dot(N, V)), 0., 1.), 3.2);
  vec3 o = alb * amb * dif * (1. + tis);
  o += alb * vec3(1.25, 1.05, .8) * pow(max(0., -nl), 1.3) * .22;
  o += mix(vec3(1.), alb * 1.6, .55) * (pow(nh, mix(14., 46., satin)) * mix(.05, .5, satin) + rim * mix(.10, .16, satin));
  return o;
}`;

export function matiere(opts) {
  const { vert, frag, uniforms = {}, ...rest } = opts;
  return new ShaderMaterial({
    uniforms: { ...U, ...uniforms },
    vertexShader: `uniform float uT, uVent; uniform vec2 uSouris;\n${vert}`,
    fragmentShader: `${COMMUN}\n${frag}`,
    side: DoubleSide, toneMapped: false, ...rest,
  });
}

// ---- the road: a gently winding path through the cloth ----
export const px = (z) => 3.2 * Math.sin(z * 0.055) + 1.2 * Math.sin(z * 0.023 + 0.8) - 0.8608;
export const PX = /* glsl */`float px(float z){ return 3.2*sin(z*.055)+1.2*sin(z*.023+.8)-.8608; }`;
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export function relief(x, z) {
  const d = Math.abs(x - px(z)), s = x > px(z) ? 1.7 : 0;
  const m = ss(3.6, 34, d), n = ss(2.5, 6, d);
  let h = m * (5.4 + 3.4 * Math.sin(z * 0.083 + s * 1.9 + x * 0.045) + 2.3 * Math.sin(x * 0.115 - z * 0.06 + s) + 1.1 * Math.sin(z * 0.21 + x * 0.09));
  const p = (x * 0.62 + z * 0.35) * 0.62 + 1.5 * Math.sin(z * 0.09 + s) + 0.7 * Math.sin(x * 0.17);
  h += n * 0.34 * Math.pow(0.5 + 0.5 * Math.sin(p), 2.4) + n * 0.10 * Math.sin(x * 1.25 + z * 0.42 + 2 * Math.sin(z * 0.23));
  return h + 0.012 * Math.sin(x * 2.1 + z * 0.8);
}
export { ss, Color };
