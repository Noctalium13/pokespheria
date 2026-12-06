import unittest
from regional_import_plan import plan
class PlanTests(unittest.TestCase):
    def test_dedup(self):
        r={"kind":"original","sha256":"a"*64,"bytes":100}
        owner="12345678-1234-1234-1234-123456789abc"
        p=plan(owner,[r,r],{},200)
        self.assertEqual(p["projected_bytes"],300)
        self.assertEqual(len(p["pending"]),1)
        self.assertEqual(plan(owner,[r],p["pending"],300)["additional_bytes"],0)
        with self.assertRaises(ValueError): plan(owner,[r],{},499999950)
        with self.assertRaises(ValueError): plan(owner,[r],{next(iter(p["pending"])):99},300)
        with self.assertRaises(ValueError): plan(owner,[dict(r,bytes=50000001)],{},0)
if __name__=="__main__": unittest.main()
