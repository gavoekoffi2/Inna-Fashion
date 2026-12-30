// Server for dist/ plus the API, with file storage (.donnees/, git-ignored): local preview, and production
// on a VPS behind a reverse proxy (set PROXY=1 there, never without a proxy in front).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const PROXY = process.env.PROXY === '1', HOTE = process.env.HOTE || '127.0.0.1', PORT = +(process.env.PORT || 4173), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.xml': 'application/xml' };
const { creerApi, hacher } = await import('../lib/api.mjs'), { coffreLocal } = await import('../lib/coffre.mjs');
// Local password for tests only: ATELIER_ESSAI in the environment.
if (process.env.ATELIER_ESSAI) process.env.ATELIER_ACCES ||= hacher(process.env.ATELIER_ESSAI);
const api = creerApi({ coffre: await coffreLocal(process.env.DONNEES || '.donnees') });
api.detourer(); // photos left waiting by a restart
// dist/_headers is the single source for security and cache headers (same file Netlify reads).
const regles = [];
for (const l of (await readFile('dist/_headers', 'utf8').catch(() => '')).split('\n')) {
  if (l.startsWith('/')) regles.push([l.trim(), []]);
  else if (l.trim()) regles.at(-1)?.[1].push([l.slice(0, l.indexOf(':')).trim().toLowerCase(), l.slice(l.indexOf(':') + 1).trim()]);
}
const serres = new Map(), TEXTE = new Set(['.html', '.js', '.css', '.svg', '.webmanifest', '.txt', '.xml']); // text files are sent compressed, prepared once
const entetes = (chemin) => Object.fromEntries(regles.filter(([m]) => (m.endsWith('*') ? chemin.startsWith(m.slice(0, -1)) : chemin === m)).flatMap(([, h]) => h));
createServer((q, r) => repondre(q, r).catch((e) => {
  console.error(e.message); if (!r.headersSent) r.writeHead(400); r.end();
})).listen(PORT, HOTE, () => console.log(`http://localhost:${PORT}`));

async function repondre(q, r) {
  // Behind the proxy: the visitor's address is the last one it added, and the page was served over https.
  const ip = (PROXY && q.headers['x-forwarded-for']?.split(',').at(-1).trim()) || q.socket.remoteAddress;
  const url = new URL(q.url, `${PROXY ? 'https' : 'http'}://${q.headers.host}`);
  const h = entetes(url.pathname); for (const k in h) r.setHeader(k, h[k]);
  if (PROXY) r.setHeader('strict-transport-security', 'max-age=31536000');
  if (/^\/(api|visuel)\//.test(url.pathname)) {
    const morceaux = []; let taille = 0;
    for await (const m of q) { taille += m.length; if (taille > 6e6) return r.writeHead(413).end(); morceaux.push(m); }
    const rep = await api(new Request(url, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : Buffer.concat(morceaux) }), ip);
    const s = Object.fromEntries(rep.headers), c = rep.headers.getSetCookie(); if (c.length) s['set-cookie'] = c; r.writeHead(rep.status, s); return r.end(Buffer.from(await rep.arrayBuffer()));
  }
  let f = normalize(join('dist', decodeURIComponent(url.pathname)));
  try {
    if (!(f + sep).startsWith('dist' + sep) || f.endsWith('_headers')) throw new Error('hors site');
    let e = await stat(f); if (e.isDirectory()) { f = join(f, 'index.html'); e = await stat(f); }
    const b = await readFile(f), t = TYPES[extname(f)] || 'application/octet-stream', p = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '');
    if (!PROXY) r.setHeader('cache-control', 'no-store');
    if (p) { const a = +p[1], z = Math.min(p[2] ? +p[2] : b.length - 1, b.length - 1); if (a > z) return r.writeHead(416).end();
      r.writeHead(206, { 'content-type': t, 'content-range': `bytes ${a}-${z}/${b.length}`, 'accept-ranges': 'bytes', 'content-length': z - a + 1 }); return r.end(b.subarray(a, z + 1)); }
    if (TEXTE.has(extname(f))) {
      r.setHeader('vary', 'accept-encoding');
      if (/\bgzip\b/.test(q.headers['accept-encoding'] || '')) { let c = serres.get(f); if (c?.date !== e.mtimeMs) serres.set(f, c = { date: e.mtimeMs, z: gzipSync(b, { level: 9 }) }); r.writeHead(200, { 'content-type': t, 'content-encoding': 'gzip', 'content-length': c.z.length }); return r.end(c.z); }
    }
    r.writeHead(200, { 'content-type': t, 'content-length': b.length, 'accept-ranges': 'bytes' }); r.end(b);
  } catch { r.writeHead(404, { 'content-type': TYPES['.html'] }); r.end(await readFile('dist/404.html')); }
}
