# Le Sable de Minuit (jeu incrémental)

Page : `jeux/sable-de-minuit.html` · économie : `jeux/sable-de-minuit.js` · appli installable : `jeux/sable-de-minuit.webmanifest`.
Feuille de route et idées en attente : `docs/sable-de-minuit-a-venir.md`. Images : `docs/images-flux.md`.

## Le jeu en bref

On creuse un désert strate par strate (12 strates, du sable blond au sable d'étoile), on verse le sable dans des sabliers
et on les vend aux rêveurs. C'est le sable du Marchand de sable ; une histoire se dévoile par chapitres (le carnet).

- **Toi** (onglet Ouvriers, en tête) : ton outil monte en niveau ; le nom change (mains nues → pelle lunaire). Le clic sert
  à démarrer (5-10 premières minutes), pas à jouer toute la partie : il doit rester **peu cher**.
- **Ouvriers** : un par strate (Tao, Lili, Bran…), à niveaux, ×2 aux paliers 10, 25 et 50, puis ×1,5 tous les 25 niveaux (75, 100, 125… jusqu'à 500) Le 1er (Tao) arrive quand
  ton outil atteint le niveau 20. Les prix montent fort d'une strate à l'autre (ouvriers ×18 par strate et ×1,10 par niveau, forage ×20 par strate ; voir « Équilibrage » plus bas) pour que tout ne se débloque pas d'un coup.
- **Forage** : ouvrir la strate suivante coûte des pièces et du temps (de 1 min à 18 h) ; il continue appli fermée.
  Le foret est limité (4 strates au départ) : il faut une tempête et des Éclats pour aller plus bas.
- **Sabliers** : l'entonnoir les remplit un par un, l'apprenti marchand les vend. À partir de 3 sabliers et d'un entonnoir
  rapide, **mode flux** : vente continue, les sabliers ne sont plus que décoratifs (on peut toucher un sablier pour changer
  son style). Chaque sablier au-delà du 3e donne +10 % au prix en flux. Les formes (Fiole, Rayé…) multiplient le prix et
  demandent un ouvrier par couleur.
- **Mon étal** : entonnoir, marchand, emplacements, Veilleur de nuit (gains hors ligne : **rien** sans lui, puis 1 h à 24 h),
  et les **améliorations** à achat unique (une réplique d'ouvrier chacune), rangées par niveau d'étal.
- **Rêveurs** : un client (petit bonhomme dans le ciel, à côté de la lune) passe environ toutes les 3 min 30, seulement
  quand le jeu est ouvert. On fabrique son sablier à la main sur une page plein écran, puis on l'envoie.
  Livré : payé ×3 et +1 réputation (×1,15 sur toutes les ventes). Accepté puis raté : −2 réputation (jamais sous 0).
  Refuser ne coûte rien.
- **Étoile filante** : passe de temps en temps, ×2 pendant 2 min si on la touche (pas d'autre étoile pendant un bonus).
- **Tempête** (onglet Étoiles, dès la 2e strate) : remet la partie à zéro contre des **Éclats de temps**, calculés sur les
  pièces gagnées depuis la dernière tempête (+2 Éclats à chaque ×10 : 316 k → 1, 1 M → 2, 100 M → 6). La 1re est possible
  vers 30 min de jeu pour 1 Éclat. L'écran conseille d'attendre que la tempête double les Éclats déjà gagnés. Elle efface pièces, sable, ouvriers, strates,
  améliorations, entonnoir, emplacements, **formes**, réputation et outil. On garde : marchand, Veilleur, histoire, Éclats,
  constellations et étoiles à niveaux. Les constellations « chaque partie commence avec… » agissent aussi tout de suite.

## Début de partie (guidage)

  Chaque Éclat gagné donne aussi +5 % au prix de vente, pour toujours (bonus passif de prestige, même dépensé).
- Le chapitre 1 affiche un encadré « Comment jouer » : creuser, verser dans le sablier, le vendre, améliorer l'outil.
- La ligne de consigne (sous le désert) est dorée et pulse tant que le joueur débute (3 premières ventes, puis jusqu'au
  1er ouvrier) ; un halo doré pulse sur le sablier à toucher. Vécu : une testeuse ne comprenait pas qu'il fallait
  remplir le sablier puis le vendre.

## Choix de l'utilisateur à respecter

- Pas de son, pas de vibration, peu d'animations. Pas de pub ni de « regarde une vidéo ».
- Pas d'emoji décoratifs : pictogrammes dessinés (`IC` et `ico()` dans la page), on garde 🪙 et 🔒.
- Pas de bouton vers l'accueil ; un bouton ↻.
- Les notifications s'affichent en bas, au-dessus des onglets.
- Textes courts, pas de numérotation façon liste (« c'est un jeu, pas un PowerPoint »).
- Toujours garder la sauvegarde des joueurs : une vieille sauvegarde se convertit dans `load()`, jamais d'effacement.

## Technique

- Sauvegarde : `localStorage` `sdm-save` ; code de sauvegarde dans ⚙. Autres clés : `sdm-tab`, `sdm-bulk`, `sdm-look`.
- `VERSION` dans la page, affichée en touchant le logo. **À chaque version, changer aussi le `?v=` de
  `<script src="sable-de-minuit.js?v=…">`** (sinon le téléphone garde l'ancien moteur en cache). `tools/publier.sh` le fait.
- Le script de la page a de très longues lignes : utiliser des commentaires `/* … */`, jamais `//`.
- Les textes contiennent des espaces insécables (avant `:`, `»`, `h`, autour de `→`) : chercher par morceaux.

## Tests et équilibrage

- Tests de l'économie : `node --test jeux/tests/*.test.js`.
- **Robot d'équilibrage** : `node jeux/tests/sim/robot.js 1200 10` joue 10 h de partie accélérée et affiche les temps
  morts, les nouvelles strates, les tempêtes et le rapport entonnoir / creusage. Mode d'emploi en tête du fichier.
  Pour comparer un réglage : copier `sable-de-minuit.js`, le modifier, lancer avec `SDM=chemin/copie.js`.
- Après chaque changement de prix ou de vitesse, relancer le robot : aucun temps mort de plus de ~15 min.
- Le robot joue sans s'arrêter ; un vrai joueur va plusieurs fois plus lentement.

## Équilibrage (méthode « temps pour acheter » et ROI)
- Mesures avec le robot : `TTB=1 node jeux/tests/sim/robot.js 1200 16` (temps pour acheter = prix / revenu ;
  ROI = prix / revenu gagné grâce à l'achat), par phase de partie.
- Cibles : quelques secondes entre deux achats au début, 30 s à 3 min en milieu de partie ; ROI d'un ouvrier
  de quelques minutes, jamais plus de ~10 min avant un palier.
- Réglages qui en découlent (version 2.30) : ouvriers ×1,10 par niveau (×1,15 donnait ~50 min de ROI après 2 h),
  paliers ×2 aux niveaux 10/25/50 puis ×1,5 tous les 25, forage ×30 par strate (×20 depuis la 2.33.1), +5 % de prix par Éclat gagné,
  +10 % de creusage tant que le joueur tape (`TAP_HEAT` = 2 s).
- Version 2.31 : tempête dès la 2e strate (`STORM_MIN`), et les améliorations « ×2 sur un ouvrier » attendent son
  niveau 25 (`UP_LV`) : elles accompagnent un palier au lieu d'arriver dès son recrutement.
- Depuis la 2.33, le robot dépense tout chaque minute comme un vrai joueur (avant : un seul achat par minute, des millions
  qui dormaient et une 2e partie faussement lente). Il joue « parfaitement » : un vrai joueur va 2 à 3 fois moins vite.
  Repères : tempêtes vers 1 h 15, 3 h 05, 12 h 10 ; la 2e partie va ~2,4 fois plus vite que la 1re jusqu'à la 4e strate ;
  au-delà de la 6e strate, le forage devient le mur (plusieurs heures par strate).
- Méthode générale : `Ref_coding/guides/jeu-incremental.md`.

## Quêtes (version 2.32)
- Une quête à la fois, sur la ligne sous le désert, avec son progrès (« Vends 10 sabliers · 4/10 »). Réussie, la ligne
  passe en vert : on la touche pour la récompense. Une réussite reste acquise même si la condition retombe.
- Chaîne de 26 quêtes qui sert de tutoriel (ramasser 30 grains, remplir, vendre, outil, Tao, entonnoir, forage, Lili,
  Fiole, étoile, commande, tempête, constellation…), puis des quêtes sans fin sur 4 thèmes qui tournent.
- Récompenses : pièces au début, puis des **secondes de revenu actuel** (60 s à 7 min) pour suivre la progression,
  et parfois une étoile filante offerte (×2 pendant 2 min). Pas de nouvelle monnaie (choix assumé : rien d'autre à acheter).
- Vieille sauvegarde : les quêtes déjà réussies sont sautées sans être payées.
- Code : `QUESTS`, `questGen`, `questState`, `claimQuest` dans le moteur ; `goalText`/`claimGoal` dans la page.

## Synergies (version 2.33)
- Dans Mon étal, hors rangs (elles ne comptent pas dans le niveau de l'étal) : « Coup de main ». L'ouvrier d'une strate
  aide celui du dessus : Tao creuse +1 % par niveau de Lili, Lili +1 % par niveau de Bran, etc. (11 synergies).
- Une synergie apparaît quand sa strate est atteinte et se débloque quand l'ouvrier qui aide atteint le niveau 50
  (`SYN_LV`). Prix : 3 × le prix du niveau 50 de cet ouvrier. Effacées par la tempête, comme les améliorations.
- But : redonner de l'intérêt aux premières strates quand les profondes rapportent l'essentiel.

## Forage profond (version 2.33.1)
- Prix du forage ×20 par strate (au lieu de ×30). Mesuré au robot réaliste sur 72 h :
  | Prix par strate | 3e partie | Pire partie | Jeu terminé (12e strate) |
  |---|---|---|---|
  | ×30 | 9 h 05 | 9 h 05 | 43 h |
  | ×25 | 7 h 35 | 7 h 35 | 38 h |
  | ×20 | 5 h 05 | 5 h 05 | 30 h |
- À ×20, au-delà de la 6e strate, c'est **le temps de forage** qui fixe le rythme (1 h 15 pour la 7e, 2 h pour la 8e
  avec la Foreuse huilée), pas une attente de pièces. Le forage continue hors ligne : c'est le bon mur pour un idle.
  En dessous de ×20 (×12, ×16), plus rien ne change : le temps de forage est déjà la seule limite.
- Conséquence assumée : la durée totale du jeu (joueur parfait ~30 h, vrai joueur ~3 à 5 jours) vient surtout des
  temps de forage profonds (`DRILL`) et du prix des forets en Éclats. Pour allonger le jeu, jouer sur eux ou sur la
  prochaine couche (l'Éclipse), pas sur le prix du forage.

## Sous-onglets (version 2.34)
- Mon étal : Améliorations · Matériel · Acquises (n). Étoiles : Tempête · Constellations · Étoiles.
- Fonction `subtab()` du panneau : le choix est gardé (`localStorage['sdm-sub-<panneau>']`), un point rose signale un achat possible dans le sous-onglet.
- Après une tempête, le panneau s'ouvre sur Constellations.

## Entonnoir à petits pas (version 2.35)
- Débit `10 × 1,3^(niv−1)` (avant ×4 par niveau), prix `60 × 1,36^(niv−1)`, niveau max 120. « Suffit » dès qu'il verse ×1,1 ce que creusent les ouvriers.
- Le bouton (et l'icône dans le ciel) achète d'un coup les niveaux qu'il faut pour rattraper le creusage (`buy.funnelUp`, `funnelNeed`), en partie si les pièces manquent.
- Vieilles sauvegardes (`fv` absent) : niveau converti à débit égal (niv. 7 → 33). La constellation Entonnoir de voyage donne le niveau 12 (= ancien 3).

## Prix des améliorations (version 2.36)
- `upPrice(s,u)` = max(prix de base `u.c`, revenu × `UP_SECS[u.k]` secondes), figé dans `s.upP` dès que l'amélioration est débloquée (le tick le fait chaque seconde), remis à zéro à la tempête.
- `UP_SECS` : pelle 45 s, prix et entonnoir 60 s, tous les ouvriers et forage 90 s, un ouvrier 120 s, synergie 180 s. Le revenu compté exclut l'étoile filante et les tapes.
- Vécu : avec les prix fixes, après quelques tempêtes, une amélioration coûtait moins d'une seconde de revenu (370 M pour 593 M/s).
- Robot (10 h) : achats entre 15 s et 3 min de revenu selon le type, tempêtes au même rythme (1 h 15, 3 h 05, 8 h 10).

## Images par seconde (23/12/2026)
2.37.0 : dessin limité à 60 images/s, 30 avec « Économie d'énergie » (Réglages → Affichage, réglage commun aux jeux, `Jeu.cadence()`). Le calcul du jeu continue à chaque image.
