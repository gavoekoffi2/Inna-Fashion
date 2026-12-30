// The gift. The passage is counted by the server at the very moment the knot gives way, never before.
import { son } from './son.js';

const $ = (s) => document.querySelector(s), html = document.documentElement, calme = new URLSearchParams(location.search).has('calme');
if (calme) html.classList.add('calme');
const msg = $('#message'), titre = $('#message h1'), aide = $('#aide'), bouton = $('#defaire'), voeu = $('#voeu'), jeton = location.hash.slice(1);
const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const api = async (quoi, corps) => { const r = await fetch('/api/open/' + quoi, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(corps) }).catch(() => { throw new Error('Connexion impossible. Vérifiez le réseau, le cadeau vous attend.'); }), v = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(v.error || ''), { status: r.status }); return v; };
let scene = null, etat = 'attente', tire = 0, cible = 0, ouvre = -1, numero = 0;

function ferme(t, d) { titre.textContent = t; aide.textContent = d; bouton.hidden = true; const a = document.createElement('a'); a.className = 'bouton'; a.href = '/'; a.innerHTML = '<span>Visiter la maison</span>'; bouton.after(a); }
async function defaire() { // one voluntary gesture, one passage
  if (etat !== 'pret') return; etat = 'demande'; bouton.disabled = true; cible = 1; son.allumer(true).then(() => son.ouvrir()); son.froisser(1);
  try { await api('reveal', { token: jeton, confirm: true }); } catch (x) { cible = 0; bouton.disabled = false; if (x.status === 410) { etat = 'fini'; ferme('Ce cadeau est déjà ouvert.', 'La maison, elle, reste ouverte à tous.'); } else { etat = 'pret'; aide.textContent = x.message || 'Un instant. Réessayez.'; } return; }
  etat = 'ouvert'; history.replaceState(null, '', location.pathname); $('#essai').textContent = ''; msg.classList.add('part'); if (scene) { ouvre = 0; son.fete(); setTimeout(() => son.froisser(1), 1700); setTimeout(() => son.fete(), 3300); }
  setTimeout(() => { voeu.hidden = false; const h = $('#voeu h2'); if (!calme) { const t = h.textContent; h.setAttribute('aria-label', t); let i = 0; h.innerHTML = t.split(' ').map((m) => `<span aria-hidden="true" style="white-space:nowrap">${[...m].map((l) => `<i style="--i:${i++}">${l}</i>`).join('')}</span>`).join(' '); } $('#visiter').focus({ preventScroll: true }); }, scene ? 5600 : 200);
}

async function monter() {
  const { Scene, PerspectiveCamera, WebGLRenderer, TextureLoader, RepeatWrapping, LinearMipmapLinearFilter, NoColorSpace, LinearSRGBColorSpace, Vector3 } = await import('three');
  const [{ U }, O, { boite }, { default: LETTRES }] = await Promise.all([import('./gl/matiere.js'), import('./gl/objets.js'), import('./gl/boite.js'), import('../data/lettres.json')]);
  const canvas = $('#scene'), leger = innerWidth < 800 || (navigator.hardwareConcurrency || 8) <= 4, r = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); r.outputColorSpace = LinearSRGBColorSpace;
  const S = new Scene(), cam = new PerspectiveCamera(36, 1, 0.05, 260), L = new TextureLoader(), charge = [];
  const tis = Object.fromEntries(['lettres', 'vigne', 'ikat', 'triangles', 'broderie', 'terre'].map((n) => { let t; charge.push(new Promise((ok) => { t = L.load(`/m/tissus/${n}.webp`, ok, undefined, ok); })); t.colorSpace = NoColorSpace; t.minFilter = LinearMipmapLinearFilter; t.anisotropy = 8; t.wrapS = t.wrapT = RepeatWrapping; return [n, t]; }));
  S.add(O.voute(), O.terre(leger)); const b = boite(tis); b.rotation.y = 0.62; S.add(b); const { h } = b.dimensions;
  const mot = O.lettres(LETTRES, [tis.triangles, tis.vigne, tis.ikat, tis.terre, tis.lettres], 1); S.add(mot);
  // satin flowers wait inside, then fly out on a spiral and settle in the air
  const N = leger ? 54 : 96, liste = [], but = []; let g = 7; const al = () => ((g = (g * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) { const a = i * 2.399963, d = 0.9 + Math.sqrt(i / N) * 5.4, y = 0.25 + al() * 4.2, dev = al(); liste.push({ p: new Vector3(0, 0.3, 0), r: [al() * 6, al() * 6, al() * 6], s: 0, c: O.SATINS[i % 8], vol: 0.35 + al() * 0.5 }); but.push({ x: Math.cos(a) * d, y: Math.sin(a) * d > 0.4 && Math.abs(Math.cos(a) * d) < 2.7 ? y + 2.7 : y, z: Math.sin(a) * d * 0.75 - 0.8, s: 0.10 + al() * 0.20, t: 1.75 + dev * 1.7, tour: 2.2 + al() * 2.4, a }); }
  const fl = O.fleurs(liste, O.geoFleur(leger ? 9 : 12, leger ? 66 : 99)), A = fl.listeA; S.add(fl);
  const aig = O.aiguille(); aig.scale.setScalar(0.62); S.add(aig); const rub = [['ikat', -3.4, 2.6, 3], ['vigne', 3.8, 3.1, 6]].map(([n, x, y, gr]) => { const m = O.ruban({ map: tis[n], z: 1.5, x, y, long: 16, large: 0.6, graine: gr }); S.add(m); return m; });
  let w = 0, H = 0, haut = false; const taille = () => { w = innerWidth; H = innerHeight; haut = H > w * 1.05; r.setPixelRatio(Math.min(devicePixelRatio || 1, leger ? 1.6 : 1.75)); r.setSize(w, H, false); cam.aspect = w / H; mot.scale.setScalar(haut ? 0.62 : 1.12); }; addEventListener('resize', taille); taille();
  const m = { x: 0, y: 0, sx: 0, sy: 0 }; addEventListener('pointermove', (e) => { m.x = (e.clientX / w) * 2 - 1; m.y = 1 - (e.clientY / H) * 2; }, { passive: true });
  let d0 = null; canvas.addEventListener('pointerdown', (e) => { if (etat !== 'pret') return; d0 = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); son.froisser(0.3); }); // pull the ribbon, in any direction
  canvas.addEventListener('pointermove', (e) => { if (!d0 || etat !== 'pret') return; cible = Math.min(1, Math.hypot(e.clientX - d0[0], e.clientY - d0[1]) / Math.min(300, H * 0.36)); if (cible >= 1) { d0 = null; defaire(); } }); for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { d0 = null; if (etat === 'pret') cible = 0; });
  let t0 = performance.now(), T = 0, vu = false;
  const image = (n) => { requestAnimationFrame(image); if (document.hidden) { t0 = n; return; } const dt = Math.min(0.05, (n - t0) / 1000); t0 = n; T += dt; U.uT.value = T;
    tire += (cible - tire) * Math.min(1, dt * (cible > tire ? 7 : 4)); if (ouvre >= 0) ouvre += dt; const o = Math.max(0, ouvre);
    b.maj(T, tire, o); if (!o) { b.rotation.y = 0.62 + Math.sin(T * 0.35) * 0.05; b.position.y = 0; const s = 1 + tire * 0.02; b.scale.set(s, 1 / s, s); } else b.scale.setScalar(1);
    but.forEach((q, i) => { const k = Math.min(1, Math.max(0, (o - q.t) / 3)), e = 1 - (1 - k) ** 3, a = q.a + (1 - e) * q.tour, d = Math.hypot(q.x, q.z / 0.75 + 1.06) * e, y = mix(h * 0.4, q.y, e) + Math.sin(Math.min(1, k * 1.5) * Math.PI) * 1.3; A.setXYZW(i, Math.cos(a) * d, y, Math.sin(a) * d * 0.75 - 0.8 * e, q.s * lisse(0, 0.25, k)); }); if (o && o < 9) A.needsUpdate = true; fl.visible = o > 1.6; fl.u.uOuv.value = lisse(2, 4.6, o);
    mot.visible = o > 2.4; mot.position.set(0, haut ? 1.95 : 0.55, haut ? -1.5 : -2.3); mot.monter(lisse(2.6, 5.2, o));
    const va = lisse(2.1, 6, o); aig.visible = o > 2.1; { const a = va * 9 + T * 0.3, ray = mix(0.1, haut ? 1.5 : 2.7, va), f = (q) => new Vector3(Math.cos(q) * ray, mix(0.4, 2.3, va) + Math.sin(q * 1.4) * 0.35, Math.sin(q) * ray * 0.6 - 0.4); aig.position.copy(f(a)); aig.lookAt(f(a - 0.05)); }
    for (const q of rub) q.visible = o > 3; m.sx += (m.x - m.sx) * dt * 2.4; m.sy += (m.y - m.sy) * dt * 2.4;
    const p = lisse(0.4, 5.4, o), pres = lisse(0, 1.2, T), dist = mix(haut ? 6.6 : 5.0, haut ? 8.4 : 8.2, p) - tire * 0.35 * (1 - p) + (1 - pres) * 1.6, ang = -0.10 + p * 0.10 + m.sx * 0.10 + Math.sin(T * 0.12) * 0.03; cam.fov = haut ? 44 : 36; cam.position.set(Math.sin(ang) * dist, mix(haut ? 2.3 : 1.95, 1.75, p) + m.sy * 0.12, Math.cos(ang) * dist); cam.updateProjectionMatrix(); cam.lookAt(0, mix(haut ? 0.40 : 0.36, haut ? 1.45 : 0.72, p), -0.4 * p);
    r.render(S, cam); if (!vu) { vu = true; } };
  await Promise.race([Promise.all(charge), new Promise((k) => setTimeout(k, 5000))]); image(performance.now()); return { r, S, cam };
}

(async () => {
  if (!/^[\w-]{43}$/.test(jeton)) return ferme('Ce lien est incomplet.', 'Demandez un nouveau lien depuis l’atelier.');
  try { numero = (await api('check', { token: jeton })).number; } catch (x) { return x.status === 410 ? ferme('Ce cadeau est déjà ouvert.', 'La maison, elle, reste ouverte à tous.') : ferme('Un instant.', x.message || 'Rechargez cette page dans quelques secondes.'); }
  if (numero < 3) $('#essai').textContent = `Essai privé ${numero} sur 2`;
  const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
  if (!calme && gl) scene = await monter().catch((e) => { console.error(e); return null; }); if (!scene) html.classList.add('sans-gl');
  etat = 'pret'; aide.textContent = scene ? 'Tirez sur le ruban, ou touchez le bouton.' : 'Quand vous êtes prête.'; bouton.hidden = false; bouton.addEventListener('click', defaire); window.__cadeau = { aller: (o) => { ouvre = o; }, get scene() { return scene; } };
})();
