"""Transport-independent verified transfer primitive. No live credentials or CLI.
Caller must validate rights, private access, quota and exclusive import lock first.
"""
import hashlib
import re

def transfer_verified(key, raw, expected_size, download, create):
    if not re.fullmatch(r"pokespheria-(?:originals|optimized)/[a-f0-9-]{36}/[a-f0-9]{2}/[a-f0-9]{64}", key):
        raise ValueError("Invalid object key")
    digest = key.rsplit("/", 1)[1]
    if key.split("/")[-2] != digest[:2] or len(raw) != expected_size or hashlib.sha256(raw).hexdigest() != digest:
        raise ValueError("Local integrity mismatch")
    existing = download(key)
    created = False
    if existing is None:
        create(key, raw)  # adapter MUST use create-only, never upsert
        created = True
        existing = download(key)
    if existing is None or len(existing) != expected_size or hashlib.sha256(existing).hexdigest() != digest:
        raise ValueError("Remote integrity mismatch; stop import")
    return {"key": key, "created": created, "sha256": digest, "verified": True}
