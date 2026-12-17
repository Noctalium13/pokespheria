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
