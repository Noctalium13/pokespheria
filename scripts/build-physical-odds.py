import json,re
def lookup(i):
 if i in ('me55',):return None
 if i in ('zsv10pt5','rsv10pt5','pgo','swsh45'):return {'zsv10pt5':'sv10.5b','rsv10pt5':'sv10.5w','pgo':'swsh10.5','swsh45':'swsh4.5'}[i]
 m=re.fullmatch('(me|sv|swsh)([0-9]+)(pt5)?',i)
 return m[1]+(m[2] if m[1]=='swsh' else m[2].zfill(2))+('.5' if m[3] else '')
import re,json,collections,csv,unicodedata
from pathlib import Path
def clean(s):
 return re.sub('[^a-z0-9]','',unicodedata.normalize("NFKD",s.lower()))
def slug(s):
 return re.sub('[^a-z0-9]+','-',s.lower())
alias={'Rare Holo V':'pokemon-v','Rare Holo VMAX':'pokemon-vmax','Rare Holo VSTAR':'pokemon-vstar','Rare Secret':'gold-rare','Rare Rainbow':'rainbow-rare','ACE SPEC Rare':'ace-spec'}
import sys, hashlib
source, directory = map(Path, sys.argv[1:])
if hashlib.sha256(source.read_bytes()).hexdigest() != 'dfaabcb9b3b6608b8f76f280d4e54738c0649ec01773cb2f5cdc3c3f24e1716d':
 raise ValueError("Le registre ne correspond pas à la version vérifiée")
stats=list(csv.DictReader(source.open(encoding="utf-8")))
index={x["id"]:Path(x["path"]) for x in json.loads(Path("data/tcg-cards/index.json").read_text(encoding="utf-8"))["sets"]}
ids={
  "151": "sv3pt5",
  "30th-celebration": "me55",
  "ascended-heroes": "me2pt5",
  "astral-radiance": "swsh10",
  "battle-styles": "swsh5",
  "black-bolt": "zsv10pt5",
  "brilliant-stars": "swsh9",
  "chaos-rising": "me4",
  "chilling-reign": "swsh6",
  "crown-zenith": "swsh12pt5",
  "delta-reign": "me6",
  "destined-rivals": "sv10",
  "evolving-skies": "swsh7",
  "fusion-strike": "swsh8",
  "journey-together": "sv9",
  "lost-origin": "swsh11",
  "mega-evolution": "me1",
  "obsidian-flames": "sv3",
  "paldea-evolved": "sv2",
  "paldean-fates": "sv4pt5",
  "paradox-rift": "sv4",
  "perfect-order": "me3",
  "phantasmal-flames": "me2",
  "pitch-black": "me5",
  "pokemon-go": "pgo",
  "prismatic-evolutions": "sv8pt5",
  "scarlet-violet": "sv1",
  "shining-fates": "swsh45",
  "shrouded-fable": "sv6pt5",
  "silver-tempest": "swsh12",
  "stellar-crown": "sv7",
  "surging-sparks": "sv8",
  "sword-shield": "swsh1",
  "temporal-forces": "sv5",
  "twilight-masquerade": "sv6",
  "vivid-voltage": "swsh4",
  "white-flare": "rsv10pt5"
}
db={}
all_count=0
issues=[]
for s,i in ids.items():
 key=lookup(i)
 if not key: continue
 cards=json.loads((directory/(i+'.json')).read_text(encoding='utf-8'))
 data=json.loads(index[key].read_text(encoding='utf-8'))['languages']
 fr={c['localId']:c['name'] for c in data['fr']['cards']}
 refs={int(c['localId']):(c['name'],fr.get(c['localId'])) for c in data['en']['cards'] if c['localId'].isnumeric()}
 by=collections.defaultdict(list)
 for c in cards:
  if not c['number'].isnumeric():continue
  n=int(c['number'])
  r=c.get('rarity','')
  rid=alias.get(r,slug(r))
  by[rid].append((n,c['name']))
 by['vmax-vstar']=by['pokemon-vmax']+by['pokemon-vstar']
 if key=='swsh12.5':by['secret-rare']=by['gold-rare']
 good={}
 for row in stats:
  if row['set_id']!=s or not row['cards_in_rarity']:continue
  group=by[row['rarity_id']]
  if len(group)!=int(row['cards_in_rarity']):continue
  numbers=[]
  for n,name in group:
   if n not in refs or clean(refs[n][0])!=clean(re.sub(r' [(](Ghetsis|Professor Sada|Professor Turo)[)]$', '', name)) or not refs[n][1]:
    issues.append((key,n,name,refs.get(n)));continue
   numbers.append(n)
  if not numbers: continue
  assert not set(numbers).intersection(k for g in good.values() for k in g['numbers'])
  all_count+=len(numbers)
  good[row['rarity_id']]={'rarity':row['rarity'],'count':len(group),'numbers':numbers,'rate':float(row['rate']),'packs':int(row['packs']),'reconstructed':row['counts_reconstructed']=='true','confidence':row['confidence']}
 if good:db[key]=dict(name=rowname if (rowname:=next(r['set_name'] for r in stats if r['set_id']==s)) else s,groups=good)
if issues or len(db)!=36 or all_count!=2036:
 raise ValueError(("Catalogue modifié, vérifier les correspondances",issues[:6]))
print(len(db),all_count)
Path('data/physical-odds.json').write_text(json.dumps({'sets':db,'source':'Poké Life, Pokémon TCG pull-rate evidence registry, https://www.poke-life.com/data/ (2026-12-15), CC BY 4.0, adapted and matched to numbered cards.','snapshot':'2026-11-27'},ensure_ascii=False,indent=1)+'\n',encoding='utf-8')
