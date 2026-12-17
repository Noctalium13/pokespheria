"""Collecte des titres publics uniquement. Les plages ambiguës restent des annonces."""
import html, json, re, sys, urllib.request
from datetime import datetime, timezone, timedelta
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin

sources = {
    'Pokémon GO': 'https://pokemongo.com/fr/news/',
    'Légendes Z-A': 'https://legends.pokemon.com/fr-fr/news/',
    'Pokémon UNITE': 'https://unite.pokemon.com/fr-fr/news/',
}
months = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split()
stamp = re.compile(r'(\d{1,2})(?:er)? (\w+) (20\d\d) à (\d\d?):(\d\d) UTC')
def gift_window(body):
    for p in re.findall(r'<p\b[^>]*>(.*?)</p>', body, re.S|re.I):
        line = clean(p)
        if not re.search('cadeaux? mystère', line, re.I):
            continue
        dates = stamp.findall(line)
        if len(dates)!=2 or not re.search("avant le|jusqu’au|jusqu'au",line,re.I):
            continue
        try:
            a,b = [datetime(int(y),months.index(m)+1,int(d),int(h),int(mi),tzinfo=timezone.utc) for d,m,y,h,mi in dates]
            if a<b:
                return dict(start=a.isoformat(),end=b.isoformat())
        except ValueError:
            pass
    return {}

def clean(s):
    return ' '.join(html.unescape(re.sub('<[^>]+>', ' ', s)).split())

def read(url):
    with urllib.request.urlopen(url,timeout=12) as res:
        return res.read(4000000).decode('utf8','replace')

def links(root,body):
    found={}
    for href in re.findall(r'<a\b[^>]*?\bhref=["\']([^"\']+)',body,re.I):
        url=urljoin(root,href).rstrip('/')
        if url.startswith(root) and re.fullmatch('[a-zA-Z0-9_-]+',url[len(root):]):
            found[url]=None
    return list(found)[:6]

def article(url):
    body=read(url)
    tag=re.search(r'<meta [^>]*(?:property|name)="og:title"[^>]*>',body,re.I)
    title=re.search(r'content="([^"]+)"',tag[0]) if tag else None
    title=title or re.search(r'<(?:h1|title)\b[^>]*>(.*?)</(?:h1|title)>',body,re.I|re.S)
    if not title or not clean(title[1]):
        raise ValueError('titre absent')
    label=clean(title[1])[:180]
    period=gift_window(body)
    kind='Cadeau Mystère' if period else 'Événement' if re.search(r'év[èé]nement|journée communauté|tournoi|championnat|festival|raid\b',label,re.I) else 'Actualité'
    return dict(title=label,url=url,kind=kind,**period)

def collect(name):
    root=sources[name]
    urls=links(root,read(root.rstrip('/') if name!='Pokémon UNITE' else root))
    items=[]
    for url in urls:
        try:
            items.append(article(url))
        except Exception as e:
            print(name,url,type(e).__name__)
    if not items:
        raise ValueError(f'{len(urls)} liens, aucun titre')
    print(name,len(items),[a['url'] for a in items])
    return items

def sync(old,now,fetch=collect):
    result={}
    with ThreadPoolExecutor(3) as pool:
        jobs={n:pool.submit(fetch,n) for n in sources}
        for name,job in jobs.items():
            try:
                items=job.result()
                checked=now.isoformat()
                stale=False
            except Exception as e:
                print(name,str(e)[:100])
                cached=old.get(name,{})
                items=cached.get('items',[])
                checked=cached.get('checked')
                stale=True
                if not checked or now-datetime.fromisoformat(checked)>timedelta(days=3):
                    items=[]
            items=[a for a in items if not a.get('end') or datetime.fromisoformat(a['end'])>now]
            result[name]=dict(items=items,checked=checked,stale=stale)
    return result

if __name__=='__main__':
    path=Path('news.json')
    data=sync(json.loads(path.read_text()) if path.exists() else {},datetime.now(timezone.utc))
    if all(v['stale'] for v in data.values()):
        sys.exit('Toutes les sources sont indisponibles')
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
