# Idées de jeux — feuille de route

Liste des idées de jeux mobiles pas encore codées, triées par ordre conseillé. Écrite le 14/12/2026 à partir de la liste de l'utilisateur (15 concepts + 4 maquettes). Quand un jeu démarre, il reçoit sa propre fiche `docs/<jeu>.md` et sa ligne dans le sommaire de `CLAUDE.md`, et sort de cette liste.

Mis à jour le 23/12/2026 : Bus Jam est lancé (prototype, `docs/bus-jam.md`), l'Atelier de briques existe déjà (Brick Workshop).

## Constats avant de se lancer

- **La liste d'origine a des doublons.** Une fois fusionnés, il reste 12 idées (voir plus bas) : Moon Cleaner, la bibliothèque, Harvest & Pack, Knit & Unravel et les autocollants apparaissaient chacun deux fois.
- **Le goulot, c'est l'art, pas le code.** Un prototype jouable se code vite ; ce qui prend du temps, c'est d'avoir de beaux visuels (le quota Flux est limité, voir `docs/images-flux.md`). Règle : chaque prototype démarre avec des formes dessinées en SVG/CSS ; les images Flux viennent après, une fois que le jeu est amusant.
- **Les maquettes montrent le résultat final, pas le MVP.** Un jeu à trois phases (nettoyer, trier, assembler : les briques) est trois jeux en un : à garder pour plus tard, en commençant par une seule phase.
- **Pas d'APK ni de Godot.** Ce point de la liste technique est déjà réglé : le site est servi par GitHub Pages, chaque jeu est une PWA installable (voir `CLAUDE.md`). Rien à faire.
- **Un jeu = une boucle de 30 secondes qui donne envie de recommencer.** Si le prototype n'amuse pas au bout de 2 minutes sur le téléphone, on le jette sans regret et on passe au suivant.

## Ordre conseillé

### Prototype n°1 — L'Atelier d'étiquettes (Sticker & Label Studio)
- **Boucle** : une commande arrive (forme, couleur, vernis) → on la crée, on pèle le film et on colle l'étiquette sur un colis → on emballe → l'argent paie imprimante, papiers spéciaux, table plus grande.
- **Pourquoi en premier** : le glisser-déposer au doigt est le geste le plus naturel sur mobile, les formes se dessinent en SVG (pas besoin d'images), et la boucle incrémentale est simple (vitesse, taille, automatisation).
- **Risque** : si le collage n'est qu'un « glisse au bon endroit », il devient vite répétitif. À tester d'abord : pelage du film, précision du collage (droit/de travers), commandes variées.
- **MVP** : 1 geste (coller) + 3 améliorations (vitesse, taille, automatisation).

### Puzzles sur grille — victoires rapides
À faire dans l'ordre, car ils partagent le moteur du Sable chill (grille, pièces, couches de dépendance). Vérifier dans `docs/sable-chill.md` ce qui est vraiment réutilisable avant de promettre « 70 % ».
1. **Knit & Unravel** : libérer des bobines coincées dans l'ordre exact des fils superposés.
2. **Layer Peel** : retirer des plaques superposées, une plaque ne sort que si rien ne la recouvre et si sa voie de sortie est libre.
3. **Les fauteuils du bus** (idée de l'utilisatrice, ajoutée le 23/12/2026) : placer les passagers dans un bus aux fauteuils de couleur, chacun sur un fauteuil de la sienne.
   Geste à confirmer avec elle avant de coder ; piste : faire glisser les fauteuils pour ouvrir un chemin depuis la porte. Les animaux de Bus Jam (`docs/bus-jam.md`) pourraient resservir.
- Idée de fond : générer les niveaux par code (un niveau est valide s'il est soluble), pas à la main.

### Moon Cleaner (nettoyage spatial)
- **Boucle** : rover à une main, aspire la poussière et les cristaux → rayon, vitesse, mini-drones autonomes.
- **Point de vigilance** : « des millions de particules » ne se dessinent pas une à une sur un téléphone. On compte la poussière comme un nombre et on n'anime qu'un échantillon à l'écran. À valider tôt sur un vrai appareil (Galaxy S23 Ultra, Brave).

### La Bibliothèque vivante (Cozy Archive Sorter)
- **Boucle** : sortir les livres des cartons, les dépoussiérer au doigt, les ranger sur des étagères selon une règle (couleur, taille, fresque sur les tranches) → plumeau plus rapide, étagères plus grandes, chouettes qui rangent seules.
- Deux jeux en un (nettoyage + tri) : commencer par le tri avec règles cachées, ajouter le plumeau ensuite.

### Cozy Room Stickers (pièces isométriques)
- **Boucle** : coller les meubles sur leurs silhouettes, dans un ordre logique de superposition (tapis avant table, table avant lampe).
- Très dépendant de l'art isométrique : à faire après que l'Atelier d'étiquettes ait réglé la mécanique de collage (réutilisable).

### Les timbres cachés (idée de l'utilisatrice, ajoutée le 25/12/2026)
- **Boucle** : un timbre à l'écran → la vue zoome dedans et l'image du timbre devient le décor → on y cherche des objets cachés → le dernier objet à trouver est un nouveau timbre → la vue zoome dedans : niveau suivant.
- **Pourquoi ça accroche** : l'enchaînement sans menu ni écran de fin, chaque image étant cachée dans la précédente.
- **Point de vigilance, l'art** : tout le jeu tient dans les images, et il faut savoir exactement où est chaque objet. Piste : un décor (Flux ou dessiné) sur lequel le code pose des objets détourés, plutôt que des objets déjà fondus dans l'image. Les positions sont alors connues et peuvent changer d'une partie à l'autre.
- **Autres points à régler** : la netteté pendant le zoom (l'image du timbre suivant doit être chargée d'avance), des objets assez gros pour le doigt sur 384 px de large (ou un décor qu'on déplace), et une aide quand on est bloqué. Pas de minuteur.
- **MVP** : 3 timbres enchaînés, 5 objets à trouver chacun, le timbre suivant n'apparaissant qu'une fois les 5 trouvés.
- **À confirmer avec elle** : l'apparition du timbre (seulement à la fin, ou visible dès le début), et ce qui se passe après le dernier (album de timbres, ou boucle vers le premier).

### Plus tard
- **Harvest & Pack** : récolte massive + tapis de tri, proche du Moon Cleaner côté mécanique ; à faire seulement si Moon Cleaner plaît.
- **Restauration de pièces / de reliques** : nettoyage avec le bon outil selon la matière ; musée à revenus passifs.
- **Bento Blocks** : découpe au doigt de blocs pour les emboîter dans une boîte.
- **Pipe & Potion** : tuyaux coudés par gravité, fioles à remplir dans un ordre.
- **Pâtisserie & glaçage** : spirales de crème au doigt, symétrie demandée par le client.
- **Énigmes de rangement façon « A Little to the Left »** : l'établi du bricoleur, les tiroirs de curiosités (règle cachée à deviner).
- **Diorama magnétique** et **Cartes postales animées** : décors à composer ; faibles en boucle de jeu, peut-être des modes d'un autre jeu plutôt que des jeux.

## Les idées après fusion des doublons

| # | Idée | Famille | Coût de code | Coût d'art | Réutilise l'existant |
|---|---|---|---|---|---|
| 1 | Atelier d'étiquettes | tactile / incrémental | faible | faible (SVG) | non |
| 2 | Knit & Unravel | puzzle grille | faible | moyen | Sable chill |
| 3 | Layer Peel | puzzle grille | faible | moyen | Sable chill |
| 4 | Bus Jam : lancé le 23/12/2026 | puzzle grille | faible | moyen | rien au final |
| 5 | Moon Cleaner | incrémental | moyen | moyen | non |
| 6 | Bibliothèque vivante | tri / incrémental | moyen | élevé | non |
| 7 | Cozy Room Stickers | décoration | moyen | élevé (isométrique) | collage de l'Atelier |
| 8 | Atelier de briques : fait (Brick Workshop) | 3 phases | élevé | élevé | non |
| 9 | Harvest & Pack | incrémental | moyen | moyen | Moon Cleaner |
| 10 | Restauration (pièces, reliques) | nettoyage | moyen | élevé | non |
| 11 | Bento / Pipe & Potion / Pâtisserie | précision | moyen | moyen | non |
| 12 | Énigmes de rangement | logique | moyen | moyen | non |
| 13 | Les fauteuils du bus | puzzle grille | faible | faible | animaux de Bus Jam |
| 14 | Les timbres cachés | objets cachés | faible | élevé | non |

## Checklist technique d'un nouveau jeu

1. Lire `PROJECT_GUIDELINES.md` et `charte/README.md` du dépôt `croquy/Ref_coding`.
2. Page `jeux/<jeu>.html` + `jeux/<jeu>.webmanifest` + icônes `icons/<jeu>-*.png`, `const VERSION = '0.1.0'`.
3. Tout tient dans l'écran (pas de défilement), bouton ↻, pas de bouton vers l'accueil, sauvegarde en `localStorage`.
4. Tester sur 384 × 740 (Playwright, `devices['Pixel 7']`), puis sur le vrai téléphone.
5. Fiche `docs/<jeu>.md`, ligne dans le sommaire de `CLAUDE.md`, tuile sur l'accueil.
6. Publier avec `tools/publier.sh`.
