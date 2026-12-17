"""Read the same public URL as the dashboard, without any GitHub credentials."""
import json
import sys
import subprocess
import time
from datetime import datetime, timedelta, timezone
from http.client import HTTPException
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from news import sources

URL = 'https://raw.githubusercontent.com/Noctalium13/pokespheria/feed-public/news.json'
MAX_BYTES = 512 * 1024


def check(body, now, expected=None):
    if expected is not None and body != expected:
        raise ValueError('Le fichier servi ne correspond pas au fichier publié')
    data = json.loads(body)
    if not isinstance(data, dict) or set(data) != set(sources):
        raise ValueError('Liste de sources incorrecte')
    recent = []
    for name in sources:
        row = data[name]
        if (not isinstance(row, dict) or type(row.get('stale')) is not bool
                or not isinstance(row.get('items'), list)):
            raise ValueError(f'Format incorrect pour {name}')
        if row['stale']:
            continue
        try:
            age = now - datetime.fromisoformat(row['checked'])
        except (TypeError, ValueError, KeyError) as exc:
            raise ValueError(f'Date incorrecte pour {name}') from exc
        if age < -timedelta(minutes=5):
            raise ValueError(f'Date future pour {name}')
        if age < timedelta(hours=12):
            recent.append(name)
    if not recent:
        raise ValueError('Aucune source actualisée depuis moins de 12 h')
    return recent


def verify(url=URL, expected=None, attempts=3, delay=20):
    for attempt in range(1, attempts + 1):
        try:
            request = Request(url, headers={'Cache-Control': 'no-cache'})
            with urlopen(request, timeout=12) as res:
                if res.status != 200 or res.geturl() != url:
                    raise ValueError('Réponse HTTP inattendue')
                if res.headers.get('Access-Control-Allow-Origin') != '*':
                    raise ValueError('Lecture publique non autorisée par CORS')
                body = res.read(MAX_BYTES + 1)
            if len(body) > MAX_BYTES:
                raise ValueError('Flux trop volumineux')
            return check(body, datetime.now(timezone.utc), expected)
        except (OSError, HTTPException, ValueError) as err:
            if attempt == attempts:
                raise
            print(f'Contrôle {attempt}/{attempts} en attente · {err}', flush=True)
            time.sleep(delay)


def first_wait(error, expected, now):
    """Only tolerate a missing URL during the first scheduled cycle on main."""
    if expected is not None or not isinstance(error, HTTPError) or error.code != 404:
        return False
    result = subprocess.run(['git','ls-remote','--exit-code','origin','refs/heads/feed-public'],
                            stdout=subprocess.DEVNULL, timeout=20)
    if result.returncode != 2:
        return False
    stamp = subprocess.check_output([
        'git','log','--first-parent','--diff-filter=A','-1','--format=%ct','--',
        '.github/workflows/actualites.yml'], text=True, timeout=30).strip()
    return stamp.isdigit() and 0 <= now - int(stamp) < 7 * 3600


if __name__ == '__main__':
    expected = Path(sys.argv[1]).read_bytes() if len(sys.argv) > 1 else None
    try:
        recent = verify(expected=expected, attempts=8 if expected else 3,
                        delay=50 if expected else 20)
    except (OSError, HTTPException, ValueError) as err:
        if first_wait(err, expected, time.time()):
            print('::notice::Première collecte attendue, délai maximal de sept heures après intégration')
            sys.exit(0)
        print(f'::error title=Flux public indisponible::{err}')
        sys.exit(1)
    print(f'Flux accessible · {len(recent)}/{len(sources)} sources récentes')
    if expected is None and len(recent) < len(sources):
        for name in sources.keys() - set(recent):
            print(f'::error title=Source en retard::{name}')
        sys.exit(1)
