// Lighter copies of the private media for phones: media/t/ (smaller pictures, film and music).
// Run once after adding or changing a file in media/: node tools/leger.mjs
import sharp from 'sharp';
import { readdir, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const TAILLES = { tissus: [512, 512, 74], coupe: [700, 960, 78], photo: [760, 960, 76], film: [720, 480, 74] };
for (const [d, [width, height, quality]] of Object.entries(TAILLES)) {
  await mkdir(`media/t/${d}`, { recursive: true });
  for (const f of await readdir(`media/${d}`)) if (f.endsWith('.webp') && !f.endsWith('-p.webp')) await sharp(`media/${d}/${f}`).resize({ width, height, fit: 'inside', withoutEnlargement: true }).webp({ quality, effort: 6 }).toFile(`media/t/${d}/${f}`);
}
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
ff('-i', 'media/film/defile-2.mp4', '-an', '-vf', 'scale=720:-2,fps=24', '-c:v', 'libx264', '-profile:v', 'main', '-pix_fmt', 'yuv420p', '-preset', 'slow', '-crf', '28', '-movflags', '+faststart', 'media/t/film/defile-2.mp4');
await mkdir('media/t/son', { recursive: true });
for (const p of ['air', 'kora', 'balafon', 'pas', 'cloche']) ff('-i', `media/son/${p}.mp3`, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k', `media/t/son/${p}.mp3`);
