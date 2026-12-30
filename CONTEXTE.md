# Grâce Fashion, version « Suivez le fil » (branche `claude`)

Site immersif de haute couture et atelier privé pour la maison Grâce Fashion. Cadeau de fin d'année 2027 destiné à la créatrice.

Deux versions existent en parallèle. Celle-ci vit uniquement dans la branche `claude`. L'autre, faite avec Codex, appartient à la branche `main` : **ne jamais pousser ici vers `main`**, ni toucher à son dossier. Le premier commit de cette branche contient la base de départ de Codex.

## L'idée

Une aiguille d'or tire un fil sur une route de lin sable, entre des dunes. Défiler, c'est voyager : lettres géantes GRÂCE, bleu royal, sacs, fleurs de satin, défilé filmé, créatrice à sa machine. Ensuite viennent le vestiaire (chaque création est une corde de kora), les étapes de la confection et le formulaire.

- Fond café et sable partout, celui du studio de Codex. Ni noir, ni gris, ni fond multicolore.
- Les personnes photographiées ne sont jamais régénérées ni déformées : seulement détourées et posées sur le fond.
- Encre `#1c2161`, fil `#c9801b`, corail `#b93a24`, sable `#e3cdb9`. Polices Ojuju et Hanken Grotesk.
- Musique originale composée par `tools/musique.py`, en cinq pistes qui changent selon le lieu.

## Ce qui est fait

- `site/` : pages, styles, voyage 3D (Three.js), vestiaire, fiches, formulaire, bouton WhatsApp, version sans 3D et mouvement réduit.
- `/ouverture/#jeton` : le cadeau. Trois ouvertures en tout, comptées par le serveur : deux essais, puis la présentation. Seul le geste volontaire compte.
- `/atelier/` : clients, mesures et historique, commandes par étapes, rendez-vous, versements, demandes, créations publiées ou masquées, messages WhatsApp préparés, copies quotidiennes, réglages.
- `lib/api.mjs` : toute l'API. `lib/coffre.mjs` : Netlify Blobs en ligne, fichiers en local. `netlify/functions/api.mjs` : point d'entrée.
- `lib/ia.mjs` : conseil de style dans le formulaire et résumé de la cliente dans l'atelier. Groq d'abord, Gemini prend le relais en cas de panne, de quota ou de réponse inutilisable. Les modèles sont choisis dans la liste donnée par chaque service. Noms, numéros, courriels et adresses sont retirés avant l'envoi. Sans clé, ces deux fonctions restent cachées.
- `test/api.test.mjs` : accès, demandes, conflits, cadeau, mot de passe, relais IA, films, copies.

## Ce qui n'est pas dans le dépôt

Le dépôt est public. Photos, film, musique et numéro (`media/`), carnet local (`.donnees/`), accès (`.prive/`) et clés sont ignorés par git. Ils sont envoyés vers Netlify depuis la machine. Les outils `tools/*.py` et `tools/film.sh` refont `media/` à partir du dossier privé de la maison.

## Travailler

```
npm install
npm test
npm run build
npm start      # http://localhost:4173
```

`ATELIER_ESSAI=… npm start` ouvre l'atelier local avec un mot de passe d'essai.

## Mettre en ligne

**VPS (site principal depuis le 30 décembre 2026) : https://grace-fashion.srv1305401.hstgr.cloud**

Dossier `/opt/grace-fashion` du VPS : `docker-compose.yml` (copie de `vps/`), `dist/`, `lib/`, `tools/serve.mjs`, `site/data/`, `donnees/` (carnet de l'atelier, à ne pas effacer) et `.env` (`ATELIER_ACCES`, `ATELIER_SECRET`, jamais dans le dépôt). Traefik existant, réseau `web`. Ce serveur héberge de nombreux autres projets : ne toucher qu'au conteneur `grace-fashion`.

Pour mettre à jour : `URL=https://grace-fashion.srv1305401.hstgr.cloud npm run build`, envoyer `dist/`, `lib/`, `tools/serve.mjs` et `site/data/` sans toucher à `donnees/` ni `.env`, puis `docker compose restart`. Si le certificat reste « TRAEFIK DEFAULT CERT », `docker compose up -d` après un `docker compose stop` relance la demande.

L'ancienne copie Netlify ci-dessous a ses propres données : ne pas utiliser le cadeau ni l'atelier sur les deux.

### Netlify (ancienne copie)

`dist/` doit être construit sur la machine qui possède `media/`, puis envoyé : `URL=https://… npm run build`, puis `netlify deploy --prod --no-build`. Un déploiement automatique depuis GitHub n'aurait pas les photos.

Site : https://grace-fashion-couture.netlify.app (projet Netlify `grace-fashion-couture`, première publication le 30 décembre 2026).

État au 30 décembre 2026 : le crédit mensuel gratuit du compte Netlify est épuisé, donc les nouvelles publications sont refusées jusqu'au 8 janvier 2027 ou jusqu'à un changement d'offre. Le commit « Keep an early entrance click and load the scene before the music » n'est pas encore en ligne. Une publication coûte 15 crédits sur 300 par mois : tester en local et grouper les corrections. Si le crédit tombe à zéro, Netlify peut suspendre tous les sites du compte.

Variables Netlify, toutes secrètes :

- `ATELIER_ACCES` : empreinte scrypt du premier mot de passe. Il est remplacé dès qu'un nouveau est choisi dans les réglages.
- `ATELIER_SECRET` : au moins 32 caractères, signe les sessions et chiffre les clés IA. Le changer rend les clés enregistrées illisibles.
- `GROQ_API_KEY`, `GEMINI_API_KEY` : facultatives. Sinon, les clés se collent dans Atelier > Réglages.

## À faire ou à confirmer

- **Détourage automatique** (VPS seulement) : conteneur `grace-studio` (`vps/studio/`, modèle IS-Net, Apache 2.0), sans accès à Internet, environ 0,8 Go de mémoire pendant 6 à 10 s par photo. Chaque photo ajoutée à une création est détourée et posée sur le fond sable ; l'original est gardé et se remet d'un geste dans la fiche. Si le contour est douteux ou le sujet coupé, la photo reste telle quelle. Les 10 dernières créations publiées dont la case « Montrer dans la visite 3D » est cochée (elle l'est d'avance) se tiennent debout dans l'étape « Nouveautés », par rangées de 2 (téléphone) ou 3 (ordinateur) au-delà de trois. Après une modification de `vps/studio/` : copier le dossier dans `/opt/grace-fashion/studio`, puis `docker compose up -d --build grace-studio`. Dans la commande de vérification, ne toucher qu'aux conteneurs `grace-*`.
- **Supprimer un modèle** : bouton dans la fiche, avec confirmation. La fiche et ses photos envoyées sont effacées, sauf une photo qui sert ailleurs. Une ancienne sauvegarde ramène la fiche, pas les photos effacées. Les images livrées avec le site restent dans `/m/`.
- **Téléphones et connexions faibles** : `media/t/` contient des copies légères des images, du film et de la musique. Après tout ajout ou changement dans `media/`, relancer `node tools/leger.mjs` (ffmpeg requis) avant la construction. Avant l'ouverture, seul le nécessaire est chargé ; en 2G/3G le film du défilé reste une image fixe. `tools/serve.mjs` compresse les fichiers texte.
- La copie d'essai a le même mot de passe de départ que l'atelier principal et `CADEAU_ILLIMITE=1`.
- **Avant de remettre le cadeau** : les ouvertures sont illimitées depuis le 30 décembre 2026 (démonstrations). Retirer `CADEAU_ILLIMITE=1` de `/opt/grace-fashion/.env` sur le VPS, puis `docker compose up -d`.
- Accord des personnes photographiées avant une diffusion large. Trois pièces publiées viennent de photos « à vérifier » chez Codex : tenue cuivrée (photo 8), vert graphique (38 et 39) et bleu lagon (40).
- « Duo fleuri » montre les deux jeunes sœurs de la créatrice en entier, à la demande du commanditaire (30 décembre 2026) : accord de leurs parents à confirmer.
- Pas de page d'entrée (demande du commanditaire) : la visite s'ouvre seule et la musique est active par défaut. Les navigateurs interdisent le son avant un premier geste : il part au premier toucher. Le bouton haut-parleur coupe le son, et ce choix est gardé pendant la visite.
- Limites et règles de confidentialité de Groq à relire sur son site. L'offre gratuite de Gemini peut utiliser les textes reçus pour améliorer ses produits.
- Nom de domaine, si la maison en veut un.
