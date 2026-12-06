"""Bounded HTTPS transport for the private image importer; no executable entry point."""
from urllib.request import build_opener, HTTPRedirectHandler
from urllib.error import HTTPError
from urllib.parse import urlsplit
import re

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

def transport(request, opener=None):
    url = urlsplit(request.full_url)
    if url.scheme != "https" or not re.fullmatch(r"[a-z0-9]+\.supabase\.co", url.netloc):
        raise ValueError("Untrusted storage endpoint")
    if request.get_method() not in ("GET","POST"):
        raise ValueError("Unsupported method")
    opener = opener or build_opener(NoRedirect())
    try:
        response = opener.open(request, timeout=30)
    except HTTPError as error:
        response = error
    with response:
        status = response.code
        if 300 <= status < 400:
            raise RuntimeError("Storage redirect refused")
        limit = 50_000_000 if status == 200 and request.get_method()=="GET" else 65536
        body = response.read(limit+1)
        if len(body)>limit:
            raise RuntimeError("Storage response exceeds limit")
        return status, body
