#!/usr/bin/env bash
set -euo pipefail
root=$(mktemp -d)
trap 'rm -rf "$root"' EXIT
git init -q --bare --initial-branch=main "$root/remote.git"
git init -q --initial-branch=main "$root/app"
cp -r scripts "$root/app/"
if (( $# )); then cp "$1" "$root/app/real.json"; fi
cd "$root/app"
git remote add origin "file://$root/remote.git"
git add scripts
git -c user.email=test@example.invalid -c user.name=test commit -qm main
git push -q origin main
main=$(git rev-parse HEAD)
PYTHONPATH=scripts python3 - <<'PY'
from news import sources
import json
data={name:dict(stale=False,items=[dict(title='Test',url=root+'test',kind='Actualité')],checked='2026-12-17T10:00:00+00:00') for name,root in sources.items()}
for kind in ['initial','partial','outage']:
    if kind=='partial':
        data['Pokémon GO']['stale']=True
    if kind=='outage':
        for row in data.values():
            row['stale']=True
    with open(kind+'.json','w') as f:
        json.dump(data,f)
PY
remote(){ git --git-dir="$root/remote.git" "$@"; }
publish(){ bash scripts/publish_news.sh "$1"; }
publish initial.json
first=$(remote rev-parse feed-public)
[[ $(remote ls-tree -r --name-only feed-public) == news.json ]]
remote show feed-public:news.json | cmp - initial.json
publish initial.json
[[ $(remote rev-parse feed-public) == "$first" ]]
publish partial.json
[[ $(remote rev-parse feed-public^) == "$first" ]]
remote show feed-public:news.json | cmp - partial.json
second=$(remote rev-parse feed-public)
echo '{}' > invalid.json
for file in invalid.json outage.json; do
  if publish "$file"; then exit 1; fi
  [[ $(remote rev-parse feed-public) == "$second" ]]
done
[[ $(remote rev-parse main) == "$main" && $(git rev-parse HEAD) == "$main" ]]
if [[ -f real.json ]]; then
  git clone -q --depth=1 "file://$root/remote.git" "$root/fresh"
  cd "$root/fresh"
  publish "$root/app/real.json"
  remote show feed-public:news.json | cmp - "$root/app/real.json"
  [[ $(remote rev-parse main) == "$main" && $(git rev-parse HEAD) == "$main" ]]
  echo "Flux réel vérifié après publication temporaire"
fi
echo "Publication isolée OK"
