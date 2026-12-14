"""Generate the location index from a PokeAPI data/v2/csv checkout.
Run at repository root with the CSV directory as the first argument.
Snapshot 2026-12-14, github.com/PokeAPI/pokeapi/tree/8ad646541e6b13fd4a51734ea7444bfd4da224be/data/v2/csv
"""
import csv
import json
from pathlib import Path
import sys
from collections import defaultdict

def rows(name):
    with (Path(sys.argv[1]) / (name+'.csv')).open(encoding='utf-8', newline='') as f:
        reader = csv.reader(f)
        next(reader)
        yield from reader

languages = {i:code for i,_,_,code,*_ in rows('languages')}
names = defaultdict(dict)
for i,lang,name,*_ in rows('location_names'):
    if name:
        names[i][languages[lang]]=name
locations = {i:key for i,region,key in rows('locations') if region}
areas = {i:place for i,place,*_ in rows('location_areas')}
versions = {i:key for i,_,key in rows('versions') if 1<=int(i)<=34 and i not in ('19','20')}
species = {i:int(sp) for i,_,sp,*_ in rows('pokemon')}
fr = {int(i):name for i,lang,name,*_ in rows('pokemon_species_names') if lang=='5'}
slots = {i:method for i,group,method,*_ in rows('encounter_slots')}
gifts = {i for i,name,*_ in rows('encounter_methods') if name in ('gift','gift-egg')}
games = defaultdict(dict)
for _,version,area,slot,pokemon,*_ in rows('encounters'):
    if version not in versions:
        continue
    loc = areas[area]
    if loc not in locations:
        continue
    group = games[versions[version]].setdefault(loc,[set(),set(),set()])
    group[0].add(int(area))
    group[2 if slots[slot] in gifts else 1].add(species[pokemon])
# Preserve the original first-generation allowlist for towns without encounters.
for i,key in locations.items():
    if key in {'pewter-city','lavender-town','indigo-plateau','ss-anne'}:
        for game in ('red','blue','yellow'):
            games[game].setdefault(i,[set(),set(),set()])
# Consolidate duplicate location records only if both are in this version.
# The subareas are preserved for detailed encounter lookups.
for group in games.values():
    for source,target in [('486','694'),('382','548'),('729','1043')]:
        if source in group and target in group:
            for dest,part in zip(group[target],group.pop(source)):
                dest.update(part)
# Area 1137 is the abandoned site. Its parent reuses Royal Avenue's labels.
names['1044']={'fr':'Ancien site Bradley Prix','en':'Thrifty Megamart (Abandoned Site)'}
for loc,label in {'1089':'Centre Pokémon de Hoenn','1091':'Centre Pokémon de Kanto',
                  '1092':'Boutique Pokémon de Sinnoh','1093':'Boutique Pokémon de Johto',
                  '1094':'Île Mirage','1113':'Souterrain de Kanto','1114':'Salle du réacteur',
                  '1115':'Sentier de la Gare','1120':'Antres des Terres Sauvages',
                  '1121':'Champs de Baies'}.items():
    names[loc].setdefault('fr',label)
used = {loc for group in games.values() for loc in group}
payload = dict(locations={i:[locations[i],names[i]] for i in sorted(used,key=int)},
               species={i:fr[i] for i in sorted({s for game in games.values() for _,wild,gift in game.values() for s in wild|gift}) if i in fr},
               games=games)
assert len(games)==32 and all('pallet-town' in [locations[i] for i in games[g]] for g in ('red','blue','yellow'))
Path('assets/explorer/places.json').write_text(json.dumps(payload,ensure_ascii=False,default=sorted,separators=(',',':'))+'\n',encoding='utf-8')
print(len(games),len(used),sum(map(len,games.values())))
