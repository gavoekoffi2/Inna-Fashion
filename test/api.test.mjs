// The whole workshop API, exercised against a throwaway local store and two pretend AI providers.
import test from 'node:test'; import assert from 'node:assert/strict'; import { mkdtemp, readFile, readdir } from 'node:fs/promises'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { creerApi, hacher } from '../lib/api.mjs'; import { coffreLocal } from '../lib/coffre.mjs'; import * as IA from '../lib/ia.mjs';

const MDP = 'essai-' + Math.random().toString(36).slice(2), O = 'https://essai.test', pix = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AVN//2Q==', 'base64');
async function monde(etat = {}) {
  const dossier = await mkdtemp(join(tmpdir(), 'grace-')), appels = [];
  const fetcher = async (url, o = {}) => {
    if (url === 'http://studio/') { appels.push({ f: 'studio' }); if (etat.studio === 'panne') return new Response('{}', { status: 500 }); const x = pix.toString('base64'); return Response.json(etat.studio === 'non' ? { ok: false } : { ok: true, ratio: 0.4, bas: true, fond: x, mini: x, coupe: x }); }
    const f = url.includes('groq') ? 'groq' : 'gemini'; appels.push({ f, url, corps: o.body, cle: o.headers.authorization }); if (etat[f] === 'mort') throw new TypeError('réseau'); if (etat[f]) return new Response('{}', { status: etat[f] });
    if (url.endsWith('/models')) return Response.json({ data: (f === 'groq' ? ['whisper-large', 'openai/gpt-oss-120b', 'llama-3.3-70b-versatile'] : ['models/gemini-9-pro', 'models/gemini-3.1-flash-lite', 'models/gemini-3.8-flash']).map((id) => ({ id })) });
    return Response.json({ choices: [{ message: { content: etat.reponse || JSON.stringify({ message: 'Bonjour', choix: [{ id: 'bleu-royal', pourquoi: 'Broderie' }, { id: 'inconnu' }, { id: 'bleu-royal' }], demande: 'Une tunique', essentiel: 'Résumé', attention: ['Solde dû'] }) } }] });
  };
  const api = creerApi({ coffre: await coffreLocal(dossier), env: { ATELIER_ACCES: hacher(MDP), ...etat.env }, fetcher }); let cookie = '', csrf = '';
  const va = async (m, chemin, corps, h = {}) => { const form = corps instanceof FormData; const r = await api(new Request(O + chemin, { method: m, headers: { origin: O, cookie, 'x-csrf': csrf, ...(corps && !form ? { 'content-type': 'application/json' } : {}), ...h }, body: corps ? (form ? corps : JSON.stringify(corps)) : undefined }), etat.ip || '1.1.1.1'); const c = r.headers.get('set-cookie'); if (c) cookie = c.split(';')[0]; const t = r.headers.get('content-type') || ''; return { s: r.status, r, v: t.includes('json') && !r.headers.get('content-disposition') ? await r.json() : null }; };
  const entrer = async (p = MDP) => { const r = await va('POST', '/api/login', { password: p }); if (r.s === 200) csrf = (await va('GET', '/api/atelier')).v.csrf; return r; };
  return { api, va, entrer, dossier, appels, etat, sortir: () => { cookie = ''; } };
}
const demande = (x = {}) => { const f = new FormData(); for (const [k, v] of Object.entries({ name: 'Afi Mensah', phone: '+228 90 00 00 00', wish: 'Une robe', piece: 'Bleu royal', website: '', ...x })) f.set(k, v); return f; };

test('public catalogue, private data closed', async () => {
  const m = await monde(), c = (await m.va('GET', '/api/catalogue')).v; assert.equal(c.pieces.length, 14); assert.equal(c.conseil, false);
  for (const u of ['/api/atelier', '/api/media/x', '/api/backups/x']) assert.equal((await m.va('GET', u)).s, 401); for (const u of ['/api/clients', '/api/gift', '/api/ia', '/api/upload', '/api/contact']) assert.equal((await m.va('POST', u, {})).s, 401);
  assert.equal((await m.va('POST', '/api/login', { password: MDP }, { origin: 'https://ailleurs.test' })).s, 403);
});
test('request becomes client and order, stale edits are refused', async () => {
  const m = await monde(), f = demande(); f.append('file', new Blob([pix], { type: 'image/jpeg' }), 'a.jpg'); assert.equal((await m.va('POST', '/api/requests', f)).s, 201); assert.equal((await m.va('POST', '/api/requests', demande({ website: 'robot' }))).s, 201); assert.equal((await m.va('POST', '/api/requests', demande({ phone: '12' }))).s, 400);
  await m.entrer(); let a = (await m.va('GET', '/api/atelier')).v; assert.equal(a.requests.length, 1); const r = a.requests[0]; assert.match(r.notes, /Modèle repéré : Bleu royal/); assert.equal((await m.va('GET', '/api/media/' + r.media[0].id)).s, 200); assert.equal((await m.va('GET', '/visuel/' + r.media[0].id)).s, 404);
  const x = await m.va('POST', `/api/requests/${r.id}/accept`, { rev: r.rev, client: { name: r.name, phone: r.phone }, order: { title: 'Robe', total: 50000, stage: 'Demande' } }); assert.equal(x.s, 200); assert.equal(x.v.order.media.length, 1); assert.equal((await m.va('POST', `/api/requests/${r.id}/accept`, { rev: r.rev })).s, 409);
  const o = x.v.order, u = await m.va('PUT', '/api/orders/' + o.id, { ...o, stage: 'Mesures' }); assert.equal(u.s, 200); assert.equal((await m.va('PUT', '/api/orders/' + o.id, { ...o, stage: 'Tissu' })).s, 409); assert.equal((await m.va('PUT', '/api/orders/' + o.id, u.v, { 'x-csrf': 'faux' })).s, 403);
  const paquet = await Promise.all(Array.from({ length: 6 }, (_, i) => m.va('POST', '/api/clients', { name: 'Client ' + i, phone: '1' }))); assert.ok(paquet.every((p) => p.s === 201)); a = (await m.va('GET', '/api/atelier')).v; assert.equal(a.clients.length, 7);
});
test('hidden creation leaves the site, new one joins', async () => {
  const m = await monde(); await m.entrer(); const c = (await m.va('GET', '/api/atelier')).v.creations.find((x) => x.id === 'feuillage'); assert.equal((await m.va('PUT', '/api/creations/' + c.id, { ...c, published: false })).s, 200);
  const f = new FormData(); f.set('file', new Blob([pix], { type: 'image/jpeg' }), 'a.jpg'); f.set('thumb', new Blob([pix], { type: 'image/jpeg' }), 'b.jpg'); const p = (await m.va('POST', '/api/upload', f)).v; const n = await m.va('POST', '/api/creations', { title: 'Neuve', category: 'Femme', media: [p], published: true }); assert.equal(n.s, 201);
  const l = (await m.va('GET', '/api/catalogue')).v.pieces; assert.ok(!l.some((x) => x.id === 'feuillage')); const q = l.find((x) => x.title === 'Neuve'); assert.equal(q.statique, false); assert.equal(q.visite, true); assert.equal((await m.va('PUT', '/api/creations/' + n.v.id, { ...n.v, visite: false })).v.visite, false); assert.equal((await m.va('GET', '/api/catalogue')).v.pieces.find((x) => x.id === q.id).visite, false); m.sortir(); assert.equal((await m.va('GET', q.media[0].thumb)).s, 200); const faux = new FormData(); faux.set('file', new Blob(['<svg onload=alert(1)>']), 'a.svg'); await m.entrer(); assert.equal((await m.va('POST', '/api/upload', faux)).s, 400);
});
test('the gift opens exactly three times', async () => {
  const m = await monde(); await m.entrer(); for (let i = 0; i < 3; i++) {
    const vieux = (await m.va('POST', '/api/gift', { password: MDP, expectedUsed: i })).v.url.split('#')[1], t = (await m.va('POST', '/api/gift', { password: MDP, expectedUsed: i })).v.url.split('#')[1]; assert.equal((await m.va('POST', '/api/open/check', { token: vieux })).s, 410);
    for (let k = 0; k < 3; k++) assert.equal((await m.va('POST', '/api/open/check', { token: t })).v.number, i + 1); assert.equal((await m.va('POST', '/api/open/reveal', { token: t })).s, 400);
    const e = await Promise.all([1, 2, 3].map(() => m.va('POST', '/api/open/reveal', { token: t, confirm: true }))); assert.equal(e.filter((x) => x.s === 200).length, 1);
  } assert.equal((await m.va('POST', '/api/gift', { password: MDP })).s, 409); assert.equal((await m.va('GET', '/api/atelier')).v.gift.used, 3);
});
test('password change closes other sessions, guesses are slowed', async () => {
  const m = await monde(); await m.entrer(); assert.equal((await m.va('GET', '/api/atelier')).v.premier, true); assert.equal((await m.va('POST', '/api/password', { password: MDP, newPassword: 'court' })).s, 400); const n = 'nouveau-' + MDP; assert.equal((await m.va('POST', '/api/password', { password: MDP, newPassword: n })).s, 200); assert.equal((await m.va('GET', '/api/atelier')).s, 200); m.sortir(); assert.equal((await m.entrer()).s, 401); assert.equal((await m.entrer(n)).s, 200);
  let s; for (let i = 0; i < 12; i++) s = (await m.va('POST', '/api/login', { password: 'x' })).s; assert.equal(s, 429);
});
test('AI keys are sealed, Groq first, Gemini takes over', async () => {
  const m = await monde(); await m.entrer(); const K = { groq: 'gsk_' + 'a'.repeat(40), gemini: 'AIza' + 'b'.repeat(35) }; assert.equal((await m.va('POST', '/api/ia', { ...K, password: 'non' })).s, 401); const b = await m.va('POST', '/api/ia', { ...K, password: MDP }); assert.deepEqual(b.v.essai, { groq: 'ok', gemini: 'ok' });
  const a = (await m.va('GET', '/api/atelier')).v; assert.equal(a.ia.groq.source, 'atelier'); for (const f of await readdir(m.dossier)) { const t = await readFile(join(m.dossier, f), 'latin1'); assert.ok(!t.includes(K.groq) && !t.includes(K.gemini), f); } assert.ok(!JSON.stringify(a).includes('gsk_'));
  await m.va('POST', '/api/backups', {}); for (const f of (await readdir(m.dossier)).filter((x) => x.startsWith('copies'))) assert.ok(!/"(ia|auth|ticket)"/.test(await readFile(join(m.dossier, f), 'utf8')));
  assert.equal((await m.va('GET', '/api/catalogue')).v.conseil, true); const q = { evenement: 'Dot de ma sœur, appelez +228 90 11 22 33', gouts: 'du bleu, moi@mail.tg' };
  let c = await m.va('POST', '/api/conseil', q); assert.equal(c.v.par, 'Groq'); assert.equal(c.v.choix.length, 1); assert.equal(c.v.choix[0].titre, 'Bleu royal'); const envoi = m.appels.at(-1).corps; assert.ok(!envoi.includes('90 11 22') && !envoi.includes('moi@mail')); assert.match(envoi, /gpt-oss-120b/);
  for (const panne of [429, 500, 403, 'mort']) { m.etat.groq = panne; m.etat.ip = 'p' + panne; c = await m.va('POST', '/api/conseil', q); assert.equal(c.v.par, 'Gemini', String(panne)); } assert.match(m.appels.at(-1).corps, /gemini-3\.1-flash-lite/); m.etat.gemini = 429; assert.equal((await m.va('POST', '/api/conseil', q)).s, 503);
  m.etat.groq = 0; m.etat.gemini = 0; m.etat.ip = 'z'; m.etat.reponse = 'désolé'; assert.equal((await m.va('POST', '/api/conseil', q)).s, 503); m.etat.reponse = ''; await m.va('POST', '/api/ia', { groq: null, password: MDP }); assert.equal((await m.va('POST', '/api/conseil', q)).v.par, 'Gemini');
  let s; for (let i = 0; i < 9; i++) s = (await m.va('POST', '/api/conseil', q)).s; assert.equal(s, 429);
});
test('client summary leaves out name, phone and address', async () => {
  const m = await monde({ env: { GROQ_API_KEY: 'k'.repeat(30) } }); await m.entrer(); const c = (await m.va('POST', '/api/clients', { name: 'Afi Mensah', phone: '+228 90 11 22 33', address: 'Bè Kpota', notes: 'Afi aime le bleu, son numéro 90112233', measurements: [{ date: '2026-12-01', values: { 'Tour de taille': 78 }, notes: '' }] })).v;
  const r = await m.va('POST', `/api/clients/${c.id}/resume`, {}); assert.equal(r.v.essentiel, 'Résumé'); const t = m.appels.at(-1).corps; assert.ok(!/Afi|Mensah|90112233|90 11|Kpota/.test(t)); assert.match(t, /78/); assert.match(t, /cliente/);
});
test('film in parts, range requests, restore', async () => {
  const m = await monde(); await m.entrer(); const P = 3.5 * 1024 * 1024, film = Buffer.alloc(P + 5000, 7); film.write('ftyp', 4, 'latin1'); let id = ''; for (let i = 0; i < 2; i++) { const f = new FormData(); f.set('i', i); f.set('taille', film.length); f.set('id', id); f.set('part', new Blob([film.subarray(i * P, (i + 1) * P)])); const r = await m.va('POST', '/api/film', f); assert.equal(r.s, 200); id = r.v.id; }
  const r = await m.va('GET', '/api/media/' + id, null, { range: 'bytes=100-199' }); assert.equal(r.s, 206); assert.equal((await r.r.arrayBuffer()).byteLength, 100); assert.equal((await (await m.va('GET', '/api/media/' + id)).r.arrayBuffer()).byteLength, film.length);
  await m.va('POST', '/api/clients', { name: 'Gardée', phone: '1' }); await m.va('POST', '/api/backups', {}); const nom = (await m.va('GET', '/api/atelier')).v.backups.find((b) => b.name.includes('main')).name; await m.va('POST', '/api/clients', { name: 'Après', phone: '1' }); assert.equal((await m.va('POST', `/api/backups/${nom}/restore`, { password: MDP })).s, 200); assert.deepEqual((await m.va('GET', '/api/atelier')).v.clients.map((c) => c.name), ['Gardée']);
});

test('a deleted creation is gone for good with its photos, shared photos and old copies stay sound', async () => {
  const m = await monde({ env: { STUDIO_URL: 'http://studio/', STUDIO_PAUSE: 0 } }); await m.entrer();
  const photo = async () => { const f = new FormData(); f.set('file', new Blob([pix]), 'a.jpg'); f.set('thumb', new Blob([pix], { type: 'image/jpeg' }), 'b.jpg'); return { id: (await m.va('POST', '/api/upload', f)).v.id }; };
  const p = await photo(), q = await photo(), cree = async (title, media) => (await m.va('POST', '/api/creations', { title, category: 'Femme', media, published: true })).v, x = await cree('Partante', [p, q]), y = await cree('Restante', [q]); await m.api.detourer();
  const restes = async (id) => (await readdir(m.dossier)).filter((n) => n.includes(id)).length, retirer = (id, rev, h) => m.va('POST', `/api/creations/${id}/supprimer`, { rev }, h), pieces = async () => (await m.va('GET', '/api/catalogue')).v.pieces;
  await m.va('POST', '/api/backups', {}); const copie = (await m.va('GET', '/api/atelier')).v.backups.find((b) => b.name.includes('main')).name; assert.equal(await restes(p.id), 5);
  assert.equal((await retirer(x.id, 99)).s, 409); assert.equal((await retirer(x.id, x.rev, { 'x-csrf': 'faux' })).s, 403); assert.equal((await retirer(x.id, x.rev)).s, 200); assert.equal((await retirer(x.id, x.rev)).s, 404);
  assert.equal(await restes(p.id), 0); assert.equal(await restes(q.id), 5); assert.equal((await m.va('GET', `/visuel/${p.id}`)).s, 404); assert.ok(!(await pieces()).some((o) => o.id === x.id)); assert.ok((await pieces()).some((o) => o.id === y.id));
  assert.equal((await retirer('feuillage', 1)).s, 200); assert.ok(!(await pieces()).some((o) => o.id === 'feuillage'));
  assert.equal((await m.va('POST', `/api/backups/${copie}/restore`, { password: MDP })).s, 200); const l = await pieces(); assert.deepEqual(l.find((o) => o.id === x.id).media.map((o) => o.id), [q.id]); assert.ok(l.some((o) => o.id === 'feuillage'));
  m.sortir(); assert.equal((await retirer(y.id, 1)).s, 401);
});
test('new photos go through the studio, the original stays one gesture away, a failure changes nothing', async () => {
  const m = await monde({ env: { STUDIO_URL: 'http://studio/', STUDIO_PAUSE: 0 } }); await m.entrer(); const attendre = () => m.api.detourer();
  const envoyer = async (published = true) => { const f = new FormData(); f.set('file', new Blob([pix]), 'a.jpg'); const id = (await m.va('POST', '/api/upload', f)).v.id; assert.equal((await m.va('POST', '/api/creations', { title: 'Neuve', category: 'Femme', media: [{ id }], published })).s, 201); await attendre(); return id; };
  const vu = async (id) => (await m.va('GET', '/api/catalogue')).v.pieces.flatMap((p) => p.media).find((x) => x.id === id);
  const id = await envoyer(); let v = await vu(id); assert.equal(v.src, `/visuel/${id}/studio`); assert.equal(v.bas, true); for (const x of [v.src, v.thumb, v.coupe]) assert.equal((await m.va('GET', x)).s, 200);
  assert.equal((await m.va('POST', `/api/media/${id}/studio`, { original: true })).s, 200); v = await vu(id); assert.equal(v.src, `/visuel/${id}`); assert.equal(v.coupe, undefined);
  m.etat.studio = 'non'; const b = await envoyer(); assert.equal((await vu(b)).src, `/visuel/${b}`); assert.equal((await m.va('GET', `/visuel/${b}/studio`)).s, 404);
  m.etat.studio = 'panne'; const n = m.appels.filter((x) => x.f === 'studio').length, c = await envoyer(); assert.equal((await vu(c)).src, `/visuel/${c}`); assert.equal(m.appels.filter((x) => x.f === 'studio').length, n + 3);
  const cache = await envoyer(false); assert.equal((await m.va('GET', `/visuel/${cache}/coupe`)).s, 404); const nb = m.appels.length; await m.va('POST', '/api/clients', { name: 'X' }); await attendre(); assert.equal(m.appels.length, nb);
});
