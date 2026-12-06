"""Compare private originals with checked-out regional WebPs (requires Pillow).
Usage: python scripts/compare-regional-originals.py ZIP MANIFEST
Run locally; never upload private originals to public CI.
"""
import argparse
import hashlib
import io
import json
import zipfile
from pathlib import Path
from PIL import Image, ImageChops, ImageStat

ROOT = Path(__file__).resolve().parents[1]
def compare(archive, manifest):
    data = json.loads(manifest.read_text(encoding="utf-8"))
    if hashlib.sha256(archive.read_bytes()).hexdigest() != data["archive_sha256"]:
        raise ValueError("ZIP checksum mismatch")
    if data.get("schema") != 1 or len(data["records"]) != 15:
        raise ValueError("Expected 15 regional records")
    if len({r["region"] for r in data["records"]}) != 15:
        raise ValueError("Duplicate region")
    results = []
    with zipfile.ZipFile(archive) as z:
        for record in data["records"]:
            raw = z.read(record["filename"])
            if len(raw) != record["bytes"]:
                raise ValueError("Original size mismatch")
            if hashlib.sha256(raw).hexdigest() != record["sha256"]:
                raise ValueError("Original checksum mismatch")
            path = (ROOT / record["webp_candidate"]).resolve()
            if ROOT not in path.parents:
                raise ValueError("Invalid WebP path")
            with Image.open(io.BytesIO(raw)) as original, Image.open(path) as optimized:
                a = original.convert("RGB").resize((256, 256), Image.Resampling.LANCZOS)
                b = optimized.convert("RGB").resize((256, 256), Image.Resampling.LANCZOS)
                error = sum(ImageStat.Stat(ImageChops.difference(a, b)).mean) / 3
                results.append(dict(region=record["region"], original_size=original.size,
                                    webp_size=optimized.size, mean_rgb_difference=round(error, 3),
                                    aspect_ratio_delta=round(abs(original.width/original.height-optimized.width/optimized.height), 4),
                                    webp_sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                                    visual_review_required=True))
    return results

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("archive", type=Path)
    p.add_argument("manifest", type=Path)
    args = p.parse_args()
    print(json.dumps(compare(args.archive, args.manifest), indent=2))
