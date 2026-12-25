# Timbres cachés (prototype)

Page : `jeux/timbres-caches.html` (affichage) · décors, cachettes et tirage : `jeux/timbres-caches.js` (sans affichage, testé par Node) · appli installable : `jeux/timbres-caches.webmanifest`.
Idée de l'utilisatrice, prototype lancé le 25/12/2026. But : savoir si c'est amusant sur le téléphone. Si c'est mou, on jette.

## Règles
- Une enveloppe avec un timbre → on le touche, la vue plonge dans son image → 6 objets à trouver → un timbre apparaît alors dans le décor → on plonge dedans : décor suivant.
- 3 décors (serre, récif, bibliothèque) qui bouclent. Le troisième timbre ramène au premier, au tour suivant, avec d'autres objets et d'autres cachettes.
- Un doigt pour glisser, deux pour zoomer (jusqu'à 5 fois). L'image carrée dépasse de l'écran sur les côtés : il faut se déplacer pour tout voir.
- Pas de chrono, pas de pénalité pour un toucher à côté. Indice illimité : une zone large, puis l'endroit exact si on redemande.

## Comment c'est fait
- **Les objets ne sont pas dans l'image du décor** : ils sont ajoutés un par un, donc leur place est connue et change. `fondu()` leur donne la couleur et la lumière du coin, une ombre s'ils sont posés (`p`),
  ou fait repasser les feuilles claires devant s'ils sont dans le feuillage (`f`), sans jamais cacher plus de 28 % de l'objet.
- `tirage(tour, n)` : toujours le même pour un tour donné (on peut fermer et revenir). Les 18 objets sortent une fois chacun par tour.
- **Plongée** : l'image du timbre est la vraie scène suivante, dessinée en petit. La caméra finit exactement sur la vue de départ de cette scène, le changement ne se voit pas. La position suit 1/zoom et non le temps, sinon la cible part de l'écran.
- Rien n'est redessiné quand rien ne bouge. Cadence et netteté par `Jeu` (économie d'énergie dans les réglages). Pas de son ; vibration coupée par défaut.
- Sauvegarde : `localStorage`, clé `timbresCaches` (tour, décor, objets trouvés). Changer les cachettes ou `OBJETS` change ce qui est caché dans la partie en cours, sans rien casser.

## Ajouter un décor
1. Générer l'image (prompts dans `docs/images-flux.md`), l'ajouter à `tools/build-timbres-caches.py`, relancer le script.
2. Ajouter une entrée à `DECORS` : une quinzaine de cachettes et 5 emplacements de timbre, sur des coins où un objet peut tenir. Regarder toutes les cachettes remplies avant de publier.
3. `tirage` distribue 6 objets par décor : au-delà de 3 décors, il faut plus d'objets, ou accepter qu'un objet revienne dans un même tour.

## Tests
- `jeux/tests/timbres-caches.test.js` (lancé à la publication).
- `jeux/tests/outils/timbres-caches-robot.js` : joue un tour complet dans la vraie page, `ORDI=1` pour le mode ordinateur de Brave.

## Limites connues
- Décors en 1024 px (maximum de Flux) : un peu flous au zoom maximum, alors que les objets restent nets.
- Certains objets sont très discrets quand la couleur du coin est proche (parapluie rose dans le corail).
