#!/usr/bin/env bash
# Run in the checked-out project. Only the JSON blob enters the public tree.
set -euo pipefail
file=${1:?news.json required}
ref=refs/heads/feed-public
PYTHONPATH="$PWD/scripts" python3 - "$file" <<'PY'
import json,sys
from news_health import degraded
from news import sources
from datetime import datetime
with open(sys.argv[1],encoding='utf-8') as f:
    data=json.load(f)
if set(data)!=set(sources) or len(degraded(data))==len(sources):
    sys.exit('Flux incomplet ou indisponible')
for name,row in data.items():
    if type(row['stale']) is not bool or not isinstance(row['items'],list):
        sys.exit('Format de source incorrect')
    if not row['stale'] or row['items']:
        if not datetime.fromisoformat(row['checked']).tzinfo:
            sys.exit('Horodatage sans fuseau')
    for item in row['items']:
        if not item['url'].startswith(sources[name]) or not item['title'].strip():
            sys.exit('Annonce invalide')
PY
parent=()
if git ls-remote --exit-code origin "$ref" >/dev/null; then
  git fetch --quiet --depth=1 origin "$ref"
  head=$(git rev-parse FETCH_HEAD)
  if [[ $(git ls-tree -r --name-only "$head") != news.json ]]; then
    echo "Contenu inattendu sur feed-public" >&2
    exit 1
  fi
  parent=(-p "$head")
else
  code=$?
  [[ $code == 2 ]] || exit "$code"
fi
blob=$(git hash-object -w -- "$file")
tree=$(printf '100644 blob %s\tnews.json\n' "$blob" | git mktree)
if (( ${#parent[@]} )) && [[ $(git rev-parse "$head^{tree}") == "$tree" ]]; then
  echo "Flux identique"
  exit 0
fi
commit=$(git -c user.name=github-actions -c 'user.email=github-actions[bot]@users.noreply.github.com' commit-tree "$tree" "${parent[@]}" -m "Actualiser les annonces publiques")
git push origin "$commit:$ref"
[[ $(git ls-remote --exit-code origin "$ref" | cut -f1) == "$commit" ]]
