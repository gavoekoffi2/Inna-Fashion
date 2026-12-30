// Netlify Blobs storage, same contract as coffreLocal. Kept apart so a plain server needs no package.
import { getStore } from '@netlify/blobs';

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
