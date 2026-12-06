"""Archive explicitly authorized local originals into a separate directory."""
import argparse
import hashlib
import json
import shutil
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()

def validate_permission(entry):
    if entry.get("archive_authorized") is not True or not entry.get("rights_evidence") or not entry.get("source"):
        raise ValueError("Missing explicit authorization or provenance")
    scope = entry.get("archive_scope", "legacy_authorized")
    if scope not in {"legacy_authorized", "private_personal", "redistribution_authorized"}:
        raise ValueError("Unknown archive scope")
    if scope == "private_personal":
        if entry.get("private_copy_status") != "admissible" or not entry.get("extraction_evidence"):
            raise ValueError("Private copy or extraction conditions not established")
        if entry.get("redistribution_status") not in {"unverified", "prohibited", "authorized"}:
            raise ValueError("Missing separate redistribution status")

def archive(entries, destination):
    destination = destination.resolve()
    if destination == ROOT or ROOT in destination.parents:
        raise ValueError("Archive must be outside the application repository")
    for entry in entries:
        validate_permission(entry)
    destination.mkdir(parents=True, exist_ok=True)
    records = []
    for entry in entries:
        source = (ROOT / entry["path"]).resolve()
        if ROOT not in source.parents or not source.is_file() or source.stat().st_size == 0:
            raise ValueError("Invalid source: " + str(source))
        checksum = digest(source)
        target = destination / "originals" / checksum[:2] / checksum
        target.parent.mkdir(parents=True, exist_ok=True)
        if not target.exists():
            with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as stream:
                temporary = Path(stream.name)
            try:
                shutil.copyfile(source, temporary)
                if digest(temporary) != checksum:
                    raise ValueError("Copy integrity failure")
                temporary.replace(target)
            finally:
                temporary.unlink(missing_ok=True)
        if digest(target) != checksum:
            raise ValueError("Archive integrity failure: " + checksum)
        records.append(dict(entry, sha256=checksum, bytes=source.stat().st_size,
                            archive_path=target.relative_to(destination).as_posix()))
    payload = json.dumps(records, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
    manifest_hash = hashlib.sha256(payload.encode("utf-8")).hexdigest()
    manifest = destination / ("manifest-" + manifest_hash + ".json")
    if manifest.exists():
        if manifest.read_bytes() != payload.encode("utf-8"):
            raise ValueError("Manifest integrity failure")
    else:
        with tempfile.NamedTemporaryFile(dir=destination, delete=False) as stream:
            temporary = Path(stream.name)
            stream.write(payload.encode("utf-8"))
        try:
            temporary.replace(manifest)
        finally:
            temporary.unlink(missing_ok=True)
    return manifest

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    entries = json.loads(args.manifest.read_text(encoding="utf-8"))
    print(archive(entries, args.destination))
