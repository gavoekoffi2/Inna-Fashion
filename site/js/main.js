import { son } from './son.js';
import { formulaire, maison } from './demande.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], html = document.documentElement;
const calme = new URLSearchParams(location.search).has('calme'), etroit = matchMedia('(max-width: 860px)');
const pieces = JSON.parse($('#donnees').textContent), seuil = $('#seuil'), boutonSon = $('#son'), rail = $('.rail');
if (calme) html.classList.add('calme');
const memoire = { lire: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, ecrire: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} } };
const webgl = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };
let visite = null, auto = 0; const caches = [], masquer = () => caches.forEach((n) => visite?.M.masques.add(n));

// ---- sound button ----
// Music is on by default. A browser that refuses sound before a first gesture gets it at that gesture (see son.js).
son.surEtat = (on) => { boutonSon.setAttribute('aria-pressed', on); boutonSon.setAttribute('aria-label', on ? 'Mode silence' : 'Mettre la musique'); boutonSon.title = boutonSon.getAttribute('aria-label'); };
son.surEtat(false);
const muet = () => memoire.lire('muet') === '1', musique = () => { if (!muet()) son.allumer(true); };
boutonSon.addEventListener('click', () => { const couper = son.actif; memoire.ecrire('muet', couper ? '1' : '0'); if (couper) son.eteindre(); else son.allumer(true); });
if (!muet()) son.vouloir();

// ---- headings become strips that slide into place ----
if (!calme) for (const h of $$('.etape :is(h1, h2)')) {
  const t = h.textContent; h.setAttribute('aria-label', t); let k = 0;
  h.innerHTML = t.split(' ').map((m) => `<span aria-hidden="true" style="white-space:nowrap">${[...m].map((l) => `<span class="coupe-l"><i style="--s:${k++ % 2 ? 1 : -1}">${l}</i></span>`).join('')}</span>`).join(' ');
}

// ---- threshold ----
// No question asked: the curtain opens by itself as soon as the scene is ready.
function entrer(vite) {
  if (html.classList.contains('entre')) return;
  html.classList.add('entre'); seuil.remove(); visite?.entrer(vite); musique();
  $('main').inert = false; $('.tete').inert = false;
}
const pct = (p) => { const l = $('.ligne-fil'); if (!l) return; l.setAttribute('aria-valuenow', p); $('span', l).style.setProperty('--p', p + '%'); };

// The newest creations published in the workshop get their own stop; without any, the stop does not exist.
async function recentes() {
  const attendre = (p, ms) => Promise.race([p, new Promise((k) => setTimeout(k, ms))]), v = await attendre(maison, 3000);
  const arret = $('#nouveautes'), repere = $('.rail [href="#nouveautes"]').parentElement;
  const liste = (await Promise.all((v?.pieces || []).filter((q) => !q.statique && q.visite !== false && q.media.length).slice(0, 10).map((q) => {
    const m = q.media.find((x) => x.id === q.cover) || q.media[0], i = new Image(); i.alt = q.title; i.src = m.thumb; // only the small picture is awaited; the large one is fetched on the road
    return attendre(i.decode().then(() => ({ src: m.coupe || m.src, coupe: !!m.coupe, bas: !!m.bas, ratio: m.coupe ? m.ratio : i.naturalWidth / i.naturalHeight, img: i }), () => null), 5000);
  }))).filter(Boolean);
  if (!liste.length) { arret.remove(); repere.remove(); return liste; }
  $('.tableaux', arret).append(...liste.map((l) => l.img)); arret.hidden = repere.hidden = false; return liste;
}
// A dropped connection must not cost the visitor the whole journey: try again before settling for the still page.
// Browsers remember a failed module, so the last resort is one reload.
async function charger() {
  for (let i = 0; ; i++) {
    try { const m = await import('./voyage.js'); memoire.ecrire('reprise', ''); return m; } catch (err) {
      if (i < 2) { await new Promise((k) => setTimeout(k, 700 * (i + 1))); continue; }
      if (!memoire.lire('reprise') && navigator.onLine) { memoire.ecrire('reprise', '1'); location.reload(); return new Promise(() => {}); }
      throw err;
    }
  }
}
async function ouvrir() {
  const direct = location.hash.length > 1 && !['#cadeau', '#seuil-maison'].includes(location.hash);
  const nouvelles = recentes();
  if (calme || !webgl()) { html.classList.remove('attend'); entrer(true); return; }
  $('main').inert = true; $('.tete').inert = true; if (!location.hash || location.hash === '#cadeau') { history.scrollRestoration = 'manual'; scrollTo(0, 0); }
  pct(18);
  const { demarrer } = await charger(); pct(45); html.classList.add('gl'); html.classList.remove('attend');
  const neuves = await nouvelles; // first: it may remove a stop from the page
  visite = demarrer({ canvas: $('#scene'), etapes: $$('.etape'), son, onEtape: etapeCourante, onActif: passage, nouveautes: neuves }); masquer();
  let perdu = 0; $('#scene').addEventListener('webglcontextlost', () => { perdu = setTimeout(() => { arreter(); html.classList.remove('gl'); }, 4000); }); $('#scene').addEventListener('webglcontextrestored', () => clearTimeout(perdu)); // memory taken back for good: the still page takes over
  if (direct) { entrer(true); requestAnimationFrame(() => $(location.hash)?.scrollIntoView()); }
  await visite.prepare; pct(70); await Promise.race([visite.pret, new Promise((k) => setTimeout(k, 3500))]); pct(100);
  entrer(false);
  if (location.hash === '#cadeau') { history.replaceState(null, '', '/'); }
}
ouvrir().catch((err) => { console.error(err); html.classList.remove('gl', 'attend'); seuil.remove(); html.classList.add('entre'); $('main').inert = false; $('.tete').inert = false; });

// ---- journey interface ----
function etapeCourante(i) { $$('[data-etape]').forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'))); }
const parCoupe = Object.fromEntries(pieces.map((p) => [p.coupe, p]));
function passage(nom) {
  const z = $('.passe'), p = parCoupe[nom], s = document.createElement('span'); if (!z) return;
  if (p) { const b = document.createElement('b'); b.textContent = p.titre; s.append(b, p.cat); son.note(pieces.indexOf(p) + 2, 0.5); } else s.textContent = 'Les créations viennent à vous.'; z.replaceChildren(s);
}
$$('[data-etape]').forEach((a) => a.addEventListener('click', (ev) => { if (!visite) return; ev.preventDefault(); arreter(); visite.aller(+a.dataset.etape); }));
$('.logo').addEventListener('click', (ev) => { if (!visite) return; ev.preventDefault(); arreter(); scrollTo({ top: 0, behavior: 'smooth' }); });
// The thread can guide the visitor alone: a slow, interruptible scroll through the whole journey.
function arreter() { if (!auto) return; cancelAnimationFrame(auto); auto = 0; for (const b of [$('#auto')]) { b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', 'Visite automatique'); } }
function guider() {
  if (auto) return arreter(); if (!visite) return $('#bleu-royal').scrollIntoView();
  const B = visite.bornes(), fin = B[B.length - 1][1]; if (scrollY > fin - 40) scrollTo(0, 0); let y = scrollY, t = performance.now(), v = 0;
  $('#auto').setAttribute('aria-pressed', 'true'); $('#auto').setAttribute('aria-label', 'Arrêter la visite automatique');
  const pas = (n) => { const dt = Math.min(0.05, (n - t) / 1000); t = n; const dans = B.findIndex(([a, b]) => y >= a - 2 && y <= b), cible = innerHeight * (dans === 4 ? 0.30 : dans >= 0 ? 0.17 : 0.46); v += (cible - v) * Math.min(1, dt * 1.6); y += v * dt; scrollTo(0, y); if (y >= fin) return arreter(); auto = requestAnimationFrame(pas); };
  auto = requestAnimationFrame(pas);
}
$('#auto').addEventListener('click', guider); $$('[data-auto]').forEach((b) => b.addEventListener('click', guider));
for (const t of ['wheel', 'touchstart', 'keydown']) addEventListener(t, (ev) => { if (auto && !(ev.target.closest?.('#auto, [data-auto]'))) arreter(); }, { passive: true });

// ---- below the journey ----
new IntersectionObserver(([e]) => { const dedans = !e.isIntersecting && e.boundingClientRect.top > 0; rail.classList.toggle('hors', !dedans); $('.tete').classList.toggle('pleine', !dedans); if (!dedans) son.suivre(6, 0); }, { rootMargin: '0px 0px -4% 0px' }).observe($('.vestiaire'));
const liens = $$('.tete nav a'); const io = new IntersectionObserver((es) => es.forEach((e) => liens.find((a) => a.hash === '#' + e.target.id)?.[e.isIntersecting ? 'setAttribute' : 'removeAttribute']('aria-current', 'true')), { rootMargin: '-50% 0px -49% 0px' }); for (const id of ['creations', 'sur-mesure']) io.observe($('#' + id));

const peigne = $('.peigne'), chemin = $('.chemin'), pas = $$('.chemin li'); let attente = 0;
function defiler() {
  attente = 0; const H = innerHeight; if (calme) return;
  const v = $('.vestiaire').getBoundingClientRect().top; if (v < H * 1.3 && v > -H) peigne.style.setProperty('--m', Math.min(1, Math.max(0.08, (H * 1.12 - v) / (H * 0.8))).toFixed(3));
  const c = chemin.getBoundingClientRect(); if (c.top < H && c.bottom > 0) { const t = Math.min(1, Math.max(0, (H * 0.92 - c.top) / (H * 0.42 + c.height * 0.55))); chemin.style.setProperty('--t', t.toFixed(4)); pas.forEach((l, i) => l.style.setProperty('--a', Math.min(1, Math.max(0, (t * 7.2 - i - 0.1) * 1.6)).toFixed(3))); }
}
addEventListener('scroll', () => { attente ||= requestAnimationFrame(defiler); }, { passive: true }); defiler();

// ---- wardrobe ----
let lames = $$('.lame-v'); const zone = $('.lames'); lames[0].classList.add('une');
function vibrer(l) { const b = $('button', l), i = +l.dataset.i; son.note(i, 0.75); b.style.setProperty('--v', '0s'); void b.offsetWidth; b.style.setProperty('--v', '.62s'); }
const brancher = (l) => { l.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') { vibrer(l); lames.forEach((x) => x.classList.toggle('une', x === l)); } }); $('button', l).addEventListener('focus', () => { if (!etroit.matches) lames.forEach((x) => x.classList.toggle('une', x === l)); }); $('button', l).addEventListener('click', () => fiche(l.dataset.i)); }; lames.forEach(brancher);
let centre = null, ac = 0; const recentrer = () => { ac = 0; if (!etroit.matches) return; const m = innerWidth / 2; let b = null, d = 1e9; for (const l of lames) { if (l.classList.contains('cache')) continue; const r = l.getBoundingClientRect(), q = Math.abs(r.left + r.width / 2 - m); if (q < d) { d = q; b = l; } } if (b !== centre) { centre?.classList.remove('centre'); b?.classList.add('centre'); if (centre && b) vibrer(b); centre = b; } };
zone.addEventListener('scroll', () => { ac ||= requestAnimationFrame(recentrer); }, { passive: true }); recentrer(); etroit.addEventListener('change', recentrer);
$$('.filtres button').forEach((b, k) => b.addEventListener('click', () => {
  $$('.filtres button').forEach((x) => x.setAttribute('aria-pressed', x === b)); let une = false; son.note(k, 0.6); son.froisser(0.5);
  lames.forEach((l) => { const ok = !b.dataset.f || l.dataset.cat.split('|').includes(b.dataset.f); l.classList.toggle('cache', !ok); l.classList.toggle('une', ok && !une); if (ok) une = true; }); zone.scrollTo({ left: 0, behavior: 'smooth' }); setTimeout(recentrer, 900);
}));

// Phones: the photos come as soon as the wardrobe is near, nearest first, before anything else, and a dropped one is asked for again.
const uneImage = async (l) => {
  const i = $('.fond img', l); if (!i) return; const la = () => i.complete && i.naturalWidth > 0;
  for (let n = 0; n < 4 && !la(); n++) {
    if (n) { await new Promise((k) => setTimeout(k, 900 * n)); if (la()) return; const u = (i.currentSrc || i.src).split('?e')[0]; $('source', l)?.remove(); i.src = u + '?e' + n; }
    const fini = new Promise((k) => { for (const t of ['load', 'error']) i.addEventListener(t, k, { once: true }); setTimeout(k, 12000); }); i.fetchPriority = 'high'; i.loading = 'eager'; await fini;
  }
};
const garnir = async () => { visite?.M.priorite(false); const f = [...lames], file = async () => { while (f.length) await uneImage(f.shift()); }; await Promise.all([file(), file(), file()]); visite?.M.priorite(true); };
if (etroit.matches) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); garnir(); } }, { rootMargin: '150% 0px' }).observe(zone);

// ---- piece sheet ----
const F = $('.fiche'), vue = $('figure img', F), vign = $('.vignettes', F), choisir = $('.bouton', F); let enCours = null;
const adresse = (ph, petit) => (typeof ph === 'string' ? `/m/photo/${ph}${petit ? '-p' : ''}.webp` : petit ? ph.thumb : ph.src);
function voir(p, n) { vue.src = adresse(p.photos[n]); vue.alt = `${p.titre}, photo ${n + 1}`; $$('button', vign).forEach((b, k) => b.setAttribute('aria-pressed', k === n)); if (!calme) vue.animate([{ clipPath: 'inset(0 0 100% 0)', scale: 1.06 }, { clipPath: 'inset(0)', scale: 1 }], { duration: 800, easing: 'cubic-bezier(.16,1,.3,1)' }); }
function fiche(i) {
  const p = pieces[i]; enCours = p; arreter(); $('small', F).textContent = p.cat; $('h2', F).textContent = p.titre; $('p', F).textContent = p.desc; const wa = $('[data-wa]', F); if (wa.href) { const u = new URL(wa.href); u.searchParams.set('text', `Bonjour Grâce Fashion, le modèle « ${p.titre} » me plaît. Pouvons-nous en parler ?`); wa.href = u.href; }
  vign.replaceChildren(...(p.photos.length > 1 ? p.photos.map((ph, n) => { const b = document.createElement('button'), m = new Image(); b.type = 'button'; b.setAttribute('aria-label', `Voir la photo ${n + 1}`); m.src = adresse(ph, true); m.alt = ''; b.append(m); b.onclick = () => { voir(p, n); son.note(n * 2 + 3, 0.5); }; return b; }) : [])); voir(p, 0); F.showModal(); son.froisser(0.8); requestAnimationFrame(() => F.classList.add('la'));
}
const fermer = () => { F.classList.remove('la'); son.froisser(0.4); setTimeout(() => F.close(), calme ? 0 : 620); };
$('.fermer', F).onclick = fermer; F.addEventListener('cancel', (ev) => { ev.preventDefault(); fermer(); }); choisir.addEventListener('click', (ev) => { ev.preventDefault(); const p = enCours; fermer(); setTimeout(() => commander(p), calme ? 0 : 640); });

// ---- order form ----
const form = formulaire($('#demande'), { son });
function commander(p) { arreter(); form.modele(p); $('#sur-mesure').scrollIntoView({ behavior: calme ? 'auto' : 'smooth' }); }
$$('[data-modele]').forEach((a) => a.addEventListener('click', (ev) => { ev.preventDefault(); commander(pieces.find((p) => p.id === a.dataset.modele)); }));
$$('a[href^="#"]').forEach((a) => a.addEventListener('click', arreter));
$('[data-partager]').addEventListener('click', async (ev) => { const url = location.origin + '/demande/'; try { if (navigator.share) await navigator.share({ title: 'Grâce Fashion', text: 'Commander une tenue chez Grâce Fashion', url }); else { await navigator.clipboard.writeText(url); ev.target.textContent = 'Lien copié'; } } catch {} });

// ---- the workshop decides what is shown: hidden pieces leave, renamed ones follow, new ones join ----
maison.then((v) => {
  if (!v?.pieces) return; const la = new Map(v.pieces.map((p) => [p.id, p])), visites = $$('.etape [data-modele]'), modele = lames[0]; // kept as a pattern even once removed
  lames = lames.filter((l) => {
    const p = pieces[l.dataset.i], q = la.get(p.id); if (!q) { l.remove(); if (p.coupe) caches.push(p.coupe); visites.filter((a) => a.dataset.modele === p.id).forEach((a) => a.remove()); $(`.repli[src="/m/coupe/${p.coupe}.webp"]`)?.remove(); return false; }
    const m = q.media.filter((x) => !x.src.startsWith('/m/coupe/')); Object.assign(p, { titre: q.title, desc: q.description, cat: q.category, tags: q.tags }); if (m.length) p.photos = m; $('.nom b', l).textContent = p.titre; $('.nom small', l).textContent = p.cat; l.dataset.cat = [p.cat, ...p.tags].join('|'); $('button', l).setAttribute('aria-label', `${p.titre}, ${p.cat}`); return true;
  });
  const tissus = ['vigne', 'ikat', 'lettres', 'terre', 'broderie', 'triangles', 'feuillage', 'bogolan'];
  for (const q of v.pieces) if (!q.statique && q.media.length && modele) {
    const n = pieces.push({ id: q.id, titre: q.title, desc: q.description, cat: q.category, tags: q.tags, photos: q.media }) - 1, l = modele.cloneNode(true), c = q.media.find((m) => m.id === q.cover) || q.media[0], i = new Image();
    l.classList.remove('une', 'centre'); l.dataset.i = n; l.dataset.cat = [q.category, ...q.tags].join('|'); i.src = c.thumb; i.alt = ''; i.loading = 'lazy'; i.className = 'plein'; $('.fond', l).replaceChildren(i); $('.nom b', l).textContent = q.title; $('.nom small', l).textContent = q.category; $('button', l).setAttribute('aria-label', `${q.title}, ${q.category}`); $$('.bande', l).forEach((b) => { b.style.backgroundImage = `url(/m/t/tissus/${tissus[n % 8]}.webp)`; }); brancher(l); zone.append(l); lames.push(l);
  }
  if (!lames.some((l) => l.classList.contains('une'))) lames[0]?.classList.add('une'); masquer();
  for (const b of $$('.filtres button')) b.hidden = !!b.dataset.f && !lames.some((l) => l.dataset.cat.split('|').includes(b.dataset.f)); recentrer();
});
if (/[?&]essai\b/.test(location.search)) window.__visite = () => visite;
