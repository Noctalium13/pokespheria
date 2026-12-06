"""End-to-end simulation only. No live credentials or network."""
import hashlib
from verified_storage_http import verified_http_transfer

def simulate_batch(owner, originals):
    store = {}
    results = []
    def fake_transport(req):
        key = req.full_url.split("/object/",1)[1].removeprefix("authenticated/")
        if req.get_method()=="GET":
            return (200,store[key]) if key in store else (404,b"")
        if key in store or req.get_header("X-upsert")!="false":
            return 409,b""
        store[key]=req.data
        return 200,b"{}"
    for raw in originals:
        digest=hashlib.sha256(raw).hexdigest()
        key="pokespheria-originals/"+owner+"/"+digest[:2]+"/"+digest
        results.append(verified_http_transfer("https://simulation.supabase.co",key,"fake","fake",raw,"image/png",fake_transport))
    return {"results":results,"objects":len(store),"remote_transfer":False}
