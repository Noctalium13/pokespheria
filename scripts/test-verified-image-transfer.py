import unittest
import hashlib
from verified_image_transfer import transfer_verified
class TransferTests(unittest.TestCase):
    def test_roundtrip(self):
        raw=b"synthetic"; digest=hashlib.sha256(raw).hexdigest()
        key="pokespheria-originals/12345678-1234-1234-1234-123456789abc/"+digest[:2]+"/"+digest
        store={}
        def create(k,v):
            if k in store: raise RuntimeError("overwrite")
            store[k]=v
        self.assertTrue(transfer_verified(key,raw,len(raw),store.get,create)["created"])
        self.assertFalse(transfer_verified(key,raw,len(raw),store.get,create)["created"])
        store[key]=b"corrupted"
        with self.assertRaises(ValueError): transfer_verified(key,raw,len(raw),store.get,create)
        with self.assertRaises(ValueError): transfer_verified(key,b"wrong",5,store.get,create)
        store.clear()
        with self.assertRaises(ValueError): transfer_verified(key,raw,len(raw),store.get,lambda k,v: None)
        self.assertFalse(store)
if __name__=="__main__": unittest.main()
