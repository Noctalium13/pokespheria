import json
import threading
import unittest
from unittest.mock import patch
from urllib.error import HTTPError
from datetime import datetime, timezone, timedelta
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

from verify_news import first_wait, URL, check, sources, verify


class FeedTest(unittest.TestCase):
    def setUp(self):
        self.now = datetime.now(timezone.utc)
        self.data = {name: dict(checked=self.now.isoformat(), stale=False, items=[])
                     for name in sources}

    def body(self):
        return json.dumps(self.data).encode()

    def test_dashboard_address(self):
        self.assertIn("fetch('" + URL + "'", Path('index.html').read_text())

    def test_silent_stop(self):
        self.assertEqual(len(check(self.body(), self.now + timedelta(hours=11))), len(sources))
        with self.assertRaises(ValueError):
            check(self.body(), self.now + timedelta(hours=12))

    def test_invalid(self):
        for bad in (b'{}', b'[]', b'not JSON', b''):
            with self.assertRaises(ValueError):
                check(bad, self.now)
        with self.assertRaises(ValueError):
            check(self.body(), self.now - timedelta(minutes=6))
        self.data['Pokémon GO']['checked'] = None
        with self.assertRaises(ValueError):
            check(self.body(), self.now)

    def test_partial(self):
        self.data['Pokémon GO']['stale'] = True
        self.assertNotIn('Pokémon GO', check(self.body(), self.now, self.body()))
        for group in self.data.values():
            group['stale'] = True
        with self.assertRaises(ValueError):
            check(self.body(), self.now)

    @patch('verify_news.subprocess.check_output',return_value='1000')
    @patch('verify_news.subprocess.run')
    def test_first_publication(self, run, log):
        missing=HTTPError(URL,404,'missing',{},None)
        run.return_value.returncode=2
        self.assertTrue(first_wait(missing,None,1001))
        self.assertFalse(first_wait(missing,None,1000+7*3600))
        self.assertFalse(first_wait(missing,b'published',1001))
        self.assertFalse(first_wait(HTTPError(URL,503,'error',{},None),None,1001))
        for code in (0,128):
            run.return_value.returncode=code
            self.assertFalse(first_wait(missing,None,1001))

    def test_public_read(self):
        body = self.body()
        replies = [(200, True, b'previous'), (200, True, body), (200, False, body),
                   (200, True, b'previous'), (404, True, b'')]
        class Handler(BaseHTTPRequestHandler):
            def do_GET(self):
                code, cors, content = replies.pop(0)
                self.send_response(code)
                if cors:
                    self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(content)
        with HTTPServer(('127.0.0.1', 0), Handler) as server:
            url = f'http://127.0.0.1:{server.server_port}/news.json'
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                self.assertEqual(len(verify(url, body, 2, 0)), len(sources))
                for error in (ValueError, ValueError, OSError):
                    with self.assertRaises(error):
                        verify(url, body, 1)
                self.assertFalse(replies)
            finally:
                server.shutdown()
                thread.join()


if __name__ == '__main__':
    unittest.main()
