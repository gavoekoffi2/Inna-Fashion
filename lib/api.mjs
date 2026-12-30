// The workshop API. One web-standard handler, used by the Netlify Function and by the local server.
import { randomBytes, randomUUID, scryptSync, timingSafeEqual, createHash, createHmac } from 'node:crypto';
import { pieces } from '../site/data/pieces.mjs';
import * as IA from './ia.mjs';

const PART = 3.5 * 1024 * 1024, JOUR = 86400e3, CARNET = 'carnet', LISTES = ['clients', 'orders', 'requests', 'creations'];
export const CATEGORIES = ['Mariage', 'Dot et cérémonies', 'Ensembles coordonnés', 'Robes de soirée', 'Femme', 'Homme', 'Enfant', 'Sacs', 'Coiffes', 'Accessoires', 'À vérifier', 'Défilé', 'Maison'];
const jeton = () => randomBytes(32).toString('base64url'), empreinte = (s) => createHash('sha256').update(s).digest('hex');
const refus = (status, message) => { throw Object.assign(new Error(message), { http: status }); };
const pareil = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
export function hacher(mdp, sel = jeton()) { return sel + '.' + scryptSync(mdp, sel, 64, { N: 32768, r: 8, p: 1, maxmem: 96 * 1024 * 1024 }).toString('hex'); }
const verifier = (mdp, h) => typeof mdp === 'string' && mdp.length <= 256 && !!h && pareil(hacher(mdp, h.split('.')[0]), h);

function neuf() {
  const files = {}, t = new Date().toISOString();
  const creations = pieces.map((p, i) => {
    const media = [...(p.coupe ? ['coupe/' + p.coupe] : []), ...p.photos.map((x) => 'photo/' + x)].map((x) => { const id = 'site~' + x.replace('/', '~'); files[id] = { id, type: 'image', scope: 'catalogue', src: `/m/${x}.webp`, thumb: x.startsWith('photo') ? `/m/${x}-p.webp` : `/m/${x}.webp` }; return { id, type: 'image' }; });
    return { id: p.id, statique: true, title: p.titre, description: p.desc, category: p.cat, tags: p.tags, media, cover: media[p.coupe ? 1 : 0].id, kind: 'piece', featured: false, published: true, rev: 1, createdAt: t, updatedAt: new Date(Date.now() - i * 1000).toISOString() };
  });
  return { config: { used: 0, ticket: '', auth: '', v: 1 }, clients: [], orders: [], requests: [], creations, files };
}

export function creerApi({ coffre, env = process.env, fetcher = fetch }) {
  let secretCache;
  async function secret() { // signs sessions and seals keys; created once, never leaves the private store
    if (env.ATELIER_SECRET?.length >= 32) return env.ATELIER_SECRET; if (secretCache) return secretCache;
    await coffre.ecrire('secret', { s: jeton() + jeton() }); return (secretCache = (await coffre.lire('secret')).data.s);
  }
  async function modifier(k, fn, depart) {
    for (let i = 0; i < 12; i++) { const l = await coffre.lire(k), d = l ? l.data : depart(), r = await fn(d); if (r === modifier.rien) return; if (await coffre.ecrire(k, d, l?.etag)) return r; await new Promise((ok) => setTimeout(ok, 25 + Math.random() * 90 * (i + 1))); }
    refus(503, 'L’atelier est très occupé. Réessayez.');
  }
  modifier.rien = Symbol('rien');
  const lireCarnet = async () => (await coffre.lire(CARNET))?.data || neuf();
  const tx = (fn) => modifier(CARNET, fn, neuf);
  async function frein(ip, action, max, sec = 600) {
    const k = `frein/${action}/${empreinte(ip + (await secret())).slice(0, 24)}`;
    const n = await modifier(k, (d) => { if (Date.now() > d.fin) { d.n = 0; d.fin = Date.now() + sec * 1000; } return ++d.n; }, () => ({ n: 0, fin: Date.now() + sec * 1000 })); if (n > max) refus(429, 'Trop de tentatives. Réessayez un peu plus tard.');
    return () => coffre.effacer(k);
  }
  const authDe = (c) => c.config.auth || env.ATELIER_ACCES || '';
  const signer = async (s) => createHmac('sha256', await secret()).update(s).digest('base64url');
  async function session(req, c) {
    const t = /(?:^|;\s*)gf=([^;]+)/.exec(req.headers.get('cookie') || '')?.[1]; if (!t) return null; const [p, m] = t.split('.'); if (!m || !pareil(m, await signer(p))) return null;
    const s = JSON.parse(Buffer.from(p, 'base64url')); return s.fin > Date.now() && s.v === c.config.v ? s : null;
  }
  async function ouvrirSession(url, v) { const p = Buffer.from(JSON.stringify({ csrf: jeton(), fin: Date.now() + JOUR / 2, v })).toString('base64url'); return `gf=${p}.${await signer(p)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=43200${url.protocol === 'https:' ? '; Secure' : ''}`; }

  function poser(c, kind, corps, ancien) { const t = new Date().toISOString(), o = { ...corps, id: ancien?.id || randomUUID(), rev: (ancien?.rev || 0) + 1, createdAt: ancien?.createdAt || t, updatedAt: t }; if (ancien) c[kind][c[kind].findIndex((x) => x.id === o.id)] = o; else c[kind].unshift(o); return o; }
  function courant(c, kind, id, rev) { const o = c[kind].find((x) => x.id === id); if (!o) refus(404, 'Fiche introuvable.'); if (o.rev !== rev) refus(409, 'Cette fiche a changé. Rechargez la page avant de continuer.'); return o; }
  const texte = (v, n) => String(v ?? '').slice(0, n);
  function enregistrer(c, kind, b, ancien) {
    if (!b || typeof b !== 'object' || Array.isArray(b)) refus(400, 'Fiche invalide.'); const nom = kind === 'clients' ? 'name' : 'title';
    if (typeof b[nom] !== 'string' || !b[nom].trim() || b[nom].length > 200) refus(400, 'Vérifiez le nom ou le titre.');
    for (const l of ['media', 'measurements', 'payments', 'appointments', 'tags']) if (b[l] !== undefined && !Array.isArray(b[l])) refus(400, 'Fiche invalide.');
    const media = (b.media || []).map((x) => { const m = c.files[x?.id], cible = kind === 'creations' ? 'catalogue' : 'private'; if (!m || (m.scope && m.scope !== cible)) refus(400, 'Média privé ou inconnu.'); m.scope = cible; return { id: m.id, type: m.type }; });
    if (kind === 'clients') return poser(c, kind, { name: b.name.trim(), phone: texte(b.phone, 60), email: texte(b.email, 160), address: texte(b.address, 300), notes: texte(b.notes, 6000), models: texte(b.models, 6000), measurements: (b.measurements || []).slice(-60), media }, ancien);
    if (kind === 'orders') {
      if (!c.clients.some((x) => x.id === b.clientId)) refus(400, 'Choisissez une fiche client.');
      if ([b.total, ...(b.payments || []).map((x) => x?.amount)].some((v) => v != null && (!Number.isFinite(Number(v)) || v < 0))) refus(400, 'Montant incorrect.');
      return poser(c, kind, { clientId: b.clientId, title: b.title.trim(), stage: texte(b.stage, 40), due: texte(b.due, 20), total: Number(b.total) || 0, currency: texte(b.currency || 'FCFA', 12), notes: texte(b.notes, 8000), payments: (b.payments || []).slice(0, 200), appointments: (b.appointments || []).slice(0, 200), media }, ancien);
    }
    if (!CATEGORIES.includes(b.category) || (b.tags || []).some((t) => !CATEGORIES.includes(t))) refus(400, 'Sélectionnez une catégorie.');
    if (b.published && (!media.length || b.category === 'À vérifier')) refus(400, 'Vérifiez la catégorie et ajoutez un visuel avant publication.');
    return poser(c, kind, { ...(ancien?.statique ? { statique: true } : {}), title: b.title.trim(), description: texte(b.description, 2000), category: b.category, tags: b.tags || [], media, cover: (media.find((m) => m.id === b.cover) || media[0])?.id, kind: 'piece', featured: b.featured === true, published: b.published === true }, ancien);
  }
  const effacerMedia = async (id) => { await coffre.effacer('media/' + id); for (const k of await coffre.lister(`media/${id}/`)) await coffre.effacer(k); };
  // ---- the studio (VPS only): new creation photos are cut out and set on the sand ground, the original is kept ----
  const prete = (f) => f?.studio === 'oui' && !f.original, rates = new Map(); let chaine = null, encore = false;
  const enAttente = (f) => !!env.STUDIO_URL && f?.type === 'image' && !f.src && !f.studio && (rates.get(f.id) || 0) < 3;
  async function preparer(f) {
    const r = await fetcher(env.STUDIO_URL, { method: 'POST', body: await coffre.lireOctets('media/' + f.id), signal: AbortSignal.timeout(200e3) }); if (!r.ok) throw new Error('studio ' + r.status); const v = await r.json();
    if (v.ok) for (const [nom, k] of [['studio', 'fond'], ['studio-p', 'mini'], ['coupe', 'coupe']]) await coffre.ecrireOctets(`media/${f.id}/${nom}`, Buffer.from(v[k], 'base64'));
    let parti = false; await tx((k) => { const m = k.files[f.id]; parti = !m; if (!m) return modifier.rien; m.studio = v.ok ? 'oui' : 'non'; if (v.ok) { m.ratio = v.ratio; m.bas = !!v.bas; } });
    if (parti) await effacerMedia(f.id); // deleted while the studio was working
  }
  function detourer() { // one queue, read from the notebook itself: a restart loses nothing
    if (!env.STUDIO_URL) return Promise.resolve(); encore = true;
    return (chaine ||= (async () => {
      while (encore) {
        encore = false; const c = await lireCarnet(), f = c.creations.flatMap((x) => x.media).map((m) => c.files[m.id]).find(enAttente); if (!f) continue; encore = true;
        try { await preparer(f); } catch (e) { rates.set(f.id, (rates.get(f.id) || 0) + 1); console.error('Détourage', e.message); await new Promise((ok) => setTimeout(ok, env.STUDIO_PAUSE ?? 5000)); }
      }
    })().catch((e) => console.error('Détourage', e.message)).finally(() => { chaine = null; }));
  }
  const visuel = (f, base) => (prete(f) ? { src: base + '/studio', thumb: base + '/studio-p', coupe: base + '/coupe', ratio: f.ratio, bas: f.bas } : { src: base, thumb: base + '/thumb' });
  const catalogue = (c) => c.creations.filter((x) => x.published).map(({ id, statique, title, description, category, tags, media, cover, featured }) => ({ id, statique: !!statique, title, description, category, tags, cover, featured, media: media.filter((m) => m.type === 'image').map((m) => { const f = c.files[m.id]; return { id: m.id, ...(f?.src ? { src: f.src, thumb: f.thumb } : visuel(f, `/visuel/${m.id}`)) }; }) }));

  const estImage = (b) => (b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg' : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'image/webp' : b.toString('latin1', 1, 4) === 'PNG' ? 'image/png' : '');
  async function deposer(f, mini) {
    const b = Buffer.from(await f.arrayBuffer()), type = estImage(b); if (!type) refus(400, 'Photo JPEG, PNG ou WebP attendue.'); if (b.length > 4.6 * 1024 * 1024) refus(413, 'Photo trop lourde.');
    const id = randomUUID(); await coffre.ecrireOctets('media/' + id, b); let thumb = false;
    if (mini?.size) { const t = Buffer.from(await mini.arrayBuffer()); if (estImage(t) && t.length < 6e5) { await coffre.ecrireOctets(`media/${id}/thumb`, t); thumb = true; } }
    return { id, type: 'image', mime: type, scope: '', mini: thumb, taille: b.length, created: Date.now() };
  }
  async function servir(req, f, variante, pub) {
    if (f.src) return new Response(null, { status: 302, headers: { location: variante === 'thumb' ? f.thumb : f.src } });
    const h = { 'content-type': f.mime, 'cache-control': pub ? 'public, max-age=3600' : 'private, max-age=600', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox" };
    const st = /^(studio|studio-p|coupe)(-export)?$/.exec(variante || '');
    if (st) { if (f.studio !== 'oui') refus(404, 'Média introuvable.'); h['content-type'] = st[1] === 'coupe' ? 'image/webp' : 'image/jpeg'; if (st[2]) h['content-disposition'] = 'attachment; filename="Grace-Fashion.jpg"'; return new Response(await coffre.lireOctets(`media/${f.id}/${st[1]}`) || refus(404, 'Média introuvable.'), { headers: h }); }
    if (variante === 'export') h['content-disposition'] = `attachment; filename="Grace-Fashion.${f.mime.split('/')[1].replace('jpeg', 'jpg')}"`;
    if (f.type !== 'video') { const b = await coffre.lireOctets('media/' + f.id + (variante === 'thumb' && f.mini ? '/thumb' : '')); return b ? new Response(b, { headers: h }) : refus(404, 'Média introuvable.'); }
    const r = /bytes=(\d+)-(\d*)/.exec(req.headers.get('range') || ''); h['accept-ranges'] = 'bytes';
    if (r) { const a = +r[1], i = Math.floor(a / PART); if (a >= f.taille) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${f.taille}` } }); const z = Math.min(r[2] ? +r[2] : Infinity, (i + 1) * PART - 1, f.taille - 1), b = await coffre.lireOctets(`media/${f.id}/${i}`); return new Response(b.subarray(a - i * PART, z - i * PART + 1), { status: 206, headers: { ...h, 'content-range': `bytes ${a}-${z}/${f.taille}` } }); }
    let i = 0; return new Response(new ReadableStream({ async pull(k) { if (i * PART >= f.taille) return k.close(); k.enqueue(new Uint8Array(await coffre.lireOctets(`media/${f.id}/${i++}`))); } }), { headers: h });
  }
  async function sauvegarder(c, raison = 'auto') {
    const nom = `${new Date().toISOString().replace(/[:.]/g, '-')}-${raison}.json`, { auth, ticket, ia, ...config } = c.config; await coffre.ecrireOctets('copies/' + nom, Buffer.from(JSON.stringify({ ...c, config })));
    const l = (await coffre.lister('copies/')).sort(); for (const k of l.slice(0, Math.max(0, l.length - 30))) await coffre.effacer(k);
  }
  const json = (v, status = 200, h = {}) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h } });

  async function route(req, ip) {
    const url = new URL(req.url), ecrit = !['GET', 'HEAD'].includes(req.method), [, zone, a, b, c2] = url.pathname.replace(/\/$/, '').split('/').map(decodeURIComponent), cle = `${req.method} ${a}${b ? '/' + b : ''}`;
    if (ecrit) { const o = req.headers.get('origin'); if (o ? o !== url.origin : req.headers.get('sec-fetch-site') !== 'same-origin') refus(403, 'Origine refusée.'); if (Number(req.headers.get('content-length')) > 6e6) refus(413, 'Envoi trop lourd.'); }
    const type = req.headers.get('content-type') || '', corps = ecrit && type.includes('json') ? await req.json().catch(() => refus(400, 'Requête invalide.')) || {} : {}, form = () => req.formData().catch(() => refus(400, 'Formulaire invalide.'));
    let c = await lireCarnet();
    if (zone === 'visuel') { const f = c.files[a]; if (!f || !c.creations.some((x) => x.published && x.media.some((m) => m.id === a))) refus(404, 'Visuel indisponible.'); return servir(req, f, b, true); }

    // ---- public ----
    if (cle === 'GET catalogue') return json({ pieces: catalogue(c), conseil: IA.cles(c.config, await secret(), env).length > 0, whatsapp: c.config.whatsapp || '' }, 200, { 'cache-control': 'public, max-age=30' });
    if (cle === 'POST requests') {
      const d = await form(); if (d.get('website')) return json({ ok: true }, 201); await frein(ip, 'demande', 10, 3600); const r = {};
      for (const k of ['name', 'phone', 'email', 'wish', 'occasion', 'date', 'colors', 'fabric', 'budget', 'measurements', 'availability', 'notes', 'piece']) { const v = d.get(k); r[k] = typeof v === 'string' ? v.trim() : ''; if (r[k].length > (['name', 'phone', 'date', 'email', 'piece'].includes(k) ? 160 : 3000)) refus(400, 'Un champ est trop long.'); }
      if (!r.name || !r.wish || !/^[+()\d.\s-]{8,40}$/.test(r.phone)) refus(400, 'Indiquez votre nom, un numéro valide et la tenue souhaitée.');
      const f = d.get('file'), m = f?.size ? { ...await deposer(f), scope: 'private' } : null;
      await tx((k) => { const p = k.creations.find((x) => x.published && (x.id === r.piece || x.title === r.piece)); const { piece, ...reste } = r; if (m) k.files[m.id] = m; poser(k, 'requests', { ...reste, notes: [p && 'Modèle repéré : ' + p.title, r.notes].filter(Boolean).join('\n'), media: m ? [{ id: m.id, type: 'image' }] : [], status: 'new' }); });
      return json({ ok: true }, 201);
    }
    if (cle === 'POST conseil') {
      const cles = IA.cles(c.config, await secret(), env), liste = catalogue(c); if (!cles.length) refus(503, 'Le conseil de style n’est pas disponible.'); if (texte(corps.evenement, 900).trim().length + texte(corps.gouts, 900).trim().length < 4) refus(400, 'Décrivez votre événement en quelques mots.');
      await frein(ip, 'conseil', 8, 3600); await frein('tous', 'conseil-jour', 300, 86400);
      return json(await IA.interroger(cles, IA.messagesConseil(corps, liste), IA.valideConseil(liste), fetcher).catch(() => refus(503, 'La conseillère est occupée. Réessayez dans un instant, ou envoyez directement votre demande.')));
    }
    const billet = (k) => { const t = corps.token; if (typeof t !== 'string' || t.length !== 43 || k.config.used >= 3 || !k.config.ticket || !pareil(k.config.ticket, empreinte(t))) refus(410, 'Lien inactif.'); return k.config.used + 1; };
    if (cle === 'POST open/check') { await frein(ip, 'cadeau', 60); return json({ number: billet(c) }); }
    if (cle === 'POST open/reveal') { await frein(ip, 'cadeau', 60); if (corps.confirm !== true) refus(400, 'Confirmation requise.'); // CADEAU_ILLIMITE=1: rehearsal on the real link, nothing is counted. Remove it before handing the gift over.
      if (env.CADEAU_ILLIMITE === '1') return json({ number: billet(c) });
      return json({ number: await tx((k) => { const n = billet(k); k.config.used = n; k.config.ticket = ''; return n; }) }); }
    const motDePasse = async () => { const ok = await frein(ip, 'acces', 10); if (!authDe(c)) refus(503, 'L’accès à l’atelier n’est pas encore configuré.'); if (!verifier(corps.password, authDe(c))) refus(401, 'Mot de passe incorrect.'); await ok(); };
    if (cle === 'POST login') { await motDePasse(); return json({ ok: true }, 200, { 'set-cookie': await ouvrirSession(url, c.config.v) }); }

    // ---- private workshop ----
    const s = await session(req, c); if (!s) refus(401, 'Connectez-vous à l’atelier.'); if (ecrit && !pareil(req.headers.get('x-csrf') || '', s.csrf)) refus(403, 'Rechargez votre session.');
    if (cle === 'GET atelier') {
      const copies = (await coffre.lister('copies/')).sort().reverse().map((k) => k.slice(7)); const dernier = copies[0] && Date.parse(copies[0].slice(0, 24).replace(/T(\d\d)-(\d\d)-(\d\d)-(\d{3})Z/, 'T$1:$2:$3.$4Z'));
      if (!dernier || Date.now() - dernier > JOUR * 0.8) await sauvegarder(c);
      const iaCles = IA.cles(c.config, await secret(), env); return json({ csrf: s.csrf, ...Object.fromEntries(LISTES.map((k) => [k, c[k].map((o) => (k === 'requests' || !o.media ? o : { ...o, media: o.media.map((m) => { const f = c.files[m.id]; return { ...m, ...(prete(f) ? visuel(f, `/api/media/${m.id}`) : { src: f?.src, thumb: f?.thumb }), ...(k === 'creations' && !f?.src ? { studio: enAttente(f) ? 'attente' : f?.studio, original: !!f?.original } : {}) }; }) }))])), gift: { used: c.config.used }, premier: !c.config.auth, whatsapp: c.config.whatsapp || '', formUrl: url.origin + '/demande/', backups: copies.map((name) => ({ name })), ia: Object.fromEntries(Object.entries(IA.FOURNISSEURS).map(([k, f]) => [k, { nom: f.nom, source: iaCles.find((x) => x.id === k)?.source || '' }])) });
    }
    if (cle === 'POST logout') return json({ ok: true }, 200, { 'set-cookie': 'gf=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0' });
    if (cle === 'POST password') { await motDePasse(); const p = corps.newPassword; if (typeof p !== 'string' || p.trim().length < 12 || p.length > 256 || p === corps.password) refus(400, 'Choisissez un nouveau mot de passe de 12 à 256 caractères.'); const h = hacher(p), v = await tx((k) => { k.config.auth = h; k.config.ticket = ''; return ++k.config.v; }); return json({ ok: true }, 200, { 'set-cookie': await ouvrirSession(url, v) }); }
    if (cle === 'POST gift') { await motDePasse(); const t = jeton(); await tx((k) => { if (corps.expectedUsed !== undefined && corps.expectedUsed !== k.config.used) refus(409, 'Le compteur a changé, rechargez les réglages.'); if (k.config.used >= 3) refus(409, 'Présentation déjà réalisée.'); k.config.ticket = empreinte(t); }); return json({ url: url.origin + '/ouverture/#' + t }); }
    if (cle === 'POST contact') { const n = String(corps.whatsapp || '').replace(/\D/g, '').replace(/^00/, ''); if (n && !/^[1-9]\d{7,14}$/.test(n)) refus(400, 'Indiquez le numéro avec son indicatif, par exemple +228.'); await tx((k) => { k.config.whatsapp = n; }); return json({ ok: true }); }
    if (cle === 'POST ia') { // keys go in, and never come out again
      await motDePasse(); const S = await secret(), essai = {}, neuves = {};
      for (const [k, f] of Object.entries(IA.FOURNISSEURS)) { const v = corps[k]; if (v === undefined || v === '') continue; if (v === null) { neuves[k] = null; continue; } if (typeof v !== 'string' || !/^[\w.-]{20,300}$/.test(v.trim())) refus(400, `La clé ${f.nom} a un format inattendu.`); neuves[k] = IA.sceller(v.trim(), S); try { await IA.modeles({ id: k, ...f, cle: v.trim() }, fetcher, true); essai[k] = 'ok'; } catch (e) { essai[k] = [400, 401, 403].includes(e.status) ? 'refusee' : 'injoignable'; } }
      await tx((k) => { k.config.ia ||= {}; for (const [n, v] of Object.entries(neuves)) if (v) k.config.ia[n] = v; else delete k.config.ia[n]; }); return json({ essai });
    }
    if (cle === 'POST upload') { const d = await form(), f = d.get('file'); if (!f?.size) refus(400, 'Sélectionnez un fichier.'); const m = await deposer(f, d.get('thumb')); await tx((k) => { k.files[m.id] = m; }); return json({ id: m.id, type: m.type }); }
    if (cle === 'POST film') { // long files arrive in parts
      const d = await form(), i = Number(d.get('i')), total = Number(d.get('taille')), id = String(d.get('id') || ''), p = Buffer.from(await (d.get('part')?.arrayBuffer() || refus(400, 'Partie manquante.'))), n = Math.ceil(total / PART);
      if (!(total > 0 && total <= 60 * 1024 * 1024) || !Number.isInteger(i) || i < 0 || i >= n || p.length !== Math.min(PART, total - i * PART) || (i ? !/^[0-9a-f-]{36}$/.test(id) || c.files[id] : p.toString('latin1', 4, 8) !== 'ftyp')) refus(400, 'Vidéo MP4 de 60 Mo maximum.');
      const nid = i ? id : randomUUID(); await coffre.ecrireOctets(`media/${nid}/${i}`, p); if (i === n - 1) { const m = { id: nid, type: 'video', mime: 'video/mp4', scope: '', taille: total, created: Date.now() }; await tx((k) => { k.files[nid] = m; }); } return json({ id: nid, type: 'video' });
    }
    if (req.method === 'POST' && a === 'media' && c2 === 'studio') { await tx((k) => { const f = k.files[b]; if (f?.studio !== 'oui') refus(404, 'Média inconnu.'); f.original = corps.original === true; }); return json({ ok: true }); }
    if (req.method === 'GET' && a === 'media') { const f = c.files[b]; if (!f) refus(404, 'Média inconnu.'); return servir(req, f, c2, false); }
    if (cle === 'POST backups') { await sauvegarder(c, 'main'); return json({ ok: true }); }
    if (a === 'backups' && b) {
      if (!/^[\w-]+\.json$/.test(b)) refus(404, 'Sauvegarde introuvable.'); const o = await coffre.lireOctets('copies/' + b); if (!o) refus(404, 'Sauvegarde introuvable.');
      if (req.method === 'GET') return new Response(o, { headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'content-disposition': `attachment; filename="Grace-Fashion-${b}"` } });
      if (req.method === 'POST' && c2 === 'restore') { await motDePasse(); const v = JSON.parse(o); await sauvegarder(c, 'avant-retour');
        const perdus = new Set(v.creations.flatMap((x) => x.media).map((m) => m.id).filter((id) => !v.files[id]?.src && !c.files[id])); // photos deleted for good since that copy
        await tx((k) => {
          for (const l of LISTES) k[l] = v[l]; k.files = { ...k.files, ...v.files }; for (const id of perdus) delete k.files[id];
          for (const x of k.creations) { x.media = x.media.filter((m) => !perdus.has(m.id)); if (!x.media.some((m) => m.id === x.cover)) x.cover = x.media[0]?.id; if (!x.media.length) x.published = false; }
        }); return json({ ok: true }); }
    }
    if (a === 'clients' && c2 === 'resume' && req.method === 'POST') {
      const p = c.clients.find((x) => x.id === b) || refus(404, 'Fiche introuvable.'), cles = IA.cles(c.config, await secret(), env); if (!cles.length) refus(503, 'Branchez d’abord une clé dans les réglages.'); await frein('atelier', 'resume', 120, 86400);
      const o = c.orders.filter((x) => x.clientId === b).sort((x, y) => y.updatedAt.localeCompare(x.updatedAt)); return json(await IA.interroger(cles, IA.messagesResume(p, o, new Date().toISOString().slice(0, 10)), IA.valideResume, fetcher).catch(() => refus(503, 'Le résumé est indisponible pour le moment. La fiche complète reste juste en dessous.')));
    }
    if (['clients', 'orders', 'creations'].includes(a) && !c2 && (req.method === 'POST' || (req.method === 'PUT' && b))) { const o = await tx((k) => enregistrer(k, a, corps, b ? courant(k, a, b, corps.rev) : null)); if (a === 'creations') detourer(); return json(o, b ? 200 : 201); }
    if (req.method === 'POST' && a === 'creations' && b && c2 === 'supprimer') { // for good: the photos go too, unless another record still shows them
      const seuls = await tx((k) => {
        const x = courant(k, 'creations', b, corps.rev); k.creations = k.creations.filter((o) => o !== x); const pris = new Set(LISTES.flatMap((l) => k[l]).flatMap((o) => o.media || []).map((m) => m.id));
        const l = x.media.map((m) => m.id).filter((id) => k.files[id] && !k.files[id].src && !pris.has(id)); for (const id of l) delete k.files[id]; return l;
      });
      for (const id of seuls) await effacerMedia(id).catch((e) => console.error('Photo non effacée', e.message)); return json({ ok: true });
    }
    if (a === 'requests' && b && c2 === 'accept') return json(await tx((k) => {
      const r = courant(k, 'requests', b, corps.rev); if (r.status !== 'new') refus(409, 'Cette demande est déjà traitée.'); const client = corps.clientId ? k.clients.find((x) => x.id === corps.clientId) || refus(404, 'Client introuvable.') : enregistrer(k, 'clients', corps.client);
      const order = enregistrer(k, 'orders', { ...corps.order, clientId: client.id, media: [...r.media, ...(corps.order?.media || []).filter((m) => !r.media.some((x) => x.id === m.id))] }); poser(k, 'requests', { ...r, clientId: client.id, orderId: order.id, status: 'accepted' }, r); return { client, order };
    }));
    if (a === 'requests' && b && c2 === 'archive') return json(await tx((k) => { const r = courant(k, 'requests', b, corps.rev); return poser(k, 'requests', { ...r, status: 'archived' }, r); }));
    refus(404, 'Page introuvable.');
  }
  const traiter = async (req, ip = 'local') => { try { return await route(req, ip); } catch (e) { if (!e.http) console.error('Erreur serveur', e); return json({ error: e.http ? e.message : 'Opération impossible pour le moment.' }, e.http || 500); } };
  return Object.assign(traiter, { detourer });
}
