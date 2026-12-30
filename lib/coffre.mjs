// Storage. The whole notebook is one document guarded by its etag, so two devices can never overwrite each other.
import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';

export function coffreNetlify() {
  const s = getStore({ name: 'atelier', consistency: 'strong' });
  return {
    async lire(k) { const r = await s.getWithMetadata(k, { type: 'json' }); return r && { data: r.data, etag: r.etag }; },
    async ecrire(k, v, etag) { const r = await s.setJSON(k, v, etag ? { onlyIfMatch: etag } : { onlyIfNew: true }); return r.modified; },
    async lireOctets(k) { const r = await s.get(k, { type: 'arrayBuffer' }); return r && Buffer.from(r); },
    async ecrireOctets(k, b) { await s.set(k, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); },
    async lister(p) { return (await s.list({ prefix: p })).blobs.map((b) => b.key); },
    async effacer(k) { await s.delete(k); },
  };
}

export async function coffreLocal(dossier) { // same contract on the disk, for development and tests
  const { mkdir, readFile, writeFile, readdir, rm } = await import('node:fs/promises'), { join } = await import('node:path');
  await mkdir(dossier, { recursive: true }); const f = (k) => join(dossier, encodeURIComponent(k)), e = (b) => createHash('sha1').update(b).digest('hex'); let file = Promise.resolve();
  const lis = (k) => readFile(f(k)).catch(() => null);
  return {
    async lire(k) { const b = await lis(k); return b && { data: JSON.parse(b), etag: e(b) }; },
    ecrire(k, v, etag) { const p = file.then(async () => { const b = await lis(k); if (etag ? !b || e(b) !== etag : b) return false; await writeFile(f(k), JSON.stringify(v)); return true; }); file = p.catch(() => {}); return p; },
    lireOctets: lis, async ecrireOctets(k, b) { await writeFile(f(k), b); },
    async lister(p) { return (await readdir(dossier)).map(decodeURIComponent).filter((n) => n.startsWith(p)); },
    async effacer(k) { await rm(f(k), { force: true }); },
  };
}
