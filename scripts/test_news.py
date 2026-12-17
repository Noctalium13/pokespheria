from news import *
now=datetime(2026,12,17,tzinfo=timezone.utc)
p='<p>Dès le 29 octobre 2026 à 06:00 UTC, Cadeau Mystère avant le 19 novembre 2026 à 01:59 UTC.</p>'
assert gift_window(p)['end'].startswith('2026-11-19')
assert not gift_window(p.replace('UTC','heure locale'))
root=sources['Pokémon GO']
assert links(root,'<a href="/fr/news/test"><a href="./test"><a href="https://invalid.org/">')==[root+'test']
def outage(n):
    raise ValueError('test')
ok=sync({},now,lambda n:[dict(title='ancien',end='2026-10-10T00:00:00+00:00'),dict(title='récent')])
for age,count in [(1,1),(3,0),(4,0)]:
    cached_rows=sync(ok,now+timedelta(days=age),outage)
    for row in cached_rows.values():
        assert row['stale'] and len(row['items'])==count and row['checked']==(now.isoformat() if count else None)

from news_health import degraded
assert not degraded(ok)
assert set(degraded(cached_rows))==set(sources)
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

for bad in (None,[],{'checked':'invalide','items':[]},{'checked':now.isoformat(),'items':[{'end':'?'}]}):
    assert sync({'Pokémon GO':bad},now,lambda n: outage(n) if n=='Pokémon GO' else [dict(title='ok')])['Pokémon GO']['items']==[]

za=sources['Légendes Z-A']+'ultraball_bonus'
assert publication(za,'<div class="news-article-header-X__meta"><p>30 septembre 2026</p></div>sortira le 29 octobre 2026')=='2026-09-30'
assert publication(za,'sortira le 29 octobre 2026') is None
assert publication(root,'{"dateModified":"2026-12-17","datePublished":"2026-12-15T21:00:00Z"}')=='2026-12-15T21:00:00+00:00'
assert publication(root,'{"dateModified":"2026-12-17"}') is None
assert publication(sources['Pokémon UNITE']+'test','<p class="news-date-tag">26 oct. 2026</p><h2>Info</h2>')=='2026-10-26'
assert publication(root,'{"datePublished":"2026-02-31"}') is None

assert publication(za,'','<a href="/fr-fr/news/ultraball_bonus"><p>30 septembre 2026</p> Pack</a>')=='2026-09-30'

assert go_windows('Du mardi 29 décembre 2026 à 10h au lundi 4 janvier 2027 à 20h, heures locales',None)==[['2026-12-29T10:00:00','2027-01-04T20:00:00']]
assert go_windows('Du mardi 15 décembre à 10h au lundi 21 décembre à 20h, heures locales','2026-11-25')[0][1]=='2026-12-21T20:00:00'
assert not go_windows('Du mardi 15 décembre à 10h au lundi 21 décembre à 20h, heures locales',None)
assert release_date('<td class="td-date">February 6, 2027</td>')=='2027-02-06'
assert release_date('sera disponible à partir du 6 février 2027',True)=='2027-02-06'
assert release_date('<td class="td-date">2027</td>') is None

go=sources['Pokémon GO']+'hiver'
assert illustration(go,'<meta content="https://lh3.googleusercontent.com/hiver" property="og:image">')['image'].endswith('/hiver=w720')
assert not illustration(go,'<meta property="og:image" content="https://lh3.googleusercontent.com.evil.example/a">')
assert not illustration(go,'<img src="https://lh3.googleusercontent.com/nav">')
assert illustration(sources['JCC · Pokébip']+'123/abc','<img src="/images/news/2026/logo.png">')['image'].endswith('/logo.png')
assert not illustration(sources['Pokémon UNITE']+'match','<img src="/images/news/articles/autre/cover.jpg">')
