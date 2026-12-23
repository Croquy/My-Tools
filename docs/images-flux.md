# Images générées (Flux, via Cloudflare)

Les images des jeux sont générées avec le modèle **Flux schnell** de Cloudflare Workers AI, par le skill
`image-gen` de Claude Code (script `generate.py`, option `--providers cloudflare`).
Ce fichier garde les consignes exactes, pour qu'une nouvelle image ait le même style que les anciennes.

## Quota

- Offre gratuite : 10 000 « neurons » par jour. En pratique, une quinzaine d'images (16 le 14/12/2026 avant le refus).
- L'API ne dit pas ce qu'il reste : compter les images générées et le dire à l'utilisateur.
- Quand le quota est épuisé, l'erreur est un HTTP 429. Il revient le lendemain.
- Le filtre de Cloudflare refuse parfois un texte qu'il croit « NSFW » (âge, silhouette…) : reformuler sans ces mots.

## Après la génération

- Flux ne fait pas de fond transparent : on demande un **fond uni**, puis on recadre.
- Portraits (ouvriers, marchand) : carré centré sur le visage, **192 × 192 px**, en **WebP** (qualité ~80).
- Outils : carré, marge de 10 % retirée tout autour, **160 × 160 px**, en WebP.
- Les images doivent rester lisibles en petit (médaillons de 30 à 40 px dans le désert).
- Toujours montrer les essais à l'utilisateur avant de les mettre dans le jeu.

## Le Sable de Minuit : portraits des ouvriers (`jeux/img/ouvriers/o0.webp` à `o11.webp`)

Style commun, ajouté à la fin de chaque description (`$S`) :

```
anime style head and shoulders portrait, centered face looking at viewer, realistic anime proportions, calm friendly smile, soft cel shading, clean lineart, mobile game character portrait, plain flat background
```

L'utilisateur veut un style **manga adulte, mignon mais pas enfantin, jamais sexualisé**.

| Fichier | Ouvrier | Strate | Description |
|---|---|---|---|
| o0 | Tao | Sable blond | man in his twenties, messy dark brown hair, sand beige work jacket, cream scarf, shovel handle on shoulder, $S, pale beige background |
| o1 | Lili | Sable doré | woman in her twenties, golden blond ponytail, mustard yellow bandana, honey colored work shirt, $S, pale golden background |
| o2 | Bran | Ocre | man in his thirties, short beard, curly auburn hair, ochre orange work vest, goggles on forehead, $S, light ochre background |
| o3 | Maëlle | Terre rouge | woman in her twenties, long braided red hair, brick red jacket, leather gloves, $S, light terracotta background |
| o4 | Rosie | Sable rose | woman in her twenties, short pink bob haircut, rose pink overalls, white shirt, $S, light pink background |
| o5 | Gaspard | Argile grise | man in his forties, grey hair and stubble, slate grey work coat, miner helmet with lamp, $S, light grey background |
| o6 | Kaï | Basalte noir | man in his twenties, black spiky hair, black coat with silver buttons, red scarf, $S, dark charcoal background |
| o7 | Blanche | Gypse blanc | woman in her thirties, white short hair, white and cream lab coat, round glasses, $S, off white background |
| o8 | Elio | Azurite | man in his twenties, wavy blue hair, deep blue jacket with gold trim, crystal pendant, $S, light blue background |
| o9 | Jade | Malachite | woman in her twenties, long green hair, emerald green cloak, leaf hairpin, $S, light mint background |
| o10 | Iris | Améthyste | woman in her twenties, long violet hair, purple hooded mantle with star embroidery, amethyst earrings, $S, light lavender background |
| o11 | Sélène | Sable d'étoile | man in his twenties, silver white hair glowing softly, midnight blue cloak covered in tiny stars, crescent moon brooch, $S, deep night blue background with stars |

Ne jamais utiliser le prénom « Noé » (c'est le prénom du fils de l'utilisateur).

## Le marchand (`jeux/img/marchand.webp`)

Même style `$S` que les ouvriers : jeune marchand de nuit, foulard et gilet violets, petit pendentif sablier en laiton,
« night market vendor », fond violet foncé uni.

## Le Sable de Minuit : outils de « Toi » (`jeux/img/outils/o0.webp` à `o7.webp`)

Style commun (`$S`) :

```
cute mobile game item icon, anime style illustration, soft cel shading, single object centered with margin, whole object visible, plain flat dark violet background, no text
```

Un fichier par outil, dans l'ordre de `TOOLS` dans `jeux/sable-de-minuit.js` : mains nues, cuillère, petite pelle,
pelle, pioche, bêche en cristal, foreuse, pelle lunaire. Décrire l'objet de façon très concrète
(Flux confond facilement : la première pelle ressemblait à un marteau, la pioche à une hache).
Pour la pioche, préciser : « pickaxe, long wooden handle, metal head shaped like a crescent with two sharp points
on both sides, T shape, tilted 45 degrees ».

## Refaits le 15/12/2026 (4 images générées)

- Pioche (`jeux/img/outils/o4.webp`) : « classic mining pick, wooden shaft, symmetric double pointed iron pick head
  perpendicular to the shaft forming a T, no axe blade, diagonal, $S ». Le prompt « crescent » donnait encore une hache.
- Rêveur (`jeux/img/reveur.webp`, rond 160 px, vignette du ciel) : « sleepy young man in his twenties in striped lavender
  pajamas and a long floppy blue nightcap with a pompom, half-closed drowsy eyes, small yawn, holding a tiny pillow »
  + style portrait des ouvriers, fond violet nuit avec étoiles.
