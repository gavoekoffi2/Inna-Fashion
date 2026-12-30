import {
  BufferGeometry, BufferAttribute, InstancedBufferGeometry, InstancedBufferAttribute, Mesh, PlaneGeometry, Group, TubeGeometry,
  CatmullRomCurve3, Vector3, Vector2, LatheGeometry, TorusGeometry, CircleGeometry, CylinderGeometry, SphereGeometry, Shape, Path,
  ExtrudeGeometry, Quaternion, Euler, CanvasTexture, RepeatWrapping, DynamicDrawUsage,
} from 'three';
import { matiere, px, PX, relief, c } from './matiere.js';

// Phones get the same shapes with fewer points; set once, before anything is built.
let L = false; export const alleger = (v) => { L = v; };

// ---------- the land: dunes of sand-coloured linen ----------
export function terre(leger, plus = 0) {
  const N = leger ? 25 : 46, x = [], Z0 = 26, Z1 = -218 - plus, dz = leger ? 1.6 : 0.85;
  for (let i = -N; i <= N; i++) x.push(Math.sign(i) * Math.pow(Math.abs(i) / N, 1.9) * 78);
  const rows = Math.ceil((Z0 - Z1) / dz) + 1, cols = x.length;
  const P = new Float32Array(rows * cols * 3), Nn = new Float32Array(rows * cols * 3), idx = [];
  for (let r = 0, k = 0; r < rows; r++) {
    const z = Z0 - r * dz, c0 = px(z);
    for (let i = 0; i < cols; i++, k += 3) {
      const X = x[i] + c0, h = relief(X, z), e = 0.12;
      const nx = h - relief(X + e, z), nz = h - relief(X, z + e), l = Math.hypot(nx, e, nz);
      P.set([X, h, z], k); Nn.set([nx / l, e / l, nz / l], k);
      if (r && i) { const a = (r - 1) * cols + i - 1; idx.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols); }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(P, 3)); g.setAttribute('normal', new BufferAttribute(Nn, 3)); g.setIndex(idx);
  const m = new Mesh(g, matiere({
    vert: `varying vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    frag: `varying vec3 vP, vN; ${PX}
      float trait(float d, float w){ float a = fwidth(d); return 1. - smoothstep(w - a, w + a, abs(d)); }
      void main(){
        vec3 V = normalize(cameraPosition - vP); float dx = vP.x - px(vP.z), ad = abs(dx);
        vec3 N = normalize(vN);
        float onde = sin(vP.x * .55 + vP.z * .33 - uT * .55 + 2. * sin(vP.z * .11 + uT * .1));   // wind travelling over the cloth
        N = normalize(N + vec3(.10, 0., .06) * onde * smoothstep(2., 7., ad));
        vec3 sable = mix(vec3(.780, .688, .596), vec3(.872, .788, .698), smoothstep(-.6, 6., vP.y));
        float allee = 1. - smoothstep(2.28, 2.36, ad);
        sable = mix(sable, vec3(.872, .790, .702), allee);
        vec3 o = etoffe(sable, N, V, vP.xz * 26., .12);
        float ourlet = smoothstep(.0, .14, ad - 2.34); o *= mix(1., mix(.86, 1., ourlet), step(2.34, ad) * (1. - step(2.6, ad)));
        float pas = fract(vP.z / .46);                                                             // running stitch along the hem
        float fil = trait(ad - 2.16, .020) * smoothstep(.0, .05, pas) * (1. - smoothstep(.58, .63, pas));
        float ombre = trait(ad - 2.13, .030) * step(pas, .62);
        o = mix(o, o * .80, ombre * .5); o = mix(o, vec3(.80, .50, .13) + .16 * sin(pas * 5.), fil);
        gl_FragColor = vec4(brume(o, vP), 1.);
      }`,
  }));
  m.frustumCulled = false; return m;
}

export function voute() { // the sky, drawn behind everything
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const m = new Mesh(g, matiere({
    vert: `varying vec3 vD; void main(){ vec4 p = inverse(projectionMatrix) * vec4(position.xy, 1., 1.); vD = transpose(mat3(viewMatrix)) * (p.xyz / p.w); gl_Position = vec4(position.xy, 1., 1.); }`,
    frag: `varying vec3 vD; void main(){ vec3 d = normalize(vD); vec3 o = ciel(d);
      float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453); gl_FragColor = vec4(o + (n - .5) * .012, 1.); }`,
    depthWrite: false,
  }));
  m.renderOrder = 100; /* after the solid things, so that only the visible sky is painted */ m.frustumCulled = false; return m;
}

// ---------- cloths on the line: they fall, breathe, and part as you come ----------
const BANDE = /* glsl */`
  attribute vec4 aB; uniform float uO, uD, uH, uL, uE, uPli, uX, uZ, uY, uElan; varying vec2 vUv; varying vec3 vP, vN; varying float vTon, vBas;
  vec3 pose(vec2 q){
    float t = q.y, o = smoothstep(0., 1., clamp(uO * 1.55 - t * .5 * (1. - uO) - aB.y * .12, 0., 1.));
    float s = aB.x >= 0. ? 1. : -1., w = uL * mix(1., .46, o), ph = aB.y * 6.2832;
    float amp = mix(.055, .17, o) * uPli * (.3 + .7 * t);
    float x = aB.x + q.x * w + s * o * (uE + abs(aB.x) * .44) * (.72 + .28 * smoothstep(0., .9, t)) + sin(uT * .6 + ph) * .05 * t;
    float vent = sin(uT * .82 + aB.y * 9. + t * 2.3) * .13 * t * t + sin(uT * 1.7 + aB.y * 23. + t * 4.2) * .035 * t;
    float z = sin(q.x * 17. + ph + t * 1.1) * amp + vent + aB.z - uElan * t * t * .55 * (1. - o);
    float d = (aB.x + q.x * w) - uSouris.x; z -= exp(-d * d * 1.1) * uSouris.y * t * .75;
    float tomb = clamp(uD * 1.35 - aB.y * .35, 0., 1.); tomb = 1. - pow(1. - tomb, 3.);
    float y = uY - uH * t * mix(.012, 1., tomb) - .10 * (1. - pow(abs(aB.x) / 9.5, 2.));
    return vec3(x + uX, y, z + uZ);
  }
  void main(){
    vec2 q = vec2(position.x, .5 - position.y); vec3 p = pose(q), a = pose(q + vec2(.02, 0.)), b = pose(q + vec2(0., .012));
    vN = normalize(cross(b - p, a - p)); if (vN.z < 0.) vN = -vN;
    float tomb = clamp(uD * 1.35 - aB.y * .35, 0., 1.);
    vUv = vec2(q.x * uL + aB.w, -(q.y * uH) * mix(.03, 1., tomb)); vTon = .93 + .14 * fract(aB.y * 7.3); vBas = q.y * uH;
    vP = (modelMatrix * vec4(p, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
  }`;
export function rideau({ map, z, x0 = px(z), n = 20, L = 0.94, H = 5.7, Y = 5.9, E = 2.5, tuile = 2.1, pli = 1, dx = 0, fil = true, tons = null, segs = [16, 24], satin = 0.12, marge = 1.2 }) {
  const base = new PlaneGeometry(1, 1, ...(L ? segs.map((s) => Math.round(s * 0.62)) : segs)), g = new InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position);
  const B = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const s = (Math.sin(i * 91.7 + z) * 43758.5453) % 1; B.set([(i - (n - 1) / 2) * L * 0.925, Math.abs(s), (i % 2 ? 0.07 : -0.07), i * L * 1.37], i * 4); }
  g.setAttribute('aB', new InstancedBufferAttribute(B, 4)); g.instanceCount = n;
  const u = { uO: { value: 0 }, uD: { value: 1 }, uH: { value: H }, uL: { value: L }, uE: { value: E }, uPli: { value: pli }, uX: { value: x0 + dx }, uZ: { value: z }, uY: { value: Y }, uElan: { value: 0 }, uMap: { value: map }, uTuile: { value: tuile }, uUni: { value: tons ? c(tons) : new Vector3() } };
  const m = new Mesh(g, matiere({
    uniforms: u, vert: BANDE,
    frag: `uniform sampler2D uMap; uniform float uTuile, uL, uH; uniform vec3 uUni; varying vec2 vUv; varying vec3 vP, vN; varying float vTon, vBas;
      void main(){ vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N;
        vec3 a = ${tons ? 'uUni' : 'texture2D(uMap, vUv / uTuile).rgb'} * vTon;
        float bas = uH - vBas; a = mix(a, a * .72, (1. - smoothstep(.012, .03, abs(bas - .13))) * .5);
        vec3 o = etoffe(a, N, V, vUv * 46., ${satin.toFixed(2)}); gl_FragColor = vec4(brume(o, vP), 1.); }`,
  }));
  m.frustumCulled = false; const G = new Group(); G.add(m);
  if (fil) {
    const W = (n * L) / 2 + marge, pts = []; for (let i = 0; i <= 12; i++) { const t = i / 6 - 1; pts.push(new Vector3(x0 + dx + t * W, Y + 0.02 - 0.10 * (1 - Math.pow((t * W) / 9.5, 2)), z)); }
    G.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(pts), 24, 0.022, 5), or()));
    for (const s of [-1, 1]) { const p = new Mesh(new CylinderGeometry(0.05, 0.075, Y + 1.6, 9), bois()); p.position.set(x0 + dx + s * W, (Y + 0.4) / 2, z); G.add(p); }
  }
  G.u = u; G.z = z; return G;
}

// Runway film printed on three cloths. One video, three columns.
export function ecran({ map, z, x0 = px(z) }) {
  const G = new Group(), u = { uMap: { value: map }, uO: { value: 0 }, uD: { value: 1 } };
  for (let i = 0; i < 3; i++) {
    const m = new Mesh(new PlaneGeometry(1, 1, 18, 30), matiere({
      uniforms: { ...u, uI: { value: i } },
      vert: `uniform float uO, uD, uI; varying vec2 vUv; varying vec3 vP, vN;
        vec3 pose(vec2 q){ float s = uI - 1., t = q.y, o = smoothstep(0., 1., clamp(uO * 1.4 - t * .4 * (1. - uO), 0., 1.));
          float x = s * 2.46 + q.x * 2.34 * mix(1., .55, o) + (s == 0. ? 1. : s) * o * 3.6 + sin(uT * .5 + uI * 2.) * .03 * t;
          float glisse = (1. - uD) * (uI == 1. ? -5.5 : 5.5);
          return vec3(x, 4.55 - t * 4.16 + glisse, sin(q.x * 9. + uI * 2.) * mix(.035, .2, o) * (.4 + t) + sin(uT * .8 + uI * 1.7 + t * 2.) * .10 * t * t); }
        void main(){ vec2 q = vec2(position.x, .5 - position.y); vec3 p = pose(q), a = pose(q + vec2(.02, 0.)), b = pose(q + vec2(0., .02)); vN = normalize(cross(b - p, a - p));
          vUv = vec2((position.x + .5 + uI) / 3., position.y + .5); vP = (modelMatrix * vec4(p, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
      frag: `uniform sampler2D uMap; uniform float uI; varying vec2 vUv; varying vec3 vP, vN; void main(){
        vec2 uv = vec2(clamp(vUv.x, uI / 3. + .004, (uI + 1.) / 3. - .004), vUv.y); vec3 a = texture2D(uMap, uv).rgb;
        vec3 N = normalize(vN); float l = .86 + .2 * clamp(dot(N, uSoleil) * .5 + .5, 0., 1.);
        vec2 b = vec2(fract(vUv.x * 3.), vUv.y); float bord = step(b.x, .03) + step(.97, b.x) + step(b.y, .017) + step(.983, b.y);
        a = mix(a * l * 1.06, vec3(.975, .93, .87) * l, min(1., bord)); gl_FragColor = vec4(brume(a, vP), 1.); }`,
    }));
    m.frustumCulled = false; G.add(m);
  }
  G.position.set(x0, 0, z); G.u = u; G.z = z; return G;
}

// ---------- ribbons of cloth carried by the wind ----------
export function ruban({ map, z, x, y, long = 26, large = 0.95, graine = 1, tuile = 1.7, uni = null, amp = 1 }) {
  const g = new PlaneGeometry(1, 1, 3, 150), u = { uMap: { value: map }, uB: { value: new Vector3(x, y, z) }, uLg: { value: new Vector3(long, large, graine) }, uTuile: { value: tuile }, uAmp: { value: amp }, uPart: { value: 1 }, uUni: { value: uni ? c(uni) : new Vector3() } };
  const m = new Mesh(g, matiere({
    uniforms: u,
    vert: `uniform vec3 uB, uLg; uniform float uAmp, uPart; varying vec2 vUv; varying vec3 vP, vN;
      vec3 axe(float s){ float g = uLg.z; return uB + vec3(sin(s * 5.2 - uT * .42 + g) * 1.7 + sin(s * 11. - uT * .7 + g * 3.) * .35, (cos(s * 4.3 - uT * .36 + g * 2.) * 1.05 + sin(s * 9. - uT * .6 + g) * .25) * uAmp, -s * uLg.x); }
      vec3 pose(vec2 q){ float s = q.y; vec3 a = axe(s), d = normalize(axe(s + .01) - a); float r = sin(s * 6.5 - uT * .38 + uLg.z * 1.7) * 1.25 + .35;
        vec3 l = normalize(cross(d, vec3(0., 1., 0.))), h = cross(l, d); return a + (l * cos(r) + h * sin(r)) * q.x * uLg.y; }
      void main(){ vec2 q = vec2(position.x, .5 - position.y); vec3 p = pose(q), a = pose(q + vec2(.05, 0.)), b = pose(q + vec2(0., .005)); vN = normalize(cross(b - p, a - p));
        vUv = vec2(q.x * uLg.y, q.y * uLg.x); vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    frag: `uniform sampler2D uMap; uniform float uTuile; uniform vec3 uUni; varying vec2 vUv; varying vec3 vP, vN; void main(){ vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N;
      vec3 a = ${uni ? 'uUni' : 'texture2D(uMap, vUv / uTuile).rgb'}; gl_FragColor = vec4(brume(etoffe(a, N, V, vUv * 46., .55), vP), 1.); }`,
  }));
  m.frustumCulled = false; m.z = z; m.long = long; return m;
}

// ---------- gold, wood, rattan ----------
const NORMALE = `varying vec3 vP, vN; varying vec2 vUv; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
export const or = () => matiere({ vert: NORMALE, frag: `varying vec3 vP, vN; varying vec2 vUv; void main(){ vec3 V = normalize(cameraPosition - vP), N = normalize(vN), R = reflect(-V, N);
  float e = smoothstep(-.35, .75, R.y + .25 * sin(R.x * 5. + R.z * 3.)); vec3 a = mix(vec3(.50, .27, .06), vec3(1., .80, .40), e); a += vec3(1., .95, .8) * pow(max(dot(R, uSoleil), 0.), 28.) * .9;
  gl_FragColor = vec4(brume(a, vP), 1.); }` });
export const bois = () => matiere({ vert: NORMALE, frag: `varying vec3 vP, vN; varying vec2 vUv; void main(){ vec3 V = normalize(cameraPosition - vP); float v = sin(vUv.x * 40. + sin(vUv.y * 22.) * 1.3) * .5 + .5;
  vec3 a = mix(vec3(.60, .39, .24), vec3(.74, .52, .34), v); gl_FragColor = vec4(brume(etoffe(a, normalize(vN), V, vUv, .25), vP), 1.); }` });
const rotin = () => matiere({ vert: NORMALE, frag: `varying vec3 vP, vN; varying vec2 vUv; void main(){ vec3 V = normalize(cameraPosition - vP), N = normalize(vN);
  float a = vUv.x * 62. + vUv.y * 1.0, k = fract(a), b = sin(k * 3.1416); float id = floor(a); vec3 col = mix(vec3(.72, .47, .28), vec3(.93, .75, .54), fract(sin(id * 12.9) * 437.5) * .7 + .3 * b);
  N = normalize(N + vec3(0., 1., 0.) * (k - .5) * .7); gl_FragColor = vec4(brume(etoffe(col * mix(.62, 1.04, b), N, V, vUv, .42), vP), 1.); }` });

export function arches(z0, n, pas) { // you walk through the rattan handles of her bags
  const G = new Group();
  for (let i = 0; i < n; i++) {
    const z = z0 - i * pas, A = new Group();
    for (const [r, dz, e] of [[3.25, 0, 0.135], [2.93, 0.16, 0.115], [3.02, -0.2, 0.115]]) { const t = new Mesh(new TorusGeometry(r, e, L ? 6 : 10, L ? 44 : 110, Math.PI), rotin()); t.position.z = dz; t.scale.y = 1.12; A.add(t); }
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const b = new Mesh(new TorusGeometry(0.3, 0.09, L ? 5 : 8, L ? 12 : 24), rotin()); b.rotation.x = Math.PI / 2; b.position.set(s * 3.06, 0.5 + k * 0.15, 0); b.scale.set(1, 1.25, 1); A.add(b); }
    A.position.set(px(z), -0.05, z); A.rotation.y = Math.atan(px(z + 0.5) - px(z - 0.5)); A.z = z; G.add(A);
  }
  return G;
}

// ---------- cut-outs: the photographed people, never deformed, with a true cast shadow ----------
export function silhouette({ map, ratio, h, x, y = 0, z, ombre = true, voile = 0 }) {
  const G = new Group(), w = h * ratio, g = new PlaneGeometry(w, h); g.translate(0, h / 2, 0);
  const u = { uMap: { value: map }, uA: { value: 1 }, uMono: { value: 0 } };
  const m = new Mesh(g, matiere({
    uniforms: u, vert: `varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    frag: `uniform sampler2D uMap; uniform float uA; varying vec2 vUv; varying vec3 vP; void main(){ vec4 t = texture2D(uMap, vUv); if (t.a * uA < .02) discard;
      vec3 k = mix(t.rgb, brume(t.rgb, vP), .8); gl_FragColor = vec4(k, t.a * uA); }`, transparent: true, depthWrite: false,
  }));
  m.renderOrder = 3; G.add(m);
  if (ombre) {
    const s = new PlaneGeometry(1, 1, 1, 1); s.translate(0, 0.5, 0);
    const o = new Mesh(s, matiere({
      uniforms: { ...u, uW: { value: new Vector2(w, h) } },
      vert: `uniform vec2 uW; varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vec3 p = vec3(position.x * uW.x * (1. + position.y * .25) + position.y * uW.y * .52, .02, -position.y * uW.y * .60); vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      frag: `uniform sampler2D uMap; uniform float uA; varying vec2 vUv; varying vec3 vP; void main(){ float a = 0.; float b = mix(2.2, 5.2, vUv.y);
        for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) a += texture2D(uMap, vUv + vec2(float(i), float(j)) * .012 * (1. + vUv.y * 2.), b).a; a /= 9.;
        float pied = exp(-pow(length((vUv - vec2(.5, .0)) * vec2(1.7, 7.)), 2.)) * .30;
        float l = length(vP - cameraPosition); gl_FragColor = vec4(.33, .20, .14, max(a * .34 * (1. - vUv.y * .75), pied) * uA * exp(-pow(l * uDens, 1.7)) * smoothstep(0., .1, vUv.x) * smoothstep(1., .9, vUv.x) * smoothstep(1., .85, vUv.y)); }`,
      transparent: true, depthWrite: false,
    }));
    o.renderOrder = 1; G.add(o);
  }
  G.position.set(x, y, z); G.u = u; G.plan = m; return G;
}

// A crown of gathered satin from which half-length portraits rise.
export function corolle(col, r = 1.1, h = 0.62) {
  const R = L ? 9 : 14, T = L ? 120 : 180, P = [], I = [];
  const f = (u, t) => { const a = t * Math.PI * 2, k = 1 + 0.10 * Math.sin(a * 13 + 5 * u) * u + 0.05 * Math.sin(a * 29) * u; const q = 0.34 + 0.72 * u; return [Math.cos(a) * r * q * k, h * (1 - Math.pow(Math.abs(u * 1.9 - 0.72), 2.0)) + 0.10 * Math.sin(a * 13 + 2) * (0.3 + u), Math.sin(a) * r * 0.62 * q * k]; };
  for (let i = 0; i <= R; i++) for (let j = 0; j <= T; j++) { P.push(...f(i / R, j / T)); if (i && j) { const a = (i - 1) * (T + 1) + j - 1; I.push(a, a + T + 1, a + 1, a + 1, a + T + 1, a + T + 2); } }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); g.computeVertexNormals();
  g.setAttribute('uv', new BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  const m = new Mesh(g, matiere({ uniforms: { uC: { value: c(col) } }, vert: NORMALE, frag: `uniform vec3 uC; varying vec3 vP, vN; varying vec2 vUv; void main(){ vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N;
    gl_FragColor = vec4(brume(etoffe(uC, N, V, vP.xy * 40., .85), vP), 1.); }` }));
  m.renderOrder = 4; return m;
}

// ---------- satin flowers ----------
export function geoFleur(R = 16, T = 132, plis = 11) {
  const P = [], N = [], K = [], I = [];
  const f = (r, a) => {
    const bord = 1 + 0.055 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * plis + 1.2), q = r * bord;
    const pli = Math.sin(a * plis + 2.4 * r) * 0.5 + Math.sin(a * plis * 2.03 + 1.7) * 0.22;
    return new Vector3(Math.cos(a) * q, 0.10 + 0.26 * r * r + pli * 0.15 * Math.pow(r, 0.8) * (1 - 0.25 * r), Math.sin(a) * q);
  };
  for (let i = 0; i <= R; i++) for (let j = 0; j <= T; j++) {
    const r = 0.03 + 0.97 * (i / R), a = (j / T) * Math.PI * 2, p = f(r, a), u = f(r + 0.01, a).sub(p), v = f(r, a + 0.01).sub(p), n = v.cross(u).normalize();
    P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); K.push(r); if (i && j) { const k = (i - 1) * (T + 1) + j - 1; I.push(k, k + 1, k + T + 1, k + 1, k + T + 2, k + T + 1); }
  }
  let b = P.length / 3; const s = new SphereGeometry(0.075, L ? 6 : 9, L ? 4 : 7), sp = s.attributes.position, sn = s.attributes.normal;
  for (let k = 0; k < 6; k++) {
    const a = k * 1.2566, ox = k < 5 ? Math.cos(a) * 0.1 : 0, oz = k < 5 ? Math.sin(a) * 0.1 : 0, oy = k < 5 ? 0.17 : 0.24;
    for (let i = 0; i < sp.count; i++) { P.push(sp.getX(i) + ox, sp.getY(i) + oy, sp.getZ(i) + oz); N.push(sn.getX(i), sn.getY(i), sn.getZ(i)); K.push(2); }
    for (const i of s.index.array) I.push(b + i); b += sp.count;
  }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(N), 3)); g.setAttribute('aR', new BufferAttribute(new Float32Array(K), 1)); g.setIndex(I); return g;
}
export const SATINS = ['#a4d61f', '#2347c5', '#f5f1ea', '#e0705f', '#c41f3f', '#1fa6a6', '#e9a62c', '#7d3fc0'];
export function fleurs(liste, geo) { // liste: {p, r:[x,y,z], s, c, vol}
  const g = new InstancedBufferGeometry(); g.index = geo.index; for (const k of ['position', 'normal', 'aR']) g.setAttribute(k, geo.attributes[k]);
  const n = liste.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 3), D = new Float32Array(n * 2), q = new Quaternion();
  liste.forEach((f, i) => { A.set([f.p.x, f.p.y, f.p.z, f.s], i * 4); q.setFromEuler(new Euler(...f.r)); B.set([q.x, q.y, q.z, q.w], i * 4); const k = c(f.c); C.set([k.x, k.y, k.z], i * 3); D.set([f.vol || 0, (i * 0.618) % 1], i * 2); });
  const attr = (a, s) => { const t = new InstancedBufferAttribute(a, s); t.setUsage(DynamicDrawUsage); return t; };
  g.setAttribute('aA', attr(A, 4)); g.setAttribute('aQ', attr(B, 4)); g.setAttribute('aC', attr(C, 3)); g.setAttribute('aD', attr(D, 2)); g.instanceCount = n;
  const u = { uOuv: { value: 1 } };
  const m = new Mesh(g, matiere({
    uniforms: u,
    vert: `attribute float aR; attribute vec4 aA, aQ; attribute vec3 aC; attribute vec2 aD; uniform float uOuv; varying vec3 vP, vN, vC; varying float vR;
      vec3 rot(vec4 q, vec3 v){ return v + 2. * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
      void main(){ float o = clamp(uOuv * 1.6 - aD.y * .6, 0., 1.); o = 1. - pow(1. - o, 3.); vec3 p = position;
        if (aR < 1.5) { p.xz *= mix(.16, 1., o); p.y = mix(p.y + aR * .95, p.y, o); } p.y += sin(uT * 1.3 + aD.y * 40. + position.x * 3.) * .025 * min(aR, 1.);
        float t = uT * (.16 + aD.y * .2) + aD.y * 20.; vec4 s = vec4(0., sin(t * .5 * aD.x), 0., cos(t * .5 * aD.x));
        vec3 w = rot(aQ, rot(s, p)) * aA.w * mix(.35, 1., o) + aA.xyz; w += aD.x * vec3(sin(uT * .31 + aD.y * 30.) * .5, sin(uT * .5 + aD.y * 17.) * .35, cos(uT * .27 + aD.y * 11.) * .4);
        vN = rot(aQ, rot(s, normal)); vC = aC; vR = aR; vP = (modelMatrix * vec4(w, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    frag: `varying vec3 vP, vN, vC; varying float vR; void main(){ vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N;
      vec3 a = vR > 1.5 ? vec3(.98, .84, .42) : vC * mix(.55, 1.04, smoothstep(0., .5, vR)); vec3 o = etoffe(a, N, V, vP.xy, vR > 1.5 ? 1. : .92);
      vec3 T = normalize(cross(N, vec3(.2, 1., .1))); float an = pow(max(0., 1. - abs(dot(T, normalize(uSoleil + V)))), 9.); o += (vR > 1.5 ? vec3(0.) : mix(vec3(1.), vC, .35)) * an * .20;
      gl_FragColor = vec4(brume(o, vP), 1.); }`,
  }));
  m.frustumCulled = false; m.u = u; m.listeA = g.attributes.aA; return m;
}

// ---------- embroidery hoops holding real photographs ----------
export function tambour({ map, x, y, z, r, cadre = [0.5, 0.5, 1, 1], ry = 0 }) {
  const G = new Group(), d = new Mesh(new CircleGeometry(r, 56), matiere({
    uniforms: { uMap: { value: map }, uK: { value: cadre } }, vert: NORMALE,
    frag: `uniform sampler2D uMap; uniform vec4 uK; varying vec3 vP, vN; varying vec2 vUv; void main(){ vec3 a = texture2D(uMap, uK.xy + (vUv - .5) * uK.zw).rgb; float d = length(vUv - .5); a *= mix(1., .82, smoothstep(.44, .5, d)); gl_FragColor = vec4(brume(a, vP), 1.); }`,
  }));
  const b = new Mesh(new TorusGeometry(r * 1.02, r * 0.045, L ? 6 : 10, L ? 48 : 80), bois()), e = new Mesh(new TorusGeometry(r * 1.09, r * 0.03, L ? 6 : 10, L ? 48 : 80), bois());
  const v = new Mesh(new CylinderGeometry(r * 0.03, r * 0.03, r * 0.2, 10), or()); v.rotation.z = Math.PI / 2; v.position.set(0, r * 1.15, 0);
  const s = new Mesh(new CylinderGeometry(0.008, 0.008, 9, 5), or()); s.position.set(0, r * 1.15 + 4.5, 0);
  G.add(d, b, e, v, s); G.position.set(x, y, z); G.rotation.y = ry; G.ry = ry; return G;
}

// ---------- the portrait of the creator, assembled from strips ----------
export function portrait({ map, x, y, z, l, h, n = 9 }) {
  const G = new Group(), u = { uMap: { value: map }, uA: { value: 0 } };
  const base = new PlaneGeometry(1, 1, 6, 24), g = new InstancedBufferGeometry(); g.index = base.index; g.setAttribute('position', base.attributes.position);
  g.setAttribute('aI', new InstancedBufferAttribute(new Float32Array(Array.from({ length: n }, (_, i) => i)), 1)); g.instanceCount = n;
  const m = new Mesh(g, matiere({
    uniforms: { ...u, uW: { value: new Vector3(l, h, n) } },
    vert: `attribute float aI; uniform vec3 uW; uniform float uA; varying vec2 vUv; varying vec3 vP, vN; varying float vA;
      vec3 pose(vec2 q){ float d = abs(aI - (uW.z - 1.) * .5) / uW.z, a = clamp(uA * 1.9 - d * 1.8, 0., 1.); a = 1. - pow(1. - a, 3.); vA = a; float b = 1. - a, s = mod(aI, 2.) * 2. - 1., w = uW.x / uW.z;
        float x = (aI + .5) * w - uW.x * .5, r = b * s * 1.5; vec3 p = vec3(q.x * w * cos(r), q.y * uW.y, q.x * w * sin(r));
        p += vec3(x * (1. + b * .9), s * b * 3.6, b * (1.2 + sin(aI * 5.) * 1.4)); p.z += sin(q.y * 5. + uT * .9 + aI) * .06 * b; return p; }
      void main(){ vec2 q = position.xy; vec3 p = pose(q), e = pose(q + vec2(.05, 0.)), f = pose(q + vec2(0., .05)); vN = normalize(cross(e - p, f - p)); vUv = vec2((aI + position.x + .5) / uW.z, position.y + .5);
        vP = (modelMatrix * vec4(p, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`,
    frag: `uniform sampler2D uMap; uniform vec3 uW; varying vec2 vUv; varying vec3 vP, vN; varying float vA; void main(){ vec2 b = vec2(.035, .035 * uW.x / uW.y); vec2 q = (vUv - b) / (1. - 2. * b); vec3 a = texture2D(uMap, clamp(q, 0., 1.)).rgb;
      float in_ = step(0., q.x) * step(q.x, 1.) * step(0., q.y) * step(q.y, 1.); a = mix(vec3(.985, .95, .90), a, in_);
      vec2 m = vUv * uW.xy, e = min(m, uW.xy - m); float bd = min(e.x, e.y), al = e.x < e.y ? m.y : m.x; float pt = (1. - smoothstep(.010, .016, abs(bd - .055))) * step(fract(al / .13), .62); a = mix(a, vec3(.80, .50, .13), pt);
      vec3 N = normalize(vN); float l = mix(clamp(.72 + .4 * dot(N, uSoleil), .5, 1.1), 1., vA); if (!gl_FrontFacing) a = vec3(.93, .86, .78); gl_FragColor = vec4(brume(a * l, vP), 1.); }`,
  }));
  m.frustumCulled = false; G.add(m); G.position.set(x, y, z); G.u = u; return G;
}

// ---------- spools, buttons, measuring tape ----------
export function bobine(col, s) {
  const G = new Group(), m = bois(), f = new Mesh(new CylinderGeometry(0.40, 0.40, 1.05, 40), matiere({ uniforms: { uC: { value: c(col) } }, vert: NORMALE, frag: `uniform vec3 uC; varying vec3 vP, vN; varying vec2 vUv; void main(){ vec3 V = normalize(cameraPosition - vP), N = normalize(vN); float k = sin(vUv.y * 170. + sin(vUv.x * 6.283) * 2.); N = normalize(N + vec3(0., k * .34, 0.)); gl_FragColor = vec4(brume(etoffe(uC * (.9 + .1 * k), N, V, vUv, .7), vP), 1.); }` }));
  G.add(f); for (const y of [-0.6, 0.6]) { const d = new Mesh(new CylinderGeometry(0.56, 0.56, 0.14, 40), m); d.position.y = y; G.add(d); } G.scale.setScalar(s); return G;
}
export function bouton(col, s) {
  const o = new Shape(); o.absarc(0, 0, 0.5, 0, Math.PI * 2); for (const [x, y] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) { const t = new Path(); t.absarc(x, y, 0.06, 0, Math.PI * 2); o.holes.push(t); }
  const g = new ExtrudeGeometry(o, { depth: 0.06, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: L ? 2 : 4, curveSegments: L ? 12 : 28 });
  const m = new Mesh(g, matiere({ uniforms: { uC: { value: c(col) } }, vert: NORMALE, frag: `uniform vec3 uC; varying vec3 vP, vN; varying vec2 vUv; void main(){ vec3 V = normalize(cameraPosition - vP); float d = length(vUv); gl_FragColor = vec4(brume(etoffe(uC * (d > .36 && d < .39 ? .8 : 1.), normalize(vN), V, vUv, 1.), vP), 1.); }` })); m.scale.setScalar(s); return m;
}
export function texMetre() {
  const k = document.createElement('canvas'); k.width = 1024; k.height = 128; const x = k.getContext('2d'); x.fillStyle = '#f3c33a'; x.fillRect(0, 0, 1024, 128); x.fillStyle = '#2b2147'; x.font = '600 58px Ojuju, sans-serif'; x.textAlign = 'center';
  for (let i = 0; i < 80; i++) x.fillRect(i * 12.8, 0, 2.4, i % 10 === 0 ? 50 : i % 5 === 0 ? 38 : 24); for (let i = 0; i < 8; i++) x.fillText(String(i + 1), i * 128 + 64, 106);
  const t = new CanvasTexture(k); t.wrapS = t.wrapT = RepeatWrapping; t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; t.anisotropy = 4; return t;
}

// ---------- giant letters dressed in her fabrics ----------
export function lettres(data, tissus, H) {
  const G = new Group(), k = H / data.cap, noms = [...'GRÂCE'], larg = noms.reduce((s, l) => s + data[l].l * k, 0) + 0.02 * k * 4; let x = -larg / 2;
  noms.forEach((l, i) => {
    const formes = [], trous = []; let cur = null;
    const paths = []; for (const [op, a] of data[l].c) { if (op === 'm') { cur = new Path(); cur.moveTo(a[0] * k, a[1] * k); paths.push(cur); } else if (op === 'l') cur.lineTo(a[0] * k, a[1] * k); else if (op === 'q') cur.quadraticCurveTo(...a.map((v) => v * k)); }
    const aire = (p) => { const q = p.getPoints(8); let s = 0; for (let j = 0; j < q.length; j++) { const b = q[(j + 1) % q.length]; s += q[j].x * b.y - b.x * q[j].y; } return s; };
    const signe = Math.sign(paths.map(aire).reduce((m, v) => (Math.abs(v) > Math.abs(m) ? v : m), 0));
    for (const p of paths) (Math.sign(aire(p)) === signe ? formes : trous).push(p);
    const S = formes.map((p) => { const s = new Shape(p.getPoints(10)); return s; }), dans = (pt, poly) => { let r = false; for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) if (poly[a].y > pt.y !== poly[b].y > pt.y && pt.x < ((poly[b].x - poly[a].x) * (pt.y - poly[a].y)) / (poly[b].y - poly[a].y) + poly[a].x) r = !r; return r; };
    for (const t of trous) { const q = t.getPoints(10); (S.find((s) => dans(q[0], s.getPoints())) || S[0]).holes.push(new Path(q)); }
    const g = new ExtrudeGeometry(S, { depth: H * 0.15, bevelEnabled: true, bevelSize: H * 0.008, bevelThickness: H * 0.01, bevelSegments: 2, curveSegments: 6 });
    const m = new Mesh(g, matiere({
      uniforms: { uMap: { value: tissus[i] }, uK: { value: 0 }, uH: { value: H } },
      vert: `uniform float uK, uH; varying vec3 vP, vN, vL; void main(){ vec3 p = position; float t = clamp(uK * 1.5 - ${(i * 0.1).toFixed(2)}, 0., 1.); t = 1. - pow(1. - t, 3.) * (1. + 1.4 * t); p.y = p.y * t; vL = position; vN = normal; vec4 w = modelMatrix * vec4(p, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      frag: `uniform sampler2D uMap; uniform float uH; varying vec3 vP, vN, vL; void main(){ vec3 V = normalize(cameraPosition - vP), N = normalize(vN); vec2 uv = abs(N.z) > .5 ? vL.xy : abs(N.x) > abs(N.y) ? vL.zy : vL.xz; vec3 a = texture2D(uMap, uv / (uH * .74)).rgb;
        if (abs(N.z) < .5) a *= .74; vec3 o = etoffe(a, N, V, uv * 40., .1); o *= mix(.80, 1., smoothstep(0., uH * .3, vL.y)); gl_FragColor = vec4(brume(o, vP), 1.); }`,
    }));
    m.position.x = x; x += (data[l].l + 0.02) * k; G.add(m);
  });
  G.monter = (v) => G.children.forEach((m) => { if (m.material.uniforms.uK) m.material.uniforms.uK.value = v; }); G.larg = larg; return G;
}

// ---------- the needle and its thread, the guide of the whole journey ----------
export function aiguille() {
  const G = new Group(), p = []; const L = 0.95;
  for (let i = 0; i <= 30; i++) { const t = i / 30; p.push(new Vector2(0.0014 + 0.0165 * Math.pow(Math.sin(Math.min(1, t * 1.25) * Math.PI * 0.5), 0.8) * (t > 0.96 ? (1 - t) / 0.04 : 1), t * L)); }
  const g = new LatheGeometry(p, 14); const m = new Mesh(g, or()); m.rotation.x = -Math.PI / 2; m.rotation.z = 0; const chas = new Mesh(new TorusGeometry(0.021, 0.0065, 8, 22), or()); chas.scale.set(0.8, 1, 2.4); chas.rotation.y = Math.PI / 2; chas.scale.set(2.6, 0.9, 1); chas.position.z = -L + 0.02;
  G.add(m, chas); G.L = L; return G;
}
export function filDuVoyage(z0, z1, bas) {
  // The thread flies low, so it never crosses a face or a line of text; on the runway it follows the hem.
  const cle = [[9, 0], [3, -0.35], [0, -0.75], [-7, 0.6], [-14, -0.5], [-21, 0.75], [-30, -0.6], [-38, 0.45], [-46, -0.75], [-56, 0.6], [-67, -0.5], [-77, 0.6], [-90, -0.6], [-124, 0.5], [-134, -0.5], [-146, 0.2], [-161, -0.55], [-176, 0.3], [-210, 0]];
  const ecart = (z) => { let i = 0; while (i < cle.length - 2 && z < cle[i + 1][0]) i++; const [a, u] = cle[i], [b, v] = cle[i + 1], t = Math.min(1, Math.max(0, (z - a) / (b - a))); return u + (v - u) * t * t * (3 - 2 * t); };
  const pts = []; for (let z = z0; z >= z1; z -= 0.55) { const b = bas(z), x = ecart(z) + 0.10 * Math.sin(z * 0.9), y = 0.62 + 0.24 * Math.sin(z * 0.27 + 1.3) + 0.08 * Math.sin(z * 0.61); pts.push(new Vector3(px(z) + x * (1 - b) - 1.75 * b, y * (1 - b) + 0.12 * b, z)); }
  const courbe = new CatmullRomCurve3(pts), n = pts.length * (L ? 2 : 3); courbe.arcLengthDivisions = 1600; const g = new TubeGeometry(courbe, n, 0.0072, 5);
  const N = 700, zs = Array.from({ length: N + 1 }, (_, i) => courbe.getPointAt(i / N).z); // arc length for a given depth
  const tz = (z) => { let a = 0, b = N; while (b - a > 1) { const m = (a + b) >> 1; if (zs[m] > z) a = m; else b = m; } return Math.min(1, Math.max(0, (a + (zs[a] - z) / (zs[a] - zs[b] || 1)) / N)); };
  const u = { uFin: { value: 0 } };
  const m = new Mesh(g, matiere({ uniforms: u, vert: NORMALE, frag: `uniform float uFin; varying vec3 vP, vN; varying vec2 vUv; void main(){ if (vUv.x > uFin) discard; vec3 V = normalize(cameraPosition - vP), N = normalize(vN); float k = sin(vUv.x * 26000. + vUv.y * 6.283);
    vec3 a = mix(vec3(.72, .40, .07), vec3(1., .78, .34), .5 + .5 * N.y + .12 * k); gl_FragColor = vec4(brume(a, vP), 1.); }` }));
  m.frustumCulled = false; return { m, courbe, u, tz };
}
