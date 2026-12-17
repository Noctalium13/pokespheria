"""Collecte des titres et des liens vers les visuels publics. Les plages ambiguës restent des annonces."""
import html, json, re, sys, urllib.request
from datetime import datetime, timezone, timedelta
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin

sources = {
    'JCC · Pokébip':'https://www.pokebip.com/news/',
    'JCC Pokémon': 'https://press.pokemon.com/en/products/',
    'JCC Pocket': 'https://www.pokemon.com/fr/actualites/',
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
    return list(found)[:14 if root==sources['Pokémon GO'] else 6]

def publication(url,body,listing=""):
    """Publication only. Never infer it from release dates, edits or polling."""
    match=re.search(r'"datePublished"\s*:\s*"([^"]+)"',body)
    if not match:
        match=re.search(r'<meta\b(?=[^>]*article:published_time)[^>]*content="([^"]+)"',body,re.I)
    if match:
        try:
            raw=match[1]
            dt=datetime.fromisoformat(raw.replace('Z','+00:00'))
            if dt.tzinfo:
                return dt.astimezone(timezone.utc).isoformat()
            if len(raw)==10:
                return dt.date().isoformat()
        except ValueError:
            pass
    if url.startswith(sources['Légendes Z-A']):
        header=re.search(r'news-article-header[^"]*__meta"[^>]*>\s*<p[^>]*>([^<]+)',body)
        if not header:
            for href,card in re.findall(r'<a [^>]*href="([^"]+)"[^>]*>(.*?)</a>',listing,re.S):
                if urljoin(sources['Légendes Z-A'],href).rstrip('/')==url:
                    header=re.match(r'(\d{1,2}(?:er)? \w+ 20\d\d)\b',clean(card))
                    break
    elif url.startswith(sources['Pokémon UNITE']):
        header=re.search(r'<p class="news-date-tag[^"]*">([^<]+)</p>\s*<(?:h[12]|a class="news-card__title")[^>]*>',body)
        if header is None:
            slug=url.rstrip('/').split('/')[-1]
            header=re.search(r'<p class="news-date-tag[^"]*">([^<]+)</p></div><a [^>]*href="[^"]*/'+re.escape(slug)+r'/?"',listing or body)
    else:
        return None
    if header:
        parts=re.fullmatch(r'(\d{1,2})(?:er)? ([a-zéûô]+)\.? (20\d\d)',clean(header[1]).lower())
        if parts:
            day,month,year=parts.groups()
            choices=[i for i,m in enumerate(months,1) if m.startswith(month)]
            if len(choices)==1:
                try:
                    return datetime(int(year),choices[0],int(day)).date().isoformat()
                except ValueError:
                    pass
    return None

def go_windows(body,published):
    """Wall-clock times: Pokémon GO specifies the player's local time."""
    text=clean(re.sub(r'<(script|style).*?</\1>','',body,flags=re.S|re.I)).lower().replace('ᵉʳ','er')
    # Only use the main schedule, never a later bonus or ticket deadline.
    text=text[:1600]
    day=r'(?:(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche) )?(\d{1,2})(?:er)? (\w+)(?: (20\d\d))?'
    clock=r'(\d{1,2})h(\d{2})?'
    span=re.compile(r'\bdu '+day+' à '+clock+r'(?:, heure locale,)? au '+day+' à (?:'+clock+r', heures? locales?|la même heure)')
    single=re.search(r'\b'+day+' de '+clock+' à '+clock+r', heures? locales?',text)
    first=span.search(text)
    windows=[]
    def point(y,m,d,h,mi):
        return datetime(int(y),months.index(m)+1,int(d),int(h),int(mi or 0))
    def add(a,b):
        if a<b and b-a<timedelta(days=120):
            windows.append([a.isoformat(),b.isoformat()])
    try:
        if single and (not first or single.start()<first.start()):
            d,m,y,h,mi,h2,mi2=single.groups()
            if y:
                add(point(y,m,d,h,mi),point(y,m,d,h2,mi2))
        elif first:
            match=first
            while match and len(windows)<8:
                d,m,y,h,mi,d2,m2,y2,h2,mi2=match.groups()
                wrap=int(months.index(m)>months.index(m2))
                if not y and not y2:
                    if not published:
                        break
                    ref=datetime.fromisoformat(published).date()
                    y=ref.year+int(months.index(m)+1<ref.month)
                    start=point(y,m,d,h,mi)
                    if not 0<=(start.date()-ref).days<=120 or start.weekday()!=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'].index(match[0].split()[1]):
                        break
                y=int(y) if y else int(y2)-wrap
                add(point(y,m,d,h,mi),point(y2 or y+wrap,m2,d2,h2 or h,mi2 if h2 else mi))
                match=span.match(text,match.end()+1)
    except (ValueError,TypeError):
        pass
    return windows

def release_date(text,french=False):
    if french:
        m=re.search(r'(?:sera disponible à partir du|sortira le) (\d{1,2})(?:er)? (\w+) (20\d\d)',clean(text),re.I)
    else:
        m=re.search(r'<td class="td-date"[^>]*>\s*(\w+) (\d{1,2}), (20\d\d)\s*</td>',text,re.S)
    if not m:
        return None
    try:
        if french:
            return datetime(int(m[3]),months.index(m[2].lower())+1,int(m[1])).date().isoformat()
        return datetime.strptime(' '.join(m.groups()),'%B %d %Y').date().isoformat()
    except ValueError:
        return None

def article(url,listing):
    body=read(url)
    tag=re.search(r'<meta [^>]*(?:property|name)="og:title"[^>]*>',body,re.I)
    title=re.search(r'content="([^"]+)"',tag[0]) if tag else None
    title=title or re.search(r'<(?:h1|title)\b[^>]*>(.*?)</(?:h1|title)>',body,re.I|re.S)
    if not title or not clean(title[1]):
        raise ValueError('titre absent')
    label=clean(title[1])[:180]
    period=gift_window(body)
    kind='Cadeau Mystère' if period else 'Événement' if re.search(r'év[èé]nement|journée communauté|tournoi|championnat|festival|raid\b',label,re.I) else 'Actualité'
    published=publication(url,body,listing)
    if url.startswith(sources['Pokémon GO']) and not period:
        times=go_windows(body,published)
        if times:
            period['windows']=times
            kind='Événement'
    return dict(title=label,url=url,kind=kind,publishedAt=published,**illustration(url,body),**period)

catalogs = {
    'JCC · Pokébip':'https://www.pokebip.com/tags/jcc-cartes-pokemon',
    'JCC Pokémon':'https://press.pokemon.com/en/Items/Schedule',
    'JCC Pocket':'https://tcgpocket.pokemon.com/fr-fr/',
}


image_roots = {
    "JCC · Pokébip": "https://www.pokebip.com/images/news/",
    "JCC Pokémon": "https://imguscdn.gamespress.com/cdn/files/PokemonAmerica/",
    "JCC Pocket": "https://tcgpocket.pokemon.com/_images/launch/",
    "Pokémon GO": "https://lh3.googleusercontent.com/",
    "Légendes Z-A": "https://legends.pokemon.com/static-assets/content/images/",
    "Pokémon UNITE": "https://unite.pokemon.com/images/news/articles/"
}

def illustration(url,body):
    """Use only the article's own artwork, never a site-wide header."""
    name=next((k for k,v in sources.items() if url.startswith(v)),None)
    if not name:
        return {}
    if name=='Pokémon GO':
        tags=re.findall(r'<meta\b[^>]*property=["\']og:image["\'][^>]*>',body,re.I)
        paths=re.findall(r'content=["\']([^"\']+)', ' '.join(tags),re.I)
    elif name=='Légendes Z-A':
        paths=re.findall(r'"thumbnailUrl_s"\s*:\s*"([^"]+)"',body.replace('\\"','"'))[:1]
    else:
        paths=re.findall(r'<img\b[^>]*?\ssrc=["\']([^"\']+)',body,re.I)
        if name=='JCC Pocket':
            paths=paths[::-1]
    for path in paths:
        src=urljoin(catalogs['JCC Pocket'] if name=='JCC Pocket' else url+'/',html.unescape(path))
        if not src.startswith(image_roots[name]) or len(src)>1800:
            continue
        if name=='Pokémon UNITE' and '/'+url.split('/')[-1]+'/cover.' not in src:
            continue
        if name=='JCC Pocket' and 'generic' in src:
            return {}
        if name=='Pokémon GO' and re.fullmatch(r'[\w-]+',src.split('/')[-1]):
            src+='=w720'
        return dict(image=src)
    return {}

def product_image(item):
    try:
        item.update(illustration(item['url'],read(item['url'])))
    except Exception as exc:
        print('Illustration indisponible',type(exc).__name__)

def catalog_items(name,body):
    root=sources[name]
    found={}
    for m in re.finditer(r'<a\b[^>]*?\bhref=["\']([^"\']+)["\'][^>]*>(.*?)</a>',body,re.S|re.I):
        url=urljoin(catalogs[name],m[1]).rstrip('/')
        if name=='JCC · Pokébip':
            label=clean(m[2])
            if (url.startswith(root) and re.fullmatch(r'[0-9]+/[a-zA-Z0-9_-]+',url[len(root):])
                    and re.search(r'\bJCC\b|cartes Pokémon',label,re.I)
                    and not re.search(r'pocket|jcc[ -](?:pok.mon[ -])?live|tcg[ -]live',url+' '+label,re.I)):
                found[url]=dict(title=label[:180],url=url,kind='Actualité')
            continue
        if not url.startswith(root) or not re.fullmatch('[a-zA-Z0-9_-]+',url[len(root):]):
            continue
        if name=='JCC Pocket':
            if 'pocket' not in url.lower():
                continue
            before=body[max(0,m.start()-1600):m.start()]
            texts=[clean(x) for x in re.findall(r'>([^<>]+)<',before+'<')]
            label=next((x for x in reversed(texts) if 'pocket' in x.lower()),'')
        else:
            label=clean(m[2])
            if 'tcg' not in label.lower() or 'pocket' in label.lower():
                continue
        if label:
            found[url]=dict(title=label[:180],url=url,kind='Actualité')
            if name=='JCC Pocket':
                found[url].update(illustration(url,before.split('</a>')[-1]+m[2]))
            if name=='JCC Pokémon':
                release=release_date(body[m.end():].split('</tr>',1)[0])
                if release:
                    found[url].update(releaseOn=release,kind='Sortie')
    return list(found.values())[:6]

def collect(name):
    if name in catalogs:
        items=catalog_items(name,read(catalogs[name]))
        if not items:
            raise ValueError('aucune annonce identifiable')
        if name=='JCC · Pokébip':
            for item in items:
                try:
                    detail=read(item['url'])
                    item.update(illustration(item['url'],detail))
                    item['publishedAt']=publication(item['url'],detail)
                    release=release_date(detail,True)
                    if release:
                        item.update(releaseOn=release,kind='Sortie')
                except (OSError,ValueError):
                    pass
        if name=='JCC Pokémon':
            with ThreadPoolExecutor(2) as pool:
                list(pool.map(product_image,items))
        print(name,'visuels',sum('image' in a for a in items),'sur',len(items))
        print(name,len(items),[a['title'][:60] for a in items])
        return items
    root=sources[name]
    listing=read(root.rstrip('/') if name!='Pokémon UNITE' else root)
    urls=links(root,listing)
    items=[]
    with ThreadPoolExecutor(3 if name=='Pokémon GO' else 1) as pool:
        jobs={url:pool.submit(article,url,listing) for url in urls}
        for url,job in jobs.items():
            try:
                items.append(job.result())
            except Exception as e:
                print(name,url,type(e).__name__)
    if not items:
        raise ValueError(f'{len(urls)} liens, aucun titre')
    print(name,'visuels',sum('image' in a for a in items),'sur',len(items))
    print(name,len(items),[a['url'] for a in items])
    return items

def fallback(old,name,now):
    try:
        row=old[name]
        checked=row['checked']
        age=now-datetime.fromisoformat(checked)
        if not timedelta(minutes=-5)<=age<timedelta(days=3):
            return [],None
        items=[a for a in row['items'] if isinstance(a,dict)
               and (not a.get('end') or datetime.fromisoformat(a['end'])>now-timedelta(days=30))]
        return items,checked
    except (TypeError,KeyError,ValueError,AttributeError):
        return [],None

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
                items,checked=fallback(old,name,now)
                stale=True
            items=[a for a in items if not a.get('end') or datetime.fromisoformat(a['end'])>now-timedelta(days=30)]
            prior=old.get(name) if isinstance(old,dict) else None
            if isinstance(prior,dict) and isinstance(prior.get('items'),list):
                dates={a.get('url'):a.get('publishedAt') for a in prior['items'] if isinstance(a,dict) and isinstance(a.get('url'),str)}
                for a in items:
                    if not a.get('publishedAt') and a.get('url') in dates:
                        a['publishedAt']=dates[a['url']]
            result[name]=dict(items=items,checked=checked,stale=stale)
    return result

if __name__=='__main__':
    path=Path('news.json')
    try:
        old=json.loads(path.read_text()) if path.exists() else {}
    except (ValueError,OSError):
        print('::warning::Ancien flux illisible, reconstruction depuis les sources')
        old={}
    data=sync(old,datetime.now(timezone.utc))
    if all(v['stale'] for v in data.values()):
        print('::error title=Actualités::Toutes les sources sont indisponibles, publication suspendue')
        sys.exit(1)
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
