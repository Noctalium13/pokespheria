"""Verify an archive manifest and restore into a dedicated staging directory."""
import argparse
import hashlib
import json
import re
import shutil
from pathlib import Path

def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()

def restore(manifest, destination, verify_only=False):
    manifest = manifest.resolve()
    destination = destination.resolve()
    archive = manifest.parent
    if destination == archive or archive in destination.parents:
        raise ValueError("Restore outside archive")
    if manifest.name != "manifest-" + digest(manifest) + ".json":
        raise ValueError("Manifest integrity failure")
    entries = json.loads(manifest.read_text(encoding="utf-8"))
    planned = {}
    for entry in entries:
        checksum = entry["sha256"]
        if not re.fullmatch(r"[a-f0-9]{64}", checksum):
            raise ValueError("Invalid checksum")
        source = (archive / "originals" / checksum[:2] / checksum).resolve()
        target = (destination / entry["path"]).resolve()
        if archive not in source.parents or destination not in target.parents:
            raise ValueError("Unsafe path")
        if not source.is_file() or digest(source) != checksum or source.stat().st_size != entry["bytes"]:
            raise ValueError("Missing or corrupt original: " + checksum)
        if target in planned and planned[target] != source:
            raise ValueError("Conflicting manifest entries")
        if target.exists() and (not target.is_file() or digest(target) != checksum):
            raise ValueError("Refusing to overwrite: " + str(target))
        planned[target] = source
    if not verify_only:
        for target, source in planned.items():
            if target.exists():
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            with source.open("rb") as src, target.open("xb") as dst:
                shutil.copyfileobj(src, dst)
            if digest(target) != digest(source):
                target.unlink()
                raise ValueError("Restored file integrity failure")
    return len(planned)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("destination", type=Path)
    parser.add_argument("--verify-only", action="store_true")
    args = parser.parse_args()
    print("Verified entries:", restore(args.manifest, args.destination, args.verify_only))
