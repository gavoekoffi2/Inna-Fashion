// Server-free HTML: every page is complete before any script runs.
import { readFileSync } from 'node:fs';
import { pieces, categories } from './data/pieces.mjs';

const lettres = JSON.parse(readFileSync(new URL('./data/lettres.json', import.meta.url), 'utf8'));
export const e = (s) => String(s ?? '').replace(/[&<>"]/g, (k) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[k]);
const OPS = { m: 'M', l: 'L', q: 'Q' };
const trace = (l, k = 100, H = 70) => lettres[l].c.map(([op, a = []]) => (OPS[op] || 'Z') + a.map((v, i) => +(i % 2 ? H - v * k : v * k).toFixed(1)).join(' ')).join('');
let uid = 0;
// The mark: the G of the maison cut into five woven strips.
export function marque(cls = '', couleurs = true) {
  const id = 'b' + uid++, d = trace('G'), W = 63.6, n = 5, w = W / n, dy = [2.4, -3.6, 3, -2.8, 3.4];
  return `<svg class="marque ${cls}" viewBox="-2 -9 68 88" aria-hidden="true" focusable="false"><defs>${dy.map((_, i) => `<clipPath id="${id}${i}"><rect x="${(i * w - (i ? 0.12 : 3)).toFixed(2)}" y="-20" width="${(w + (i === 4 ? 6 : 0.24) + (i ? 0 : 3)).toFixed(2)}" height="120"/></clipPath>`).join('')}</defs>${dy.map((y, i) => `<g class="lame" style="--i:${i};--y:${y}px" transform="translate(0 ${y})"><path clip-path="url(#${id}${i})" d="${d}" fill="${couleurs && i === 3 ? 'var(--fil,#c9801b)' : 'currentColor'}"/></g>`).join('')}</svg>`;
}
export const marqueFichier = () => marque('', true).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(/currentColor/g, '#1c2161').replace(/var\(--fil,#c9801b\)/g, '#c9801b');

// The public number is private data of the maison: it lives in media/contact.json (not in the repository) or in the environment.
let numero = (process.env.WHATSAPP || '').replace(/\D/g, ''); try { numero ||= JSON.parse(readFileSync(new URL('../media/contact.json', import.meta.url), 'utf8')).whatsapp; } catch {}
const BONJOUR = 'Bonjour Grâce Fashion, je visite votre site et j’aimerais vous parler d’une tenue.';
const whatsapp = (texte, cls, label = '') => `<a class="wa ${cls}" ${numero ? `href="https://wa.me/${numero}?text=${encodeURIComponent(BONJOUR)}"` : 'hidden'} data-wa target="_blank" rel="noopener"${label ? ` aria-label="${label}"` : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg><span>${texte}</span></a>`;
const ico = {
  son: '<svg class="ondes" viewBox="0 0 28 20" aria-hidden="true"><path d="M3 10V10M8.500 10V10M14 10V10M19.500 10V10M25 10V10"/></svg>',
  jouer: '<svg viewBox="0 0 20 20" aria-hidden="true"><path class="p" d="M6 4L16 10L6 16Z"/><path class="s" d="M6 4V16M13 4V16"/></svg>',
};
const base = ({ titre, desc, corps, css = 'site', js = 'site', robots = '', canon = '/', tete = '', classe = '' }) => `<!doctype html>
<html lang="fr" class="${classe}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(titre)}</title>
<meta name="description" content="${e(desc)}">
${robots ? `<meta name="robots" content="${robots}">` : ''}
<meta name="theme-color" content="#e3cdb9">
<link rel="icon" href="/marque.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icone.png">
<link rel="manifest" href="/site.webmanifest">
<meta property="og:type" content="website"><meta property="og:locale" content="fr_FR"><meta property="og:site_name" content="Grâce Fashion">
<meta property="og:title" content="${e(titre)}"><meta property="og:description" content="${e(desc)}"><meta property="og:image" content="%ORIGINE%/partage.jpg"><meta property="og:url" content="%ORIGINE%${canon}"><meta name="twitter:card" content="summary_large_image">
${robots ? '' : `<link rel="canonical" href="%ORIGINE%${canon}">`}
<link rel="preload" href="/p/ojuju.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/p/hanken.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/${css}.css?%V%">
${tete}
</head>
<body>
${corps}
${js ? `<script type="module" src="/j/${js}.js?%V%"></script>` : ''}
</body>
</html>
`;

const img = (p, alt, extra = '') => `<img src="/m/${p}.webp" alt="${e(alt)}" ${extra}>`;
const etape = (id, n, corps, repli, hold = '') => `<section class="etape" id="${id}" data-n="${n}" ${hold ? `style="--tenue:${hold}"` : ''} aria-labelledby="t-${id}"><div class="dans"><div class="mots">${corps}</div>${repli}</div></section>`;
const demander = (id, t = 'Demander ce modèle') => `<a class="lien" href="#sur-mesure" data-modele="${id}">${t}</a>`;

export const formulaire = () => `<form class="patron" id="demande" novalidate>
  <ol class="points" aria-hidden="true"><li class="ici">Vous</li><li>La tenue</li><li>Les détails</li></ol>
  <fieldset data-pas="0"><legend>À qui avons-nous le plaisir de parler ?</legend>
    <label>Votre nom <input name="name" required maxlength="100" autocomplete="name"></label>
    <label>Votre numéro WhatsApp <input name="phone" type="tel" required maxlength="40" autocomplete="tel" inputmode="tel" placeholder="+228 …"></label>
    <label>Votre courriel <small>facultatif</small><input name="email" type="email" maxlength="160" autocomplete="email"></label>
  </fieldset>
  <fieldset data-pas="1" hidden><legend>Racontez-nous la tenue.</legend>
    <div class="choix" role="radiogroup" aria-label="Pour quelle occasion ?">${['Dot', 'Mariage', 'Cérémonie', 'Soirée', 'Tous les jours', 'Sac ou accessoire'].map((o) => `<label><input type="radio" name="occasion" value="${o}"><span>${o}</span></label>`).join('')}</div>
    <label>Ce que vous imaginez <textarea name="wish" required maxlength="1500" rows="3" placeholder="Une robe longue, des manches en dentelle…"></textarea></label>
    <p class="modele" hidden><span></span><button type="button" class="lien">Retirer</button></p>
    <div class="conseil" hidden><button type="button" class="lien" data-conseil aria-expanded="false">Une hésitation ? Demander un conseil de style</button>
      <div class="demande-conseil" hidden><label>Votre événement <input data-c="evenement" maxlength="300" placeholder="Le mariage de ma sœur, en avril"></label><label>Ce que vous aimez <textarea data-c="gouts" maxlength="500" rows="2" placeholder="Du bleu, des manches longues, rien de trop serré"></textarea></label>
        <button type="button" class="bouton petit" data-conseiller><span>Me conseiller</span></button><p class="discret">Un service d’intelligence artificielle lit ces deux réponses pour choisir dans le vestiaire. N’y écrivez ni nom ni numéro.</p><div class="propositions" role="status"></div></div></div>
    <label>Une photo qui vous inspire <small>facultatif</small><input name="file" type="file" accept="image/*"></label>
  </fieldset>
  <fieldset data-pas="2" hidden><legend>Quelques détails pour bien commencer.</legend>
    <label>Pour quelle date ? <input name="date" type="date"></label>
    <label>Couleurs aimées <input name="colors" maxlength="200"></label>
    <label>Le tissu <select name="fabric"><option value="">À définir ensemble</option><option>J’ai déjà le tissu</option><option>L’atelier le choisit avec moi</option></select></label>
    <label>Budget prévu <input name="budget" maxlength="100" placeholder="En FCFA"></label>
    <label class="large">Vos mesures, si vous les avez <input name="measurements" maxlength="600" placeholder="Poitrine, taille, bassin…"></label>
    <label class="large">Vos disponibilités pour l’essayage <input name="availability" maxlength="300"></label>
  </fieldset>
  <input type="hidden" name="piece"><label class="pot" aria-hidden="true">Site web <input name="website" tabindex="-1" autocomplete="off"></label>
  <p class="erreur" role="alert"></p>
  <div class="suite"><button type="button" class="lien" data-retour hidden>Revenir</button><button class="bouton" type="submit"><span>Continuer</span></button></div>
  <p class="discret">Vos réponses arrivent dans le carnet privé de l’atelier. Elles ne sont jamais publiées.</p>
</form>`;

const lame = (p, i) => `<li class="lame-v" data-cat="${e([p.cat, ...p.tags].join('|'))}" data-i="${i}"><button type="button" data-id="${p.id}" aria-label="${e(p.titre)}, ${e(p.cat)}">
  <span class="bande h" style="background-image:url(/m/tissus/${p.tissu}.webp);--k:${[18, 11, 24, 14, 20, 9, 16][i % 7]}%"></span>
  <span class="fond">${img(p.coupe && !p.bande ? 'coupe/' + p.coupe : 'photo/' + (p.bande || p.photo) + '-p', '', `loading="lazy" decoding="async" ${p.coupe && !p.bande ? '' : 'class="plein"'}`)}</span>
  <span class="bande b" style="background-image:url(/m/tissus/${p.tissu}.webp);--k:${[10, 20, 12, 22, 9, 19, 14][i % 7]}%"></span>
  <span class="nom"><b>${e(p.titre)}</b><small>${e(p.cat)}</small></span></button></li>`;

export const accueil = () => base({
  titre: 'Grâce Fashion, couture sur mesure', desc: 'Entrez dans la maison de couture Grâce Fashion : tenues de dot, robes, ensembles, sacs et fleurs de satin, cousus sur mesure. Une visite immersive en musique.', classe: 'sans-js',
  tete: `<script>document.documentElement.className='js';addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#entrer,#entrer-muet');if(b&&!window.__pret){window.__choix=b.id;document.documentElement.classList.add('attend')}},true)</script><script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'ClothingStore', name: 'Grâce Fashion', description: 'Maison de couture : confection de vêtements et d’accessoires, sacs et bracelets, sur mesure.', url: '%ORIGINE%/', image: '%ORIGINE%/partage.jpg' })}</script>`,
  corps: `<a class="saut" href="#creations">Aller aux créations</a>
<div class="seuil" id="seuil" role="dialog" aria-modal="true" aria-labelledby="seuil-t"><div class="etiquette">
  <i class="pt a"></i><i class="pt b"></i><i class="pt c"></i><i class="pt d"></i>
  ${marque('grande anime')}
  <p class="nom-maison" id="seuil-t">Grâce Fashion</p><p>Maison de couture</p>
  <div class="ligne-fil" role="progressbar" aria-label="Préparation de la visite" aria-valuemin="0" aria-valuemax="100"><span></span></div>
  <button class="bouton" id="entrer" type="button"><span>Entrer en musique</span></button>
  <button class="lien" id="entrer-muet" type="button">Entrer en silence</button><a class="lien" href="/?calme">Entrer sans animation</a>
</div></div>
<header class="tete"><a class="logo" href="#seuil-maison" aria-label="Grâce Fashion, retour au début">${marque()}<span>Grâce Fashion</span></a>
  <nav aria-label="Navigation principale"><a href="#creations">Créations</a><a href="#sur-mesure">Sur mesure</a>${whatsapp('WhatsApp', 'haut', 'Écrire à l’atelier sur WhatsApp')}<button type="button" id="son" aria-pressed="false" aria-label="Musique">${ico.son}</button></nav></header>
<main>
<div class="voyage" id="voyage"><canvas id="scene" aria-hidden="true"></canvas>
${etape('seuil-maison', 0, `<h1 id="t-seuil-maison">Grâce Fashion, couture sur mesure</h1><p>Une aiguille, un fil, et les tenues nées dans cet atelier. Suivez le fil, il vous emmène.</p><div class="actions"><a class="bouton" href="#sur-mesure"><span>Commander une tenue</span></a><button class="lien" type="button" data-auto>Laisser le fil me guider</button></div>`, img('coupe/vert-or', 'Femme en tenue de cérémonie vert et or, un éventail à la main', 'class="repli" fetchpriority="high"'), '40')}
${etape('bleu-royal', 1, `<h2 id="t-bleu-royal">Bleu royal</h2><p>Une tunique bleu profond assortie au pantalon. La broderie dorée descend sur un côté et souligne le poignet.</p>${demander('bleu-royal')}`, img('coupe/bleu-royal', 'Homme portant une tunique bleu roi brodée d’or', 'class="repli" loading="lazy"'))}
${etape('sacs', 2, `<h2 id="t-sacs">Anses tressées</h2><p>Vous venez de passer sous les anses. Du rotin, un tressage naturel, et deux imprimés qui se répondent.</p>${demander('anses-tressees', 'Demander un sac')}`, img('coupe/sac-vigne', 'Sac en imprimé bleu à anses rondes en rotin', 'class="repli" loading="lazy"'))}
${etape('fleurs', 3, `<h2 id="t-fleurs">Fleurs de satin</h2><p>Plissées, nouées, perlées. Des fleurs et des nœuds de couleur à porter dans les cheveux.</p>${demander('fleurs-de-satin', 'Choisir ma fleur')}`, img('coupe/fleur-corail', 'Fleur de satin corail au cœur de perles dorées', 'class="repli" loading="lazy"'))}
${etape('defile', 4, `<h2 id="t-defile">Le défilé</h2><p class="passe" aria-live="off"><span data-passe>Les créations viennent à vous.</span></p><a class="lien" href="#creations">Voir toutes les créations</a>`, `<video class="repli" src="/m/film/defile-2.mp4" poster="/m/film/defile-2.webp" muted loop playsinline controls preload="none"></video>`, '330')}
${etape('creatrice', 5, `<h2 id="t-creatrice">La créatrice</h2><p>À la machine, le mètre autour du cou. Chaque tenue que vous venez de croiser est passée entre ses mains.</p><a class="lien" href="#sur-mesure">Lui confier une tenue</a>`, img('photo/creatrice', 'La créatrice de Grâce Fashion à sa machine à coudre', 'class="repli photo" loading="lazy"'))}

${etape('nouveautes', 6, `<h2 id="t-nouveautes">Nouveautés</h2><p>Les dernières pièces sorties de l’atelier.</p><a class="lien" href="#creations">Les retrouver au vestiaire</a>`, `<div class="repli tableaux"></div>`).replace('<section ', '<section hidden ')}
</div>
<nav class="rail" aria-label="Étapes de la visite"><ol>${[['seuil-maison', 'L’entrée'], ['bleu-royal', 'Bleu royal'], ['sacs', 'Les sacs'], ['fleurs', 'Les fleurs'], ['defile', 'Le défilé'], ['creatrice', 'La créatrice'], ['nouveautes', 'Nouveautés']].map(([id, t], i) => `<li${id === 'nouveautes' ? ' hidden' : ''}><a href="#${id}" data-etape="${i}"><span>${t}</span></a></li>`).join('')}</ol><button type="button" id="auto" aria-pressed="false" aria-label="Visite automatique">${ico.jouer}</button></nav>

<section class="vestiaire" id="creations" aria-labelledby="t-creations"><div class="peigne" aria-hidden="true">${['ikat', 'vigne', 'lettres', 'terre', 'triangles', 'broderie', 'feuillage', 'bogolan', 'lettres', 'ikat', 'vigne', 'terre'].map((t, i) => `<i style="--f:url(/m/tissus/${t}.webp);--l:${[46, 82, 60, 100, 38, 74, 92, 54, 70, 88, 48, 78][i]}%"></i>`).join('')}</div>
  <div class="intro"><h2 id="t-creations">Le vestiaire</h2><p>Chaque pièce est une corde. <span class="souris">Passez dessus</span><span class="doigt">Touchez-la</span>, elle s’ouvre et elle sonne.</p></div>
  <div class="filtres" role="group" aria-label="Filtrer les créations"><button type="button" aria-pressed="true" data-f="">Tout</button>${categories.map((k) => `<button type="button" aria-pressed="false" data-f="${e(k)}">${e(k)}</button>`).join('')}${['Mariage', 'Accessoires'].map((k) => `<button type="button" aria-pressed="false" data-f="${k}" hidden>${k}</button>`).join('')}</div>
  <ul class="lames">${pieces.map(lame).join('')}</ul>
</section>

<section class="maison" aria-labelledby="t-maison"><div class="texte"><h2 id="t-maison">D’un appel à la première sortie</h2><p>La maison de couture Grâce Fashion est à votre disposition pour la confection de vêtements et d’accessoires, sacs et bracelets. Nous sommes à l’écoute de nos clientes et de nos clients, pour pouvoir les satisfaire.</p></div>
  <div class="chemin"><svg viewBox="0 0 1200 420" preserveAspectRatio="none" aria-hidden="true"><path class="sous" d="M-30 250C0 150 70 90 125 90S243 330 315 330S433 90 505 90S623 330 695 330S813 90 885 90S1003 330 1075 330S1180 230 1235 170"/><path class="fil" pathLength="1" d="M-30 250C0 150 70 90 125 90S243 330 315 330S433 90 505 90S623 330 695 330S813 90 885 90S1003 330 1075 330S1180 230 1235 170"/></svg>
  <ol>${[['Votre demande', 'Vous racontez la tenue, l’occasion, la date.'], ['Les mesures', 'Prises à l’atelier, gardées dans votre fiche.'], ['Le tissu', 'Le vôtre, ou choisi ensemble.'], ['La confection', 'Coupe, assemblage, broderie, finitions.'], ['L’essayage', 'On ajuste jusqu’à ce que tout tombe juste.'], ['La livraison', 'À la date convenue, prête à être portée.']].map(([t, d], i) => `<li class="${i % 2 ? 'creux' : 'crete'}" style="--x:${((125 + 190 * i) / 12 - 7).toFixed(2)}"><b>${t}</b><span>${d}</span></li>`).join('')}</ol></div>
</section>

<section class="sur-mesure" id="sur-mesure" aria-labelledby="t-sur-mesure"><div class="gauche"><h2 id="t-sur-mesure">Votre tenue commence ici</h2><p>Trois petits pas, et l’atelier vous rappelle sur WhatsApp.</p><div class="actions">${whatsapp('Écrire directement sur WhatsApp', 'lien')}<button type="button" class="lien" data-partager>Partager ce formulaire</button></div></div>${formulaire()}</section>
</main>
<footer>
<div class="geant" aria-hidden="true">${[...'Grâce Fashion'].map((l, i) => (l === ' ' ? '<i class="esp"></i>' : `<i style="--i:${i}">${l}</i>`)).join('')}</div><div class="bas"><p>Grâce Fashion, maison de couture</p><p>${whatsapp('WhatsApp', '')} <a href="/demande/">Formulaire de commande</a> <a href="/atelier/">Espace atelier</a></p></div></footer>
<dialog class="fiche" aria-labelledby="fiche-t"><div class="volets" aria-hidden="true">${'<i></i>'.repeat(7)}</div><div class="contenu"><button type="button" class="fermer" aria-label="Fermer"><svg viewBox="0 0 24 24"><path d="M5 5L19 19M19 5L5 19"/></svg></button><div class="vues"><figure><img alt=""></figure><div class="vignettes"></div></div><div class="texte"><small></small><h2 id="fiche-t"></h2><p></p><div class="actions"><a class="bouton" href="#sur-mesure"><span>Demander ce modèle</span></a>${whatsapp('En parler sur WhatsApp', 'lien')}</div></div></div></dialog>
<script type="application/json" id="donnees">${JSON.stringify(pieces).replace(/</g, '\\u003c')}</script>`,
});

export const demande = () => base({
  titre: 'Commander une tenue, Grâce Fashion', desc: 'Racontez votre tenue à la maison de couture Grâce Fashion. L’atelier vous rappelle sur WhatsApp.', canon: '/demande/', js: 'demande', classe: 'js page-demande',
  corps: `<header class="tete"><a class="logo" href="/" aria-label="Grâce Fashion, accueil">${marque()}<span>Grâce Fashion</span></a><nav aria-label="Navigation"><a href="/">Visiter la maison</a>${whatsapp('WhatsApp', 'haut', 'Écrire à l’atelier sur WhatsApp')}</nav></header><main><section class="sur-mesure" id="sur-mesure" aria-labelledby="t"><div class="gauche"><h1 id="t">Votre tenue commence ici</h1><p>Trois petits pas, et l’atelier vous rappelle sur WhatsApp.</p></div>${formulaire()}</section></main>`,
});

export const cadeau = () => base({
  titre: 'Un cadeau vous attend', desc: 'Un cadeau à ouvrir.', robots: 'noindex, nofollow, noarchive', canon: '/ouverture/', css: 'cadeau', js: 'cadeau', classe: 'js',
  corps: `<main class="scene"><canvas id="scene" aria-hidden="true"></canvas><p class="essai" id="essai" role="status"></p>
<div class="message" id="message"><h1>Un cadeau vous attend.</h1><p id="aide">Chargement…</p><button class="bouton" id="defaire" type="button" hidden><span>Défaire le nœud</span></button></div>
<div class="voeu" id="voeu" hidden><p>Belle année 2027</p><h2>Cette maison est à vous.</h2><p class="petit">Votre site, vos créations, votre atelier.</p><a class="bouton" id="visiter" href="/#cadeau"><span>Entrer chez Grâce Fashion</span></a></div></main>`,
});

export const perdu = () => base({ titre: 'Page introuvable, Grâce Fashion', desc: 'Cette page n’existe pas.', robots: 'noindex', js: '', classe: 'js page-demande', corps: `<main class="perdu">${marque('grande')}<h1>Le fil s’est cassé.</h1><p>Cette page n’existe pas ou n’existe plus.</p><a class="bouton" href="/"><span>Revenir à la maison</span></a></main>` });
