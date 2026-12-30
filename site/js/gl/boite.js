// A gift wrapped in the maison's own cloth: four walls hinged at the base, a lid, a satin ribbon and its bow.
import { BufferGeometry, BufferAttribute, Mesh, Group, BoxGeometry, PlaneGeometry, Vector3 } from 'three';
import { matiere, c } from './matiere.js';

const POSE = `varying vec3 vP, vN, vL, vM; void main(){ vL = position; vM = normal; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
// One cloth outside, gold satin inside; the light comes out as the box opens.
function paroi(map, u) {
  return matiere({
    uniforms: { ...u, uMap: { value: map } }, vert: POSE,
    frag: `uniform sampler2D uMap; uniform float uLueur, uDedans; varying vec3 vP, vN, vL, vM; void main(){ vec3 V = normalize(cameraPosition - vP), N = normalize(vN);
      vec2 uv = abs(vM.z) > .5 ? vL.xy : abs(vM.y) > .5 ? vL.xz : vL.zy; vec3 a = texture2D(uMap, uv / 1.05).rgb; float satin = .15;
      if (vM.z < -.5 && uDedans > .5) { a = vec3(.80, .555, .27); satin = .9; N = normalize(N + vec3(sin(uv.x * 9. + sin(uv.y * 5.)) * .22, sin(uv.y * 7.) * .16, 0.)); }
      vec3 o = etoffe(a, N, V, uv * 46., satin); if (vM.z < -.5 && uDedans > .5) o += vec3(1., .74, .36) * uLueur * .17;
      float sol = smoothstep(0., .16, vP.y); o *= mix(.66, 1., sol); gl_FragColor = vec4(brume(o, vP), 1.); }`,
  });
}
// Satin ribbon swept along a parametric curve. k: 0 tied, 1 undone.
function bande(f, { n = 90, l = 0.2, col, u }) {
  const m = 5, P = new Float32Array((n + 1) * (m + 1) * 3), I = []; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; I.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); }
  const g = new BufferGeometry(), pa = new BufferAttribute(P, 3); g.setAttribute('position', pa); g.setIndex(I);
  const M = new Mesh(g, matiere({ uniforms: { uC: { value: c(col) }, uA: u }, vert: `varying vec3 vP, vN; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`,
    frag: `uniform vec3 uC; varying vec3 vP, vN; void main(){ vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N; vec3 o = etoffe(uC, N, V, vP.xy * 40., .95); gl_FragColor = vec4(brume(o, vP), 1.); }` }));
  M.frustumCulled = false; const p = new Vector3(), q = new Vector3(), w = new Vector3();
  M.poser = (k, t) => { for (let i = 0; i <= n; i++) { f(i / n, k, t, p, w); for (let j = 0; j <= m; j++) { q.copy(p).addScaledVector(w, (j / m - 0.5) * l); P.set([q.x, q.y, q.z], (i * (m + 1) + j) * 3); } } pa.needsUpdate = true; g.computeVertexNormals(); }; M.poser(0, 0); return M;
}
const mix = (a, b, t) => a + (b - a) * t, lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function boite(tis, S = 1.3) {
  const G = new Group(), h = S * 0.82, e = 0.035, lum = { uLueur: { value: 0 }, uDedans: { value: 1 } }, murs = [];
  const fond = new Mesh(new BoxGeometry(S, 0.03, S), paroi(tis.lettres, { ...lum, uDedans: { value: 0 } })); fond.position.y = 0.015; G.add(fond);
  [['lettres', 0], ['vigne', Math.PI / 2], ['ikat', Math.PI], ['triangles', -Math.PI / 2]].forEach(([n, r]) => {
    const pivot = new Group(), bord = new Group(), m = new Mesh(new BoxGeometry(S, h, e), paroi(tis[n], lum)); m.position.set(0, h / 2, -e / 2); bord.position.z = S / 2; bord.add(m); pivot.rotation.y = r; pivot.add(bord); G.add(pivot); murs.push(bord);
  });
  const cv = new Group(), L = S * 1.055, dessus = new Mesh(new BoxGeometry(L, L, 0.05), paroi(tis.broderie, lum)); dessus.rotation.x = -Math.PI / 2; cv.add(dessus);
  for (let i = 0; i < 4; i++) { const p = new Group(), j = new Mesh(new BoxGeometry(L, 0.24, 0.03), paroi(tis.broderie, { ...lum, uDedans: { value: 0 } })); j.position.set(0, -0.1, L / 2 - 0.015); p.rotation.y = (i * Math.PI) / 2; p.add(j); cv.add(p); }
  cv.position.y = h + 0.03; G.add(cv);

  // ribbon around the box: four falls that slip away, then the bow
  const col = '#d2412a', R = [], y0 = h + 0.065, bordX = L / 2 + 0.012, uA = { value: 1 };
  for (let i = 0; i < 4; i++) {
    const r = new Group(); r.rotation.y = (i * Math.PI) / 2;
    const b = bande((s, k, t, p, w) => { // from the knot, over the edge, down to the ground
      const lg = bordX + h + 0.1, d = s * lg, a = d < bordX; p.set(0, a ? y0 : y0 - (d - bordX), a ? d : bordX);
      const z = lisse(0, 1, k * 1.7 - s * 0.7); p.y = mix(p.y, 0.05 + 0.10 * Math.abs(Math.sin(s * 9 + i)), z); p.z = mix(p.z, 0.75 + s * 1.7 + 0.12 * Math.sin(s * 8 + i), z); p.x += z * (0.7 * Math.sin(s * 4.2 + i * 2) + (i % 2 ? 0.6 : -0.5));
      w.set(1, 0, 0).applyAxisAngle(new Vector3(0, 0, 1), z * Math.sin(s * 7 + i) * 0.7);
    }, { l: 0.2, col, u: uA }); r.add(b); G.add(r); R.push(b);
  }
  const noeud = new Group(); noeud.position.y = y0; G.add(noeud);
  const boucles = [[0, 1, 0.62], [Math.PI, 1, 0.62], [0.95, 0.74, 0.46], [Math.PI + 0.95, 0.74, 0.46], [-0.85, 0.74, 0.46], [Math.PI - 0.85, 0.74, 0.46]].map(([r, t, haut], i) => {
    const q = new Group(); q.rotation.y = r; const b = bande((s, k, T, p, w) => { // teardrop loop, flattening as it is pulled
      const a = s * Math.PI * 2, f = 1 - lisse(0, 0.95, k), x = Math.sin(a / 2) ** 1.25 * t * 0.80 * f, ou = Math.sin(a) * 0.27 * t * f;
      p.set(x + 0.02, 0.05 + x * haut * 0.85 + ou * 0.95 + 0.015 * Math.sin(T * 1.6 + i + s * 6) * f, 0.05 * Math.sin(a * 1.5 + i) * f); w.set(-0.12 * Math.cos(a), 0.10 * Math.sin(a * 2), 1).normalize().multiplyScalar(mix(0.42, 1.25, Math.sin(a / 2)) * (0.3 + 0.7 * f));
    }, { n: 60, l: 0.24, col: i > 1 ? '#c43520' : col, u: uA }); q.add(b); noeud.add(q); return b;
  });
  const pans = [[0.62, 1], [-0.5, -1]].map(([r, sg], i) => { const q = new Group(); q.rotation.y = r; const b = bande((s, k, T, p, w) => { // two tails: the front one is what you pull
    const lg = mix(1.0, i ? 1.25 : 2.0, k), d = s * lg, bout = 0.52; p.set(sg * 0.25 * Math.sin(s * 3) * (1 - k * 0.5), 0.04 - lisse(0.42, 1, s) * (0.42 + 0.55 * k) + 0.05 * Math.sin(s * 8 + T * 1.3) * (0.4 + k), sg * Math.min(d, bout + (d - bout) * 0.55)); w.set(1, 0.18 * Math.sin(s * 6 + i), 0).normalize();
  }, { n: 40, l: 0.22, col, u: uA }); q.add(b); noeud.add(q); return b; });
  const coeur = bande((s, k, T, p, w) => { const a = s * Math.PI * 2, f = 1 - lisse(0.35, 1, k); p.set(Math.cos(a) * 0.105 * f, 0.075 + Math.sin(a) * 0.075 * f, 0); w.set(0, 0, 1); }, { n: 26, l: 0.17, col: '#e25a3c', u: uA }); noeud.add(coeur);
  const ombre = new Mesh(new PlaneGeometry(S * 4.2, S * 3.4), matiere({ uniforms: { uK: { value: 1 } }, vert: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`, frag: `uniform float uK; varying vec2 vUv; void main(){ vec2 p = (vUv - .5) * vec2(4.2, 3.4); vec2 q = max(abs(p - vec2(.22, .14)) - vec2(.47), 0.); float d = length(q); vec2 k = max(abs(p) - .48, 0.); gl_FragColor = vec4(.33, .20, .14, (exp(-d * 4.4) * .30 + exp(-length(k) * 22.) * .34) * uK); }`, transparent: true, depthWrite: false }));
  ombre.rotation.x = -Math.PI / 2; ombre.position.y = 0.012; ombre.renderOrder = 1; G.add(ombre);

  const rebond = (x) => (x < 0.55 ? (x / 0.55) ** 2 : 1 - 0.09 * Math.sin(((x - 0.55) / 0.45) * Math.PI) ** 2 * (1.3 - x));
  G.dimensions = { S, h };
  // denoue: 0..1 the bow, ouvre: seconds since it gave way
  G.maj = (t, denoue, ouvre) => {
    for (const b of boucles) b.poser(denoue, t); for (const b of pans) b.poser(denoue, t); coeur.poser(denoue, t);
    noeud.visible = ouvre < 1.5; if (ouvre > 0) { const k = lisse(0, 1.5, ouvre); noeud.position.y = y0 + 0.5 * Math.sin(k * 2.6); noeud.scale.setScalar(1 - k * 0.96); noeud.rotation.y = k * 2.4; }
    const gl = lisse(0.15, 1.5, ouvre); for (const b of R) b.poser(gl, t);
    const m = lisse(0.9, 3.1, ouvre); cv.position.set(m * 1.1 * S, h + 0.03 + Math.sin(m * Math.PI * 0.62) * 1.75, -m * 2.5 * S); cv.rotation.set(-m * 2.1, m * 0.9, m * 0.7); if (ouvre > 0 && ouvre < 1) cv.position.x += Math.sin(ouvre * 46) * 0.008 * ouvre; const chute = lisse(3, 4.6, ouvre); cv.position.set(mix(cv.position.x, 2.75, chute), mix(cv.position.y, 0.30, chute), mix(cv.position.z, 1.35, chute)); cv.rotation.set(mix(cv.rotation.x, -2.86, chute), mix(cv.rotation.y, 0.5, chute), mix(cv.rotation.z, 0.1, chute));
    murs.forEach((p, i) => { p.rotation.x = rebond(Math.min(1, Math.max(0, (ouvre - 1.65 - [0, 0.16, 0.34, 0.24][i]) / 1.25))) * 1.545; }); lum.uLueur.value = lisse(1, 2.4, ouvre) * (1 - 0.65 * lisse(4, 8, ouvre));
  };
  return G;
}
