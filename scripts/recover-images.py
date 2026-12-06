"""Recover authorized HTTPS image originals into a private staging directory."""
import argparse
import hashlib
import json
import re
import tempfile
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request

MAX_BYTES = 50 * 1024 * 1024

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise ValueError("Redirect requires a new reviewed source URL")

def recover(entries, destination):
    destination = destination.resolve()
    opener = build_opener(NoRedirect())
    for entry in entries:
        if entry.get("archive_authorized") is not True or not entry.get("rights_evidence"):
            raise ValueError("Authorization required")
        url = entry["source"]
        parsed = urlsplit(url)
        if parsed.scheme != "https" or not parsed.hostname or parsed.username or parsed.password:
            raise ValueError("Reviewed HTTPS source required")
        expected = entry["sha256"]
        if not re.fullmatch(r"[a-f0-9]{64}", expected):
            raise ValueError("Expected checksum required")
        target = (destination / entry["path"]).resolve()
        if destination not in target.parents:
            raise ValueError("Unsafe path")
        if target.exists():
            if target.is_file() and hashlib.sha256(target.read_bytes()).hexdigest() == expected:
                continue
            raise ValueError("Refusing to overwrite " + str(target))
        target.parent.mkdir(parents=True, exist_ok=True)
        temporary = None
        try:
            with opener.open(Request(url, headers={"User-Agent": "PokeSpheria-Archive/1.0"}), timeout=30) as response:
                if not response.headers.get_content_type().startswith("image/"):
                    raise ValueError("Unexpected content type")
                with tempfile.NamedTemporaryFile(dir=target.parent, delete=False) as stream:
                    temporary = Path(stream.name)
                    digest = hashlib.sha256()
                    total = 0
                    while chunk := response.read(65536):
                        total += len(chunk)
                        if total > MAX_BYTES:
                            raise ValueError("Image exceeds size limit")
                        digest.update(chunk)
                        stream.write(chunk)
            if not total or digest.hexdigest() != expected:
                raise ValueError("Image checksum mismatch")
            target.hardlink_to(temporary)
        finally:
            if temporary is not None:
                temporary.unlink(missing_ok=True)

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    recover(json.loads(args.manifest.read_text(encoding="utf-8")), args.destination)
