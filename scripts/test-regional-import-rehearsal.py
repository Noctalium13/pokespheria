import hashlib,json,tempfile,unittest,zipfile
from pathlib import Path
from datetime import datetime,timezone
from regional_import_rehearsal import rehearse
class RehearsalTests(unittest.TestCase):
    def test_batch(self):
        regions="kanto johto hoenn sinnoh unys kalos alola galar hisui paldea septi-iles isolarmure couronneige septentria terra-dome".split()
        with tempfile.TemporaryDirectory() as d:
            root=Path(d); archive=root/"test.zip"; manifest=root/"manifest.json"; records=[]
            with zipfile.ZipFile(archive,"w") as z:
                for region in regions:
                    raw=b"\x89PNG\r\n\x1a\n"+region.encode()
                    name=region+".png"; z.writestr(name,raw)
                    records.append(dict(region=region,filename=name,bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest()))
            manifest.write_text(json.dumps(dict(schema=1,records=records,archive_sha256=hashlib.sha256(archive.read_bytes()).hexdigest())))
            snapshot=dict(measured_at=datetime.now(timezone.utc).isoformat(),buckets=[dict(id="pokespheria-"+n,public=False,unknown_sizes=0,measured_bytes=0) for n in ("originals","optimized")])
            owner="12345678-1234-1234-1234-123456789abc"
            result=rehearse(archive,manifest,owner,snapshot,root)
            self.assertEqual(result["simulation"]["objects"],15)
            self.assertFalse(result["execution_enabled"])
            snapshot["buckets"][0]["measured_bytes"]=500000000
            with self.assertRaises(ValueError): rehearse(archive,manifest,owner,snapshot,root)
if __name__=="__main__": unittest.main()
