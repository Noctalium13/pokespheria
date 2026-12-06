import tempfile
import unittest
from image_import_lock import exclusive_import
class LockTests(unittest.TestCase):
    def test_exclusion_and_release(self):
        with tempfile.TemporaryDirectory() as d:
            with exclusive_import(d):
                with self.assertRaises(FileExistsError):
                    with exclusive_import(d): self.fail("Concurrent lock")
            with exclusive_import(d): pass
            with self.assertRaises(RuntimeError):
                with exclusive_import(d): raise RuntimeError("failed import")
            with exclusive_import(d): pass
if __name__=="__main__": unittest.main()
