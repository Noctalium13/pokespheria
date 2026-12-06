import unittest
from private_storage_requests import build_request
class RequestTests(unittest.TestCase):
    def test_requests(self):
        base="https://example.supabase.co"
        key="pokespheria-originals/12345678-1234-1234-1234-123456789abc/aa/"+"a"*64
        get=build_request(base,key,"key","token")
        self.assertEqual(get.get_method(),"GET")
        self.assertIn("/object/authenticated/",get.full_url)
        post=build_request(base,key,"key","token",b"fixture","image/png")
        self.assertEqual(post.get_method(),"POST")
        self.assertEqual(post.get_header("X-upsert"),"false")
        for bad in ("http://example.supabase.co","https://example.supabase.co.evil.org","https://example.supabase.co/path"):
            with self.assertRaises(ValueError): build_request(bad,key,"key","token")
        with self.assertRaises(ValueError): build_request(base,key,"key","token",b"x","text/plain")
        with self.assertRaises(ValueError): build_request(base,"../"+key,"key","token")
if __name__=="__main__": unittest.main()
