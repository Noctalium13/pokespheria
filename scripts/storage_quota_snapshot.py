"""Fail-closed quota snapshot validation; no network or credentials."""
from datetime import datetime, timezone
from regional_import_plan import plan
def plan_from_snapshot(owner, records, existing, snapshot, now=None):
    now = now or datetime.now(timezone.utc)
    measured = datetime.fromisoformat(snapshot["measured_at"])
    age = (now-measured).total_seconds()
    if not 0 <= age <= 300:
        raise ValueError("Stale quota snapshot")
    buckets = snapshot["buckets"]
    if {b["id"] for b in buckets} != {"pokespheria-originals","pokespheria-optimized"} or len(buckets)!=2:
        raise ValueError("Unexpected bucket inventory")
    for b in buckets:
        if b["public"] is not False or b["unknown_sizes"] != 0:
            raise ValueError("Unsafe bucket snapshot")
        if type(b["measured_bytes"]) is not int or b["measured_bytes"] < 0:
            raise ValueError("Invalid byte count")
    return plan(owner, records, existing, sum(b["measured_bytes"] for b in buckets))
