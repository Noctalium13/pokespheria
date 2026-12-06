"""Offline full-batch rehearsal using actual ZIP validation and simulated storage."""
import hashlib
import json
import runpy
import zipfile
from pathlib import Path
from image_import_lock import exclusive_import
from storage_quota_snapshot import plan_from_snapshot
from simulate_regional_transfer import simulate_batch

def rehearse(archive, manifest, owner, snapshot, lock_directory):
    with exclusive_import(lock_directory):
        preflight=runpy.run_path(str(Path(__file__).with_name("preflight-regional-import.py")))["preflight"]
        report=preflight(archive,manifest)
        records=json.loads(manifest.read_text(encoding="utf-8"))["records"]
        plan=plan_from_snapshot(owner,[dict(kind="original",sha256=r["sha256"],bytes=r["bytes"]) for r in records],{},snapshot)
        with zipfile.ZipFile(archive) as z:
            originals=[z.read(r["filename"]) for r in records]
        if any(hashlib.sha256(raw).hexdigest()!=r["sha256"] for raw,r in zip(originals,records)):
            raise ValueError("Original changed")
        result=simulate_batch(owner,originals)
        if result["objects"]!=len(plan["pending"]) or not all(r["verified"] for r in result["results"]):
            raise ValueError("Simulation differs from plan")
        return {"preflight":report,"plan":plan,"simulation":result,"execution_enabled":False}
