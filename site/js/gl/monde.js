import { Scene, PerspectiveCamera, WebGLRenderer, Texture, VideoTexture, RepeatWrapping, LinearMipmapLinearFilter, NoColorSpace, Vector3, Raycaster, Plane, Vector2, LinearSRGBColorSpace } from 'three';
import { U, px, relief, ss } from './matiere.js';
import * as O from './objets.js';
import LETTRES from '../../data/lettres.json';

export const Z = { seuil: 0, royal: -21, sacs: -46, fleurs: -68, defile: -93, creatrice: -146, nouveautes: -176 };
// Up to three new pieces share one view. Beyond that they stand in rows along the road, and the camera goes from row to row.
export const PAS_RANG = 6;
export const rangs = (n, haut) => { if (n <= 3) return n ? [n] : []; const r = Math.ceil(n / (haut ? 2 : 3)); return Array.from({ length: r }, (_, i) => Math.floor(n / r) + (i < n % r ? 1 : 0)); };
const T = '/m/tissus/', C = '/m/coupe/', F = '/m/photo/';
const mix = (a, b, t) => a + (b - a) * t;

export function creerMonde(canvas, { leger, petit, economie, haut, nouveautes = [] }) {
  let r; try { r = new WebGLRenderer({ canvas, antialias: !leger, powerPreference: 'high-performance', stencil: false }); } catch { r = new WebGLRenderer({ canvas, antialias: false, stencil: false }); } // a busy graphics card may refuse the first request
  r.outputColorSpace = LinearSRGBColorSpace; r.setClearColor(0xe3cdb9, 1);
  const scene = new Scene(), cam = new PerspectiveCamera(42, 1, 0.05, 260); O.alleger(leger);
  // Pictures arrive a few at a time, in the order of the road; until then a plain sand (or nothing, for a cut-out) stands in.
  const reduit = (u) => (petit ? u.replace(/^\/m\/(tissus|coupe|photo|film)\//, '/m/t/$1/') : u), file = [], aPoser = [], finis = new Map(); let enVol = 0, lance = false;
  const vide = (coul) => { const k = document.createElement('canvas'); k.width = k.height = 1; if (coul) { const x = k.getContext('2d'); x.fillStyle = '#e4d0bb'; x.fillRect(0, 0, 1, 1); } return k; }, SABLE = vide(true), RIEN = vide(false);
  const chercher = (url, essai = 0) => new Promise((ok, non) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = () => (essai < 2 ? setTimeout(() => chercher(url, essai + 1).then(ok, non), 1500 * (essai + 1)) : non()); i.src = url; });
  const suite = () => { while (lance && enVol < (petit ? 3 : 6) && file.length) { const f = file.shift(); enVol++; chercher(f.url).then((i) => { f.t.dispose(); f.t.image = i; f.t.needsUpdate = true; aPoser.push(f.t); f.fait?.(); }, () => {}).then(() => { enVol--; f.fin(); suite(); }); } };
  const tex = (url, rep, fait) => {
    const t = new Texture(url.includes('/coupe') ? RIEN : SABLE); t.colorSpace = NoColorSpace; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = petit ? 2 : leger ? 4 : 8; t.needsUpdate = true;
    if (rep) t.wrapS = t.wrapT = RepeatWrapping; finis.set(url, new Promise((fin) => file.push({ url: reduit(url), t, fait, fin }))); suite(); return t;
  };
  const tis = Object.fromEntries(['ikat', 'vigne', 'bogolan', 'lettres', 'feuillage', 'broderie', 'terre', 'triangles'].map((n) => [n, tex(T + n + '.webp', true)]));

  const R = rangs(nouveautes.length, haut), plus = Math.max(0, R.length - 1) * PAS_RANG;
  scene.add(O.voute(), O.terre(leger, plus && plus + 20));

  // --- cloths on the line ---
  const G = [
    O.rideau({ map: tis.lettres, z: 8.6, x0: px(8.6), n: 15, H: haut ? 8.2 : 5.4, Y: haut ? 7.6 : 5.9, tuile: 2.35, pli: 1.1, segs: [24, 26] }),
    O.rideau({ map: tis.broderie, z: -13.2, n: 19, tuile: 1.88, L: 0.94 }),
    O.rideau({ map: tis.vigne, z: -34, n: 19, tuile: 2.3 }),
    O.rideau({ map: tis.feuillage, z: -59, n: 19, tuile: 2.4 }),
    O.rideau({ map: tis.lettres, z: -83, n: 19, tuile: 2.3 }),
    O.rideau({ map: tis.triangles, z: -134, n: 19, tuile: 2.1 }),
  ];
  G.forEach((g, i) => { g.u.uD.value = i ? 0 : 1; scene.add(g); });

  // --- threshold: giant letters, first silhouette ---
  const grand = O.lettres(LETTRES, [tis.triangles, tis.vigne, tis.ikat, tis.terre, tis.lettres], haut ? 1.26 : 2.9);
  grand.position.set(px(haut ? -8.4 : -7) - (haut ? 0 : 0.12), haut ? 3.7 : -0.05, haut ? -8.4 : -7.6); scene.add(grand);
  const S = {};
  const sil = (nom, ratio, o) => { const s = O.silhouette({ map: tex(C + nom + '.webp'), ratio, ...o }); s.nom = nom; scene.add(s); return s; };
  S.seuil = sil('vert-or', 498 / 1119, { h: 2.12, x: px(0) + (haut ? 0.12 : 1.18), z: 0 });

  // --- royal blue: a man rising from a crown of satin ---
  S.royal = sil('bleu-royal', 770 / 1500, { h: 1.98, x: px(Z.royal) + (haut ? 0 : -1.12), y: 0.10, z: Z.royal, ombre: false });
  const cor = O.corolle('#e2a93a', 1.02, 0.52); cor.position.set(S.royal.position.x, 0.02, Z.royal + 0.06); scene.add(cor);
  for (const [dx, dz, m] of haut ? [[-3.0, -4.5, 'terre'], [3.4, -6.5, 'ikat']] : [[-3.9, -3.6, 'terre'], [8.4, -8.5, 'ikat']])
    { const b = O.rideau({ map: tis[m], z: Z.royal + dz, dx, n: 3, H: 5.2, Y: 5.4, L: 0.95, tuile: 1.9, marge: 0.12 }); scene.add(b); }

  // --- bags: rattan tunnel, monumental bags ---
  const arc = O.arches(-37.2, 5, 1.5); scene.add(arc);
  S.vigne = sil('sac-vigne', 1069 / 1400, haut ? { h: 2.75, x: px(Z.sacs) + 0.1, z: Z.sacs - 1 } : { h: 3.25, x: px(Z.sacs) + 1.55, z: Z.sacs - 0.6 });
  S.bogolan = sil('sac-bogolan', 762 / 1083, haut ? { h: 2.3, x: px(Z.sacs) - 1.9, z: Z.sacs - 5 } : { h: 2.7, x: px(Z.sacs) + 6.2, z: Z.sacs - 4.6 });

  // --- field of satin flowers ---
  let g = 11; const h = () => ((g = (g * 16807) % 2147483647) / 2147483647), champ = [], vol = [];
  for (let i = 0; i < (leger ? 70 : 210); i++) {
    const z = Z.fleurs + 5.5 - h() * 21, cote = h() < 0.5 ? -1 : 1, x = px(z) + cote * (2.7 + Math.pow(h(), 1.6) * 15), s = 0.20 + h() * 0.38;
    champ.push({ p: new Vector3(x, relief(x, z) + 0.05 + h() * 0.22, z), r: [0.35 + h() * 0.6, h() * 6, h() * 0.5 - 0.25], s, c: O.SATINS[Math.floor(h() * 8)] });
  }
  for (let i = 0; i < (leger ? 16 : 34); i++) { const z = Z.fleurs + 6.5 - h() * 19, x = px(z) + (h() - 0.5) * 9.5; vol.push({ p: new Vector3(x, 0.7 + h() * 3.6, z), r: [h() * 6, h() * 6, h() * 6], s: 0.10 + h() * 0.21, c: O.SATINS[Math.floor(h() * 8)], vol: 0.7 + h() }); }
  const fl = O.fleurs(champ, leger ? O.geoFleur(4, 44) : O.geoFleur(7, 66)), fv = O.fleurs(vol, O.geoFleur(leger ? 6 : 12, leger ? 55 : 110)); scene.add(fl, fv);
  const tb = haut
    ? [['g28', -0.2, 1.65, -3.2, 0.82, [0.33, 0.50, 0.62, 0.35]], ['g27', 1.2, 2.35, -4.6, 0.62, [0.47, 0.62, 0.66, 0.37]], ['g25', -1.5, 2.45, -5.2, 0.60, [0.55, 0.42, 0.85, 0.64]]]
    : [['g28', 1.45, 1.72, -1.4, 0.98, [0.33, 0.50, 0.62, 0.35]], ['g27', 3.35, 2.35, -2.6, 0.78, [0.47, 0.62, 0.66, 0.37]], ['g25', 3.0, 0.92, -0.9, 0.52, [0.55, 0.42, 0.85, 0.64]], ['g26', 5.4, 2.0, -3.8, 0.8, [0.5, 0.5, 0.92, 0.6]]];
  const hoops = tb.map(([n, dx, y, dz, rr, k]) => { const t = O.tambour({ map: tex(F + n + '.webp'), x: px(Z.fleurs + dz) + dx, y, z: Z.fleurs + dz, r: rr, cadre: { x: k[0], y: k[1], z: k[2], w: k[3], isVector4: true }, ry: dx > 0 ? -0.18 : 0.2 }); scene.add(t); return t; });

  // --- the runway ---
  const video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'none', crossOrigin: 'anonymous' }); video.setAttribute('playsinline', '');
  const vt = new VideoTexture(video); vt.colorSpace = NoColorSpace; vt.generateMipmaps = false;
  const affiche = tex('/m/film/defile-2.webp');
  const zE = Z.defile - 17.5, ec = O.ecran({ map: affiche, z: zE }); scene.add(ec); video.addEventListener('playing', () => { ec.u.uMap.value = vt; for (const m of ec.children) m.material.uniforms.uMap.value = vt; }, { once: true });
  const liste = [['epaule', 579 / 1700, 2.1], ['feuillage', 446 / 1700, 2.2], ['ivoire', 364 / 958, 2.08], ['terre-nuit', 527 / 1700, 2.2], ['noir-or', 618 / 1059, 2.16], ['cuivree', 557 / 1192, 2.08], ['complices', 651 / 934, 2.0], ['vert-graphique', 365 / 1036, 2.05]];
  const defile = liste.map(([n, k, H], i) => { const s = sil(n, k, { h: H, x: px(zE), z: zE - 1 }); s.i = i; s.visible = false; return s; });

  // --- the workshop ---
  const zc = Z.creatrice, po = O.portrait({ map: tex(F + 'creatrice.webp'), x: px(zc) + (haut ? 0 : 1.05), y: haut ? 2.12 : 1.86, z: zc, l: haut ? 2.35 : 3.75, h: haut ? 1.99 : 3.17 }); scene.add(po);
  const objets = [];
  for (const [col, s, dx, y, dz, rx, rz] of [['#d9503a', 1.0, -3.3, 0.62, 1.2, 0, 0], ['#1f3fb5', 0.85, -4.3, 0.5, 0.2, 0, 0], ['#e2a12c', 0.8, -3.6, 0.36, 2.3, 0, 1.57], ['#1b9b9b', 0.95, 4.4, 0.6, 1.0, 0, 0], ['#8ba313', 0.8, 5.2, 0.5, 0, 0, 0], ['#c41f3f', 0.7, 4.7, 0.3, 2.2, 0.2, 1.5]])
    { const b = O.bobine(col, s); const X = px(zc + dz) + dx * (haut ? 0.52 : 1); b.position.set(X, y + relief(X, zc + dz), zc + dz); b.rotation.set(rx, 0.4, rz); scene.add(b); }
  for (let i = 0; i < 15; i++) { const b = O.bouton(['#f5ecdf', '#d9503a', '#1f3fb5', '#e2a12c', '#1b9b9b'][i % 5], 0.16 + h() * 0.26); const z = zc - 0.7 - h() * 5; b.position.set(px(z) + (h() - 0.5) * (haut ? 7 : 13), 0.6 + h() * 3.6, z); b.rotation.set(h() * 6, h() * 6, 0); b.o = [b.position.y, h() * 6, 0.2 + h() * 0.5]; objets.push(b); scene.add(b); }

  // --- the newest pieces from the workshop, assembled strip by strip as you arrive ---
  const ordre = R.flatMap((n, k) => Array.from({ length: n }, (_, i) => [i, n, k])), total = nouveautes.length, tableaux = nouveautes.map((p, j) => {
    const [i, nb, rang] = ordre[j], zn = Z.nouveautes - rang * PAS_RANG, place = (q) => { q.rang = rang; q.i = i; q.zr = zn; q.x0 = q.position.x; q.cote = haut ? (i < (nb - 1) / 2 ? -1 : 1) : 1; q.visible = false; q.charger = () => { q.charger = null; q.u.uMap.value = tex(p.src, false, () => { q.la = true; }); }; scene.add(q); return q; };
    const pas = haut ? [0, 1.12, 0.88][nb - 1] : [0, 1.9, 1.62][nb - 1], large = haut ? [1.9, 1.02, 0.82][nb - 1] : [2.3, 1.7, 1.45][nb - 1]; // a wide photo shrinks instead of covering its neighbour
    if (p.coupe) { // a silhouette; one photographed to the waist rises from a crown of satin
      const larg = haut ? [2.1, 1.12, 0.92][nb - 1] : [2.6, 1.9, 1.7][nb - 1], hs = Math.min((haut ? [2.3, 1.95, 1.75] : [2.35, 2.25, 2.15])[nb - 1] * (p.bas ? 0.8 : 1), larg / p.ratio), dx = (haut ? 0 : 1.7) + (i - (nb - 1) / 2) * pas, z = zn - (i % 2) * 0.7, r = Math.min(0.5 * hs * p.ratio, pas ? pas * 0.42 : 1);
      const q = O.silhouette({ map: null, ratio: p.ratio, h: hs, x: px(z) + dx, y: p.bas ? 0.1 : 0, z, ombre: !p.bas }); q.ry = 0; q.debout = true; if (p.bas) { const co = O.corolle('#e2a93a', r * 1.05, r * 0.4); co.position.set(0, -0.08, 0.06); q.add(co); q.couronne = co; } return place(q);
    }
    const h = Math.min((haut ? [1.75, 1.45, 1.1] : [2.25, 2.1, 1.9])[nb - 1], large / p.ratio);
    const dx = (haut ? 0 : 1.45) + (i - (nb - 1) / 2) * pas, z = zn - (i % 2) * 0.5;
    const q = O.portrait({ map: null, x: px(z) + dx, y: (haut ? 1.2 : 1.5) + (i % 2) * 0.12, z, l: h * p.ratio, h }); q.rotation.y = q.ry = -dx * 0.07; return place(q);
  });
  if (total) { const rn = O.rideau({ map: tis.ikat, z: -162, n: 19, tuile: 2.2 }); rn.u.uD.value = 0; scene.add(rn); G.push(rn); }

  // --- ribbons in the wind ---
  const rub = [
    { map: tis.ikat, z: 1, x: -4.6, y: 4.1, graine: 1 }, { map: tis.vigne, z: -3, x: 5.2, y: 4.9, graine: 4 }, { uni: '#d9503a', z: -14, x: 4.2, y: 4.2, graine: 2, large: 0.42 },
    { map: tis.bogolan, z: -36, x: -4.6, y: 4.6, graine: 7 }, { uni: '#e2a12c', z: -40, x: 4.8, y: 4.9, graine: 3, large: 0.4 }, { map: tis.feuillage, z: -56, x: 5, y: 5, graine: 5 },
    { uni: '#2b49c4', z: -62, x: -4.4, y: 4.1, graine: 8, large: 0.42 }, { map: tis.terre, z: -90, x: -5.4, y: 5.0, graine: 9 }, { map: tis.lettres, z: -92, x: 5.6, y: 5.2, graine: 6 }, { map: tis.ikat, z: -122, x: -4.6, y: 4.6, graine: 11 },
  ].filter((_, i) => !leger || i % 2 === 0).map((o) => { const m = O.ruban({ ...o, map: o.map || tis.ikat, x: o.x + px(o.z - 10) }); scene.add(m); return m; });
  const metre = O.ruban({ map: O.texMetre(), z: zc + 5, x: px(zc) - 2.2, y: 3.5, long: 13, large: 0.26, graine: 2.2, tuile: 0.52, amp: 0.8 }); metre.material.uniforms.uTuile.value = 0.26 * 1; scene.add(metre);

  // --- the guide ---
  const fil = O.filDuVoyage(7.5, total ? -202 - plus : -172, (z) => ss(-86, -91, z) * (1 - ss(-114, -122, z))), aig = O.aiguille(); scene.add(fil.m, aig);
  const tmp = new Vector3(), tan = new Vector3(), ray = new Raycaster(), plan = new Plane(new Vector3(0, 0, 1), 0), pt = new Vector2(), hit = new Vector3();
  const souris = { x: 0, y: 0, f: 0, cible: 0 };
  let zFil = 6, joue = false; const masques = new Set(); // pieces withdrawn from the workshop also leave the journey

  function taille(w, hh, dpr) { r.setPixelRatio(dpr); r.setSize(w, hh, false); cam.aspect = w / hh; cam.updateProjectionMatrix(); }
  function maj(t, dt, e) { // e: { ouvert, z, monte, defile, portrait, fleurs, souris }
    U.uT.value = t;
    const z = cam.position.z;
    souris.f += (e.souris.actif - souris.f) * Math.min(1, dt * 4);
    pt.set(e.souris.x, e.souris.y); ray.setFromCamera(pt, cam);
    G.forEach((q, i) => {
      const d = z - q.z; q.visible = d > -1.2 && d < 46; if (!q.visible) return;
      if (i === 0) q.u.uO.value = e.ouvert; else { const tomb = ss(14.6, 8.8, d), o = ss(6.6, 2.0, d); q.u.uD.value = tomb; q.u.uO.value = o; q.u.uElan.value = e.vitesse; }
      plan.constant = -q.z; if (d < 14 && ray.ray.intersectPlane(plan, hit)) U.uSouris.value.set(hit.x - q.u.uX.value, souris.f);
    });
    grand.visible = z > -9; grand.monter(e.monte);
    const od = z - ec.z; ec.visible = od > -1 && od < 42; ec.u.uD.value = 1 - Math.pow(1 - ss(25, 18.2, od), 2); ec.u.uO.value = ss(7, 1.8, od);
    const veut = ec.visible && od < 34; if (veut && !joue && !economie) { if (!video.src) video.src = petit ? '/m/t/film/defile-2.mp4' : '/m/film/defile-2.mp4'; video.play().catch(() => {}); joue = true; } if (!veut && joue) { video.pause(); joue = false; }
    // silhouettes walk the runway towards you, one after the other
    const debut = zE + 1.2, course = 16.2, pas = 3.7, av = e.defile * (course + pas * (defile.length - 1) + 1.5); let actif = -1, best = 99;
    defile.forEach((s, i) => {
      const p = av - i * pas; s.visible = p > -2.4 && p < course + 3 && Math.abs(z - ec.z) < 40 && !masques.has(s.nom); if (!s.visible) return;
      const zz = debut + p, cote = i % 2 ? 1 : -1, ecart = haut ? mix(0.12, 0.62, ss(3, 12, p)) + ss(10.6, 15, p) * 1.9 : mix(0.35, 1.0, ss(2, 10, p)) + ss(11.4, 15.6, p) * 2.0;
      s.position.set(px(zz) + cote * ecart + (haut ? 0 : 1.15 * ss(1, 9, p)), Math.abs(Math.sin(p * 1.9)) * 0.018, zz); s.u.uA.value = ss(-2, 0.6, p) * (1 - ss(course - 0.8, course + 2.4, p)); s.rotation.z = Math.sin(p * 1.9) * 0.006;
      const q = Math.abs(p - (haut ? 10.6 : 10.8)); if (q < best) { best = q; actif = i; }
    });
    e.actif = e.defile > 0.01 && e.defile < 0.995 ? actif : -1;
    for (const q of [fl, fv]) { q.visible = Math.abs(z - Z.fleurs) < 42; q.u.uOuv.value = e.fleurs; }
    hoops.forEach((q, i) => { q.rotation.y = q.ry + Math.sin(t * 0.5 + i * 2) * 0.07; q.rotation.z = Math.sin(t * 0.42 + i) * 0.025; });
    const reste = total ? zc + 1.2 : -Infinity; po.visible = z < -112 && z > reste; po.u.uA.value = e.portrait * (total ? ss(zc + 1.2, zc + 4.6, z) : 1);
    tableaux.forEach((q) => {
      const d = z - q.zr, i = q.i; if (d < 62 + q.rang * 6 && q.charger) q.charger(); // photos are fetched on the way, not before the journey opens
      const dernier = q.rang === R.length - 1, reste = dernier ? 1 : ss(2.4, 4.2, d); q.visible = !!q.la && d < 22 && reste > 0.01; if (!q.visible) return;
      const vient = q.rang ? ss(10 - i * 0.4, 7 - i * 0.2, d) : q.debout ? ss(14 - i * 1.4, 8.6 - i * 0.6, d) : ss(15 - i * 1.2, 6.8 - i * 0.3, d);
      q.arrive = Math.min(1, (q.arrive || 0) + dt * 1.6); const a = q.u.uA.value = Math.min(vient, q.arrive) * reste; if (a < 0.01) { q.visible = false; return; } q.couronne?.scale.setScalar(a); q.position.x = q.x0 + q.cote * (1 - reste) * 1.6; // a row steps aside to let the visitor through
      if (q.debout) q.scale.setScalar(0.72 + 0.28 * Math.min(vient, q.arrive)); else q.rotation.y = q.ry + Math.sin(t * 0.5 + i * 2) * 0.05;
    });
    for (const b of objets) { b.visible = z < -110; b.position.y = b.o[0] + Math.sin(t * b.o[2] + b.o[1]) * 0.16; b.rotation.y += dt * b.o[2] * 0.4; b.rotation.x += dt * 0.1; }
    for (const m of rub) m.visible = z - m.z < 48 && z > m.z - m.long - 2; metre.visible = z < -112;
    for (const k of ['seuil', 'royal', 'vigne', 'bogolan']) S[k].visible = !masques.has(S[k].nom) && z > S[k].position.z - 0.5 && z - S[k].position.z < 44;
    cor.visible = S.royal.visible; arc.children.forEach((a) => { a.visible = z > a.z - 1 && z - a.z < 40; });
    // needle leads by a few metres; the thread is drawn behind it
    const but = Math.max(total ? -198 - plus : -168, z - e.avance - 0.12 * Math.sin(t * 0.9)); zFil += (but - zFil) * Math.min(1, dt * 5.5);
    const u = fil.tz(zFil); fil.u.uFin.value = u; fil.courbe.getPointAt(u, tmp); fil.courbe.getTangentAt(u, tan); aig.position.copy(tmp).addScaledVector(tan, aig.L); aig.lookAt(tmp); aig.visible = fil.m.visible = e.ouvert > 0.02;
    if (!chaud) return; if (aPoser.length) r.initTexture(aPoser.shift()); // one picture per frame goes to the graphics card, before it is needed
    r.render(scene, cam);
  }
  // Everything the graphics card has to prepare is prepared before the curtain opens: no pause later on the road.
  let chaud = false; const essentiels = [C + 'vert-or.webp', T + 'lettres.webp', T + 'ikat.webp', T + 'triangles.webp', T + 'vigne.webp', T + 'terre.webp'], rang = (f) => { const k = essentiels.findIndex((u) => reduit(u) === f.url); return k < 0 ? 99 : k; };
  file.sort((a, b) => rang(a) - rang(b)); lance = true; suite();
  function repetition() { // one frame with everything on stage, painted on a single pixel
    if (chaud) return; const vu = []; scene.traverse((o) => { vu.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    r.setScissor(0, 0, 1, 1); r.setScissorTest(true); r.render(scene, cam); r.setScissorTest(false); for (const [o, v, f] of vu) { o.visible = v; o.frustumCulled = f; } chaud = true;
  }
  const prepare = Promise.race([r.compileAsync(scene, cam).catch(() => {}), new Promise((k) => setTimeout(k, 6000))]).then(repetition);
  const pret = Promise.all([prepare, ...essentiels.map((u) => finis.get(u))]);
  return { r, cam, taille, maj, pret, tis, scene, video, prepare, noms: liste.map((l) => l[0]), masques, priorite: (oui) => { lance = oui; suite(); } };
}
