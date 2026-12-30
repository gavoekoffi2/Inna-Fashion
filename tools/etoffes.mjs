// Redraws the maison's real prints as crisp, seamless 1024 px cloth tiles.
// Source of each motif: the photographed garments and bags of Grâce Fashion.
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const S = 1024, OUT = 'media/tissus';
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const reset = (n) => { seed = n; };
const P = (pts) => pts.map((p) => p.map((v) => +v.toFixed(1)).join(',')).join(' ');
const poly = (pts, fill) => `<polygon points="${P(pts)}" fill="${fill}"/>`;
// Repeats an element on the nine neighbouring tiles so that it wraps seamlessly.
const wrap = (el) => [-S, 0, S].flatMap((x) => [-S, 0, S].map((y) => `<g transform="translate(${x} ${y})">${el}</g>`)).join('');

function ikat() { // Vert et or: stepped zigzag, olive on pale lilac
  const g = [], w = S / 4, h = S / 6, n = 13;
  for (let c = 0; c < 4; c++) for (let r = 0; r < 6; r++) for (let i = 0; i < n; i++) {
    const t = Math.abs(i - (n - 1) / 2) / ((n - 1) / 2), y = r * h + (i * h) / n;
    const half = w * (0.17 + 0.3 * (1 - t)), cx = c * w + w / 2;
    const j = Math.round(rnd() * 5);
    g.push(`<rect x="${cx - half - j}" y="${y}" width="${half * 2 + j * 1.6}" height="${h / n + 0.6}" fill="${i % 3 ? '#8b8a16' : '#767608'}"/>`);
    for (let k = 0; k < 5; k++) g.push(`<rect x="${cx - half + rnd() * half * 1.9}" y="${y + 2}" width="${8 + rnd() * 24}" height="2.4" fill="#c9bd35" opacity=".75"/>`);
  }
  return ['#ece6ef', g.join('')];
}

function triangles(light, green, navy, dark) { // Vert graphique: hourglass triangles
  const g = [], n = 8, s = S / n;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x * s, Y = y * s, c = [X + s / 2, Y + s / 2], a = [X, Y], b = [X + s, Y], d = [X + s, Y + s], e = [X, Y + s];
    const odd = (x + y) % 2;
    g.push(poly([a, b, c], odd ? light : green), poly([e, d, c], odd ? light : green), poly([a, e, c], odd ? navy : dark), poly([b, d, c], odd ? green : navy));
  }
  for (let i = 0; i <= n; i++) g.push(`<path d="M0 ${i * s}H${S}M${i * s} 0V${S}" stroke="${navy}" stroke-width="5"/>`);
  return [navy, g.join('')];
}

function vigne() { // Anses tressées: indigo ground, light-blue vines, garnet leaves
  const g = [], leaf = (x, y, a, k) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})"><path d="M0 0C-26-18-30-54-8-70 0-80 6-66 10-76 34-66 34-20 0 0Z" fill="#4a1030" stroke="#79c4f2" stroke-width="5"/><path d="M-6-22C-12-36-8-52-2-58 2-46 2-34-6-22ZM10-24C8-38 12-50 18-54 22-42 18-32 10-24Z" fill="#f0a83c"/><circle cx="1" cy="-10" r="3.4" fill="#f0a83c"/></g>`;
  for (let c = 0; c < 4; c++) {
    const x0 = c * S / 4 + S / 8, amp = 74, f = (y) => x0 + amp * Math.sin((y / S) * Math.PI * 4 + c * Math.PI);
    let d = `M${f(-40)} -40`;
    for (let y = -30; y <= S + 40; y += 10) d += `L${f(y).toFixed(1)} ${y}`;
    g.push(`<path d="${d}" fill="none" stroke="#6cbcf0" stroke-width="8"/><path d="${d}" fill="none" stroke="#1b2f93" stroke-width="2.4"/>`);
    for (let i = 0; i < 12; i++) {
      const y = i * S / 12, side = i % 2 ? 1 : -1, x = f(y), ex = x + side * 40, ey = y - 14;
      g.push(wrap(`<path d="M${x} ${y}Q${x + side * 34} ${y + 8} ${ex} ${ey}" fill="none" stroke="#6cbcf0" stroke-width="5"/>${leaf(ex, ey, side * 24 + (rnd() - 0.5) * 30, 1.12 + rnd() * 0.2)}<circle cx="${x - side * 30}" cy="${y + 12}" r="5" fill="#e23b5e"/><circle cx="${x - side * 44}" cy="${y + 26}" r="3.2" fill="#6cbcf0"/>`));
    }
  }
  return ['#142a86', g.join('')];
}

function bogolan() { // Sac bogolan: patches of rust motifs, ivory and ochre markings
  const g = [], n = 4, s = S / n, R = '#bd5a30', K = '#1d1419';
  const bars = (x, y) => { let o = ''; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) for (let k = 0; k < 4; k++) { const q = s / 3, X = x + a * q + 10, Y = y + b * q + 10, L = q - 20; o += (a + b) % 2 ? `<rect x="${X + k * L / 4 + 3}" y="${Y}" width="8" height="${L}" fill="${R}"/>` : `<rect x="${X}" y="${Y + k * L / 4 + 3}" width="${L}" height="8" fill="${R}"/>`; } return o; };
  const zig = (x, y) => { let o = ''; for (let k = 0; k < 3; k++) { let d = ''; for (let i = 0; i <= 6; i++) d += `${i ? 'L' : 'M'}${x + 46 + k * 76 + (i % 2 ? 26 : -20)} ${y + 12 + i * (s - 24) / 6}`; o += `<path d="${d}" fill="none" stroke="${R}" stroke-width="13"/>`; for (let i = 0; i < 3; i++) o += `<circle cx="${x + 84 + k * 76}" cy="${y + 46 + i * 78}" r="7" fill="${R}"/>`; } return `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="${x} ${y} ${s} ${s}">${o}</svg>`; };
  const tri = (x, y) => { let o = ''; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const q = s / 3, X = x + a * q, Y = y + b * q; o += poly([[X + 10, Y + q - 10], [X + q - 8, Y + q / 2], [X + 10, Y + 10]], R); } return o; };
  const dia = (x, y) => { let o = ''; for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const q = s / 4, X = x + a * q + q / 2, Y = y + b * q + q / 2; o += poly([[X, Y - 25], [X + 25, Y], [X, Y + 25], [X - 25, Y]], R) + poly([[X, Y - 10], [X + 10, Y], [X, Y + 10], [X - 10, Y]], K); } return o; };
  const blot = (x, y, base, ink2) => { let o = `<rect x="${x + 3}" y="${y + 3}" width="${s - 6}" height="${s - 6}" fill="${base}"/>`; for (let i = 0; i < 26; i++) { const X = x + 22 + rnd() * (s - 44), Y = y + 20 + rnd() * (s - 40), a = 9 + rnd() * 15, m = 9; let p = []; for (let k = 0; k < m; k++) { const t = k / m * 6.283, r = a * (0.6 + rnd() * 0.8); p.push([X + Math.cos(t) * r * 1.2, Y + Math.sin(t) * r]); } o += poly(p, i % 4 ? K : ink2); } return o; };
  const kinds = [zig, blot, bars, blot, blot, bars, blot, dia, tri, blot, zig, blot, blot, dia, blot, bars];
  kinds.forEach((k, i) => { const x = (i % n) * s, y = Math.floor(i / n) * s; g.push(k === blot ? blot(x, y, i % 3 ? '#f4eee6' : '#e2ab45', i % 3 ? '#c98e2b' : '#f6efe4') : k(x, y)); });
  return [K, g.join('')];
}

function lettres() { // Épaule dévoilée: the lozenge-and-letters print, spelling the maison
  const g = [], n = 4, s = S / n, B = '#2c3fa6', W = '#f3f3f6', O = '#f2602c', N = '#141a4d';
  const L = 'GRACEFASHION'.split(''); let k = 0;
  const loz = (cx, cy, col) => poly([[cx, cy - s * 0.44], [cx + s * 0.44, cy], [cx, cy + s * 0.44], [cx - s * 0.44, cy]], col);
  const put = (cx, cy, t) => wrap(t);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x * s + s / 2, Y = y * s + s / 2, c = (x + y) % 2;
    let t = loz(X, Y, c ? O : W);
    for (let i = 0; i < 5; i++) t += `<path d="M${X - s * 0.3} ${Y - 60 + i * 30}q${s * 0.15} ${rnd() * 24 - 12} ${s * 0.3} 0t${s * 0.3} 0" stroke="${c ? '#d94a1b' : '#d9dbe8'}" stroke-width="3" fill="none"/>`;
    t += c && y % 2 ? `<circle cx="${X}" cy="${Y}" r="${s * 0.2}" fill="${N}"/>` : `<text x="${X}" y="${Y + 38}" text-anchor="middle" font-family="Rockwell, Georgia, serif" font-weight="700" font-size="112" fill="${N}">${L[k++ % 12]}</text>`;
    g.push(t);
    const X2 = x * s, Y2 = y * s;
    g.push(put(X2, Y2, loz(X2, Y2, (x + y) % 2 ? W : O) + `<circle cx="${X2}" cy="${Y2}" r="${s * 0.2}" fill="${N}"/><circle cx="${X2}" cy="${Y2}" r="${s * 0.1}" fill="${(x + y) % 2 ? O : W}"/>`));
  }
  return [B, g.join('')];
}

function feuillage() { // Feuillage: violet blades over fans of teal and gold lines
  const g = [];
  const fan = (cx, cy, a) => { let o = `<ellipse cx="0" cy="-86" rx="82" ry="118" fill="#6f7f1c"/>`; for (let i = 0; i < 9; i++) o += `<path d="M${-74 + i * 6} ${10 - i * 6}Q${-86 + i * 10} ${-190 + i * 14} 0 ${-198 + i * 20}Q${86 - i * 10} ${-190 + i * 14} ${74 - i * 6} ${10 - i * 6}" fill="none" stroke="${i % 2 ? '#e0c24a' : '#6fd0d8'}" stroke-width="${i % 2 ? 6 : 9}"/>`; return `<g transform="translate(${cx} ${cy}) rotate(${a})">${o}</g>`; };
  const blade = (cx, cy, a, k) => `<g transform="translate(${cx} ${cy}) rotate(${a}) scale(${k})"><path d="M0 0C-52-90-34-210 26-300 66-190 62-80 0 0Z" fill="#4d1fb0" stroke="#17103f" stroke-width="7"/><path d="M4-20C-6-110 6-200 26-280" stroke="#7a4be0" stroke-width="5" fill="none"/></g>`;
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) g.push([y, wrap(fan(x * S / 5 + (y % 2) * S / 10 + 40, y * S / 5 + 100, (x * 47 + y * 71) % 70 - 35))]);
  const b = []; for (let i = 0; i < 9; i++) b.push(wrap(blade((i % 3) * S / 3 + (Math.floor(i / 3) % 2) * 170 + 60, Math.floor(i / 3) * S / 3 + 230, i * 53 % 120 - 60, 1.12)));
  return ['#27506a', g.map((v) => v[1]).join('') + b.join('')];
}

function broderie() { // Bleu royal: gold embroidered bands on royal blue
  const g = [], G = '#e9b045', D = '#b97a1c', n = 4, w = S / 2, h = S / n;
  const st = (d, k = 11) => `<path d="${d}" fill="none" stroke="${D}" stroke-width="${k + 4}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${G}" stroke-width="${k}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#fff0bd" stroke-width="${k}" stroke-dasharray="2 5" opacity=".5"/>`;
  for (let c = 0; c < 2; c++) {
    const cx = c * w + w / 2, r = 116;
    for (const x of [cx - r, cx - r + 18, cx + r - 18, cx + r]) g.push(st(`M${x} -20V${S + 20}`, 7));
    for (let y = 6; y < S; y += 22) g.push(`<circle cx="${cx - r + 9}" cy="${y}" r="4.6" fill="#fff0bd"/><circle cx="${cx + r - 9}" cy="${y}" r="4.6" fill="#fff0bd"/>`);
    for (let i = 0; i < n; i++) {
      const y = i * h + h / 2, R = 62, a = [], b = [];
      g.push(st(`M${cx - r + 20} ${y - h / 2 + 8}H${cx + r - 20}`, 7), st(`M${cx - r + 20} ${y - h / 2 + 26}H${cx + r - 20}`, 5));
      for (let k = 0; k < 4; k++) { const t = k * Math.PI / 2; a.push([cx + Math.cos(t) * R, y + 8 + Math.sin(t) * R]); b.push([cx + Math.cos(t + 0.785) * R * 0.94, y + 8 + Math.sin(t + 0.785) * R * 0.94]); }
      const cl = (p) => `M${p.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}Z`;
      g.push(st(cl(a), 9), st(cl(b), 9), `<circle cx="${cx}" cy="${y + 8}" r="13" fill="${G}"/>`);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const X = cx + sx * 72, Y = y + 8 + sy * 66; g.push(st(`M${X} ${Y}c${sx * 22} ${sy * -6} ${sx * 24} ${sy * 26} ${sx * 4} ${sy * 22}c${sx * -14} ${sy * -4} ${sx * -8} ${sy * -16} ${sx * 2} ${sy * -12}`, 7)); }
    }
  }
  return ['#213399', g.join('')];
}

function terre() { // Terre et nuit / Noir et or: ivory brush marks on warm earth
  const g = [], n = 6, s = S / n, W = '#f8ead4';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const X = x * s, Y = y * s, k = (x * 2 + y * 3) % 5, j = () => rnd() * 6 - 3;
    const l = (a, b, c, d) => `<path d="M${X + a + j()} ${Y + b + j()}L${X + c + j()} ${Y + d + j()}" stroke="${W}" stroke-width="${9 + rnd() * 4}" stroke-linecap="round"/>`;
    if (k === 0) g.push(l(28, 28, 142, 142), l(142, 28, 28, 142));
    if (k === 1) for (let i = 0; i < 4; i++) g.push(l(24, 30 + i * 38, 146, 30 + i * 38));
    if (k === 2) for (let i = 0; i < 4; i++) g.push(l(30 + i * 38, 24, 30 + i * 38, 146));
    if (k === 3) for (let i = 0; i < 9; i++) g.push(`<circle cx="${X + 38 + (i % 3) * 48}" cy="${Y + 38 + Math.floor(i / 3) * 48}" r="${9 + rnd() * 4}" fill="${W}"/>`);
    if (k === 4) g.push(l(28, 50, 85, 24), l(85, 24, 142, 50), l(28, 96, 85, 70), l(85, 70, 142, 96), l(28, 142, 85, 116), l(85, 116, 142, 142));
  }
  return ['#c0612f', g.join('')];
}

const all = {
  ikat, vigne, bogolan, lettres, feuillage, broderie, terre,
  triangles: () => triangles('#dcea84', '#1f8a4e', '#122a3d', '#0f5c3a'),
};
await mkdir(OUT, { recursive: true });
for (const [name, make] of Object.entries(all)) {
  reset(name.length * 97 + 5);
  const [bg, body] = make();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}"><rect width="${S}" height="${S}" fill="${bg}"/>${body}</svg>`;
  const img = sharp(Buffer.from(svg));
  const out = await img.webp({ quality: 82 }).toFile(`${OUT}/${name}.webp`);
  console.log(name, Math.round(out.size / 1024) + ' Ko');
}
