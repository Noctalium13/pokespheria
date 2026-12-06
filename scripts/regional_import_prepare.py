"""Offline regional import orchestration; deliberately no live transfer."""
import json
import runpy
from pathlib import Path
from image_import_lock import exclusive_import
from storage_quota_snapshot import plan_from_snapshot

def prepare(archive, manifest, owner, existing, snapshot, lock_directory):
    with exclusive_import(lock_directory):
        preflight = runpy.run_path(str(Path(__file__).with_name("preflight-regional-import.py")))["preflight"]
        report = preflight(archive, manifest)
        records = json.loads(manifest.read_text(encoding="utf-8"))["records"]
        plan = plan_from_snapshot(owner, [dict(kind="original",sha256=r["sha256"],bytes=r["bytes"]) for r in records], existing, snapshot)
        return {"preflight":report,"plan":plan,"execution_enabled":False,
                "requires":["live access tests","private copy assessment","verified remote inventory","single administrative importer"]}
