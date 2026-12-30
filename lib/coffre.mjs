// Storage. The whole notebook is one document guarded by its etag, so two devices can never overwrite each other.
import { createHash } from 'node:crypto';

export async function coffreLocal(dossier) { // same contract on the disk, for development and tests
  const { mkdir, readFile, writeFile, readdir, rm, rename } = await import('node:fs/promises'), { join } = await import('node:path');
  await mkdir(dossier, { recursive: true }); const f = (k) => join(dossier, encodeURIComponent(k)), e = (b) => createHash('sha1').update(b).digest('hex'); let file = Promise.resolve();
  const lis = (k) => readFile(f(k)).catch(() => null);
  // Write beside, then rename: a power cut never leaves a half-written notebook.
  const pose = async (k, b) => { await writeFile(f(k) + '~', b); for (let i = 0; ; i++) { try { return await rename(f(k) + '~', f(k)); } catch (x) { if (i > 40 || !['EPERM', 'EBUSY', 'EACCES'].includes(x.code)) throw x; await new Promise((ok) => setTimeout(ok, 5 + i)); } } }; // Windows refuses while someone reads
  return {
    async lire(k) { const b = await lis(k); return b && { data: JSON.parse(b), etag: e(b) }; },
    ecrire(k, v, etag) { const p = file.then(async () => { const b = await lis(k); if (etag ? !b || e(b) !== etag : b) return false; await pose(k, JSON.stringify(v)); return true; }); file = p.catch(() => {}); return p; },
    lireOctets: lis, ecrireOctets: pose,
    async lister(p) { return (await readdir(dossier)).filter((n) => !n.endsWith('~')).map(decodeURIComponent).filter((n) => n.startsWith(p)); },
    async effacer(k) { await rm(f(k), { force: true }); },
  };
}
