// Scroll drives one camera along one thread. Native scrolling, no hijacking.
import { creerMonde, Z, rangs, PAS_RANG } from './gl/monde.js';
import { px, ss } from './gl/matiere.js';

const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), doux = (t) => t * t * (3 - 2 * t);

// [z, dx, y, look z, look dx, look y, fov]; two shots per stop: arrival and departure.
const LARGE = [
  [[4.9, -0.45, 1.42, -3.5, -0.08, 1.14, 40], [3.7, -0.6, 1.30, -5, 0.0, 1.50, 41]],
  [[Z.royal + 3.35, 0.05, 1.42, Z.royal, -0.02, 1.34, 40], [Z.royal + 2.6, 0.25, 1.5, Z.royal, -0.12, 1.42, 39]],
  [[Z.sacs + 5.7, -0.35, 1.25, Z.sacs, 0.05, 1.62, 44], [Z.sacs + 4.5, -0.7, 1.5, Z.sacs, 0.35, 1.72, 43]],
  [[Z.fleurs + 3.6, 0, 1.32, Z.fleurs - 2, 0.45, 1.62, 45], [Z.fleurs + 2.2, 0.15, 1.75, Z.fleurs - 3, 0.7, 1.62, 45]],
  [[Z.defile, 0, 1.36, Z.defile - 12, 0, 1.62, 40], [Z.defile - 1.6, 0, 1.46, Z.defile - 13, 0, 1.7, 40]],
  [[Z.creatrice + 6.6, 0.1, 1.5, Z.creatrice, 0.05, 1.72, 42], [Z.creatrice + 5.1, 0.15, 1.75, Z.creatrice, 0.0, 1.8, 42]],
];
const HAUT = [
  [[4.9, 0, 1.25, -3.5, 0, 0.60, 52], [4.1, 0, 1.2, -4, 0, 0.8, 52]],
  [[Z.royal + 3.95, 0, 1.30, Z.royal, 0, 1.72, 52], [Z.royal + 3.5, 0.08, 1.4, Z.royal, 0, 1.74, 52]],
  [[Z.sacs + 5.6, 0, 1.3, Z.sacs, 0, 1.9, 54], [Z.sacs + 5.0, -0.15, 1.5, Z.sacs, 0, 1.95, 54]],
  [[Z.fleurs + 3.0, 0, 1.35, Z.fleurs - 2, 0, 2.1, 56], [Z.fleurs + 2.3, 0.05, 1.6, Z.fleurs - 3, 0, 2.35, 56]],
  [[Z.defile, 0, 1.4, Z.defile - 12, 0, 0.2, 52], [Z.defile - 0.9, 0, 1.5, Z.defile - 13, 0, 0.3, 52]],
  [[Z.creatrice + 5.3, 0, 1.5, Z.creatrice, 0, 2.5, 54], [Z.creatrice + 4.9, 0.1, 1.7, Z.creatrice, 0, 2.55, 54]],
];

export function demarrer({ canvas, etapes, onEtape, onActif, son, nouveautes = [] }) {
  const vw = () => innerWidth, haut = innerHeight > innerWidth * 1.05, mobile = matchMedia('(pointer: coarse)').matches || innerWidth < 800;
  const leger = mobile || (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4;
  const reseau = navigator.connection || {}, economie = !!reseau.saveData || /2g|3g/.test(reseau.effectiveType || ''), petit = mobile || economie || (navigator.deviceMemory || 8) <= 4, faible = mobile && (navigator.deviceMemory || 8) <= 2;
  const M = creerMonde(canvas, { leger, petit, economie, haut, nouveautes }), P = [...(haut ? HAUT : LARGE)];
  const R = rangs(nouveautes.length, haut), zr = (k) => Z.nouveautes - k * PAS_RANG; // one arrival and one departure per row
  if (R.length) P.push(R.flatMap((_, k) => (haut ? [[zr(k) + 6.4, 0, 1.5, zr(k), 0, 1.95, 54], [zr(k) + 5.7, 0, 1.6, zr(k), 0, 1.95, 54]]
    : [[zr(k) + 6.3, 0, 1.45, zr(k), 0, 1.55, 44], [zr(k) + 5.1, 0.1, 1.6, zr(k), 0, 1.62, 43]])));
  if (R.length > 1) etapes[etapes.length - 1].style.height = `${190 + (R.length - 1) * (mobile ? 160 : 105)}svh`;
  let dprMax = Math.min(devicePixelRatio || 1, faible ? 1.2 : leger ? 1.5 : 2), dprMin = mobile ? 1 : 0.8, dpr = dprMax, bornes = [], H = innerHeight, entree = 0, ouvert = 0, monte = 0, entre = false, actif = -2, etape = -1, visible = true, lent = 0, images = 0, essais = 0, fige = false;
  const e = { souris: { x: 0, y: 0, actif: 0 }, vitesse: 0, avance: 4.4 }, s = { y: scrollY, v: 0, mx: 0, my: 0, fleurs: 0, portrait: 0, defile: 0 };

  function mesurer() {
    H = innerHeight; const w = vw();
    M.taille(w, H, dpr);
    bornes = etapes.map((n) => { const t = n.getBoundingClientRect().top + scrollY; return [t, t + n.offsetHeight - H]; });
  }
  // scroll position -> stop index, local progress, and eased travel between stops
  function lire(y) {
    const n = bornes.length;
    for (let i = 0; i < n; i++) {
      const [a, b] = bornes[i];
      if (y <= b || i === n - 1) { if (y >= a || i === 0) return { i, h: clamp((y - a) / Math.max(1, b - a)), t: 0 }; const p = bornes[i - 1]; return { i: i - 1, h: 1, t: clamp((y - p[1]) / Math.max(1, a - p[1])) }; }
    }
  }
  const pose = (k) => [k[0], px(k[0]) + k[1], k[2], k[3], px(k[3]) + k[4], k[5], k[6]], v = new Array(7);
  function viser(l) {
    const A = P[l.i];
    if (!l.t) { const w = l.h * (A.length - 1), j = Math.min(A.length - 2, Math.floor(w)), a = pose(A[j]), b = pose(A[j + 1]), t = j % 2 ? doux(w - j) : w - j; for (let k = 0; k < 7; k++) v[k] = lerp(a[k], b[k], t); }
    else {
      const a = A[1], b = P[l.i + 1][0], t = l.t < 0.5 ? 4 * l.t ** 3 : 1 - (-2 * l.t + 2) ** 3 / 2, u = lerp(l.t, doux(l.t), 0.75), arc = Math.sin(u * Math.PI);
      const z = lerp(a[0], b[0], u), dx = lerp(a[1], b[1], u) * (1 - arc), regard = lerp(a[0] - a[3], b[0] - b[3], u) + arc * 2.5, lz = z - regard;
      v[0] = z; v[1] = px(z) + dx; v[2] = lerp(a[2], b[2], u) + arc * 0.10 + 0.05 * Math.sin(z * 0.9) * arc; v[3] = lz; v[4] = px(lz) + lerp(a[4], b[4], u) * (1 - arc); v[5] = lerp(a[5], b[5], u) - arc * 0.05; v[6] = lerp(a[6], b[6], u) + arc * (haut ? 7 : 11);
    }
  }
  let t0 = 0, T = 0;
  function image(now) {
    requestAnimationFrame(image);
    if (!visible || document.hidden) { t0 = now; return; }
    const dt = Math.min(0.05, (now - t0) / 1000 || 0.016); t0 = now; T += dt;
    const ecoule = now - (image.p || now); image.p = now; if (ecoule < 120) { images++; lent += ecoule; }               // adaptive resolution; a lone pause does not count
    if (images === 50 && !fige) { const ms = lent / 50; if (ms > 25 && dpr > dprMin) { dpr = Math.max(dprMin, dpr - 0.25); essais = 9; M.taille(vw(), H, dpr); } else if (ms < 17.4 && dpr < dprMax && essais < 3) { essais++; dpr = Math.min(dprMax, dpr + 0.2); M.taille(vw(), H, dpr); } images = 0; lent = 0; }
    const av = s.y; let saut = (scrollY - s.y) * (1 - Math.exp(-dt * 6.2)); if (mobile && Math.abs(scrollY - s.y) < H * 3) saut = clamp(saut, -H * 2 * dt, H * 2 * dt); s.y += saut; /* a flick of the finger covers several screens: the visitor still walks, never flies */ if (Math.abs(scrollY - s.y) < 0.3) s.y = scrollY;
    s.v += ((s.y - av) / dt / H - s.v) * Math.min(1, dt * 5);
    if (entre) { entree = Math.min(1, entree + dt / 3.4); ouvert = doux(clamp(entree * 1.55)); monte = clamp((entree - 0.22) / 0.62); }
    const l = lire(s.y); viser(l);
    s.mx += (e.souris.x - s.mx) * Math.min(1, dt * 2.6); s.my += (e.souris.y - s.my) * Math.min(1, dt * 2.6);
    const intro = 1 - (1 - Math.pow(1 - entree, 3)), q = entree >= 1 ? 0 : intro, para = mobile ? 0 : 1, resp = Math.sin(T * 0.5) * 0.012;
    M.cam.position.set(v[1] + s.mx * 0.16 * para, v[2] + s.my * 0.07 * para + resp + q * 0.25, v[0] + q * (haut ? 8.4 : 7.6));
    M.cam.fov = v[6] + clamp(Math.abs(s.v) * 1.6, 0, 5); M.cam.updateProjectionMatrix();
    M.cam.lookAt(v[4] + s.mx * 0.10 * para, v[5] + s.my * 0.03 * para, v[3] + q * 4); M.cam.rotateZ(clamp(-s.v * 0.004, -0.02, 0.02) - s.mx * 0.004 * para);
    const pr = (i, a, b) => (l.i > i || (l.i === i && !l.t) ? 1 : l.i === i - 1 && l.t ? ss(a, b, l.t) : 0);
    s.fleurs += ((pr(3, 0.45, 0.95) || 0) - s.fleurs) * Math.min(1, dt * 2.5); s.portrait += (pr(5, 0.62, 1) - s.portrait) * Math.min(1, dt * 2.4);
    const D = 4, but = l.i > D ? 1 : l.i === D ? (l.t ? 1 : l.h) : l.i === D - 1 && l.t ? 0 : 0; let marche = (but - s.defile) * Math.min(1, dt * 5); if (mobile && l.i === D && !l.t) marche = clamp(marche, -0.062 * dt, 0.062 * dt); s.defile += marche; // on a phone each model keeps about a second and a half on stage, whatever the gesture
    Object.assign(e, { ouvert, monte: easeBack(monte), defile: s.defile, fleurs: s.fleurs, portrait: s.portrait, vitesse: clamp(Math.abs(s.v), 0, 1.6), avance: 3.4 + clamp(s.v, -1, 1.6) * 0.9 });
    M.maj(T, dt, e);
    const pos = l.i + (l.t ? l.t : 0); const j = Math.round(pos); if (j !== etape) { etape = j; onEtape?.(j); }
    if (e.actif !== actif) { actif = e.actif; onActif?.(actif >= 0 ? M.noms[actif] : null); }
    son?.suivre(pos, Math.abs(s.v), l);
    etapes.forEach((n, i) => { const o = !entre && i === 0 ? 0 : i === l.i ? (l.t ? 1 - ss(0.02, 0.2, l.t) : 1) : i === l.i + 1 && l.t ? ss(0.8, 0.98, l.t) : 0; if (n._o !== o) { n._o = o; n.style.setProperty('--o', o.toFixed(3)); n.classList.toggle('ici', o > 0.5); } });
  }
  const easeBack = (t) => t;
  addEventListener('resize', () => { if (mobile && vw() === M.larg) { bornes = etapes.map((n) => { const t = n.getBoundingClientRect().top + scrollY; return [t, t + n.offsetHeight - H]; }); return; } M.larg = vw(); mesurer(); });
  addEventListener('pointermove', (ev) => { e.souris.x = (ev.clientX / vw()) * 2 - 1; e.souris.y = 1 - (ev.clientY / H) * 2; e.souris.actif = 1; clearTimeout(e.souris.k); e.souris.k = setTimeout(() => { e.souris.actif = 0; }, 900); }, { passive: true });
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; canvas.style.visibility = visible ? '' : 'hidden'; if (!visible) M.video.pause(); }, { rootMargin: '2% 0px' }).observe(document.querySelector('.voyage'));
  M.larg = vw(); mesurer(); document.fonts?.ready.then(mesurer); requestAnimationFrame(image);
  return { pret: M.pret, prepare: M.prepare, entrer: (vite) => { entre = true; if (vite) entree = 0.999; }, mesurer, aller: (i) => scrollTo({ top: bornes[i][0] + 2, behavior: 'smooth' }), bornes: () => bornes, M, figer: (d) => { fige = true; dpr = d; M.taille(vw(), H, d); }, etat: () => ({ dpr, s, e, etape }) };
}
