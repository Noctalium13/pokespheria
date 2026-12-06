"""Build private Storage requests only; no network execution."""
import re
from urllib.parse import urlsplit
from urllib.request import Request

def build_request(base, key, api_key, token, raw=None, mime=None):
    url = urlsplit(base)
    if url.scheme != "https" or not re.fullmatch(r"[a-z0-9]+\.supabase\.co",url.netloc) or url.path not in ("","/") or url.query or url.fragment:
        raise ValueError("Invalid project URL")
    if not re.fullmatch(r"pokespheria-(originals|optimized)/[a-f0-9-]{36}/[a-f0-9]{2}/[a-f0-9]{64}",key):
        raise ValueError("Invalid object key")
    if not api_key or not token or any(c in api_key+token for c in "\r\n"):
        raise ValueError("Invalid credentials")
    headers={"apikey":api_key,"Authorization":"Bearer "+token}
    if raw is None:
        return Request(base.rstrip("/")+"/storage/v1/object/authenticated/"+key,headers=headers,method="GET")
    if mime not in ("image/png","image/jpeg","image/webp","image/gif","image/avif"):
        raise ValueError("Invalid MIME")
    if key.startswith("pokespheria-optimized/") and mime not in ("image/png","image/jpeg","image/webp"):
        raise ValueError("Invalid optimized MIME")
    headers.update({"Content-Type":mime,"x-upsert":"false"})
    return Request(base.rstrip("/")+"/storage/v1/object/"+key,data=raw,headers=headers,method="POST")
