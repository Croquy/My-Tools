#!/usr/bin/env python3
"""Fabrique jeux/img/roche-to-gem/planche.webp : UNE planche (minerais + deux textures) pour Roche to Gem.

Les originaux viennent de packs sous licence (M-Xing pour les minerais, nacl1234 pour les textures) qui interdisent de
redistribuer les fichiers bruts : on ne publie donc qu'une planche réduite et recomposée, jamais les fichiers d'origine.
Les packs sont dans le dépôt privé croquy/assets-packs (catalogue : CATALOGUE.md).

Usage :  python3 -I tools/build-roche-to-gem-planche.py <dossier assets-packs cloné> [sortie.webp]
Besoin de Pillow. Disposition (à garder identique dans jeux/roche-to-gem.js, constante ATLAS) :
  minerais 112 x 112, 5 par ligne, 2 lignes (palier 0 à 9 dans l'ordre), puis y = 224 : sol béton (x 0) et briques sombres (x 128), 128 x 128, saphir (x 256) et tourmaline (x 384), 112 x 112.
"""
import json, os, sys, zipfile, io
from PIL import Image

PACKS = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', 'jeux', 'img', 'roche-to-gem', 'planche.webp')
CELL, TILE = 112, 128
# Palier -> fichier du pack Vol15 (fer, cuivre, étain, argent, or, mithril, rubis, améthyste, opale, diamant)
ORES = ['01_raw_iron_ore_chunk', '02_rough_copper_ore_lump', '03_tin_ore_cluster', '06_silver_ore_nugget',
        '07_gold_ore_vein_piece', '09_mithril_ore_cluster', '12_uncut_ruby_geode', '14_amethyst_druzy_fragment',
        '20_uncut_opal_geode', '15_rough_diamond_node']

sheet = Image.new('RGBA', (CELL * 5 + 80, CELL * 2 + TILE), (0, 0, 0, 0))
with zipfile.ZipFile(os.path.join(PACKS, 'Vol15_Raw_Ores_Rough_Gemstones.zip')) as z:
    for i, name in enumerate(ORES):
        im = Image.open(io.BytesIO(z.read('Vol15_Raw_Ores_Rough_Gemstones/%s.png' % name))).convert('RGBA')
        im = im.crop(im.getbbox())                          # enlève les marges transparentes
        s = (CELL - 4) / max(im.size)
        im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
        sheet.paste(im, ((i % 5) * CELL + (CELL - im.width) // 2, (i // 5) * CELL + (CELL - im.height) // 2), im)
    # pierres réservées aux effets spéciaux : saphir (x 256, gemmes des technologies) et tourmaline (x 384, pas encore utilisée)
    for k, name in enumerate(['11_rough_sapphire_crystal', '19_tourmaline_rod']):
        im = Image.open(io.BytesIO(z.read('Vol15_Raw_Ores_Rough_Gemstones/%s.png' % name))).convert('RGBA')
        im = im.crop(im.getbbox()); s = (CELL - 4) / max(im.size)
        im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
        sheet.paste(im, (256 + k * CELL + (CELL - im.width) // 2, CELL * 2 + (CELL - im.height) // 2), im)

D = os.path.join(PACKS, 'industrial-underground-2d-mega-props-pack')
atlas = Image.open(os.path.join(D, 'topdown_modern_industrial_mega_clean_tilesheet_packed.webp')).convert('RGBA')
frames = json.load(open(os.path.join(D, 'topdown_modern_industrial_mega_clean_tilesheet_packed.json')))['frames']
for k, name in enumerate(['floor_concrete_factory', 'floor_sewer_brick']):
    f = frames[name]['frame']
    t = atlas.crop((f['x'] + 6, f['y'] + 6, f['x'] + f['width'] - 6, f['y'] + f['height'] - 6)).resize((TILE, TILE), Image.LANCZOS)
    sheet.paste(t, (k * TILE, CELL * 2))
sheet.save(OUT, 'WEBP', quality=82, method=6)
print(OUT, sheet.size, os.path.getsize(OUT) // 1024, 'Ko')
