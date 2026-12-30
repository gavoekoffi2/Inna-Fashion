# Grâce Fashion : contexte du projet

Site immersif pour Grâce Fashion, maison de couture africaine (tenues, sacs, coiffes et accessoires sur mesure).

## Les deux versions

Le site a été commencé avec Codex. La branche `claude` part d'une copie de ce travail, prise le 30 décembre 2026, pour développer une seconde version et comparer les deux ensuite. La branche `main` et le dossier de travail de Codex ne sont pas modifiés.

## Cahier des charges

Niveau attendu : très haut de gamme, immersif, animations fluides et soignées, sur mobile comme sur ordinateur.

- **Identité** : nom « Grâce Fashion » (le dépôt garde le nom Inna-Fashion). Créer un logo, un monogramme, une palette, une typographie et une animation du logo.
- **Photos** : traitement de niveau studio, détourage quand il sert l'image, retrait des doublons. Aucune personne régénérée ni déformée. Remplacer l'arrière-plan naturel de la photo de la tenue bleue brodée.
- **Portrait** : la créatrice à sa machine à coudre est la pièce maîtresse, avec une mise en scène particulière.
- **Vidéo** : trois vidéos d'amateur du défilé à nettoyer et monter comme un défilé de grande maison.
- **Catégories** : mariage, dot et cérémonies, tenues coordonnées, soirée, femme, homme, enfant, sacs, coiffes et accessoires.
- **Ouverture** : animation d'un cadeau qui s'ouvre, trois fois au total (deux essais, puis la présentation), ensuite plus jamais.
- **Atelier privé** : clientes, mensurations et leur historique, commandes par étapes (demande, mesures, tissu, confection, essayage, retouches, livraison), rendez-vous, paiements, rappels, publication ou masquage des réalisations, visuels prêts pour WhatsApp.
- **Demande de commande** : un lien permanent à copier ou partager, dont les réponses arrivent dans l'atelier.
- **Messages** : WhatsApp préparé puis validé à la main ; l'automatisation viendra plus tard.
- **Références** : https://github.com/juliobsz/skills et https://github.com/MengTo/Skills
- **Mise en ligne** : Netlify s'il est connecté, sinon GitHub Pages en attendant.

Une partie de ces points existe déjà dans le code ; chacun reste à vérifier à l'écran. La version statique retire le cadeau, les demandes et l'atelier : ceux-ci demandent le serveur, lancé en local ou hébergé.

## Organisation

- Node.js 24.12 ou plus, Express 5, SQLite intégré à Node, `sharp` pour les images. `ffmpeg` et `ffprobe` pour les vidéos, Python pour les sauvegardes.
- `server.mjs` : serveur et API. `store.mjs` : base de données et mot de passe. `media.mjs` : traitement des médias. `archive.mjs` : sauvegardes.
- `web/index.html`, `maison.js`, `maison.css` : la vitrine.
- `web/atelier.html`, `atelier.js`, `atelier.css` : l'espace privé de la créatrice.
- `web/cadeau.js`, `cadeau.css` : une présentation cadeau ouverte par un lien à usage unique.
- `tools/import.mjs` : import initial des photos. `tools/portfolio.mjs` : export statique de la vitrine. `tools/restore.mjs` : restauration d'une sauvegarde.

## Lancer le site

```
npm ci
npm start
```

Le site s'ouvre sur `http://127.0.0.1:3727`, l'atelier sur `/atelier`. Au premier démarrage, le mot de passe est écrit dans un fichier `Premier accès.txt` du dossier de données.

Variables : `GRACE_DATA` (données privées, par défaut `D:/Grace-Prive/maison`), `GRACE_SOURCES` (photos d'origine, par défaut `D:/Grace-Prive`), `GRACE_ORIGIN` (adresse HTTPS publique), `PORT`.

## Ce qui n'est pas dans le dépôt

Photos, vidéos, base de données, sauvegardes et mots de passe restent sur l'ordinateur d'origine. Un clone du dépôt démarre donc avec une vitrine vide.

## Ce qui est fait (d'après le code, sans essai complet)

- Vitrine : accueil animé, catalogue filtrable, fiche de chaque création, portrait de la créatrice, film.
- Demande sur mesure avec photo d'inspiration.
- Atelier protégé par mot de passe : clientes, commandes, paiements, demandes, créations, sauvegardes.
- Export statique de la vitrine seule, sans formulaire ni accès privé, et sans le défilé, qui montre aussi des enfants.

## Ce qui reste à faire

- Mettre en ligne : la version statique sur GitHub Pages n'est pas publiée depuis ce dépôt ; Netlify n'était pas connecté.
- Héberger le serveur complet (HTTPS, `GRACE_ORIGIN`) pour recevoir les demandes en ligne.
- Lancer l'import initial sur le vrai dossier de données (`npm run import`).
- Vérifier l'origine et l'autorisation des visuels classés « À vérifier » avant de les publier.
- Écrire les tests : `npm test` est déclaré mais le dossier `test/` est vide. `npm run build` pointe vers `tools/build.mjs`, qui n'existe pas.
- Refaire le design et les animations de la version `claude`.
