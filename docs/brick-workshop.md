# Brick Workshop

Jeu proposé par l'utilisateur : POC d'une autre IA (« Studio Edition », fourni le 15/12/2026), intégré tel quel avec des corrections.
**C'est un POC** : il sert de maquette (idée, mécaniques). Pour en faire un vrai jeu, le reconstruire sur le socle (comme le
Sable de Minuit) plutôt que le rapiécer (règle Ref_coding § 1).

Fichier unique : `jeux/brick-workshop.html`. Appli installable : `jeux/brick-workshop.webmanifest`, icônes `icons/brick-workshop-*.png`.
Sauvegarde : `localStorage['brickWorkshopStudioSave']` (la première version utilisait `brickWorkshopSave`, abandonnée).

## Boucle de jeu
1. Une scène en canvas (400 × 408 en coordonnées logiques) : maquette 3D isométrique en haut, casier à 5 bacs
   (rouge, jaune, bleu, blanc, spécial), carton de briques sales, plateau de lavage avec la brosse.
2. On frotte la brique du plateau : à 100 %, elle va dans son bac (+12 × valeur). Bac plein : elle est revendue (+6 × valeur).
3. On touche un emplacement de la maquette ou un bac pour poser une brique (+20 × valeur). Maquette finie : bonus 150 × n° × valeur.
4. Jet d'eau : nettoie la brique d'un coup, se recharge en 20 s.
5. Améliorations : brosse rapide (rayon), capacité des bacs (5, puis +3 par niveau), valeur des pièces. 3 maquettes qui tournent.

## Corrections faites à l'intégration
- Maquette validée des dizaines de fois (le rendu, rappelé à chaque frottement, relançait la validation) : verrou `finishing`.
- Bac plein : la brique propre restait bloquée sur le plateau, et si sa couleur n'était plus demandée, le jeu était coincé. Elle est revendue.
- Jet d'eau gratuit et illimité (le frottage ne servait plus à rien) : recharge de 20 s.
- « Réinitialiser » effaçait tout au premier appui : il faut toucher deux fois.
- Sauvegarde fusionnée avec l'état par défaut ; canvas net sur écran haute densité.
- Tout tient dans l'écran, y compris en mode ordinateur de Brave (`fitLayout()`, hauteur = `innerHeight / zoom`).
- Pièces 🪙 au lieu d'euros, icônes Phosphor (pause, lecture, goutte) au lieu d'emoji et de caractères, bouton ↻, PWA.
- Bouton pause retiré (rien ne tourne tout seul) ; voile bleu d'Android au toucher supprimé (`-webkit-tap-highlight-color`) (1.1.1).
