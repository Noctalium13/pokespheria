import unittest
from io import BytesIO
from urllib.request import Request
from bounded_storage_transport import transport, NoRedirect
from simulate_regional_transfer import simulate_batch
class Response(BytesIO):
    def __init__(self,code,body): super().__init__(body); self.code=code
class Opener:
    def __init__(self,code,body): self.code=code; self.body=body
    def open(self,request,timeout): return Response(self.code,self.body)
class IntegrationTests(unittest.TestCase):
    def test_transport(self):
        req=Request("https://example.supabase.co/storage/v1/object/test",method="POST")
        self.assertEqual(transport(req,Opener(201,b"{}")),(201,b"{}"))
        with self.assertRaises(RuntimeError): transport(req,Opener(302,b""))
        with self.assertRaises(RuntimeError): transport(req,Opener(200,b"x"*65537))
        with self.assertRaises(ValueError): transport(Request("https://evil.example"),Opener(200,b""))
        self.assertIsNone(NoRedirect().redirect_request(None,None,302,"",{},"https://evil.example"))
    def test_batch(self):
        report=simulate_batch("12345678-1234-1234-1234-123456789abc",[b"a",b"b",b"a"])
        self.assertEqual(report["objects"],2)
        self.assertEqual([r["created"] for r in report["results"]],[True,True,False])
        self.assertFalse(report["remote_transfer"])
if __name__=="__main__": unittest.main()
