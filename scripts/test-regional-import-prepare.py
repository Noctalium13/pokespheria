import unittest
from unittest.mock import patch
from pathlib import Path
import tempfile
from regional_import_prepare import prepare
class PrepareTests(unittest.TestCase):
    def test_preflight_failure_releases_lock(self):
        with tempfile.TemporaryDirectory() as d:
            for _ in range(2):
                with self.assertRaises(FileNotFoundError):
                    prepare(Path(d)/"missing.zip",Path(d)/"missing.json","unused",{}, {},d)
if __name__=="__main__": unittest.main()
