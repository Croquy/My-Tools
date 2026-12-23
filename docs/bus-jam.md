# Bus Jam (prototype)

Page : `jeux/bus-jam.html` (affichage) · règles et niveaux : `jeux/bus-jam.js` (sans affichage, testé par Node) · appli installable : `jeux/bus-jam.webmanifest`.
Lancé le 23/12/2026. But du prototype : savoir si c'est amusant. S'il ne l'est pas au bout de quelques minutes sur le téléphone, on le jette.

## Règles
- Toucher un bus : si rien ne lui barre la route devant lui, il sort du parking et prend le premier arrêt libre. Sinon il cogne et revient, sans pénalité.
- La file monte toute seule tant que le premier passager trouve un bus de son animal. Deux bus conviennent : le plus rempli, puis le plus à gauche.
- Bus court = 4 places, bus long = 6. Plein, il s'envole et libère l'arrêt. Autant de places que de passagers, au passager près.
- Embouteillage : plus d'arrêt libre et le premier de la file ne monte nulle part (ou parking vide avec du monde à quai).
- Pas de minuteur. Annuler sans limite. Étoile = niveau fini sans annuler, sans indice, sans arrêt en plus. Un arrêt en plus par niveau.

## Ce qui le distingue des jeux du genre
- Des passagers à caractère : les **inséparables** (dès le 6, deux places d'un coup) et les **timides** à capuche (dès le 12, seulement dans un bus vide).
- **Bus endormis** sous couverture (certains niveaux dès le 18) : animal caché tant que la voie n'est pas libre.
- Chaque couleur est un animal (8), donc lisible sans se fier à la couleur. Parkings en forme de dessin (cœur, chat, lune, sapin…), un décor tous les 10 niveaux.

## Générateur
- 40 niveaux. `tente(n, graine)` pose les bus à l'envers (chacun a sa sortie libre au moment où on le pose, donc le parking se vide toujours), tire un ordre de départ,
  écrit la file pour cet ordre, puis `verifie` rejoue la solution avec les vraies règles.
- Difficulté : `facilite` = part de parties gagnées par un joueur simulé un peu distrait. `reglages(n).cible` la fait descendre de 97 % à 12 %, plus dure tous les 10 niveaux, avec un répit après.
- `GRAINES` : la graine de chaque niveau, choisie par `node jeux/tests/outils/bus-jam-graines.js` (quelques secondes). Changer le générateur, `FORMES`, `SUITE` ou `GRAINES` change les
  niveaux : la progression (`localStorage`, clé `busJam`) est à remettre « à refaire » pour ceux qui changent.
- Indice : `resoudre` cherche une solution depuis l'état courant ; sinon il dit combien de coups annuler.

## Affichage
- Tout est dessiné par code (aucune image). Les règles avancent d'un coup, la scène suit avec une file d'événements (`evs`) : on peut toucher un autre bus sans attendre.
- Piège : deux bus peuvent viser le même arrêt à la suite. Ils y entrent dans l'ordre des départs (`rang`, `occupe`), sinon tout se fige.
- Annuler ou changer de taille recale la scène d'un coup (`scene`).

## Tests
- `jeux/tests/bus-jam.test.js` : les 40 niveaux et les règles (lancé à la publication).
- `jeux/tests/outils/bus-jam-robot.js` : joue dans la vraie page en touchant l'écran, `ORDI=1` pour le mode ordinateur de Brave.

## Si le prototype plaît
Plus de niveaux et de décors, nouveaux caractères de passagers, un vrai nom (« Bus Jam » est déjà celui d'un jeu mobile existant).
