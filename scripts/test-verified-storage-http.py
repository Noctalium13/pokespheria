import unittest
import hashlib
from verified_storage_http import verified_http_transfer
class HttpTests(unittest.TestCase):
    def test_roundtrip_and_errors(self):
        raw=b"fixture"; digest=hashlib.sha256(raw).hexdigest()
        key="pokespheria-originals/12345678-1234-1234-1234-123456789abc/"+digest[:2]+"/"+digest
        store={}
        calls=[]
        def transport(req):
            calls.append(req.get_method())
            if req.get_method()=="POST":
                self.assertEqual(req.get_header("X-upsert"),"false")
                store["raw"]=req.data
                return 200,b"{}"
            return (200,store["raw"]) if "raw" in store else (404,b"")
        def run(t): return verified_http_transfer("https://example.supabase.co",key,"fake","fake",raw,"image/png",t)
        self.assertTrue(run(transport)["created"])
        self.assertEqual(calls,["GET","POST","GET"])
        self.assertFalse(run(transport)["created"])
        for code in (301,400,401,403,429,500):
            with self.assertRaises(RuntimeError): run(lambda req:(code,b""))
        store["raw"]=b"corrupt"
        with self.assertRaises(ValueError): run(transport)
if __name__=="__main__": unittest.main()
