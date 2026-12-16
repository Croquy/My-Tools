#!/usr/bin/env python3
"""Reconstruit jeux/img/roche-to-gem/icones.webp (8 icônes de 96 px, 3 colonnes) depuis le zip « Ultimate Game Inventory & Items Free Demo »
(Sownddddd, dépôt privé assets-packs). Usage : python3 -I tools/build-roche-to-gem-icones.py <dossier du zip dézippé>
Seules des versions recadrées et réduites sont publiées (licence : pas de redistribution des originaux seuls)."""
import os, sys
from PIL import Image
root = os.path.join(sys.argv[1], 'Icons_By_Category')
ICONS = ['07_treasure_loot/item_fairy_kingdom_gold_coin', '06_potions_magic/item_liquid_moonlight_vial', '03_tools_crafting/item_wooden_pickaxe',
         '04_resources_materials/item_copper_tubing', '04_resources_materials/item_gravity_stone_chunk', '08_technology_machines/item_spherical_helper_drone', '08_technology_machines/item_straight_conveyor_unit', '08_technology_machines/item_celestial_observatory_engine']
CELL = 96
sheet = Image.new('RGBA', (3 * CELL, 3 * CELL), (0, 0, 0, 0))
for i, name in enumerate(ICONS):
    im = Image.open(os.path.join(root, name + '.png')).convert('RGBA')
    im = im.crop(im.getbbox())
    im.thumbnail((CELL - 6, CELL - 6), Image.LANCZOS)
    sheet.alpha_composite(im, ((i % 3) * CELL + (CELL - im.width) // 2, (i // 3) * CELL + (CELL - im.height) // 2))
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'jeux', 'img', 'roche-to-gem', 'icones.webp')
sheet.save(out, 'WEBP', quality=88, method=6)
print(out, os.path.getsize(out), 'octets')
