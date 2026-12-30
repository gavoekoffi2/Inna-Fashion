// What the workshop publishes, and whether the style advice is switched on.
export const maison = fetch('/api/catalogue').then((r) => (r.ok ? r.json() : null)).catch(() => null);
// The number can be changed in the workshop; a page may also add the piece being looked at.
export function joindre(v) { document.querySelectorAll('[data-wa]').forEach((a) => { if (v?.whatsapp) { a.href = `https://wa.me/${v.whatsapp}?text=${encodeURIComponent('Bonjour Grâce Fashion, je visite votre site et j’aimerais vous parler d’une tenue.')}`; a.hidden = false; } }); }
maison.then((v) => joindre(v));
// Three-step order form. The photo is reduced on the device before it leaves.
export async function reduire(file, max = 1600, q = 0.82) {
  if (!file?.type?.startsWith('image/')) throw new Error('Choisissez une image.');
  const src = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Error('Cette image ne peut pas être lue. Essayez en JPEG ou en PNG.'); });
  const k = Math.min(1, max / Math.max(src.width, src.height)), c = document.createElement('canvas'); c.width = Math.round(src.width * k); c.height = Math.round(src.height * k); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0, c.width, c.height); src.close?.();
  return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('Image illisible.'))), 'image/jpeg', q));
}
export function formulaire(f, { son } = {}) {
  const $ = (s) => f.querySelector(s), pas = [...f.querySelectorAll('fieldset')], points = [...f.querySelectorAll('.points li')], err = $('.erreur'), ok = $('.suite .bouton'), retour = $('[data-retour]'), mod = $('.modele'); let n = 0;
  $('[name=date]').min = new Date().toISOString().slice(0, 10);
  function aller(i, focus = true) { n = i; pas.forEach((p, k) => { p.hidden = k !== i; }); points.forEach((p, k) => p.classList.toggle('ici', k <= i)); retour.hidden = !i; $('.suite .bouton span').textContent = i === 2 ? 'Envoyer ma demande' : 'Continuer'; err.textContent = ''; if (focus) pas[i].querySelector('input:not([type=radio]), textarea')?.focus({ preventScroll: true }); son?.note?.(i * 3 + 3, 0.7); }
  const messages = { name: 'Indiquez votre nom.', phone: 'Indiquez un numéro avec au moins 8 chiffres.', email: 'Ce courriel semble incomplet.', wish: 'Décrivez la tenue en quelques mots.' };
  function valide() { for (const c of pas[n].querySelectorAll('input, textarea')) { const mauvais = !c.checkValidity() || (c.required && !c.value.trim()) || (c.name === 'phone' && c.value.replace(/\D/g, '').length < 8); c.setAttribute('aria-invalid', mauvais); if (mauvais) { err.textContent = messages[c.name] || 'Vérifiez ce champ.'; c.focus(); return false; } } return true; }
  retour.onclick = () => aller(n - 1); mod.querySelector('button').onclick = () => { mod.hidden = true; f.elements.piece.value = ''; };
  f.addEventListener('input', (ev) => { ev.target.removeAttribute('aria-invalid'); err.textContent = ''; });
  f.addEventListener('submit', async (ev) => {
    ev.preventDefault(); if (!valide()) return; if (n < 2) return aller(n + 1);
    ok.disabled = true; err.textContent = ''; $('.suite .bouton span').textContent = 'Envoi…';
    try {
      const d = new FormData(f), ph = d.get('file'); d.delete('file'); if (ph?.size) d.append('file', await reduire(ph), 'inspiration.jpg');
      const r = await fetch('/api/requests', { method: 'POST', body: d }).catch(() => { throw new Error('Connexion impossible. Vérifiez le réseau et réessayez.'); }), v = await r.json().catch(() => ({})); if (!r.ok) throw new Error(v.error || 'L’envoi a échoué. Réessayez.');
      const nom = String(d.get('name')).trim().split(/\s+/)[0], m = document.createElement('div'), h = document.createElement('h3'), p = document.createElement('p'); m.className = 'merci'; m.tabIndex = -1; h.textContent = `Merci ${nom}.`; p.textContent = 'Votre demande est dans le carnet de l’atelier. Vous serez rappelé sur votre numéro WhatsApp.'; m.append(h, p); f.replaceChildren(m); m.focus(); son?.fete?.();
    } catch (x) { err.textContent = x.message; ok.disabled = false; $('.suite .bouton span').textContent = 'Envoyer ma demande'; }
  });
  // ---- style advice: only pieces that exist in the wardrobe ----
  const bloc = $('.conseil'), zoneC = $('.demande-conseil'), ouvreC = $('[data-conseil]'), vaC = $('[data-conseiller]'), rep = $('.propositions'); maison.then((v) => { bloc.hidden = !v?.conseil; });
  ouvreC.onclick = () => { zoneC.hidden = !zoneC.hidden; ouvreC.setAttribute('aria-expanded', !zoneC.hidden); if (!zoneC.hidden) zoneC.querySelector('input').focus({ preventScroll: true }); };
  const dire = (t) => { const p = document.createElement('p'); p.textContent = t; return p; };
  zoneC.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.matches('input')) { ev.preventDefault(); vaC.click(); } });
  vaC.onclick = async () => {
    const [ev, go] = ['evenement', 'gouts'].map((k) => zoneC.querySelector(`[data-c=${k}]`).value.trim()); if ((ev + go).length < 4) { rep.replaceChildren(dire('Décrivez votre événement en quelques mots.')); return; }
    vaC.disabled = true; rep.replaceChildren(dire('Je parcours le vestiaire…'));
    try {
      const r = await fetch('/api/conseil', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ evenement: ev, gouts: go }) }).catch(() => { throw new Error('Connexion impossible. Vérifiez le réseau et réessayez.'); }), v = await r.json().catch(() => ({})); if (!r.ok) throw new Error(v.error || 'Le conseil a échoué. Réessayez.');
      rep.replaceChildren(dire(v.message), ...v.choix.map((c, i) => { const b = document.createElement('button'), im = new Image(), t = document.createElement('span'), n = document.createElement('b'), q = document.createElement('span'); b.type = 'button'; b.className = 'proposition'; b.style.setProperty('--i', i); im.src = c.image; im.alt = ''; n.textContent = c.titre; q.textContent = c.pourquoi; t.append(n, q); b.append(im, t); b.onclick = () => { rep.querySelectorAll('.proposition').forEach((x) => x.setAttribute('aria-pressed', x === b)); moi.modele({ titre: c.titre }); if (!f.elements.wish.value.trim() && v.demande) f.elements.wish.value = v.demande; son?.note?.(i * 3 + 4, 0.8); }; return b; })); son?.note?.(6, 0.7);
    } catch (x) { rep.replaceChildren(dire(x.message)); } vaC.disabled = false;
  };
  const moi = { modele(p) { if (!p) return; f.elements.piece && (f.elements.piece.value = p.titre); if (mod.isConnected) { mod.querySelector('span').textContent = `Modèle choisi : ${p.titre}`; mod.hidden = false; } } }; return moi;
}
