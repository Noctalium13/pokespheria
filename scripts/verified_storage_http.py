"""Storage response handling with injected transport; no live entry point."""
import json
from private_storage_requests import build_request
from verified_image_transfer import transfer_verified

def verified_http_transfer(base, key, api_key, token, raw, mime, transport):
    """Transport returns (status, bytes), must reject redirects and bound response size."""
    def download(k):
        status, body = transport(build_request(base,k,api_key,token))
        if status == 200:
            return body
        if status == 404:
            return None
        # Never interpret generic 400/403 as absence.
        raise RuntimeError("Storage read failed: HTTP "+str(status))
    def create(k, data):
        status, body = transport(build_request(base,k,api_key,token,data,mime))
        if status not in (200,201):
            raise RuntimeError("Storage create failed: HTTP "+str(status))
    return transfer_verified(key,raw,len(raw),download,create)
