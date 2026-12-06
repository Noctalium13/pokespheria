"""Offline preflight for a regional ZIP; no uploads or credentials.
Usage: python scripts/preflight-regional-import.py ZIP MANIFEST
"""
import argparse
import hashlib
import json
import zipfile
from pathlib import Path

REGIONS = set("kanto johto hoenn sinnoh unys kalos alola galar hisui paldea septi-iles isolarmure couronneige septentria terra-dome".split())
def preflight(archive, manifest):
    data = json.loads(manifest.read_text(encoding="utf-8"))
    records = data["records"]
    if data.get("schema") != 1 or len(records) != 15 or {r["region"] for r in records} != REGIONS:
        raise ValueError("Invalid regional inventory")
    if hashlib.sha256(archive.read_bytes()).hexdigest() != data["archive_sha256"]:
        raise ValueError("ZIP digest mismatch")
    total = 0
    seen = set()
    with zipfile.ZipFile(archive) as z:
        names = [i.filename for i in z.infolist() if not i.is_dir()]
        if len(names) != 15 or set(names) != {r["filename"] for r in records}:
            raise ValueError("Unexpected ZIP entries")
        for r in records:
            name = r["filename"]
            if Path(name).name != name or "\\" in name or not name.lower().endswith(".png"):
                raise ValueError("Unsafe original filename")
            info = z.getinfo(name)
            if not 0 < info.file_size <= 50_000_000 or info.file_size != r["bytes"]:
                raise ValueError("Invalid original size")
            total += info.file_size
            if total > 500_000_000:
                raise ValueError("Pilot budget exceeded")
            raw = z.read(info)
            digest = hashlib.sha256(raw).hexdigest()
            if digest != r["sha256"] or digest in seen or not raw.startswith(b"\x89PNG\r\n\x1a\n"):
                raise ValueError("Invalid or duplicate original")
            seen.add(digest)
    return {"original_count": len(records), "original_bytes": total, "pilot_limit_bytes": 500_000_000,
            "upload_performed": False, "rights_verified": False, "remote_access_verified": False,
            "visual_match_verified": False}
if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive", type=Path)
    p.add_argument("manifest", type=Path)
    args = p.parse_args()
    print(json.dumps(preflight(args.archive, args.manifest), indent=2))
