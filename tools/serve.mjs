// Local preview: dist/ plus the same API as in production, stored in .donnees/ (git-ignored).
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';

const PORT = +(process.env.PORT || 4173), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain', '.xml': 'application/xml' };
const { creerApi, hacher } = await import('../lib/api.mjs'), { coffreLocal } = await import('../lib/coffre.mjs');
// Local password for tests only: ATELIER_ESSAI in the environment.
if (process.env.ATELIER_ESSAI) process.env.ATELIER_ACCES ||= hacher(process.env.ATELIER_ESSAI);
const api = creerApi({ coffre: await coffreLocal(process.env.DONNEES || '.donnees') });
const csp = /Content-Security-Policy: (.+)/.exec(await readFile('dist/_headers', 'utf8').catch(() => ''))?.[1]; // the same policy as online
createServer(async (q, r) => {
  if (csp) r.setHeader('content-security-policy', csp);
  const url = new URL(q.url, `http://${q.headers.host}`);
  if (/^\/(api|visuel)\//.test(url.pathname)) {
    const morceaux = []; for await (const m of q) morceaux.push(m);
    const rep = await api(new Request(url, { method: q.method, headers: q.headers, body: ['GET', 'HEAD'].includes(q.method) ? undefined : Buffer.concat(morceaux) }), q.socket.remoteAddress);
    const h = Object.fromEntries(rep.headers); const c = rep.headers.getSetCookie(); if (c.length) h['set-cookie'] = c; r.writeHead(rep.status, h); return r.end(Buffer.from(await rep.arrayBuffer()));
  }
  let f = normalize(join('dist', decodeURIComponent(url.pathname))); if (!f.startsWith('dist')) return r.writeHead(403).end();
  try { if ((await stat(f)).isDirectory()) f = join(f, 'index.html'); const b = await readFile(f), t = TYPES[extname(f)] || 'application/octet-stream', p = /bytes=(\d+)-(\d*)/.exec(q.headers.range || '');
    if (p) { const a = +p[1], z = p[2] ? +p[2] : b.length - 1; r.writeHead(206, { 'content-type': t, 'content-range': `bytes ${a}-${z}/${b.length}`, 'accept-ranges': 'bytes', 'content-length': z - a + 1 }); return r.end(b.subarray(a, z + 1)); }
    r.writeHead(200, { 'content-type': t, 'content-length': b.length, 'accept-ranges': 'bytes', 'cache-control': 'no-store' }); r.end(b);
  } catch { r.writeHead(404, { 'content-type': TYPES['.html'] }); r.end(await readFile('dist/404.html')); }
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}`));
