import importlib.util
import tempfile
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location("archive_images", Path(__file__).with_name("archive-images.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

restore_spec = importlib.util.spec_from_file_location("restore_images", Path(__file__).with_name("restore-images.py"))
restore_module = importlib.util.module_from_spec(restore_spec)
restore_spec.loader.exec_module(restore_module)

class ArchiveTests(unittest.TestCase):
    def test_private_permission(self):
        entry = dict(source='fixture', rights_evidence='synthetic', archive_authorized=True,
                     archive_scope='private_personal', private_copy_status='admissible',
                     extraction_evidence='synthetic conditions', redistribution_status='unverified')
        module.validate_permission(entry)
        for change in (dict(private_copy_status='unverified'), dict(extraction_evidence=''),
                       dict(redistribution_status=''), dict(archive_scope='unknown')):
            with self.assertRaises(ValueError):
                module.validate_permission(dict(entry, **change))

    def test_archive(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            module.ROOT = root / "repo"
            module.ROOT.mkdir()
            destination = root / "backup"
            for name in ("a.png", "b.png"):
                (module.ROOT / name).write_bytes(b"fixture")
            entries = [dict(path=name, source="test fixture", rights_evidence="synthetic test", archive_authorized=True) for name in ("a.png", "b.png")]
            manifest = module.archive(entries, destination)
            self.assertEqual(manifest, module.archive(entries, destination))
            blobs = list((destination / "originals").glob("*/*"))
            self.assertEqual(len(blobs), 1)
            with self.assertRaises(ValueError):
                module.archive([dict(entries[0], archive_authorized=False)], destination)
            staging = root / "staging"
            self.assertEqual(restore_module.restore(manifest, staging, True), 2)
            self.assertFalse(staging.exists())
            self.assertEqual(restore_module.restore(manifest, staging), 2)
            self.assertEqual((staging / "a.png").read_bytes(), b"fixture")
            (staging / "a.png").write_bytes(b"existing")
            with self.assertRaises(ValueError):
                restore_module.restore(manifest, staging)
            self.assertEqual((staging / "a.png").read_bytes(), b"existing")
            blobs[0].write_bytes(b"corrupt")
            with self.assertRaises(ValueError):
                module.archive(entries, destination)

class RegionalArchiveTests(unittest.TestCase):
    def test_real_regional_roundtrip(self):
        module.ROOT = Path(__file__).resolve().parents[1]
        regions = "kanto johto hoenn sinnoh unys kalos alola galar hisui paldea septi-iles isolarmure couronneige septentria terra-dome".split()
        entries = [dict(path="assets/explorer/regions/" + region + ".webp",
                        source="PokéSpheria regional illustration",
                        rights_evidence="AGENTS.md PS-023",
                        archive_authorized=True, variant="optimized WebP")
                   for region in regions]
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            manifest = module.archive(entries, root / "backup")
            self.assertEqual(restore_module.restore(manifest, root / "restored"), 15)
            for entry in entries:
                self.assertEqual(module.digest(module.ROOT / entry["path"]),
                                 module.digest(root / "restored" / entry["path"]))

if __name__ == "__main__":
    unittest.main()
