#!/usr/bin/env python3
"""Timbres cachés : prépare les images du jeu (jeux/img/timbres/) à partir des images générées par Flux.

    python3 tools/build-timbres-caches.py <dossier>

<dossier> contient les décors agrandis (serre-net.png, recif-net.png…, 2048 px : voir docs/images-flux.md) et les
planches d'objets o1.jpg à o14.jpg (fond blanc). Sorties : un WebP par décor et objets.webp (planche de 8 colonnes, cases de 176 px,
dans l'ordre d'OBJETS puis de POINTES, qui doit rester celui de jeux/timbres-caches.js). Après le dossier, des noms (serre, objets…) limitent
ce qui est refait. Ajouter un objet : une ligne en bas de POINTES,
et son nom au bout de la liste du jeu.

Détourage : le fond blanc ET l'ombre grise peinte sous l'objet partent, en suivant depuis le bord les pixels clairs et peu colorés.
Un objet clair (parchemin, chaussette) demande une limite plus stricte ; un trou (anse, anneau) demande un point de départ dedans.
"""
import sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# nom, planche, cadre dans la planche (px), saturation max du fond, clarté min, trous (x, y dans la planche)
OBJETS = [
    ('theiere', 'o1', (370, 90, 650, 330), 40, 150, [(603, 195)]),
    ('cle', 'o1', (95, 480, 225, 620), 40, 150, [(183, 520)]),
    ('papillon', 'o1', (570, 430, 790, 620), 30, 170, []),
    ('montre', 'o1', (250, 520, 415, 750), 40, 150, [(330, 548)]),
    ('bougie', 'o1', (455, 680, 575, 910), 30, 170, []),
    ('lunettes', 'o2', (55, 140, 320, 270), 20, 190, []),
    ('parapluie', 'o2', (350, 130, 670, 540), 40, 150, []),
    ('parchemin', 'o2', (745, 420, 930, 650), 14, 215, []),
    ('violon', 'o2', (60, 700, 330, 950), 40, 150, []),
    ('chapeau', 'o3', (80, 170, 385, 430), 36, 150, []),
    ('canard', 'o3', (75, 460, 335, 790), 60, 150, []),
    ('pomme', 'o3', (710, 560, 930, 800), 40, 150, []),
    ('sablier', 'o4', (120, 55, 480, 850), 30, 170, [(190, 300), (440, 300)]),
    ('couronne', 'o4', (590, 680, 910, 960), 40, 150, [(750, 838)]),
    ('boussole', 'o4', (640, 310, 920, 680), 40, 150, []),
    ('escargot', 'o5', (110, 420, 410, 660), 30, 150, []),
    ('ourson', 'o5', (382, 350, 800, 950), 26, 243, []),
    ('appareil', 'o5', (670, 410, 900, 620), 14, 195, []),
]
# Méthode plus simple, pour les planches suivantes : nom, planche, un point sur l'objet, saturation max du fond, clarté min, trous
POINTES = [
    ('fraise', 'o6', (224, 320), 40, 150, []), ('livre', 'o6', (534, 280), 30, 150, []), ('toupie', 'o6', (810, 250), 40, 150, []),
    ('cuillere', 'o6', (740, 480), 12, 222, []), ('cactus', 'o6', (514, 860), 40, 150, []), ('bouteille', 'o6', (800, 740), 40, 150, []),
    ('champignon', 'o7', (182, 190), 16, 205, []), ('cloche', 'o7', (828, 210), 40, 150, []), ('bille', 'o7', (352, 480), 30, 150, []),
    ('pin', 'o7', (640, 464), 40, 150, []), ('coccinelle', 'o7', (470, 650), 40, 150, []), ('coquillage', 'o7', (316, 770), 30, 150, []),
    ('bateau', 'o7', (512, 884), 20, 190, []), ('rose', 'o7', (852, 664), 20, 190, []),
    ('de', 'o8', (840, 246), 40, 150, []), ('foulard', 'o8', (452, 500), 40, 150, []), ('tasse', 'o8', (792, 520), 9, 228, [(884, 520)]),
    ('grenouille', 'o8', (432, 800), 30, 170, []), ('trompette', 'o8', (752, 850), 40, 150, []),
    ('ballon', 'o9', (184, 147), 40, 150, []), ('guitare', 'o9', (177, 613), 40, 150, []), ('cadenas', 'o9', (813, 240), 40, 150, [(813, 113)]),
    ('banane', 'o9', (200, 880), 60, 150, []), ('glace', 'o9', (507, 827), 14, 215, []), ('patin', 'o9', (827, 800), 12, 215, [(827, 917)]),
    ('cerises', 'o10', (187, 327), 40, 150, []), ('locomotive', 'o10', (600, 307), 40, 150, [(449, 300)]), ('fer', 'o10', (735, 200), 30, 170, []),
    ('poupee', 'o10', (527, 640), 30, 150, []), ('pinceau', 'o10', (672, 800), 14, 215, []),
    ('oiseau', 'o10', (853, 747), 40, 150, []),
    ('reveil', 'o11', (217, 193), 30, 150, []), ('ancre', 'o11', (513, 240), 30, 160, [(513, 71)]), ('noeud', 'o11', (460, 583), 30, 150, []),
    ('casquette', 'o11', (800, 887), 8, 236, []),
    ('etoile', 'o12', (183, 203), 40, 150, []), ('robot', 'o12', (504, 233), 14, 190, []), ('fromage', 'o12', (180, 533), 40, 150, []),
    ('trefle', 'o12', (520, 587), 40, 150, []), ('pelote', 'o12', (813, 573), 30, 150, []), ('botte', 'o12', (253, 800), 40, 150, []),
    ('citrouille', 'o12', (517, 833), 40, 150, []), ('tournesol', 'o12', (769, 853), 40, 150, []),
    ('echecs', 'o13', (129, 300), 40, 150, []), ('cerfvolant', 'o13', (667, 160), 14, 215, []), ('bonhomme', 'o13', (844, 170), 8, 248, []),
    ('sousmarin', 'o13', (263, 616), 40, 150, []), ('pasteque', 'o13', (578, 625), 40, 150, []), ('origami', 'o13', (374, 830), 40, 150, []),
    ('quille', 'o13', (513, 823), 10, 226, []), ('myrtilles', 'o13', (657, 837), 26, 170, []), ('raisin', 'o13', (853, 816), 26, 170, []),
    ('herisson', 'o14', (187, 235), 14, 215, []), ('lanterne', 'o14', (872, 312), 8, 232, []),
    ('bretzel', 'o14', (159, 930), 40, 150, [(108, 833), (214, 830), (159, 888)]), ('hibou', 'o14', (519, 789), 30, 150, []),
    ('courrier', 'o14', (858, 858), 40, 150, []),
]
# rectangles blanchis avant découpe : ficelle qui relie le ballon à la guitare, signature sous la casquette
BLANCS = {'o9': [(150, 262, 215, 298)], 'o11': [(780, 944, 1023, 1023)]}
CASE, COL = 176, 8
# Faux textes et signatures de Flux à effacer dans les décors (px, image de 2048) : zone, et test des pixels à remplacer (None : toute la zone)
TEXTES = {
    'bonbons': [([(0, 2008), (92, 2008), (92, 2048), (0, 2048)], None)],
    'observatoire': [([(1860, 1990), (2048, 1990), (2048, 2048), (1860, 2048)], None)],
    'grenier': [([(1744, 997), (1800, 1003), (1850, 1002), (1882, 990), (1908, 980), (1904, 1070), (1874, 1100), (1834, 1134), (1800, 1134), (1772, 1114), (1750, 1066)], lambda a: a[..., 0] > 70)],
}


def flou(b, r):
    k = np.exp(-.5 * (np.arange(-3 * r, 3 * r + 1) / r) ** 2); k /= k.sum(); f = lambda v: np.convolve(np.pad(v, 3 * r), k, 'valid')
    return np.apply_along_axis(f, 1, np.apply_along_axis(f, 0, b))


def efface(im, zone, test):
    """Remplit la zone (ou ses pixels choisis par `test`) avec la couleur de ce qui l'entoure, plus un léger grain."""
    x0, y0 = max(0, min(p[0] for p in zone) - 40), max(0, min(p[1] for p in zone) - 40); x1, y1 = min(im.width, max(p[0] for p in zone) + 40), min(im.height, max(p[1] for p in zone) + 40)
    bout = im.crop((x0, y0, x1, y1)); a = np.array(bout).astype(float); m = Image.new('L', bout.size); ImageDraw.Draw(m).polygon([(x - x0, y - y0) for x, y in zone], fill=255); m = np.array(m) > 0
    if test: m &= np.array(Image.fromarray(((test(a) & m) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
    libre = ~m
    sortie = a.copy(); reste = m.copy()
    for r in (3, 6, 12, 25, 50):
        p = flou(libre * 1., r); ok = reste & (p > .02)
        for j in range(3): sortie[..., j][ok] = (flou(a[..., j] * libre, r) / np.maximum(p, 1e-6))[ok]
        reste &= ~ok
    sortie[m] += np.random.default_rng(1).normal(0, 2, (int(m.sum()), 1)); im.paste(Image.fromarray(np.clip(sortie, 0, 255).astype(np.uint8)), (x0, y0))


def fond_de(a, sat, clair, trous):
    H, W = a.shape[:2]; hi, lo = a.max(2), a.min(2); libre = (hi - lo <= sat) & (lo >= clair); vu = np.zeros((H, W), bool)
    q = [(0, x) for x in range(W)] + [(H - 1, x) for x in range(W)] + [(y, 0) for y in range(H)] + [(y, W - 1) for y in range(H)] + [(y, x) for x, y in trous]
    while q:
        y, x = q.pop()
        if 0 <= y < H and 0 <= x < W and not vu[y, x] and libre[y, x]: vu[y, x] = True; q += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
    return vu


def pointe(im, point, sat, clair, trous):
    """L'objet d'un seul tenant qui passe sous `point` (ou le plus proche), détouré."""
    vu = fond_de(np.array(im).astype(int), sat, clair, trous); H, W = vu.shape; ys, xs = np.nonzero(~vu)
    k = np.argmin((xs - point[0]) ** 2 + (ys - point[1]) ** 2); m = np.zeros((H, W), bool); q = [(ys[k], xs[k])]
    while q:
        y, x = q.pop()
        if 0 <= y < H and 0 <= x < W and not m[y, x] and not vu[y, x]: m[y, x] = True; q += [(y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)]
    al = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
    r = im.convert('RGBA'); r.putalpha(al)
    return r.crop(al.getbbox())



def detoure(im, sat, clair, trous):
    a = np.array(im).astype(int); H, W = a.shape[:2]; vu = fond_de(a, sat, clair, trous)
    # le plus gros morceau, plus ceux qui ne touchent pas le cadre (un voisin coupé par le cadre est écarté)
    garde = np.zeros((H, W), bool); fait = vu.copy()
    for y0, x0 in zip(*np.nonzero(~vu)):
        if fait[y0, x0]: continue
        pile, m, bord = [(y0, x0)], [], False; fait[y0, x0] = True
        while pile:
            y, x = pile.pop(); m.append((y, x)); bord |= y in (0, H - 1) or x in (0, W - 1)
            for v, u in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= v < H and 0 <= u < W and not fait[v, u]: fait[v, u] = True; pile.append((v, u))
        if not bord and len(m) > 150:
            for y, x in m: garde[y, x] = True
    al = Image.fromarray((garde * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
    r = im.convert('RGBA'); r.putalpha(al)
    return r.crop(al.getbbox())


DECORS = ('serre', 'recif', 'biblio', 'bonbons', 'foret', 'grenier', 'observatoire')


def objets(ouvre, sortie):
    planche = Image.new('RGBA', (CASE * COL, CASE * -(-(len(OBJETS) + len(POINTES)) // COL)))

    def range_(s, i):
        k = (CASE - 8) / max(s.size); s = s.resize((max(1, round(s.width * k)), max(1, round(s.height * k))), Image.LANCZOS)
        planche.paste(s, (i % COL * CASE + (CASE - s.width) // 2, i // COL * CASE + (CASE - s.height) // 2))
    for i, (nom, p, (x0, y0, x1, y1), sat, clair, trous) in enumerate(OBJETS):
        im = ouvre(p)
        if nom == 'appareil':                                        # fausse marque écrite par Flux sur l'appareil photo : effacée
            z = (745, 450, 832, 474); im.paste(im.crop(z).filter(ImageFilter.GaussianBlur(9)), z)
        if nom == 'appareil': im.paste('white', (0, 587, 1024, 1024))  # ombre aussi grise que le métal : coupée net
        if nom == 'ourson': im.paste('white', (668, 0, 1024, 660))     # l'appareil photo voisin mord sur le cadre
        s = detoure(im.crop((x0, y0, x1, y1)), sat, clair, [(x - x0, y - y0) for x, y in trous])
        range_(s, i)
    for i, (nom, p, point, sat, clair, trous) in enumerate(POINTES):
        im = ouvre(p)
        for z in BLANCS.get(p, []): im.paste('white', z)
        range_(pointe(im, point, sat, clair, trous), len(OBJETS) + i)
    planche.save(os.path.join(sortie, 'objets.webp'), quality=88, method=6)


def main(src, voulus):
    sortie = os.path.join(os.path.dirname(__file__), '..', 'jeux', 'img', 'timbres')
    ouvre = lambda n: Image.open(os.path.join(src, n + '.jpg')).convert('RGB')
    if not voulus or 'objets' in voulus: objets(ouvre, sortie)
    for n in [n for n in DECORS if not voulus or n in voulus]:
        im = Image.open(os.path.join(src, n + '-net.png')).convert('RGB')
        for z, test in TEXTES.get(n, []): efface(im, z, test)
        if n == 'biblio':                                            # fausse signature en bas à droite : recouverte par le plancher voisin
            m = Image.new('L', im.size); ImageDraw.Draw(m).rectangle((1856, 1924, 2012, 2047), fill=255); m = m.filter(ImageFilter.GaussianBlur(10))
            bout = im.copy(); bout.paste(im.crop((180, 1910, 380, 2048)).transpose(Image.FLIP_LEFT_RIGHT), (1836, 1910)); im = Image.composite(bout, im, m)
        im.save(os.path.join(sortie, n + '.webp'), quality=80, method=6)


main(sys.argv[1], sys.argv[2:])
