"""Surveillance par le statut GitHub Actions suivi dans Dev Center."""
import json
from pathlib import Path
from news import sources

def degraded(data):
    return [name for name in sources if data.get(name,{}).get('stale',True)]

if __name__ == '__main__':
    data=json.loads(Path('news.json').read_text())
    for name in degraded(data):
        mode='dernier résultat conservé' if data.get(name,{}).get('items') else 'aucune donnée exploitable'
        print(f'::error title=Actualités · {name}::{mode}')
    if degraded(data):
        raise SystemExit(1)
