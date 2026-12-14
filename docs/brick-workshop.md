# Brick Workshop

Jeu proposé par l'utilisateur (prototype fourni le 14/12/2026), intégré tel quel avec quelques corrections.
**C'est un POC** : il sert de maquette (idée, mécaniques). Pour en faire un vrai jeu, le reconstruire sur le socle (comme le Sable de Minuit) plutôt que le rapiécer (règle Ref_coding § 1).
Fichier unique : `jeux/brick-workshop.html`. Appli installable : `jeux/brick-workshop.webmanifest`, icônes `icons/brick-workshop-*.png`.

## Boucle de jeu
1. On frotte une brique sale (canvas de saleté effacé au doigt) jusqu'à 100 % : +10 × valeur.
2. « Ranger dans le bac » : la brique va dans le bac de sa couleur (rouge, jaune, bleu, blanc).
3. On pose les briques sur le plan de la maquette (toucher un emplacement ou un bac) : +15 × valeur par brique.
4. Maquette pleine : bonus 100 × n° × valeur, maquette suivante (3 modèles qui tournent).
5. Améliorations : éponge (rayon de frottage), robot laveur (frotte tout seul toutes les 0,4 s), valeur des briques.

Sauvegarde : `localStorage['brickWorkshopSave']`, fusionnée avec l'état par défaut au chargement.

## Corrections faites à l'intégration (1.0.0)
- Une maquette pleine pouvait être validée deux fois (bonus double, maquette sautée) : verrou `completing`.
- Une sauvegarde incomplète cassait le jeu : fusion avec l'état par défaut.
- Mode « site pour ordinateur » de Brave (zoom de pwa.js) : la hauteur 100dvh était multipliée par le zoom, le bas du jeu sortait de l'écran ; `fitHeight()` cale la hauteur sur l'écran réel (1.0.2).
- Messages en français (« brique bleue » au lieu de « BLUE »), emoji décoratifs retirés, bouton ↻, garde-fou double tap, PWA.
