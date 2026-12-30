// Builds dist/: static pages, bundles, fonts and private media (media/ is not in the repository).
import { build } from 'esbuild';
import sharp from 'sharp';
import { mkdir, writeFile, cp, rm, readFile, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import * as P from '../site/pages.mjs';

const D = 'dist', V = Date.now().toString(36), ORIGINE = (process.env.URL || 'https://grace-fashion.netlify.app').replace(/\/$/, '');
await rm(D, { recursive: true, force: true });
for (const d of ['p', 'j', 'demande', 'atelier', 'ouverture', 'm']) await mkdir(`${D}/${d}`, { recursive: true });
const page = (f, html) => writeFile(`${D}/${f}`, html.replace(/ ([?!:;»])(?=[\s<"]|$)/g, '\u00a0$1').replaceAll('%V%', V).replaceAll('%ORIGINE%', ORIGINE));
await Promise.all([page('demande/index.html', P.demande()), page('ouverture/index.html', P.cadeau()), page('404.html', P.perdu())]);
await writeFile(`${D}/marque.svg`, P.marqueFichier());
const lots = await build({ metafile: true, entryPoints: { site: 'site/js/main.js', demande: 'site/js/demande-page.js', cadeau: 'site/js/cadeau.js', atelier: 'site/atelier/atelier.js' }, bundle: true, splitting: true, format: 'esm', minify: true, target: ['es2021', 'safari15'], outdir: `${D}/j`, chunkNames: 'c-[hash]', legalComments: 'none', logLevel: 'warning' });
// The 3D engine starts downloading with the page itself instead of after four round trips.
const tot = new Set(), suivre = (f, clef) => { if (tot.has(f)) return; tot.add(f); for (const i of lots.metafile.outputs[f].imports) if (i.kind === 'import-statement' || clef) suivre(i.path); };
const voyage = Object.entries(lots.metafile.outputs).find(([, o]) => o.entryPoint === 'site/js/voyage.js')[0]; suivre(`${D}/j/site.js`); tot.delete(`${D}/j/site.js`); suivre(voyage);
await page('index.html', P.accueil().replace('</head>', [...tot].map((f) => `<link rel="modulepreload" href="/${f.slice(D.length + 1)}">`).join('') + '</head>'));
await build({ entryPoints: ['site/css/site.css', 'site/css/cadeau.css', 'site/atelier/atelier.css'], entryNames: '[name]', bundle: true, minify: true, outdir: D, external: ['/p/*', '/m/*'], target: ['chrome100', 'safari15'], logLevel: 'warning' });
const F = 'node_modules/@fontsource-variable/';
await cp(`${F}ojuju/files/ojuju-latin-wght-normal.woff2`, `${D}/p/ojuju.woff2`); await cp(`${F}hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2`, `${D}/p/hanken.woff2`);
const existe = (f) => access(f).then(() => true, () => false);
if (await existe('media/coupe')) await cp('media', `${D}/m`, { recursive: true, filter: (s) => !/\.(wav|json)$/.test(s) }); else console.warn('media/ absent : images privées non copiées');
await page('atelier/index.html', await readFile('site/atelier/atelier.html', 'utf8'));
if (await existe('media/partage.jpg')) await cp('media/partage.jpg', `${D}/partage.jpg`);
await sharp(Buffer.from(P.marqueFichier()), { density: 500 }).resize(150, 150, { fit: 'contain', background: '#e3cdb9' }).extend({ top: 15, bottom: 15, left: 15, right: 15, background: '#e3cdb9' }).png().toFile(`${D}/icone.png`);
await writeFile(`${D}/site.webmanifest`, JSON.stringify({ name: 'Grâce Fashion', short_name: 'Grâce Fashion', lang: 'fr', start_url: '/', display: 'standalone', background_color: '#e3cdb9', theme_color: '#e3cdb9', icons: [{ src: '/icone.png', sizes: '180x180', type: 'image/png' }] }));
await writeFile(`${D}/robots.txt`, `User-agent: *\nDisallow: /atelier/\nDisallow: /ouverture/\nDisallow: /api/\nSitemap: ${ORIGINE}/sitemap.xml\n`);
await writeFile(`${D}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${ORIGINE}/</loc></url><url><loc>${ORIGINE}/demande/</loc></url></urlset>`);
// Security headers. The one inline script is allowed by its fingerprint.
const inline = /<script>([^<]+)<\/script>/.exec(P.accueil())[1], h = createHash('sha256').update(inline).digest('base64');
await writeFile(`${D}/_headers`, `/*
  Content-Security-Policy: default-src 'self'; script-src 'self' 'sha256-${h}'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/p/*
  Cache-Control: public, max-age=31536000, immutable
/j/c-*
  Cache-Control: public, max-age=31536000, immutable
/m/*
  Cache-Control: public, max-age=604800
/atelier/*
  Cache-Control: no-store
  X-Robots-Tag: noindex, nofollow, noarchive
  Referrer-Policy: no-referrer
/ouverture/*
  Cache-Control: no-store
  X-Robots-Tag: noindex, nofollow, noarchive
  Referrer-Policy: no-referrer
`);
console.log('dist prêt', V, ORIGINE);
