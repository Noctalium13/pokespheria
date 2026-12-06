"""Offline content-addressed import planner. Never uploads."""
import re
import uuid

BUCKETS = {"original": ("pokespheria-originals", 50_000_000), "optimized": ("pokespheria-optimized", 10_000_000)}
def plan(owner, records, existing, used_bytes):
    owner = str(uuid.UUID(owner))
    if type(used_bytes) is not int or used_bytes < 0:
        raise ValueError("Invalid measured usage")
    pending = {}
    for record in records:
        bucket, limit = BUCKETS[record["kind"]]
        digest, size = record["sha256"], record["bytes"]
        if not re.fullmatch(r"[a-f0-9]{64}", digest) or type(size) is not int or not 0 < size <= limit:
            raise ValueError("Invalid image metadata")
        key = bucket + "/" + owner + "/" + digest[:2] + "/" + digest
        if key in existing:
            if existing[key] != size:
                raise ValueError("Existing object size mismatch")
            continue
        if key in pending and pending[key] != size:
            raise ValueError("Conflicting duplicate")
        pending[key] = size
    added = sum(pending.values())
    if used_bytes + added > 500_000_000:
        raise ValueError("Pilot budget exceeded")
    return {"pending": pending, "additional_bytes": added, "projected_bytes": used_bytes + added,
            "upload_performed": False, "existing_content_verified": False}
