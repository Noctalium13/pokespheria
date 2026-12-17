#!/usr/bin/env python3
"""Copie privée des visuels de boosters et des logos listés dans data/tcg-game/boosters/pokepedia-visuals.json.

Destination : un dossier HORS du dépôt (jamais dans Git, un artefact CI ou un cache partagé), à copier ensuite sur le
serveur d'images privé (Tailscale) de l'utilisateur, comme les images de cartes du 08/12/2026 :
  originals/tcg/boosters/<extension>/<n>.<ext>   fichier d'origine, vérifié par son SHA-1 Poképédia
  optimized/tcg/boosters/<extension>/<n>.webp    dérivé 600 px de large, servi à /images/tcg/boosters/<extension>/<n>.webp
  originals|optimized/tcg/logos/<clé>.*          logos des ères (era-<ère>-<n>) et des extensions sans logo TCGdex
  originals|optimized/tcg/backs/jcc.*            dos des cartes du JCC (révélation), servi à /images/tcg/backs/jcc.webp
  manifest.json                                   provenance, SHA-1 d'origine, SHA-256 des originaux et des dérivés
Les images restent la propriété de leurs ayants droit ; usage personnel privé uniquement.
TCG Pocket (--pocket, data/tcg-game/pocket/pokepedia-visuals.json) :
  originals|optimized/tcg/pocket-boosters/<extension>/<booster>.*   visuel français du booster (600 px)
  originals|optimized/tcg/pocket-logos/<extension>.*                logo français de l'extension (480 px)
  originals|optimized/tcg/backs/pocket.*                            dos des cartes Pocket (480 px)
Usage : python3 scripts/tcg-game/fetch-private-visuals.py <destination> [--delay 1.0] [--pocket]
Reprise possible : un fichier déjà présent et conforme n'est pas retéléchargé.
"""
import hashlib, io, json, pathlib, sys, time, urllib.parse, urllib.request

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
UA = "PokeSpheria-tcg-game/1.0 (copie privée, projet non commercial)"
ALLOWED = "https://www.pokepedia.fr/images/"


def sha(data, algo):
    return hashlib.new(algo, data).hexdigest()


def get(url, expected_sha1, delay):
    if not url.startswith(ALLOWED):
        raise ValueError(f"adresse inattendue : {url}")
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
            time.sleep(delay)
            if sha(data, "sha1") != expected_sha1:
                raise ValueError(f"SHA-1 différent pour {url}")
            return data
        except Exception as e:  # noqa: BLE001 - nouvel essai espacé, puis échec explicite
            if attempt == 3:
                raise
            print(f"  nouvel essai ({e})", flush=True)
            time.sleep(delay * 5 * (attempt + 1))


def derive(data, width):
    with Image.open(io.BytesIO(data)) as im:
        im.load()
        im = im.convert("RGBA")
        if im.width > width:
            im = im.resize((width, round(im.height * width / im.width)), Image.Resampling.LANCZOS)
        out = io.BytesIO()
        im.save(out, "WEBP", quality=86, method=6)
        return out.getvalue(), im.size


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    dest = pathlib.Path(sys.argv[1]).resolve()
    if ROOT in dest.parents or dest == ROOT:
        sys.exit("La destination doit être hors du dépôt (aucune image tierce dans Git).")
    delay = float(sys.argv[sys.argv.index("--delay") + 1]) if "--delay" in sys.argv else 1.0
    pocket = "--pocket" in sys.argv
    src = json.loads((ROOT / ("data/tcg-game/pocket/pokepedia-visuals.json" if pocket else "data/tcg-game/boosters/pokepedia-visuals.json")).read_text(encoding="utf-8"))
    jobs = []
    if pocket:
        for set_id, s in sorted(src["sets"].items()):
            for pack_id, p in sorted(s["packs"].items()):
                jobs.append((f"pocket-boosters/{set_id}/{pack_id}", p, 600, {"set": set_id, "pack": pack_id, "label": p["label"]}))
            if s.get("logo"):
                jobs.append((f"pocket-logos/{set_id}", s["logo"], 480, {"set": set_id, "kind": "logo"}))
        if src.get("cardBack"):
            jobs.append(("backs/pocket", src["cardBack"], 480, {"kind": "card-back"}))
    for set_id, s in sorted(src["sets"].items()) if not pocket else []:
        for n, p in enumerate(s["packs"], 1):
            jobs.append((f"boosters/{set_id}/{n}", p, 600, {"set": set_id, "n": n, "label": p["label"]}))
        if s.get("logo"):
            jobs.append((f"logos/{set_id}", s["logo"], 480, {"set": set_id, "kind": "logo"}))
    for era, e in sorted(src["eras"].items()) if not pocket else []:
        for n, p in enumerate(e["logos"], 1):
            jobs.append((f"logos/era-{era}-{n}", p, 480, {"era": era, "n": n, "kind": "logo"}))
    if src.get("cardBack") and not pocket:
        jobs.append(("backs/jcc", src["cardBack"], 480, {"kind": "card-back"}))
    manifest_path = dest / ("manifest-pocket.json" if pocket else "manifest.json")
    done = {}
    if manifest_path.exists():
        done = {e["path"]: e for e in json.loads(manifest_path.read_text(encoding="utf-8"))["files"]}
    entries = []
    for i, (key, p, width, meta) in enumerate(jobs, 1):
        ext = pathlib.PurePosixPath(p["original"]).suffix.lower() or ".png"
        orig = dest / "originals/tcg" / f"{key}{ext}"
        opt = dest / "optimized/tcg" / f"{key}.webp"
        prev = done.get(key)
        if prev and prev.get("source_sha1") == p["sha1"] and orig.exists() and opt.exists() and sha(orig.read_bytes(), "sha256") == prev["original_sha256"] and sha(opt.read_bytes(), "sha256") == prev["optimized_sha256"]:
            entries.append(prev)
            continue
        print(f"[{i}/{len(jobs)}] {p['file']}", flush=True)
        data = get(p["original"], p["sha1"], delay)
        webp, size = derive(data, width)
        orig.parent.mkdir(parents=True, exist_ok=True)
        opt.parent.mkdir(parents=True, exist_ok=True)
        orig.write_bytes(data)
        opt.write_bytes(webp)
        entries.append({"path": key, **meta, "source_file": p["file"], "source_page": "https://www.pokepedia.fr/" + urllib.parse.quote(p["file"].replace(" ", "_")), "source_url": p["original"],
                        "source_sha1": p["sha1"], "original": f"originals/tcg/{key}{ext}", "original_bytes": len(data),
                        "original_sha256": sha(data, "sha256"), "optimized": f"optimized/tcg/{key}.webp",
                        "optimized_bytes": len(webp), "optimized_size": list(size), "optimized_sha256": sha(webp, "sha256")})
        if i % 25 == 0:
            manifest_path.write_text(json.dumps({"files": entries}, ensure_ascii=False, indent=1), encoding="utf-8")
    manifest = {
        "schema": "pokespheria.private-visuals/1",
        "retrieved": time.strftime("%Y-%m-%d"),
        "rights": src["rights"],
        "use": "Copie privée : serveur d'images Tailscale de l'utilisateur uniquement. Ni Git, ni artefact public, ni cache partagé.",
        "serve": "optimized/tcg/... servi à /images/tcg/... (même règle que pokemontcg-cdn)",
        "files": entries,
    }
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"Terminé : {len(entries)} fichiers, originaux {sum(e['original_bytes'] for e in entries) / 1e6:.0f} Mo, "
          f"dérivés {sum(e['optimized_bytes'] for e in entries) / 1e6:.1f} Mo")


if __name__ == "__main__":
    main()
