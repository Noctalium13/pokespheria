"""Read-only image inventory; no downloads or rights assumptions."""
import argparse
import hashlib
import json
import re
from urllib.parse import urlsplit
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REGIONS = "kanto johto hoenn sinnoh unys kalos alola galar hisui paldea septi-iles isolarmure couronneige septentria terra-dome".split()
EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".svg", ".gif", ".avif", ".ico", ".bmp"}

def external_references():
    references = {}
    pattern = re.compile(r'https?://[^\s"\x27\x60<>\\]+')
    for path in sorted(ROOT.rglob("*")):
        relative = path.relative_to(ROOT)
        if any(part in {".git", "node_modules", "_site", "visual-checks"} for part in relative.parts):
            continue
        if not path.is_file() or path.is_symlink() or path.suffix.lower() not in {".html", ".js", ".mjs", ".cjs", ".css", ".json"} or path.stat().st_size > 30_000_000:
            continue
        for match in pattern.finditer(path.read_text(encoding="utf-8", errors="replace")):
            url = match.group().rstrip(");,]}")
            try:
                host = urlsplit(url).hostname
            except ValueError:
                continue
            if host and any(key in url.lower() for key in ("sprite", "image", "artwork", "thumbnail", "pokepedia", "bulbagarden", "tcgdex", "pokemondb.net/boxes", "pokemon-tcg-pocket")):
                references.setdefault(url, set()).add(relative.as_posix())
    return [{"reference": url, "files": sorted(paths)} for url, paths in sorted(references.items())]

def normalized_reference(url):
    """Conservative grouping: preserve path, query, scheme and explicit ports."""
    try:
        parts = urlsplit(url)
        if parts.scheme.lower() not in {"http", "https"} or not parts.hostname or parts.username is not None:
            return url
        port = parts.port
        host = parts.hostname.lower()
        if ":" in host:
            host = "[" + host + "]"
        if port is not None:
            host += ":" + str(port)
        return parts._replace(scheme=parts.scheme.lower(), netloc=host).geturl()
    except ValueError:
        return url

def reference_groups(references):
    groups = {}
    for entry in references:
        key = normalized_reference(entry["reference"])
        group = groups.setdefault(key, {"normalized_reference": key, "references": [], "files": set()})
        group["references"].append(entry["reference"])
        group["files"].update(entry["files"])
    return [{**group, "references": sorted(group["references"]), "files": sorted(group["files"])}
            for _, group in sorted(groups.items())]

def tcgdex_families(references):
    """Group observed TCGdex variants; do not infer availability or rights."""
    families = {}
    pattern = re.compile(r"/(?:low|high)\.(?:webp|png|jpg|jpeg)$", re.I)
    for entry in references:
        try:
            parts = urlsplit(entry["reference"])
        except ValueError:
            continue
        if parts.hostname != "assets.tcgdex.net" or parts.scheme != "https" or parts.query or parts.fragment:
            continue
        path = parts.path
        base = pattern.sub("", path)
        if not re.fullmatch(r"/[a-z]{2}/[^/]+/[^/]+/[^/]+", base):
            continue
        if Path(base).suffix.lower() in EXTENSIONS:
            continue
        key = parts._replace(path=base).geturl()
        row = families.setdefault(key, {"base": key, "observed": [], "files": set()})
        row["observed"].append(entry["reference"])
        row["files"].update(entry["files"])
    return [{**row, "observed": sorted(row["observed"]), "files": sorted(row["files"])}
            for _, row in sorted(families.items())]

def classify_tcgdex_residual(entry):
    parts = urlsplit(entry["reference"])
    path = parts.path
    if not parts.query and not parts.fragment:
        if re.fullmatch(r"/univ/[^/]+/[^/]+/(?:symbol|logo)(?:\.(?:webp|png|jpg|svg))?", path):
            return "set_graphic_candidate"
        if path.endswith("/") and len(path.strip("/").split("/")) <= 3:
            return "dynamic_prefix_candidate"
    return "manual_review"

def tcgdex_plan(families):
    """Candidate retrieval plan only; never download or grant rights."""
    plan = []
    for family in families:
        base = family["base"]
        plan.append({"base": base, "language": urlsplit(base).path.split("/")[1],
                     "preview_candidate": base + "/low.webp",
                     "high_candidate": base + "/high.webp",
                     "observed": family["observed"],
                     "availability": "unverified", "rights": "unverified"})
    return plan

def resolution_coverage(references, families, unmatched):
    """Account for every observed reference without claiming remote availability."""
    observed = {e["reference"] for e in references}
    family_refs = {url for f in families for url in f["observed"]}
    residual = {e["reference"] for e in unmatched}
    other = {url for url in observed if urlsplit(url).hostname != "assets.tcgdex.net"}
    if family_refs & residual or family_refs & other or residual & other:
        raise ValueError("Overlapping resolution categories")
    if family_refs | residual | other != observed:
        raise ValueError("Incomplete resolution coverage")
    return {"observed": len(observed), "tcgdex_family_references": len(family_refs),
            "tcgdex_residual_references": len(residual), "other_source_references": len(other),
            "classification_complete": True, "remote_availability_verified": False}

def source_summary(references):
    """Classify candidates without assuming that extensionless URLs are images."""
    sources = {}
    for entry in references:
        try:
            parts = urlsplit(entry["reference"])
            host = parts.hostname or "(unknown)"
        except ValueError:
            host = "(invalid)"
            parts = None
        row = sources.setdefault(host, {"total": 0, "explicit_image_extension": 0,
                                        "extensionless_or_other": 0, "files": set()})
        row["total"] += 1
        key = "explicit_image_extension" if parts and Path(parts.path).suffix.lower() in EXTENSIONS else "extensionless_or_other"
        row[key] += 1
        row["files"].update(entry["files"])
    return {host: {**row, "files": sorted(row["files"])} for host, row in sorted(sources.items())}

def binary_groups(files):
    groups = {}
    for entry in files:
        if entry["bytes"]:
            groups.setdefault(entry["sha256"], []).append(entry)
    return [{"sha256": digest, "paths": sorted(e["path"] for e in entries),
             "bytes": entries[0]["bytes"], "duplicate_bytes": entries[0]["bytes"] * (len(entries) - 1)}
            for digest, entries in sorted(groups.items()) if len(entries) > 1]

def self_test():
    assert normalized_reference("HTTPS://EXAMPLE.COM/A?x=1#view") == "https://example.com/A?x=1#view"
    assert normalized_reference("https://example.com/A") != normalized_reference("https://example.com/a")
    assert normalized_reference("https://example.com/a?x=1") != normalized_reference("https://example.com/a?x=2")
    assert normalized_reference("https://example.com/a#x") != normalized_reference("https://example.com/a#y")
    groups = reference_groups([{"reference": "https://EXAMPLE.COM/a", "files": ["a"]},
                               {"reference": "https://example.com/a", "files": ["b"]}])
    assert len(groups) == 1 and groups[0]["files"] == ["a", "b"]
    sample = tcgdex_families([{"reference": "https://assets.tcgdex.net/fr/swsh/swsh1/1", "files": ["a"]},
                              {"reference": "https://assets.tcgdex.net/fr/swsh/swsh1/1/low.webp", "files": ["b"]},
                              {"reference": "https://assets.tcgdex.net/en/swsh/swsh1/1", "files": ["c"]}])
    assert len(sample) == 2 and len(tcgdex_plan(sample)) == 2
    assert resolution_coverage([{"reference": u} for f in sample for u in f["observed"]], sample, [])["classification_complete"]
    assert classify_tcgdex_residual({"reference": "https://assets.tcgdex.net/fr/tcgp/"}) == "dynamic_prefix_candidate"
    assert classify_tcgdex_residual({"reference": "https://assets.tcgdex.net/univ/swsh/swsh1/logo"}) == "set_graphic_candidate"
    estimate = storage_estimate([{"bytes": 10}], sample, [], [])
    assert estimate["scenarios"]["central"]["primary_bytes"] == 720010
    assert estimate["scenarios"]["central"]["two_copies_bytes"] == 1440020
    assert estimate["remote_sizes_measured"] is False
    duplicates = binary_groups([{"sha256": "x", "bytes": 10, "path": "a"},
                                {"sha256": "x", "bytes": 10, "path": "b"}])
    assert duplicates[0]["duplicate_bytes"] == 10

def storage_estimate(files, families, unmatched, references):
    """Offline scenarios, not measured remote sizes or download permission."""
    local = sum(e["bytes"] for e in files)
    graphics = sum(classify_tcgdex_residual(e) == "set_graphic_candidate" for e in unmatched)
    other = sum(urlsplit(e["reference"]).hostname != "assets.tcgdex.net" for e in references)
    scenarios = {}
    for name, low, high, graphic, external in (
        ("low", 30000, 150000, 50000, 150000),
        ("central", 60000, 300000, 100000, 300000),
        ("high", 100000, 600000, 250000, 600000),
    ):
        primary = local + len(families) * (low + high) + graphics * graphic + other * external
        scenarios[name] = {"primary_bytes": primary, "two_copies_bytes": primary * 2,
                           "with_20_percent_headroom_bytes": (primary * 12 + 9) // 10,
                           "assumed_preview_bytes": low, "assumed_high_bytes": high,
                           "assumed_graphic_bytes": graphic, "assumed_other_bytes": external}
    return {"local_bytes_measured": local, "card_families": len(families),
            "set_graphic_candidates": graphics, "other_reference_candidates": other,
            "remote_sizes_measured": False, "excludes_unresolved_dynamic_assets": True,
            "scenarios": scenarios}

def inventory():
    files = []
    for path in sorted(ROOT.rglob("*")):
        relative = path.relative_to(ROOT)
        if any(part in {".git", "node_modules", "_site", "visual-checks"} for part in relative.parts):
            continue
        if not path.is_file() or path.is_symlink() or path.suffix.lower() not in EXTENSIONS:
            continue
        digest = hashlib.sha256()
        with path.open("rb") as stream:
            for chunk in iter(lambda: stream.read(1024 * 1024), b""):
                digest.update(chunk)
        files.append({"path": relative.as_posix(), "bytes": path.stat().st_size,
                      "sha256": digest.hexdigest()})
    known = {entry["path"] for entry in files if entry["bytes"] > 0}
    expected = ["assets/explorer/regions/" + region + ".webp" for region in REGIONS]
    approved_fallbacks = {"assets/explorer/regions/kanto.webp": "assets/kanto-illustration.png"}
    covered = {target: fallback for target, fallback in approved_fallbacks.items() if fallback in known and target not in known}
    references = external_references()
    groups = reference_groups(references)
    families = tcgdex_families(references)
    covered_refs = {url for family in families for url in family["observed"]}
    unmatched = [entry for entry in references if urlsplit(entry["reference"]).hostname == "assets.tcgdex.net" and entry["reference"] not in covered_refs]
    return {"schema_version": 2, "image_count": len(files), "files": files,
            "storage_estimate": storage_estimate(files, families, unmatched, references),
            "external_image_reference_candidates": references,
            "normalized_reference_groups": groups,
            "local_binary_duplicates": binary_groups(files),
            "external_source_summary": source_summary(references),
            "tcgdex_candidate_families": families,
            "tcgdex_retrieval_plan": tcgdex_plan(families),
            "resolution_coverage": resolution_coverage(references, families, unmatched),
            "tcgdex_unmatched_references": [{**entry, "category": classify_tcgdex_residual(entry)} for entry in unmatched],
            "reference_counts": {"raw": len(references), "normalized": len(groups), "merged": len(references) - len(groups)},
            "missing_regional_images": [path for path in expected if path not in known],
            "approved_fallbacks_present": covered,
            "missing_without_approved_fallback": [path for path in expected if path not in known and path not in covered],
            "empty_images": [entry["path"] for entry in files if not entry["bytes"]]}

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("image-inventory.json"))
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()
    self_test()
    report = inventory()
    args.output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("Images:", report["image_count"], "| Missing regional images:", len(report["missing_regional_images"]), "| Empty:", len(report["empty_images"]))
    print("Reference counts:", report["reference_counts"], "| Local duplicate groups:", len(report["local_binary_duplicates"]))
    print("Resolution coverage:", report["resolution_coverage"])
    print("Storage estimate:", report["storage_estimate"])
    families = report["tcgdex_candidate_families"]
    print("TCGdex families:", len(families), "| Observed references:", sum(len(f["observed"]) for f in families))
    unmatched = report["tcgdex_unmatched_references"]
    print("TCGdex unmatched:", len(unmatched))
    for category in ("set_graphic_candidate", "dynamic_prefix_candidate", "manual_review"):
        subset = [entry for entry in unmatched if entry["category"] == category]
        print("Residual category:", category, "| Count:", len(subset))
        if category == "manual_review":
            for entry in subset[:20]:
                print("Manual review:", entry["reference"])
    for host, counts in report["external_source_summary"].items():
        print("Source:", host, "| Total:", counts["total"], "| Explicit image:", counts["explicit_image_extension"], "| Other:", counts["extensionless_or_other"])
    if args.strict and (report["missing_regional_images"] or report["empty_images"]):
        raise SystemExit(1)
