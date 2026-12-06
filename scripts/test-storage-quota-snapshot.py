import unittest
from datetime import datetime, timezone, timedelta
from storage_quota_snapshot import plan_from_snapshot
class SnapshotTests(unittest.TestCase):
    def test_snapshot(self):
        now=datetime.now(timezone.utc)
        buckets=[dict(id="pokespheria-"+name,public=False,unknown_sizes=0,measured_bytes=0) for name in ("originals","optimized")]
        snapshot=dict(measured_at=now.isoformat(),buckets=buckets)
        owner="12345678-1234-1234-1234-123456789abc"
        self.assertEqual(plan_from_snapshot(owner,[],{},snapshot,now)["projected_bytes"],0)
        with self.assertRaises(ValueError): plan_from_snapshot(owner,[],{},snapshot,now+timedelta(seconds=301))
        buckets[0]["public"]=True
        with self.assertRaises(ValueError): plan_from_snapshot(owner,[],{},snapshot,now)
        buckets[0]["public"]=False
        buckets[0]["unknown_sizes"]=1
        with self.assertRaises(ValueError): plan_from_snapshot(owner,[],{},snapshot,now)
if __name__=="__main__": unittest.main()
