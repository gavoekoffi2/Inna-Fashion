// The score is played as five synchronised stems. The place you are in decides who plays.
const PETIT = matchMedia('(pointer: coarse)').matches; // phones: lighter tracks, and a third of the memory
const PISTES = ['air', 'kora', 'balafon', 'pas', 'cloche'], BOUCLE = 38.4;
const MELANGE = { // threshold, royal blue, bags, flowers, runway, creator, rest of the site
  air: [0.95, 0.8, 0.65, 1.05, 0.5, 1.0, 0.6], kora: [0.85, 0.9, 0.7, 0.95, 0.72, 1.0, 0.55], balafon: [0, 0.35, 0.95, 0.3, 0.85, 0.12, 0],
  pas: [0, 0.55, 0.75, 0.12, 1.0, 0.1, 0], cloche: [0, 0.0, 0.3, 0, 1.0, 0, 0],
};
let ctx, sortie, filtre, vent, gains = {}, notes = [], charge = null, actif = false, position = 0, bruit;
const lerp = (a, b, t) => a + (b - a) * t;

function corde(m) { // plucked string for the interface: every strip of the wardrobe is a kora string
  const sr = ctx.sampleRate, f = 440 * 2 ** ((m - 69) / 12), N = Math.round(sr / f - 0.5), n = Math.floor(sr * 1.7), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), g = 10 ** (-3 / (f * 1.9)), l = new Float32Array(N + 1);
  let p = 0; for (let i = 0; i < N; i++) { p = 0.55 * p + 0.45 * (Math.random() * 2 - 1); l[i] = p; }
  for (let i = 0, k = 0, z = 0; i < n; i++) { const y = l[k]; d[i] = y * Math.min(1, i / 30) * Math.min(1, (n - i) / 2000); l[k] = g * (0.62 * y + 0.38 * z); z = y; k = (k + 1) % N; }
  let mx = 0; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] *= 0.8 / mx; return b;
}
function preparer() {
  ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback', ...(PETIT && { sampleRate: 32000 }) });
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 2.4; comp.attack.value = 0.02; comp.release.value = 0.3;
  sortie = ctx.createGain(); sortie.gain.value = 0; filtre = ctx.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 420; filtre.Q.value = 0.4;
  filtre.connect(sortie); sortie.connect(comp); comp.connect(ctx.destination);
  const n = ctx.sampleRate * 2; bruit = ctx.createBuffer(1, n, ctx.sampleRate); const d = bruit.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = bruit; s.loop = true; f.type = 'bandpass'; f.frequency.value = 520; f.Q.value = 0.5; vent = ctx.createGain(); vent.gain.value = 0; s.connect(f); f.connect(vent); vent.connect(sortie); s.start(); vent.f = f;
  notes = [53, 57, 60, 65, 67, 69, 72, 74, 77, 79, 81, 84, 86, 89].map(corde);
}
async function charger() {
  const bufs = await Promise.all(PISTES.map((p) => fetch(`/m/${PETIT ? 't/' : ''}son/${p}.mp3`).then((r) => { if (!r.ok) throw new Error(p); return r.arrayBuffer(); }).then((b) => ctx.decodeAudioData(b))));
  const t = ctx.currentTime + 0.12;
  PISTES.forEach((p, i) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = bufs[i]; s.loop = true; s.loopStart = 0.08; s.loopEnd = 0.08 + BOUCLE; g.gain.value = 0; s.connect(g); g.connect(filtre); s.start(t, 0.1); gains[p] = g; });
  regler(position, 3);
}
function regler(pos, tc = 1.1) {
  const i = Math.min(5, Math.floor(pos)), t = Math.min(1, pos - i);
  for (const p of PISTES) gains[p]?.gain.setTargetAtTime(lerp(MELANGE[p][i], MELANGE[p][i + 1], t), ctx.currentTime, tc);
}
let voulu = false;
export const son = {
  get actif() { return actif; },
  surEtat: null,
  // Ask for sound: the first gesture unlocks it, even before the tracks are downloaded.
  vouloir() { voulu = true; },
  async allumer(ouvert) {
    voulu = true;
    try {
      if (!ctx) preparer(); await ctx.resume(); if (!voulu) return; actif = true; son.surEtat?.(true); charge ||= charger(); sortie.gain.setTargetAtTime(0.3, ctx.currentTime, 0.7);
      if (ouvert) filtre.frequency.setTargetAtTime(18000, ctx.currentTime, 0.5); await charge;
    } catch { charge = null; }
  },
  eteindre() { voulu = actif = false; son.surEtat?.(false); if (ctx) { sortie.gain.setTargetAtTime(0, ctx.currentTime, 0.25); setTimeout(() => { if (!actif) ctx.suspend(); }, 1300); } },
  ouvrir() { if (!ctx) return; const t = ctx.currentTime; filtre.frequency.cancelScheduledValues(t); filtre.frequency.setValueAtTime(420, t); filtre.frequency.exponentialRampToValueAtTime(18000, t + 3.2); son.froisser(1); },
  suivre(pos, v) { position = pos; if (!ctx || !actif) return; if (Math.abs(pos - (suivi.p ?? -9)) > 0.02) { suivi.p = pos; regler(pos); } vent.gain.setTargetAtTime(Math.min(0.10, v * 0.055), ctx.currentTime, 0.25); vent.f.frequency.setTargetAtTime(380 + v * 420, ctx.currentTime, 0.3); },
  note(i, force = 0.5) { if (!ctx || !actif || !notes.length) return; const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(); s.buffer = notes[((i % notes.length) + notes.length) % notes.length]; g.gain.value = 0.34 * force; p.pan.value = Math.max(-0.7, Math.min(0.7, (i - 6) / 9)); s.connect(g); g.connect(p); p.connect(sortie); s.start(); },
  froisser(force = 0.6) { if (!ctx || !actif) return; const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = bruit; f.type = 'bandpass'; f.Q.value = 0.8; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(3200, t + 0.35); f.frequency.exponentialRampToValueAtTime(900, t + 1.1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13 * force, t + 0.22); g.gain.exponentialRampToValueAtTime(0.0008, t + 1.2); s.connect(f); f.connect(g); g.connect(sortie); s.start(t, Math.random()); s.stop(t + 1.3); },
  fete() { [0, 2, 4, 6, 8, 9, 11, 13].forEach((n, i) => setTimeout(() => son.note(n, 0.9), i * 95)); },
};
const suivi = {};
// Browsers refuse to start the sound outside a gesture: the first touch, click or key starts it. The sound button handles itself.
for (const t of ['pointerdown', 'pointerup', 'touchend', 'keydown']) addEventListener(t, (ev) => { if (!voulu || ev.target.closest?.('#son') || (ctx && ctx.state !== 'suspended')) return; try { if (!ctx) preparer(); ctx.resume(); } catch { /* no sound on this device */ } }, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (!ctx || !actif) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });
