# Roche to Gem — à faire

## Mardi 22/12/2026 (après la remise à zéro des quotas)
Demandé par l'utilisateur le 20/12.

1. **Vérifier tous les chiffres affichés.** Les pourcentages ne sont toujours pas cohérents. Comparer, machine par machine, trois choses :
   - le texte d'achat (`buyText` dans `jeux/roche-to-gem.html`) ;
   - la valeur écrite en fond (`drawStats`) ;
   - le vrai calcul du moteur (`jeux/roche-to-gem.js`) : `beltSpeed`, `fanSpeed`, `pistonPeriod`, `crushDps`, `robotSpeed`, `pipeReload`, `shardsPer`, `robotCap`, la vitesse de la croix, `mushCharge`, `liftMove`, `portalOpen` / `portalShut`.

   Ne pas oublier :
   - la techno « Mécanique Huilée » (+5 % par niveau sur toutes les machines) ;
   - le bonus turbo ×2 (`TURBO`), qui fausse les fonctions tant qu'il dure.

   Le broyeur a déjà été corrigé en 2.37.4 (+8 % par niveau, composé : 2 achats = +17 %).
2. **Vérifier les portes et trappes.** Les durées « ouverte / fermée » affichées doivent correspondre au vrai comportement :
   - trappe normale ;
   - trappe à coups (`pulse`, niveau 10) ;
   - porte inversée du niveau 24 (`swap`, plus la trappe jumelle `twin`) ;
   - attente quand une roche est dans le passage ; fermeture forcée au bout de 1,5 s, pour toutes les trappes depuis 2.37.6.
3. **Mieux placer les infos écrites en fond.** Jamais à moitié sur un mur et à moitié sur le fond : soit entièrement dans la zone de jeu claire, soit entièrement sur la brique. Passer les 29 niveaux en capture.

**Fait le 22/12/2026 (2.39.0)** : chiffres tirés du moteur, durées des portes et trappes affichées hors bonus, placement automatique.
