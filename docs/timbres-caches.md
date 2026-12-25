# Timbres cachés (prototype)

Page : `jeux/timbres-caches.html` (affichage) · décors, cachettes et tirage : `jeux/timbres-caches.js` (sans affichage, testé par Node) · appli installable : `jeux/timbres-caches.webmanifest`.
Idée de l'utilisatrice, prototype lancé le 25/12/2026. But : savoir si c'est amusant sur le téléphone. Si c'est mou, on jette.

Avis de l'utilisatrice le 25/12/2026 sur la 0.1 (6 objets, timbre qui apparaît à la fin) : elle aime bien, mais demande au moins 30 objets, 6 à la fois, et le timbre suivant présent dès le début, plus petit et intégré au décor. Fait en 0.2.
La 0.2 : « c'est super », 3 ou 4 niveaux de plus demandés. Fait en 0.3 (4 décors, 14 objets).

## Règles
- Une enveloppe avec un timbre → on le touche, la vue plonge dans son image → **30 objets** à trouver, **6 affichés à la fois** : chaque objet trouvé laisse sa case au suivant (`cases`).
- **Le timbre suivant est là dès le début**, tout petit et teinté par le décor. Il ne s'ouvre que quand les 30 objets sont trouvés ; avant, il dit combien il en manque.
- Les 30 objets sont tous dans l'image dès le début. En toucher un qui n'est pas encore dans la liste ne compte pas, le jeu dit de retenir l'endroit.
- 7 décors qui bouclent, dans l'ordre : serre, récif, bibliothèque, confiserie, village des champignons, grenier aux jouets, observatoire. Le septième timbre ramène au premier, au tour suivant, avec d'autres objets et d'autres cachettes.
- Un doigt pour glisser, deux pour zoomer (jusqu'à 6 fois). L'image carrée dépasse de l'écran sur les côtés : il faut se déplacer pour tout voir.
- Chaque timbre porte le nom court (`court`) et le numéro du décor vers lequel il mène (avant la 0.3.1 : « MINUIT 3 » partout, pris pour le numéro du niveau).
- Pas de chrono, pas de pénalité pour un toucher à côté. Indice illimité : une zone large, puis l'endroit exact si on redemande.

## Comment c'est fait
- **Les objets ne sont pas dans l'image du décor** : ils sont ajoutés un par un, donc leur place est connue et change. `fondu()` leur donne la couleur et la lumière du coin, une ombre s'ils sont posés (`p`, y = le sol),
  ou fait repasser les parties claires devant s'ils sont dans le feuillage (`f`), sans jamais cacher plus de 28 % de l'objet.
- `tirage(tour, n)` : toujours le même pour un tour donné (on peut fermer et revenir). 30 cachettes parmi plus de 70 par décor, 30 objets parmi 75 ; deux décors de suite n'ont aucun objet en commun (d'un tour à l'autre, si).
- `paquet(tour, n)` : les 3 premiers décors (`ANCIENS`) piochent toujours dans les 61 premiers objets (`VIEUX`), pour que les parties commencées en 0.2 restent justes. Un test compare l'empreinte de leurs tirages.
- Seules les images utiles (décor en cours et suivant) restent en mémoire, les autres sont libérées par `prepare()`.
- **Plongée** : l'image du timbre est la vraie scène suivante, dessinée en petit, avec son propre petit timbre dedans (`apercu`). La caméra finit exactement sur la vue de départ de cette scène, le changement ne se voit pas. La position suit 1/zoom et non le temps, sinon la cible part de l'écran.
- La scène suivante se prépare par petits paquets d'objets, pour ne pas figer l'image.
- Rien n'est redessiné quand rien ne bouge. Cadence et netteté par `Jeu` (économie d'énergie dans les réglages). Pas de son ; vibration coupée par défaut.
- Sauvegarde : `localStorage`, clé `timbresCaches`, `v: 2` (tour, décor, objets trouvés dans l'ordre). Une sauvegarde 0.1 garde son tour et son décor, l'image en cours est à refaire.
  Ajouter un décor à la fin de `DECORS` et des objets à la fin d'`OBJETS` ne casse rien pour les 3 premiers décors. Changer des cachettes ou l'ordre d'`OBJETS` change ce qui est caché dans la partie en cours : remettre `faits` à zéro (passer à `v: 3`).

## Ajouter un décor
1. Générer l'image et l'agrandir (prompts et méthode dans `docs/images-flux.md`), l'ajouter à `tools/build-timbres-caches.py`, relancer le script (les noms donnés après le dossier limitent ce qui est refait).
2. Ajouter une entrée à `DECORS` : 70 à 100 cachettes (40 au minimum) et 5 emplacements de timbre, sur des coins où un objet peut tenir. Se servir d'une grille par-dessus l'image, puis regarder toutes les cachettes remplies avant de publier.

## Tests
- `jeux/tests/timbres-caches.test.js` (lancé à la publication).
- `jeux/tests/outils/timbres-caches-robot.js` : joue un tour complet dans la vraie page, `ORDI=1` pour le mode ordinateur de Brave.

## Limites connues
- Certains objets sont très discrets quand la couleur du coin est proche (foulard rouge ou parapluie rose dans le corail).
- Quelques objets ont l'air un peu flottants quand la cachette est accrochée devant des livres.
