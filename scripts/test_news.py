from news import *
now=datetime(2026,12,17,tzinfo=timezone.utc)
p='<p>Dès le 29 octobre 2026 à 06:00 UTC, Cadeau Mystère avant le 19 novembre 2026 à 01:59 UTC.</p>'
assert gift_window(p)['end'].startswith('2026-11-19')
assert not gift_window(p.replace('UTC','heure locale'))
root=sources['Pokémon GO']
assert links(root,'<a href="/fr/news/test"><a href="./test"><a href="https://invalid.org/">')==[root+'test']
def outage(n):
    raise ValueError('test')
ok=sync({},now,lambda n:[dict(title='ancien',**gift_window(p)),dict(title='récent')])
for age,count in [(1,1),(4,0)]:
    fallback=sync(ok,now+timedelta(days=age),outage)
    for row in fallback.values():
        assert row['stale'] and len(row['items'])==count and row['checked']==now.isoformat()

from news_health import degraded
assert not degraded(ok)
assert set(degraded(fallback))==set(sources)
assert degraded({**ok,'Pokémon GO':{'stale':True}})==['Pokémon GO']

a='<h3>Extension Pocket</h3><a href="https://www.pokemon.com/fr/actualites/jcc-pocket-test">Lire</a>'
assert catalog_items('JCC Pocket',a+a)==[dict(title='Extension Pocket',kind='Actualité',url='https://www.pokemon.com/fr/actualites/jcc-pocket-test')]
assert not catalog_items('JCC Pocket',a.replace('www.pokemon.com','example.org'))
a='<a href="/en/products/Pokemon-TCG-test">Pokémon TCG: Test</a>'
assert len(catalog_items('JCC Pokémon',a+a))==1
assert not catalog_items('JCC Pokémon',a.replace('TCG:', 'TCG Pocket:'))

a='<a href="/news/100/jcc-pokemon-test">JCC Pokémon : Nouvelle extension</a>'
assert len(catalog_items('JCC · Pokébip',a+a))==1
for bad in ['jcc-pokemon-pocket','jcc-pokemon-live','../hors-site','test?suivi=1']:
    assert not catalog_items('JCC · Pokébip',a.replace('jcc-pokemon-test',bad))
